import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "../../config/env.js";
import { CLASSIFIER_SYSTEM_PROMPT } from "./prompt.js";
import { classificationJsonSchema } from "./schema.js";

const classificationToolSchema = classificationJsonSchema as unknown as Anthropic.Tool["input_schema"];

export class AnthropicClassifier {
  private readonly client: Anthropic;

  constructor(private readonly env: Env) {
    this.client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  }

  async classifyRaw(text: string): Promise<unknown> {
    const message = await this.client.messages.create({
      model: this.env.ANTHROPIC_MODEL,
      max_tokens: 1024,
      system: CLASSIFIER_SYSTEM_PROMPT,
      tools: [
        {
          name: "classify_job_offer",
          description: "Normaliza una oferta laboral pública de La Plata.",
          strict: true,
          input_schema: classificationToolSchema,
        },
      ],
      tool_choice: { type: "tool", name: "classify_job_offer", disable_parallel_tool_use: true },
      messages: [{ role: "user", content: text.slice(0, 8000) }],
    });
    const block = message.content.find((item) => item.type === "tool_use");
    if (!block || block.type !== "tool_use") {
      throw new Error("The model returned no classification");
    }
    return block.input;
  }
}
