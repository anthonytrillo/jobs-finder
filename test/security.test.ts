import assert from "node:assert/strict";
import test from "node:test";
import { apiKeysMatch } from "../src/config/api-key.js";
import { redactSensitiveUrl } from "../src/config/redact.js";
import { externalHash } from "../src/services/deduplicator/hash.js";
import { extractEmail, extractWhatsapp, normalizeArMobile, safeHttpUrl } from "../src/services/sanitize.js";

test("api key comparison accepts the same secret and rejects others without throwing", () => {
  const expected = "a".repeat(32);
  assert.equal(apiKeysMatch(expected, expected), true);
  assert.equal(apiKeysMatch("b".repeat(32), expected), false);
  assert.equal(apiKeysMatch("short", expected), false);
  assert.equal(apiKeysMatch("", expected), false);
});

test("external hash ignores case and punctuation, and separates ads without contact", () => {
  const first = externalHash({
    title: "Cocinero/a  para City Bell",
    email: "Cocina.Ejemplo@example.com",
  });
  const second = externalHash({
    title: "cocinero a para city bell",
    email: "cocina.ejemplo@example.com",
  });
  assert.equal(first, second);
  const otherPhone = externalHash({
    title: "Cocinero/a para City Bell",
    whatsapp: "5492215550199",
  });
  assert.notEqual(first, otherPhone);
  const noContactA = externalHash({ title: "Cadete", description: "Con moto en Gonnet por la mañana" });
  const noContactB = externalHash({ title: "Cadete", description: "Para reparto nocturno en Tolosa" });
  assert.notEqual(noContactA, noContactB);
});

test("contact extraction keeps La Plata and Buenos Aires mobiles and rejects other schemes", () => {
  assert.equal(normalizeArMobile("+54 9 221 555 0199"), "5492215550199");
  assert.equal(extractWhatsapp("Presentarse en calle 48 Nº 612"), null);
  assert.equal(extractEmail("Escribir a RRHH.Ejemplo@example.com por favor"), "rrhh.ejemplo@example.com");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("https://clasificados.eldia.com/empleos-la-plata"), "https://clasificados.eldia.com/empleos-la-plata");
});

test("log serializer redacts unsubscribe tokens", () => {
  assert.equal(
    redactSensitiveUrl("/api/unsubscribe?token=11111111-1111-1111-1111-111111111111&next=1"),
    "/api/unsubscribe?token=[Redacted]&next=1",
  );
});
