export const JOB_CATEGORIES = ["OFICIOS", "ESTUDIANTES", "ADMINISTRATIVO"] as const;
export type JobCategory = (typeof JOB_CATEGORIES)[number];

export const MODALITIES = ["Full-time", "Part-time", "A convenir"] as const;
export type Modality = (typeof MODALITIES)[number];

export const ZONES = [
  "Casco Urbano",
  "City Bell",
  "Los Hornos",
  "Gonnet",
  "Berisso",
  "Ensenada",
  "Tolosa",
  "Ringuelet",
  "Villa Elisa",
  "Alrededores",
  "No especifica",
] as const;
export type Zone = (typeof ZONES)[number];

export const SOURCES = ["eldia", "computrabajo", "unlp"] as const;
export type SourceId = (typeof SOURCES)[number];

export function isJobCategory(value: string): value is JobCategory {
  return (JOB_CATEGORIES as readonly string[]).includes(value);
}

export function isModality(value: string): value is Modality {
  return (MODALITIES as readonly string[]).includes(value);
}

export function isZone(value: string): value is Zone {
  return (ZONES as readonly string[]).includes(value);
}
