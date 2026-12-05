import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { whatsappShareUrl } from "./share.ts";
import { sanitizeEmail, sanitizeName } from "./sanitize.ts";
import { toPayload } from "./submit.ts";
import { emailSuggestion, firstFieldMessage, isValidEmail, validateSubscription } from "./validation.ts";

const ready = {
  turnstileToken: "token-de-prueba",
  turnstileConfigured: true,
};

describe("sanitize", () => {
  it("limpia el nombre y conserva acentos y apóstrofes", () => {
    assert.equal(sanitizeName("  María  José  "), "María José");
    assert.equal(sanitizeName("O'Connor"), "O'Connor");
    assert.equal(sanitizeName("<b>Ana</b>"), "Ana");
    assert.equal(sanitizeName("Ana<script>alert(1)</script>"), "Ana");
    assert.equal(sanitizeName("<>"), "");
  });

  it("normaliza el correo", () => {
    assert.equal(sanitizeEmail("  Ana@Gmail.com "), "ana@gmail.com");
    assert.equal(sanitizeEmail("ana @ gmail.com"), "ana@gmail.com");
  });
});

describe("email", () => {
  it("acepta un correo común y rechaza basura", () => {
    assert.equal(isValidEmail("ana@gmail.com"), true);
    assert.equal(isValidEmail("a@b.co"), true);
    assert.equal(isValidEmail("ana@gmail"), false);
    assert.equal(isValidEmail("ana@gmail..com"), false);
    assert.equal(isValidEmail("ana.@gmail.com"), false);
    assert.equal(isValidEmail("a..b@gmail.com"), false);
  });

  it("sugiere dominios con typos frecuentes", () => {
    assert.equal(emailSuggestion("Ana@gmial.com"), "ana@gmail.com");
    assert.equal(emailSuggestion("ana@hotmal.com"), "ana@hotmail.com");
    assert.equal(emailSuggestion("ana@gmail.con"), "ana@gmail.com");
    assert.equal(emailSuggestion("ana@gmial.con"), "ana@gmail.com");
    assert.equal(emailSuggestion("ana@gmail.com"), null);
  });
});

describe("validateSubscription", () => {
  it("arma un alta válida con los intereses en orden estable", () => {
    const result = validateSubscription({
      name: " Ana Pérez ",
      email: "Ana@Gmail.com",
      interests: ["ADMINISTRATIVO", "OFICIOS", "desconocido"],
      zone: "norte",
      ...ready,
    });
    assert.equal(result.ok, true);
    if (!result.ok) {
      return;
    }
    assert.deepEqual(result.value.interests, ["OFICIOS", "ADMINISTRATIVO"]);
    assert.equal(result.value.zone, "norte");
    assert.equal(toPayload(result.value).website_url, "");
    assert.equal(toPayload(result.value).source, "laplatajobs-web");
  });

  it("pide nombre, un interés y marca el typo del correo", () => {
    const result = validateSubscription({
      name: "A",
      email: "ana@hotmal.com",
      interests: [],
      zone: "all",
      ...ready,
    });
    assert.equal(result.ok, false);
    if (result.ok) {
      return;
    }
    assert.match(result.errors.name ?? "", /2 letras/);
    assert.equal(firstFieldMessage(result.errors), result.errors.name);
    assert.equal(result.errors.email, "¿Quisiste decir @hotmail.com?");
    assert.match(result.errors.interests ?? "", /al menos un tipo/);
    assert.equal(result.suggestion, "ana@hotmail.com");
  });

  it("no deja pasar sin token de Turnstile", () => {
    const result = validateSubscription({
      name: "Ana Pérez",
      email: "ana@gmail.com",
      interests: ["ESTUDIANTES"],
      zone: "all",
      turnstileToken: "   ",
      turnstileConfigured: true,
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.errors.turnstile ?? "", /anti-spam/);
    }
  });
});

describe("whatsappShareUrl", () => {
  it("arma el link sin el hash de la página", () => {
    const url = whatsappShareUrl("https://ejemplo.github.io/jobs-finder/#listo");
    assert.equal(
      url,
      `https://wa.me/?text=${encodeURIComponent(
        "Ofertas de trabajo en La Plata, directo a tu mail y gratis: https://ejemplo.github.io/jobs-finder/",
      )}`,
    );
  });
});
