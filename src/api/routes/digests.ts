import type { FastifyInstance } from "fastify";
import { sendDigests } from "../../services/mailer/mailer.service.js";

export async function registerDigestRoute(app: FastifyInstance): Promise<void> {
  app.post("/api/send-digests", async () => sendDigests());
}
