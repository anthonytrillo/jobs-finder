import type { FastifyInstance } from "fastify";

export async function registerHealthRoute(app: FastifyInstance): Promise<void> {
  app.get("/api/health", async () => ({ ok: true, service: "laplatajobs" }));
}
