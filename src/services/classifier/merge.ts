import { isJobCategory, isModality, isZone, type JobCategory, type Modality, type Zone } from "../../domain/constants.js";
import { extractEmail, extractWhatsapp, toPlainText } from "../sanitize.js";
import type { Classification } from "./schema.js";

export function mergeClassification(
  rawText: string,
  existing: { company: string | null; applyEmail: string | null; applyWhatsapp: string | null },
  proposed: Classification,
): {
  summary: string;
  categories: JobCategory[];
  zone: Zone;
  modality: Modality;
  company: string | null;
  applyEmail: string | null;
  applyWhatsapp: string | null;
} {
  const regexEmail = extractEmail(rawText);
  const regexWhatsapp = extractWhatsapp(rawText);
  const categories = [...new Set(proposed.categories.filter(isJobCategory))];
  if (categories.length === 0 || !isZone(proposed.zone) || !isModality(proposed.modality)) {
    throw new Error("Classification is missing a required field");
  }
  const companySource = existing.company?.trim() || proposed.company?.trim() || "";
  const company = toPlainText(companySource).slice(0, 160) || null;
  return {
    summary: cleanSummary(proposed.summary),
    categories,
    zone: proposed.zone,
    modality: proposed.modality,
    company,
    applyEmail: regexEmail ?? existing.applyEmail ?? validEmail(proposed.applyEmail),
    applyWhatsapp: regexWhatsapp ?? existing.applyWhatsapp ?? extractWhatsapp(proposed.applyWhatsapp ?? ""),
  };
}

function cleanSummary(value: string): string {
  const summary = toPlainText(value)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "")
    .replace(/\+?\d[\d\s().-]{6,}\d/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  if (!summary) {
    throw new Error("Classification summary is empty");
  }
  return summary;
}

function validEmail(value: string | null): string | null {
  if (!value) {
    return null;
  }
  return extractEmail(value);
}
