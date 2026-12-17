import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { forbidden, notFound } from "../utils/errors.js";

export const customGamesRouter = Router();

const createSchema = z.object({
  title: z.string().trim().min(3, "At least 3 characters").max(60),
  description: z.string().trim().max(300).default(""),
  startItem: z.string().trim().min(1, "Pick a starting thing").max(60),
  rule: z.string().trim().max(200).default(""),
  isPublic: z.boolean().default(true),
});

const listQuery = z.object({
  sort: z.enum(["popular", "new", "played"]).default("popular"),
  q: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

const ORDER: Record<string, Prisma.CustomGameOrderByWithRelationInput[]> = {
  popular: [{ likesCount: "desc" }, { createdAt: "desc" }],
  new: [{ createdAt: "desc" }],
  played: [{ playsCount: "desc" }, { createdAt: "desc" }],
};

const cardSelect = {
  id: true,
  title: true,
  description: true,
  startItem: true,
  rule: true,
  likesCount: true,
  playsCount: true,
  isPublic: true,
  createdAt: true,
  author: { select: { username: true } },
} satisfies Prisma.CustomGameSelect;

customGamesRouter.get("/", optionalAuth, async (req, res) => {
  const { sort, q, page } = listQuery.parse(req.query);
  const pageSize = 20;
  const where: Prisma.CustomGameWhereInput = {
    isPublic: true,
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.customGame.findMany({ where, orderBy: ORDER[sort], skip: (page - 1) * pageSize, take: pageSize, select: cardSelect }),
    prisma.customGame.count({ where }),
  ]);
  const liked = req.user
    ? new Set(
        (await prisma.gameLike.findMany({ where: { userId: req.user.id, customGameId: { in: items.map((i) => i.id) } }, select: { customGameId: true } })).map(
          (l) => l.customGameId,
        ),
      )
    : new Set<string>();
  res.json({ items: items.map((i) => ({ ...i, likedByMe: liked.has(i.id) })), page, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

customGamesRouter.post("/", requireAuth, validateBody(createSchema), async (req, res) => {
  const classic = await prisma.gameMode.findUniqueOrThrow({ where: { slug: "classic" } });
  const game = await prisma.customGame.create({
    data: { ...(req.body as z.infer<typeof createSchema>), authorId: req.user!.id, modeId: classic.id },
    select: cardSelect,
  });
  res.status(201).json({ game: { ...game, likedByMe: false } });
});

customGamesRouter.get("/:id", optionalAuth, async (req, res) => {
  const game = await prisma.customGame.findUnique({ where: { id: String(req.params.id) }, select: { ...cardSelect, authorId: true } });
  if (!game || (!game.isPublic && game.authorId !== req.user?.id)) throw notFound("Custom game not found");
  const [like, top] = await Promise.all([
    req.user ? prisma.gameLike.findUnique({ where: { userId_customGameId: { userId: req.user.id, customGameId: game.id } } }) : null,
    prisma.gameSession.findMany({
      where: { customGameId: game.id, status: { not: "ACTIVE" }, score: { gt: 0 } },
      orderBy: [{ score: "desc" }, { endedAt: "asc" }],
      take: 10,
      select: { id: true, score: true, endedAt: true, user: { select: { username: true } } },
    }),
  ]);
  const { authorId, ...rest } = game;
  res.json({
    game: { ...rest, likedByMe: Boolean(like), isMine: authorId === req.user?.id },
    topScores: top.map((t) => ({ sessionId: t.id, score: t.score, username: t.user?.username ?? "guest", endedAt: t.endedAt })),
  });
});

customGamesRouter.delete("/:id", requireAuth, async (req, res) => {
  const game = await prisma.customGame.findUnique({ where: { id: String(req.params.id) } });
  if (!game) throw notFound("Custom game not found");
  if (game.authorId !== req.user!.id) throw forbidden("Only the author can delete this game");
  await prisma.customGame.delete({ where: { id: game.id } });
  res.status(204).end();
});

async function setLike(userId: string, customGameId: string, like: boolean) {
  const game = await prisma.customGame.findUnique({ where: { id: customGameId } });
  if (!game || !game.isPublic) throw notFound("Custom game not found");
  return prisma.$transaction(async (tx) => {
    const existing = await tx.gameLike.findUnique({ where: { userId_customGameId: { userId, customGameId } } });
    if (like && !existing) {
      await tx.gameLike.create({ data: { userId, customGameId } });
      await tx.customGame.update({ where: { id: customGameId }, data: { likesCount: { increment: 1 } } });
    } else if (!like && existing) {
      await tx.gameLike.delete({ where: { userId_customGameId: { userId, customGameId } } });
      await tx.customGame.update({ where: { id: customGameId }, data: { likesCount: { decrement: 1 } } });
    }
    const g = await tx.customGame.findUniqueOrThrow({ where: { id: customGameId }, select: { likesCount: true } });
    return { liked: like, likesCount: g.likesCount };
  });
}

customGamesRouter.post("/:id/like", requireAuth, async (req, res) => {
  res.json(await setLike(req.user!.id, String(req.params.id), true));
});

customGamesRouter.delete("/:id/like", requireAuth, async (req, res) => {
  res.json(await setLike(req.user!.id, String(req.params.id), false));
});
