import { config } from "./config.js";
import { createApp } from "./app.js";
import { prisma } from "./db.js";
import { activeProvider } from "./services/ai/provider.js";

const app = createApp();
const server = app.listen(config.PORT, () => {
  console.log(`[api] listening on :${config.PORT} (AI provider: ${activeProvider()})`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
