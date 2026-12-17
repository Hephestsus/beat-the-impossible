import { Router } from "express";
import { prisma } from "../db.js";
import { PERSONALITIES } from "../services/ai/judges.js";

export const modesRouter = Router();

modesRouter.get("/", async (_req, res) => {
  const modes = await prisma.gameMode.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true, description: true, rules: true },
  });
  const personalities = Object.entries(PERSONALITIES).map(([id, p]) => ({ id, name: p.name, emoji: p.emoji, style: p.style }));
  res.json({ modes, personalities });
});
