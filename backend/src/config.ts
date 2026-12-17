import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  AI_PROVIDER: z.enum(["gemini", "openrouter", "offline"]).default("offline"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_BASE_URL: z.string().default("https://generativelanguage.googleapis.com/v1beta"),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default("google/gemini-2.5-flash"),
  OPENROUTER_BASE_URL: z.string().default("https://openrouter.ai/api/v1"),
  AI_TIMEOUT_MS: z.coerce.number().default(20000),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;

if (config.AI_PROVIDER === "gemini" && !config.GEMINI_API_KEY) {
  console.warn("[config] AI_PROVIDER=gemini but GEMINI_API_KEY is empty — falling back to offline judge.");
}
if (config.AI_PROVIDER === "openrouter" && !config.OPENROUTER_API_KEY) {
  console.warn("[config] AI_PROVIDER=openrouter but OPENROUTER_API_KEY is empty — falling back to offline judge.");
}
