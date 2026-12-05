import assert from "node:assert/strict";
import test from "node:test";
import { parseComputrabajoHtml } from "../src/scrapers/computrabajo.parser.js";
import { parseUnlpHtml } from "../src/scrapers/unlp.parser.js";

test("Computrabajo parser reads the local fixture contract and ignores unknown pages", () => {
  const html = `
    <article class="job-offer" data-url="https://ar.computrabajo.com/ofertas/ejemplo">
      <h2>Administrativo/a</h2>
      <span class="company">Estudio Norte</span>
      <p class="description">Part-time en La Plata. Enviar CV a rrhh@example.com</p>
    </article>
  `;
  const offers = parseComputrabajoHtml(html);
  assert.equal(offers.length, 1);
  assert.equal(offers[0]?.title, "Administrativo/a");
  assert.equal(offers[0]?.company, "Estudio Norte");
  assert.equal(offers[0]?.applyEmail, "rrhh@example.com");
  assert.equal(offers[0]?.applyUrl, "https://ar.computrabajo.com/ofertas/ejemplo");
  assert.deepEqual(parseComputrabajoHtml("<html></html>"), []);
});

test("UNLP parser reads list items and resolves relative links", () => {
  const html = `
    <ul>
      <li class="oferta">
        <a href="/pasantia/1">Pasantía administrativa</a>
        <p>Facultad de Ingeniería. Estudiantes avanzados. Contacto bolsa@example.com</p>
      </li>
    </ul>
  `;
  const offers = parseUnlpHtml(html, "https://www.unlp.edu.ar/bolsa");
  assert.equal(offers.length, 1);
  assert.equal(offers[0]?.title, "Pasantía administrativa");
  assert.equal(offers[0]?.applyUrl, "https://www.unlp.edu.ar/pasantia/1");
  assert.equal(offers[0]?.applyEmail, "bolsa@example.com");
  assert.deepEqual(parseUnlpHtml("<html></html>"), []);
});
