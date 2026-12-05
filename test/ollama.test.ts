import assert from "node:assert/strict";
import test from "node:test";
import { extractJson, normalizeOllamaPayload } from "../src/services/classifier/ollama.client.js";

test("extracts a JSON object from a fenced model reply", () => {
  const raw = '```json\n{"summary":"Buscan cocinero.","categories":["OFICIOS"]}\n```';
  const parsed = JSON.parse(extractJson(raw)) as { summary: string };
  assert.equal(parsed.summary, "Buscan cocinero.");
});

test("turns empty contact fields into null and a single category into an array", () => {
  const normalized = normalizeOllamaPayload({
    summary: "Aviso",
    categories: "ADMINISTRATIVO",
    company: "",
    applyEmail: "",
    applyWhatsapp: "",
  }) as {
    categories: string[];
    company: string | null;
    applyEmail: string | null;
  };
  assert.deepEqual(normalized.categories, ["ADMINISTRATIVO"]);
  assert.equal(normalized.company, null);
  assert.equal(normalized.applyEmail, null);
});
