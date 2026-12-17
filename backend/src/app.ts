import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { customGamesRouter } from "./routes/customGames.js";
import { leaderboardRouter } from "./routes/leaderboard.js";
import { modesRouter } from "./routes/modes.js";
import { sessionsRouter } from "./routes/sessions.js";
import { usersRouter } from "./routes/users.js";
import { activeProvider } from "./services/ai/provider.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // behind Nginx
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGIN.split(",").map((s) => s.trim()) }));
  app.use(express.json({ limit: "20kb" }));

  const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 50, standardHeaders: true, legacyHeaders: false, message: { error: "Too many attempts, try again later." } });

  app.get("/api/health", async (_req, res) => {
    let db = "ok";
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      db = "down";
    }
    res.status(db === "ok" ? 200 : 503).json({ status: db === "ok" ? "ok" : "degraded", db, ai: activeProvider() });
  });

  app.use("/api/auth", config.NODE_ENV === "test" ? [] : authLimiter, authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/modes", modesRouter);
  app.use("/api/sessions", sessionsRouter);
  app.use("/api/leaderboard", leaderboardRouter);
  app.use("/api/custom-games", customGamesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
