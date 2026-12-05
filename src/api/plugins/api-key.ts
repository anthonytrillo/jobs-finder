import type { FastifyReply, FastifyRequest } from "fastify";
import type { ZodType } from "zod";
import { apiKeysMatch } from "../../config/api-key.js";
import { loadEnv } from "../../config/env.js";

export function createApiKeyHook(expectedKey = loadEnv().API_KEY) {
  return async function apiKeyHook(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const header = request.headers["x-api-key"];
    const provided = typeof header === "string" ? header : "";
    if (!apiKeysMatch(provided, expectedKey)) {
      await reply.code(401).send({ error: "Unauthorized" });
    }
  };
}

export function parseBody<T>(schema: ZodType<T>, body: unknown): { ok: true; data: T } | { ok: false; fields: string[] } {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      fields: parsed.error.issues.map((issue) => issue.path.join(".") || "body"),
    };
  }
  return { ok: true, data: parsed.data };
}
