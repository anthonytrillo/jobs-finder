import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { classifyNewOffers } from "../../services/classifier/classifier.service.js";
import { parseBody } from "../plugins/api-key.js";

const bodySchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
});

export async function registerClassifyRoute(app: FastifyInstance): Promise<void> {
  app.post("/api/classify", async (request, reply) => {
    const body = parseBody(bodySchema, request.body);
    if (!body.ok) {
      return reply.code(400).send({ error: "Invalid request", fields: body.fields });
    }
    return classifyNewOffers(body.data.limit ?? 50);
  });
}
