import { loadEnv, type Env } from "../../config/env.js";
import { logger, publicErrorMessage } from "../../config/logger.js";
import {
  listUnclassified,
  markClassificationFailed,
  saveClassification,
} from "../../db/repositories/jobs.repository.js";
import { AnthropicClassifier } from "./anthropic.client.js";
import { mergeClassification } from "./merge.js";
import { OllamaClassifier } from "./ollama.client.js";
import { OpenAiClassifier } from "./openai.client.js";
import { classificationSchema } from "./schema.js";

interface LlmClient {
  classifyRaw(text: string): Promise<unknown>;
}

export function createLlmClient(env: Env): LlmClient {
  if (env.LLM_PROVIDER === "openai") {
    return new OpenAiClassifier(env);
  }
  if (env.LLM_PROVIDER === "anthropic") {
    return new AnthropicClassifier(env);
  }
  return new OllamaClassifier(env);
}

export async function classifyNewOffers(limit = 50): Promise<{
  processed: number;
  classified: number;
  failed: number;
}> {
  const env = loadEnv();
  const rows = await listUnclassified(limit);
  const client = createLlmClient(env);
  let classified = 0;
  let failed = 0;

  for (const row of rows) {
    try {
      const raw = await client.classifyRaw(row.rawDescription);
      const parsed = classificationSchema.parse(raw);
      const merged = mergeClassification(row.rawDescription, row, parsed);
      await saveClassification(row.id, merged);
      classified += 1;
    } catch (error) {
      failed += 1;
      const message = publicErrorMessage(error);
      logger.error({ jobId: row.id, err: message }, "classification failed");
      await markClassificationFailed(row.id, message);
    }
  }

  return { processed: rows.length, classified, failed };
}
