import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { notFound } from "../utils/errors.js";

export const usersRouter = Router();

const updateSchema = z.object({ bio: z.string().trim().max(200) });

usersRouter.patch("/me", requireAuth, validateBody(updateSchema), async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: { bio: req.body.bio },
    select: { id: true, username: true, bio: true },
  });
  res.json({ user });
});

usersRouter.get("/:username", optionalAuth, async (req, res) => {
  const user = await prisma.user.findFirst({
    where: { username: { equals: String(req.params.username), mode: "insensitive" } },
    select: {
      id: true,
      username: true,
      bio: true,
      createdAt: true,
      statistics: true,
      leaderboard: { select: { bestScore: true, achievedAt: true, mode: { select: { slug: true, name: true } } } },
      customGames: {
        where: { isPublic: true },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, title: true, likesCount: true, playsCount: true, createdAt: true },
      },
    },
  });
  if (!user) throw notFound("User not found");
  // Ranked by the per-mode best, oldest record wins ties.
  const modeStats = await prisma.gameSession.groupBy({
    by: ["modeId"],
    where: { userId: user.id, status: { not: "ACTIVE" } },
    _count: { _all: true },
    _max: { score: true },
  });
  const modes = await prisma.gameMode.findMany({ select: { id: true, slug: true, name: true }, orderBy: { sortOrder: "asc" } });
  res.json({
    user: {
      ...user,
      isMe: req.user?.id === user.id,
      perMode: modes.map((m) => {
        const s = modeStats.find((x) => x.modeId === m.id);
        return { slug: m.slug, name: m.name, games: s?._count._all ?? 0, best: s?._max.score ?? 0 };
      }),
    },
  });
});

const historyQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  mode: z.string().optional(),
});

usersRouter.get("/:username/history", async (req, res) => {
  const { page, mode } = historyQuery.parse(req.query);
  const user = await prisma.user.findFirst({
    where: { username: { equals: String(req.params.username), mode: "insensitive" } },
    select: { id: true },
  });
  if (!user) throw notFound("User not found");
  const pageSize = 15;
  const where = { userId: user.id, status: { not: "ACTIVE" as const }, ...(mode ? { mode: { slug: mode } } : {}) };
  const [items, total] = await Promise.all([
    prisma.gameSession.findMany({
      where,
      orderBy: { startedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        status: true,
        score: true,
        turnCount: true,
        startItem: true,
        currentItem: true,
        startedAt: true,
        endedAt: true,
        mode: { select: { slug: true, name: true } },
        customGame: { select: { id: true, title: true } },
      },
    }),
    prisma.gameSession.count({ where }),
  ]);
  res.json({ items, page, totalPages: Math.max(1, Math.ceil(total / pageSize)), total });
});
