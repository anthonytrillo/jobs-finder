import { pool } from "../db/client.js";
import { logger, publicErrorMessage } from "../config/logger.js";

export async function runCli(task: () => Promise<unknown>): Promise<void> {
  try {
    const result = await task();
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    logger.error({ err: publicErrorMessage(error) }, "command failed");
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
