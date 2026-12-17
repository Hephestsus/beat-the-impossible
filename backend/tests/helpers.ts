import { execSync } from "node:child_process";
import { prisma } from "../src/db.js";

let prepared = false;

export async function resetDb() {
  if (!prepared) {
    execSync("npx prisma migrate deploy", { env: process.env, stdio: "ignore" });
    execSync("npx tsx src/seed.ts", { env: { ...process.env, SEED_DEMO: "false" }, stdio: "ignore" });
    prepared = true;
  }
  await prisma.$executeRawUnsafe(
    'TRUNCATE "GameAnswer","GameSession","GameLike","CustomGame","Leaderboard","UserStatistics","User","CraftRecipe" CASCADE',
  );
}
