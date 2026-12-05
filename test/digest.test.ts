import assert from "node:assert/strict";
import test from "node:test";
import { mergeClassification } from "../src/services/classifier/merge.js";
import { deliverDigests, type EmailSender } from "../src/services/mailer/deliver.js";

test("regex contact wins when the model proposes a different one", () => {
  const merged = mergeClassification(
    "Cocinero para City Bell. Enviar CV a cocina.ejemplo@example.com. Whatsapp 221-555-0199",
    { company: null, applyEmail: null, applyWhatsapp: null },
    {
      summary: "Buscan cocinero/a de mañana en City Bell. Escribir a otro@example.com",
      categories: ["OFICIOS"],
      zone: "City Bell",
      modality: "Part-time",
      company: "Belgian",
      applyEmail: "otro@example.com",
      applyWhatsapp: "221-555-0000",
    },
  );
  assert.equal(merged.applyEmail, "cocina.ejemplo@example.com");
  assert.equal(merged.applyWhatsapp, "5492215550199");
  assert.equal(merged.summary.includes("@"), false);
  assert.equal(merged.summary.includes("555"), false);
  assert.equal(merged.company, "Belgian");
});

test("a subscriber with zero matching offers does not trigger a send", async () => {
  let calls = 0;
  const sender: EmailSender = {
    async sendBatch() {
      calls += 1;
      return { ok: true };
    },
    async sendOne() {
      calls += 1;
      return { ok: true };
    },
  };
  const recorded: string[] = [];
  const result = await deliverDigests(
    [
      {
        subscriberId: "00000000-0000-0000-0000-000000000001",
        to: "ana@example.com",
        name: "Ana",
        unsubscribeUrl: "http://127.0.0.1:3000/api/unsubscribe?token=00000000-0000-0000-0000-000000000099",
        offers: [],
      },
      {
        subscriberId: "00000000-0000-0000-0000-000000000002",
        to: "bruno@example.com",
        name: "Bruno",
        unsubscribeUrl: "http://127.0.0.1:3000/api/unsubscribe?token=00000000-0000-0000-0000-000000000098",
        offers: [
          {
            id: "job-1",
            title: "Cocinero/a",
            summary: "Buscan cocinero/a de mañana en City Bell.",
            zone: "City Bell",
            modality: "Part-time",
            categories: ["OFICIOS"],
            sourceLabel: "El Día",
            applyUrl: "https://clasificados.eldia.com/empleos-la-plata",
            mailto: "mailto:cocina.ejemplo@example.com",
            whatsappUrl: null,
          },
        ],
      },
    ],
    sender,
    async (subscriberId) => {
      recorded.push(subscriberId);
    },
  );

  assert.equal(calls, 1);
  assert.equal(result.skipped, 1);
  assert.equal(result.sent, 1);
  assert.equal(result.offersSent, 1);
  assert.deepEqual(recorded, ["00000000-0000-0000-0000-000000000002"]);
});
