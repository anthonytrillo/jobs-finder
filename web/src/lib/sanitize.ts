const CONTROL_CHARS = /[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g;
const SCRIPT_BLOCKS = /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi;
const TAGS = /<[^>]*>/g;
const NAME_CHARS = /[^\p{L}\p{M}\s'.-]/gu;

export function sanitizeName(value: string): string {
  return value
    .replace(SCRIPT_BLOCKS, "")
    .replace(TAGS, "")
    .replace(CONTROL_CHARS, "")
    .replace(/[<>\\`{}]/g, "")
    .replace(NAME_CHARS, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function sanitizeEmail(value: string): string {
  return value.replace(CONTROL_CHARS, "").trim().toLowerCase().replace(/\s+/g, "").slice(0, 200);
}
