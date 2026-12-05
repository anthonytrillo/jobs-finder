import assert from "node:assert/strict";
import test from "node:test";
import {
  notifyNewSubscriber,
  signupNotice,
  type SignupNoticeMessage,
  type SignupNoticeSender,
} from "../src/services/mailer/signup-notice.js";

const subscriber = {
  id: "00000000-0000-0000-0000-000000000010",
  name: "Ana Pérez",
  email: "ana@example.com",
  interests: ["OFICIOS", "ESTUDIANTES"],
};

test("the signup notice names the person and the subscriber total", () => {
  const notice = signupNotice({
    name: subscriber.name,
    email: subscriber.email,
    interests: subscriber.interests,
    total: 4,
  });
  assert.equal(notice.subject, "Nueva suscripción en LaPlataJobs");
  assert.match(notice.text, /Ana Pérez \(ana@example.com\) se suscribió\./);
  assert.match(notice.text, /Perfiles: Oficios, Estudiantes\./);
  assert.match(notice.text, /Total de suscriptores: 4\./);
});

test("a failed signup notice does not throw", async () => {
  const sent: SignupNoticeMessage[] = [];
  const sender: SignupNoticeSender = {
    async send(message) {
      sent.push(message);
      return { ok: false, error: "mailbox unavailable" };
    },
  };
  await notifyNewSubscriber(subscriber, {
    total: 2,
    to: "operador@example.com",
    from: "LaPlataJobs <jobs@example.com>",
    sender,
  });
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.to, "operador@example.com");
  assert.equal(sent[0]?.idempotencyKey, `signup-${subscriber.id}`);
  assert.match(sent[0]?.text ?? "", /Total de suscriptores: 2\./);
});
