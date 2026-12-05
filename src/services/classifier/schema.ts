import { z } from "zod";
import { JOB_CATEGORIES, MODALITIES, ZONES } from "../../domain/constants.js";

export const classificationSchema = z.object({
  summary: z.string().min(1).max(240),
  categories: z.array(z.enum(JOB_CATEGORIES)).min(1).max(3),
  zone: z.enum(ZONES),
  modality: z.enum(MODALITIES),
  company: z.string().nullable(),
  applyEmail: z.string().nullable(),
  applyWhatsapp: z.string().nullable(),
});

export type Classification = z.infer<typeof classificationSchema>;

export const classificationJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string" },
    categories: {
      type: "array",
      minItems: 1,
      maxItems: 3,
      items: { type: "string", enum: [...JOB_CATEGORIES] },
    },
    zone: { type: "string", enum: [...ZONES] },
    modality: { type: "string", enum: [...MODALITIES] },
    company: { type: ["string", "null"] },
    applyEmail: { type: ["string", "null"] },
    applyWhatsapp: { type: ["string", "null"] },
  },
  required: ["summary", "categories", "zone", "modality", "company", "applyEmail", "applyWhatsapp"],
} as const;
