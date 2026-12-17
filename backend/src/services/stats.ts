import type { GameSession } from "@prisma/client";
import { prisma } from "../db.js";

/** Updates UserStatistics and the per-mode Leaderboard once a game ends. Guests are skipped. */
export async function recordFinishedGame(session: GameSession) {
  if (!session.userId) return;
  const userId = session.userId;
  const won = session.status === "WON" ? 1 : 0;

  await prisma.userStatistics.upsert({
    where: { userId },
    create: {
      userId,
      gamesPlayed: 1,
      gamesWon: won,
      totalScore: session.score,
      bestScore: session.score,
      totalAnswers: session.turnCount,
      lastPlayedAt: new Date(),
    },
    update: {
      gamesPlayed: { increment: 1 },
      gamesWon: { increment: won },
      totalScore: { increment: session.score },
      totalAnswers: { increment: session.turnCount },
      lastPlayedAt: new Date(),
    },
  });
  await prisma.userStatistics.updateMany({
    where: { userId, bestScore: { lt: session.score } },
    data: { bestScore: session.score },
  });

  // Custom games have their own score lists; the global leaderboard is for official modes only.
  if (session.customGameId || session.score <= 0) return;
  const existing = await prisma.leaderboard.findUnique({ where: { userId_modeId: { userId, modeId: session.modeId } } });
  if (!existing) {
    await prisma.leaderboard.create({ data: { userId, modeId: session.modeId, bestScore: session.score, sessionId: session.id } });
  } else if (session.score > existing.bestScore) {
    await prisma.leaderboard.update({
      where: { id: existing.id },
      data: { bestScore: session.score, sessionId: session.id, achievedAt: new Date() },
    });
  }
}
