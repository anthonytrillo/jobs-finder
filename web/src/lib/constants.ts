/** Valores exactos del check de Postgres en `subscribers.interests`. */
export const INTERESTS = [
  {
    id: "OFICIOS",
    title: "Oficios y Servicios",
    detail: "Electricidad, mecánica, construcción, gastronomía, choferes",
  },
  {
    id: "ESTUDIANTES",
    title: "Estudiantes / Part-time",
    detail: "Pasantías, atención al cliente, horarios flexibles",
  },
  {
    id: "ADMINISTRATIVO",
    title: "Administrativo y Comercio",
    detail: "Recepción, contable, ventas, secretariado",
  },
] as const;

export type InterestId = (typeof INTERESTS)[number]["id"];

export const ZONES = [
  { id: "all", label: "Todo La Plata y alrededores" },
  { id: "casco", label: "Casco Urbano" },
  { id: "norte", label: "Zona Norte (City Bell / Gonnet / Villa Elisa)" },
  { id: "oeste", label: "Zona Oeste (Los Hornos / San Carlos / Melchor Romero)" },
  { id: "berisso-ensenada", label: "Berisso / Ensenada" },
] as const;

export type ZoneId = (typeof ZONES)[number]["id"];

export const SOURCE = "laplatajobs-web" as const;
