import pino, { type LoggerOptions } from "pino";
import { loadEnv } from "./env.js";
import { redactSensitiveUrl } from "./redact.js";

const env = loadEnv();

function requestSerializer(request: {
  method?: string;
  url?: string;
  raw?: { method?: string; url?: string };
}): { method: string | undefined; url: string | undefined } {
  const method = request.method ?? request.raw?.method;
  const url = request.url ?? request.raw?.url;
  return {
    method,
    url: url ? redactSensitiveUrl(url) : undefined,
  };
}

export const loggerOptions: LoggerOptions = {
  level: env.LOG_LEVEL,
  serializers: {
    req: requestSerializer,
  },
  redact: {
    paths: [
      "req.headers.authorization",
      'req.headers["x-api-key"]',
      "req.headers.x-api-key",
      "email",
      "*.email",
      "applyEmail",
      "*.applyEmail",
      "applyWhatsapp",
      "*.applyWhatsapp",
      "phone",
      "*.phone",
      "unsubscribeToken",
      "*.unsubscribeToken",
      "apiKey",
      "*.apiKey",
      "resendApiKey",
      "*.resendApiKey",
    ],
    censor: "[Redacted]",
  },
};

export const logger = pino(loggerOptions);

export function publicErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "Unknown error";
  return message
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\d{6,}/g, "[number]")
    .slice(0, 500);
}
