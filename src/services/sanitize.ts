import sanitizeHtml from "sanitize-html";

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_CANDIDATE =
  /(?:\+\s*54[\s.-]*9[\s.-]*)?(?:\(?\s*(?:221|11)\s*\)?[\s.-]*)(?:15[\s.-]*)?\d{3,4}[\s.-]?\d{3,4}/gi;

export function toPlainText(value: string): string {
  const stripped = sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {},
  });
  return stripped
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function extractEmail(text: string): string | null {
  const match = EMAIL_PATTERN.exec(text);
  EMAIL_PATTERN.lastIndex = 0;
  if (!match?.[0]) {
    return null;
  }
  const email = match[0].toLowerCase();
  if (email.includes("..") || email.startsWith(".") || email.includes(".@")) {
    return null;
  }
  return email;
}

export function normalizeArMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (!digits) {
    return null;
  }
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (digits.startsWith("549")) {
    return validInternational(digits);
  }
  if (digits.startsWith("54")) {
    return validInternational(`549${digits.slice(2)}`);
  }

  if (digits.startsWith("22115") && digits.length === 12) {
    digits = `221${digits.slice(5)}`;
  } else if (digits.startsWith("1115") && digits.length === 12) {
    digits = `11${digits.slice(4)}`;
  }

  if (digits.length === 10 && (digits.startsWith("221") || digits.startsWith("11"))) {
    return validInternational(`549${digits}`);
  }
  return null;
}

export function extractWhatsapp(text: string): string | null {
  const matches = text.match(PHONE_CANDIDATE) ?? [];
  for (const candidate of matches) {
    const normalized = normalizeArMobile(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return null;
}

export function whatsappUrl(digits: string | null): string | null {
  if (!digits || !/^549\d{10}$/.test(digits)) {
    return null;
  }
  return `https://wa.me/${digits}`;
}

export function mailtoHref(email: string | null): string | null {
  if (!email || /[\r\n]/.test(email)) {
    return null;
  }
  if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)) {
    return null;
  }
  return `mailto:${email}`;
}

function validInternational(digits: string): string | null {
  if (!/^549(?:221\d{7}|11\d{8})$/.test(digits)) {
    return null;
  }
  return digits;
}
