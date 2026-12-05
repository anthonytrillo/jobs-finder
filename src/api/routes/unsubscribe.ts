import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { deactivateByToken } from "../../db/repositories/subscribers.repository.js";

const tokenSchema = z.string().uuid();

export async function registerUnsubscribeRoute(app: FastifyInstance): Promise<void> {
  app.get(
    "/api/unsubscribe",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 minute",
        },
      },
    },
    async (request) => {
      const query = request.query as { token?: unknown };
      const token = typeof query.token === "string" ? query.token : "";
      if (tokenSchema.safeParse(token).success) {
        await deactivateByToken(token);
      }
      return { ok: true };
    },
  );
}
