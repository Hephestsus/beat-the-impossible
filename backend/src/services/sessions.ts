import crypto from "node:crypto";
import type { GameSession, Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "../db.js";
import { badRequest, conflict, forbidden, notFound } from "../utils/errors.js";
import { ENGINES } from "./game/modes/index.js";
import type { CustomRule, PlayInput } from "./game/types.js";
import { recordFinishedGame } from "./stats.js";

const answerSelect = {
  turn: true,
  input: true,
  previous: true,
  result: true,
  explanation: true,
  emoji: true,
  data: true,
  createdAt: true,
} satisfies Prisma.GameAnswerSelect;

async function loadCustom(customGameId?: string | null): Promise<(CustomRule & { id: string; modeId: number }) | null> {
  if (!customGameId) return null;
  const g = await prisma.customGame.findUnique({ where: { id: customGameId } });
  if (!g) throw notFound("Custom game not found");
  return { id: g.id, modeId: g.modeId, title: g.title, startItem: g.startItem, rule: g.rule };
}

export async function createSession(args: {
  mode: string;
  userId?: string;
  customGameId?: string;
  options?: Record<string, unknown>;
}) {
  const custom = await loadCustom(args.customGameId);
  const mode = custom
    ? await prisma.gameMode.findUnique({ where: { id: custom.modeId } })
    : await prisma.gameMode.findUnique({ where: { slug: args.mode } });
  if (!mode || !mode.isActive) throw notFound("Unknown game mode");
  const engine = ENGINES[mode.slug];
  if (!engine) throw notFound("Unknown game mode");

  const init = await engine.init({ options: args.options, custom });
  const session = await prisma.gameSession.create({
    data: {
      accessKey: crypto.randomBytes(24).toString("hex"),
      userId: args.userId ?? null,
      modeId: mode.id,
      customGameId: custom?.id ?? null,
      startItem: init.startItem,
      currentItem: init.startItem,
      state: init.state as Prisma.InputJsonValue,
      answers: init.intro
        ? {
            create: {
              turn: 0,
              input: "(start)",
              previous: "",
              result: "STORY",
              explanation: init.intro.explanation,
              emoji: init.intro.emoji,
              data: (init.intro.data ?? {}) as Prisma.InputJsonValue,
            },
          }
        : undefined,
    },
  });
  if (custom) await prisma.customGame.update({ where: { id: custom.id }, data: { playsCount: { increment: 1 } } });
  return session;
}

/** Owner = logged-in user who created it, or anyone holding the session's access key. */
export function canControl(session: GameSession, userId?: string, accessKey?: string): boolean {
  if (session.userId && userId && session.userId === userId) return true;
  if (!accessKey) return false;
  const a = Buffer.from(session.accessKey);
  const b = Buffer.from(accessKey);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function getSessionView(id: string, opts: { userId?: string; accessKey?: string }) {
  const s = await prisma.gameSession.findUnique({
    where: { id },
    include: {
      mode: { select: { slug: true, name: true, rules: true } },
      customGame: { select: { id: true, title: true, rule: true } },
      user: { select: { username: true } },
      answers: { select: answerSelect, orderBy: { turn: "asc" } },
    },
  });
  if (!s) throw notFound("Game not found");
  const owner = canControl(s, opts.userId, opts.accessKey);
  // Finished games are public (shareable history); active ones only for their owner.
  if (s.status === "ACTIVE" && !owner) throw forbidden("This game is in progress and belongs to someone else.");
  const { accessKey: _hidden, ...rest } = s;
  return { ...rest, isOwner: owner };
}

export async function playTurn(id: string, input: PlayInput, opts: { userId?: string; accessKey?: string }) {
  const session = await prisma.gameSession.findUnique({ where: { id }, include: { mode: true, customGame: true } });
  if (!session) throw notFound("Game not found");
  if (!canControl(session, opts.userId, opts.accessKey)) throw forbidden("This is not your game.");
  if (session.status !== "ACTIVE") throw badRequest("This game is already over. Start a new one!");

  const engine = ENGINES[session.mode.slug];
  const custom = session.customGame
    ? { title: session.customGame.title, startItem: session.customGame.startItem, rule: session.customGame.rule }
    : null;
  const outcome = await engine.play(
    {
      id: session.id,
      score: session.score,
      turnCount: session.turnCount,
      startItem: session.startItem,
      currentItem: session.currentItem,
      state: session.state,
    },
    input,
    custom,
  );

  const turn = session.turnCount + 1;
  const status: SessionStatus = outcome.gameOver ?? "ACTIVE";
  const newScore = Math.max(0, session.score + outcome.scoreDelta);

  const updated = await prisma.$transaction(async (tx) => {
    // Optimistic lock: fails if another request already played this turn.
    const res = await tx.gameSession.updateMany({
      where: { id, turnCount: session.turnCount, status: "ACTIVE" },
      data: {
        turnCount: turn,
        score: newScore,
        currentItem: outcome.newCurrent ?? session.currentItem,
        state: outcome.state as Prisma.InputJsonValue,
        status,
        endedAt: status === "ACTIVE" ? null : new Date(),
      },
    });
    if (res.count === 0) throw conflict("That turn was already played. Refresh the game.");
    await tx.gameAnswer.create({
      data: {
        sessionId: id,
        turn,
        input: outcome.input,
        previous: session.currentItem,
        result: outcome.result,
        explanation: outcome.explanation,
        emoji: outcome.emoji,
        data: (outcome.data ?? {}) as Prisma.InputJsonValue,
      },
    });
    return tx.gameSession.findUniqueOrThrow({ where: { id } });
  });

  if (status !== "ACTIVE") await recordFinishedGame(updated);

  return {
    answer: {
      turn,
      input: outcome.input,
      previous: session.currentItem,
      result: outcome.result,
      explanation: outcome.explanation,
      emoji: outcome.emoji,
      data: outcome.data ?? {},
    },
    session: {
      id: updated.id,
      status: updated.status,
      score: updated.score,
      turnCount: updated.turnCount,
      currentItem: updated.currentItem,
      state: updated.state,
    },
  };
}

/** Player chooses to stop (e.g. Infinite Craft). Keeps the score. */
export async function endSession(id: string, opts: { userId?: string; accessKey?: string }) {
  const session = await prisma.gameSession.findUnique({ where: { id } });
  if (!session) throw notFound("Game not found");
  if (!canControl(session, opts.userId, opts.accessKey)) throw forbidden("This is not your game.");
  if (session.status !== "ACTIVE") return session;
  const res = await prisma.gameSession.updateMany({
    where: { id, status: "ACTIVE" },
    data: { status: "FINISHED", endedAt: new Date() },
  });
  const updated = await prisma.gameSession.findUniqueOrThrow({ where: { id } });
  if (res.count > 0) await recordFinishedGame(updated);
  return updated;
}
