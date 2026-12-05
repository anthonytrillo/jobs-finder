import { config as loadDotenv } from "dotenv";
import { z } from "zod";

loadDotenv();

const emptyToUndefined = (value: unknown): unknown => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
};

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().max(65535).default(3000),
    HOST: z.string().min(1).default("127.0.0.1"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
    DATABASE_URL: z
      .string()
      .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres connection string"),
    API_KEY: z.string().min(32),
    APP_BASE_URL: z
      .string()
      .url()
      .transform((value) => value.replace(/\/$/, "")),
    RESEND_API_KEY: z.string().min(1),
    EMAIL_FROM: z.string().min(3).max(200).refine((value) => value.includes("@"), {
      message: "EMAIL_FROM must include an email address",
    }),
    SUBSCRIBER_NOTIFY_EMAIL: z.string().email(),
    LLM_PROVIDER: z.enum(["openai", "anthropic", "ollama"]),
    OPENAI_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    ANTHROPIC_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
    ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-4-5"),
    OLLAMA_BASE_URL: z.string().url().default("http://127.0.0.1:11434/v1"),
    OLLAMA_MODEL: z.string().min(1).default("llama3:latest"),
  })
  .superRefine((value, ctx) => {
    if (value.LLM_PROVIDER === "openai" && !value.OPENAI_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["OPENAI_API_KEY"],
        message: "OPENAI_API_KEY is required when LLM_PROVIDER=openai",
      });
    }
    if (value.LLM_PROVIDER === "anthropic" && !value.ANTHROPIC_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["ANTHROPIC_API_KEY"],
        message: "ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function loadEnv(): Env {
  if (cached) {
    return cached;
  }
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment:\n${details}`);
  }
  cached = parsed.data;
  return cached;
}
