import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { notFound } from "../utils/errors.js";

export const leaderboardRouter = Router();

const query = z.object({ mode: z.string().default("classic"), limit: z.coerce.number().int().min(1).max(100).default(25) });

leaderboardRouter.get("/", async (req, res) => {
  const { mode, limit } = query.parse(req.query);
  const m = await prisma.gameMode.findUnique({ where: { slug: mode } });
  if (!m) throw notFound("Unknown game mode");
  const rows = await prisma.leaderboard.findMany({
    where: { modeId: m.id },
    orderBy: [{ bestScore: "desc" }, { achievedAt: "asc" }],
    take: limit,
    select: { bestScore: true, achievedAt: true, sessionId: true, user: { select: { username: true } } },
  });
  res.json({
    mode: { slug: m.slug, name: m.name },
    entries: rows.map((r, i) => ({ rank: i + 1, username: r.user.username, score: r.bestScore, sessionId: r.sessionId, achievedAt: r.achievedAt })),
  });
});
