import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SOURCES } from "../../domain/constants.js";
import { InvalidSourceError, runScrapers } from "../../scrapers/registry.js";
import { parseBody } from "../plugins/api-key.js";

const bodySchema = z.object({
  sources: z.array(z.enum(SOURCES)).optional(),
});

export async function registerScrapeRoute(app: FastifyInstance): Promise<void> {
  app.post("/api/run-scrape", async (request, reply) => {
    const body = parseBody(bodySchema, request.body);
    if (!body.ok) {
      return reply.code(400).send({ error: "Invalid request", fields: body.fields });
    }
    try {
      const results = await runScrapers(body.data.sources);
      return { results };
    } catch (error) {
      if (error instanceof InvalidSourceError) {
        return reply.code(400).send({ error: "Unknown source" });
      }
      throw error;
    }
  });
}
