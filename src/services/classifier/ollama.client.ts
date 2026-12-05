import OpenAI from "openai";
import type { Env } from "../../config/env.js";
import { CLASSIFIER_SYSTEM_PROMPT } from "./prompt.js";
import { classificationJsonSchema } from "./schema.js";

const NULLABLE_FIELDS = ["company", "applyEmail", "applyWhatsapp"] as const;

export class OllamaClassifier {
  private readonly client: OpenAI;

  constructor(private readonly env: Pick<Env, "OLLAMA_BASE_URL" | "OLLAMA_MODEL">) {
    this.client = new OpenAI({
      apiKey: "ollama",
      baseURL: env.OLLAMA_BASE_URL,
      timeout: 180_000,
    });
  }

  async classifyRaw(text: string): Promise<unknown> {
    const completion = await this.client.chat.completions.create({
      model: this.env.OLLAMA_MODEL,
      temperature: 0,
      messages: [
        { role: "system", content: CLASSIFIER_SYSTEM_PROMPT },
        { role: "user", content: text.slice(0, 4000) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "job_offer_classification",
          strict: true,
          schema: classificationJsonSchema,
        },
      },
    });
    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("Ollama returned an empty classification");
    }
    return normalizeOllamaPayload(JSON.parse(extractJson(content)) as unknown);
  }
}

export function extractJson(content: string): string {
  const trimmed = content.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const body = fenced?.[1]?.trim() ?? trimmed;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) {
    return body;
  }
  return body.slice(start, end + 1);
}

export function normalizeOllamaPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return payload;
  }
  const record = { ...payload } as Record<string, unknown>;
  for (const field of NULLABLE_FIELDS) {
    if (record[field] === "") {
      record[field] = null;
    }
  }
  if (typeof record.categories === "string") {
    record.categories = [record.categories];
  }
  return record;
}
