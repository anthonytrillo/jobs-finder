import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SOURCES } from "../../domain/constants.js";
import { InvalidSourceError } from "../../scrapers/registry.js";
import { runPipeline } from "../../services/pipeline/run.js";
import { parseBody } from "../plugins/api-key.js";

const bodySchema = z.object({
  sources: z.array(z.enum(SOURCES)).optional(),
  classifyLimit: z.number().int().min(1).max(100).optional(),
});

export async function registerPipelineRoute(app: FastifyInstance): Promise<void> {
  app.post("/api/run-pipeline", async (request, reply) => {
    const body = parseBody(bodySchema, request.body);
    if (!body.ok) {
      return reply.code(400).send({ error: "Invalid request", fields: body.fields });
    }
    try {
      return await runPipeline(body.data);
    } catch (error) {
      if (error instanceof InvalidSourceError) {
        return reply.code(400).send({ error: "Unknown source" });
      }
      throw error;
    }
  });
}
