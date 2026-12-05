import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseEldiaHtml } from "../src/scrapers/eldia.parser.js";

const fixture = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures", "eldia.html"),
  "utf8",
);

test("El Día parser keeps job ads and drops service listings", () => {
  const offers = parseEldiaHtml(fixture, "https://clasificados.eldia.com/empleos-la-plata");
  assert.equal(offers.length, 5);
  assert.equal(offers.some((offer) => offer.rawDescription.includes("Abogada")), false);
  assert.equal(offers.some((offer) => offer.rawDescription.includes("alert")), false);
  assert.equal(offers.filter((offer) => offer.applyEmail === "cocina.ejemplo@example.com").length, 1);

  const cook = offers.find((offer) => offer.applyEmail === "cocina.ejemplo@example.com");
  assert.equal(cook?.applyWhatsapp, null);
  assert.equal(cook?.applyUrl, "https://clasificados.eldia.com/empleos-la-plata");

  const bachero = offers.find((offer) => offer.rawDescription.includes("Bachero"));
  assert.equal(bachero?.applyWhatsapp, "5492215550199");

  const cadete = offers.find((offer) => offer.title.includes("Cadete"));
  assert.equal(cadete?.applyWhatsapp, "5491155551234");

  const driver = offers.find((offer) => offer.rawDescription.includes("Chofer"));
  assert.equal(driver?.title.startsWith("Chofer"), true);
  assert.equal(driver?.applyWhatsapp, "5492215550188");
});

test("El Día parser returns nothing for unrelated markup", () => {
  assert.deepEqual(parseEldiaHtml("<html><body><p>sin categorias</p></body></html>"), []);
});
