import { SOURCE, type InterestId, type ZoneId } from "./constants.ts";
import type { ValidSubscription } from "./validation.ts";

export type SubscribePayload = {
  name: string;
  email: string;
  interests: InterestId[];
  zone: ZoneId;
  turnstileToken: string;
  website_url: "";
  source: typeof SOURCE;
};

export type SubscribeErrorKind = "connection" | "duplicate" | "server";

export class SubscribeError extends Error {
  readonly kind: SubscribeErrorKind;

  constructor(kind: SubscribeErrorKind) {
    super(kind);
    this.name = "SubscribeError";
    this.kind = kind;
  }
}

export function toPayload(value: ValidSubscription): SubscribePayload {
  return {
    name: value.name,
    email: value.email,
    interests: value.interests,
    zone: value.zone,
    turnstileToken: value.turnstileToken,
    website_url: "",
    source: SOURCE,
  };
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function postSubscription(payload: SubscribePayload, webhookUrl: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
      referrerPolicy: "no-referrer",
      signal: timeoutSignal(20_000),
    });
  } catch {
    throw new SubscribeError("connection");
  }

  if (response.status === 409) {
    throw new SubscribeError("duplicate");
  }
  if (!response.ok) {
    throw new SubscribeError("server");
  }
}

function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    return AbortSignal.timeout(ms);
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}
