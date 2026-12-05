import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { loggerOptions } from "../config/logger.js";
import { createApiKeyHook } from "./plugins/api-key.js";
import { registerClassifyRoute } from "./routes/classify.js";
import { registerDigestRoute } from "./routes/digests.js";
import { registerHealthRoute } from "./routes/health.js";
import { registerPipelineRoute } from "./routes/pipeline.js";
import { registerScrapeRoute } from "./routes/scrape.js";
import { registerSubscriberRoutes } from "./routes/subscribers.js";
import { registerUnsubscribeRoute } from "./routes/unsubscribe.js";

export async function buildServer(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: loggerOptions,
    bodyLimit: 64 * 1024,
    trustProxy: false,
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error({ errorName: error.name }, "request failed");
    const status = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
    if (status >= 500) {
      return reply.code(500).send({ error: "Internal error" });
    }
    return reply.code(status).send({ error: "Request failed" });
  });

  await app.register(helmet);
  await app.register(rateLimit, {
    global: true,
    max: 30,
    timeWindow: "1 minute",
  });

  await registerHealthRoute(app);
  await registerUnsubscribeRoute(app);

  await app.register(async (scope) => {
    scope.addHook("onRequest", createApiKeyHook());
    await registerScrapeRoute(scope);
    await registerClassifyRoute(scope);
    await registerDigestRoute(scope);
    await registerPipelineRoute(scope);
    await registerSubscriberRoutes(scope);
  });

  return app;
}
