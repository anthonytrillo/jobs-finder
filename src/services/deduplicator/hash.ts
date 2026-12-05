import { createHash } from "node:crypto";

export function normalizeForHash(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function externalHash(input: {
  title: string;
  company?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  description?: string | null;
}): string {
  const contact = [input.company, input.email, input.whatsapp].find((value) => value && value.trim()) ?? "";
  const title = normalizeForHash(input.title);
  const identity = contact
    ? `${title}|${normalizeForHash(contact)}`
    : `${title}|${normalizeForHash(input.description ?? "").slice(0, 180)}`;
  return createHash("sha256").update(identity, "utf8").digest("hex");
}
