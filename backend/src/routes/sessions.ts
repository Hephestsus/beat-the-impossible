import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { optionalAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createSession, endSession, getSessionView, playTurn } from "../services/sessions.js";

export const sessionsRouter = Router();

// AI calls cost money: keep per-IP turn rate reasonable.
const playLimiter = rateLimit({ windowMs: 60_000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { error: "Slow down a little! Too many answers per minute." } });
const createLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: "Too many new games per minute." } });

const createSchema = z.object({
  mode: z.string().min(1).max(30).default("classic"),
  customGameId: z.string().max(40).optional(),
  options: z.object({ personality: z.string().max(30).optional() }).optional(),
});

const answerSchema = z
  .object({
    text: z.string().max(300).optional(),
    a: z.string().max(60).optional(),
    b: z.string().max(60).optional(),
  })
  .refine((v) => v.text !== undefined || (v.a !== undefined && v.b !== undefined), "Send text, or a and b");

const keyOf = (req: { headers: Record<string, unknown> }) => {
  const k = req.headers["x-session-key"];
  return typeof k === "string" ? k : undefined;
};

sessionsRouter.use(optionalAuth);

sessionsRouter.post("/", createLimiter, validateBody(createSchema), async (req, res) => {
  const body = req.body as z.infer<typeof createSchema>;
  const session = await createSession({ mode: body.mode, customGameId: body.customGameId, options: body.options, userId: req.user?.id });
  const view = await getSessionView(session.id, { userId: req.user?.id, accessKey: session.accessKey });
  res.status(201).json({ session: view, accessKey: session.accessKey });
});

sessionsRouter.get("/:id", async (req, res) => {
  const session = await getSessionView(String(req.params.id), { userId: req.user?.id, accessKey: keyOf(req) });
  res.json({ session });
});

sessionsRouter.post("/:id/answers", playLimiter, validateBody(answerSchema), async (req, res) => {
  const result = await playTurn(String(req.params.id), req.body, { userId: req.user?.id, accessKey: keyOf(req) });
  res.json(result);
});

sessionsRouter.post("/:id/end", async (req, res) => {
  const s = await endSession(String(req.params.id), { userId: req.user?.id, accessKey: keyOf(req) });
  res.json({ session: { id: s.id, status: s.status, score: s.score, turnCount: s.turnCount } });
});
