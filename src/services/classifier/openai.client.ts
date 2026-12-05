import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { Env } from "../../config/env.js";
import { CLASSIFIER_SYSTEM_PROMPT } from "./prompt.js";
import { classificationSchema } from "./schema.js";

export class OpenAiClassifier {
  private readonly client: OpenAI;

  constructor(private readonly env: Env) {
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }

  async classifyRaw(text: string): Promise<unknown> {
    const response = await this.client.responses.parse({
      model: this.env.OPENAI_MODEL,
      input: [
        { role: "system", content: CLASSIFIER_SYSTEM_PROMPT },
        { role: "user", content: text.slice(0, 8000) },
      ],
      text: {
        format: zodTextFormat(classificationSchema, "job_offer_classification"),
      },
    });
    if (!response.output_parsed) {
      throw new Error("The model returned no classification");
    }
    return response.output_parsed;
  }
}
