import { buildServer } from "./api/server.js";
import { loadEnv } from "./config/env.js";
import { logger, publicErrorMessage } from "./config/logger.js";
import { pool } from "./db/client.js";

const env = loadEnv();
const app = await buildServer();

const shutdown = async (): Promise<void> => {
  await app.close();
  await pool.end();
};

process.on("SIGINT", () => {
  void shutdown().then(() => process.exit(0));
});
process.on("SIGTERM", () => {
  void shutdown().then(() => process.exit(0));
});

try {
  await app.listen({ port: env.PORT, host: env.HOST });
} catch (error) {
  logger.error({ err: publicErrorMessage(error) }, "server failed to start");
  await pool.end();
  process.exit(1);
}
