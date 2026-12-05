import { INTERESTS, ZONES, type InterestId, type ZoneId } from "./constants.ts";
import { sanitizeEmail, sanitizeName } from "./sanitize.ts";

const EMAIL_RE =
  /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmali.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.comm": "gmail.com",
  "gmail.com.ar": "gmail.com",
  "gmial.co": "gmail.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hormail.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.cm": "hotmail.com",
  "hotmail.com.ar": "hotmail.com",
  "hotmal.co": "hotmail.com",
  "outloo.com": "outlook.com",
  "outlok.com": "outlook.com",
  "outloook.com": "outlook.com",
  "outlook.co": "outlook.com",
  "outlook.con": "outlook.com",
  "outlook.cm": "outlook.com",
  "outlook.com.ar": "outlook.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahoo.co": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "icloud.co": "icloud.com",
  "icloud.con": "icloud.com",
  "iclou.com": "icloud.com",
  "icloud.cm": "icloud.com",
  "live.co": "live.com",
  "live.con": "live.com",
};

const ZONE_IDS = new Set<string>(ZONES.map((item) => item.id));

export type FieldErrors = {
  name?: string;
  email?: string;
  interests?: string;
  zone?: string;
  turnstile?: string;
};

export function firstFieldMessage(errors: FieldErrors): string | null {
  return errors.name ?? errors.email ?? errors.interests ?? errors.zone ?? errors.turnstile ?? null;
}

export type SubscriptionInput = {
  name: string;
  email: string;
  interests: readonly string[];
  zone: string;
  turnstileToken: string;
  turnstileConfigured: boolean;
};

export type ValidSubscription = {
  name: string;
  email: string;
  interests: InterestId[];
  zone: ZoneId;
  turnstileToken: string;
};

export type ValidationResult =
  | { ok: true; value: ValidSubscription; suggestion: null }
  | { ok: false; errors: FieldErrors; suggestion: string | null };

export function emailSuggestion(email: string): string | null {
  const normalized = sanitizeEmail(email);
  const at = normalized.indexOf("@");
  if (at <= 0 || at !== normalized.lastIndexOf("@")) {
    return null;
  }
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  const replacement = correctedDomain(domain);
  if (!local || !replacement) {
    return null;
  }
  return `${local}@${replacement}`;
}

export function isValidEmail(email: string): boolean {
  if (email.length < 5 || email.length > 200) {
    return false;
  }
  const at = email.indexOf("@");
  if (at <= 0 || at !== email.lastIndexOf("@")) {
    return false;
  }
  const local = email.slice(0, at);
  if (local.length > 64) {
    return false;
  }
  if (
    email.includes("..") ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    email.includes(".@") ||
    email.includes("@.")
  ) {
    return false;
  }
  return EMAIL_RE.test(email);
}

export function validateSubscription(input: SubscriptionInput): ValidationResult {
  const name = sanitizeName(input.name);
  const email = sanitizeEmail(input.email);
  const suggestion = emailSuggestion(email);
  const errors: FieldErrors = {};

  const letters = name.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 2) {
    errors.name = "Escribí tu nombre (al menos 2 letras).";
  }

  if (!email) {
    errors.email = "Necesitamos un correo para enviarte las ofertas.";
  } else if (suggestion) {
    const domain = suggestion.slice(suggestion.lastIndexOf("@"));
    errors.email = `¿Quisiste decir ${domain}?`;
  } else if (!isValidEmail(email)) {
    errors.email = "Ese correo no parece válido.";
  }

  const interests = INTERESTS.map((item) => item.id).filter((id) => input.interests.includes(id));
  if (interests.length === 0) {
    errors.interests = "Elegí al menos un tipo de búsqueda.";
  }

  if (!ZONE_IDS.has(input.zone)) {
    errors.zone = "Elegí una zona de la lista.";
  }

  const token = input.turnstileToken.trim();
  if (!input.turnstileConfigured) {
    errors.turnstile = "La verificación anti-spam no está disponible. Probá más tarde.";
  } else if (!token || token.length > 2048) {
    errors.turnstile = "Confirmá la verificación anti-spam para continuar.";
  }

  if (errors.name || errors.email || errors.interests || errors.zone || errors.turnstile) {
    return { ok: false, errors, suggestion };
  }

  return {
    ok: true,
    suggestion: null,
    value: {
      name,
      email,
      interests,
      zone: input.zone as ZoneId,
      turnstileToken: token,
    },
  };
}

function correctedDomain(domain: string): string | null {
  const direct = DOMAIN_TYPOS[domain] ?? null;
  const conFixed = direct ?? (domain.endsWith(".con") ? `${domain.slice(0, -4)}.com` : null);
  const mapped = conFixed ? (DOMAIN_TYPOS[conFixed] ?? conFixed) : null;
  if (!mapped || mapped === domain) {
    return null;
  }
  return mapped;
}
