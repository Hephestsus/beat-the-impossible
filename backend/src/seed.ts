import crypto from "node:crypto";
import bcrypt from "bcrypt";
import { prisma } from "./db.js";
import { MODE_CATALOG } from "./services/game/catalog.js";

async function main() {
  for (const m of MODE_CATALOG) {
    await prisma.gameMode.upsert({
      where: { slug: m.slug },
      create: { ...m },
      update: { name: m.name, description: m.description, rules: m.rules, sortOrder: m.sortOrder },
    });
  }
  console.log(`[seed] ${MODE_CATALOG.length} game modes ready`);

  // A few example community games so the Community page isn't empty on a fresh install.
  if (process.env.SEED_DEMO === "false") return;
  const exists = await prisma.user.findUnique({ where: { username: "beat_bot" } });
  if (exists) return;
  const classic = await prisma.gameMode.findUniqueOrThrow({ where: { slug: "classic" } });
  const bot = await prisma.user.create({
    data: {
      username: "beat_bot",
      email: "beat_bot@example.invalid",
      bio: "I make example games. I cannot log in.",
      passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10),
      statistics: { create: {} },
    },
  });
  await prisma.customGame.createMany({
    data: [
      { authorId: bot.id, modeId: classic.id, title: "Animal Kingdom", description: "Only animals allowed. Who's the real king?", startItem: "Mouse", rule: "Only animals allowed." },
      { authorId: bot.id, modeId: classic.id, title: "Monday Morning", description: "Defeat the worst day of the week.", startItem: "Monday", rule: "Answers must be things you'd find in an office or at school." },
      { authorId: bot.id, modeId: classic.id, title: "Kitchen Wars", description: "Food fights only.", startItem: "Broccoli", rule: "Only food allowed." },
    ],
  });
  console.log("[seed] demo community games created");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
