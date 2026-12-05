import { Resend } from "resend";
import { loadEnv } from "../../config/env.js";
import { logger, publicErrorMessage } from "../../config/logger.js";
import { listForDigest, recordDeliveries } from "../../db/repositories/jobs.repository.js";
import { listActiveSubscribers } from "../../db/repositories/subscribers.repository.js";
import { mailtoHref, safeHttpUrl, whatsappUrl } from "../sanitize.js";
import { deliverDigests, type EmailSender, type OutboundEmail, type PlannedDigest } from "./deliver.js";
import type { DigestEmailOffer } from "../../templates/daily-digest.js";

const SOURCE_LABELS: Record<string, string> = {
  eldia: "El Día",
  computrabajo: "Computrabajo",
  unlp: "UNLP",
};

export async function sendDigests(): Promise<{
  subscribers: number;
  sent: number;
  skipped: number;
  failed: number;
  offersSent: number;
}> {
  const env = loadEnv();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const subscribers = await listActiveSubscribers();
  const planned: PlannedDigest[] = [];
  let skipped = 0;

  for (const subscriber of subscribers) {
    const rows = await listForDigest(subscriber.id, subscriber.interests, since);
    if (rows.length === 0) {
      skipped += 1;
      continue;
    }
    const offers = rows.flatMap((row) => {
      const offer = toEmailOffer(row);
      return offer ? [offer] : [];
    });
    if (offers.length === 0) {
      skipped += 1;
      continue;
    }
    planned.push({
      subscriberId: subscriber.id,
      to: subscriber.email,
      name: subscriber.name,
      unsubscribeUrl: `${env.APP_BASE_URL}/api/unsubscribe?token=${subscriber.unsubscribeToken}`,
      offers,
    });
  }

  const result = await deliverDigests(planned, createResendSender(env.RESEND_API_KEY, env.EMAIL_FROM), recordDeliveries);
  return {
    subscribers: subscribers.length,
    sent: result.sent,
    skipped: skipped + result.skipped,
    failed: result.failed,
    offersSent: result.offersSent,
  };
}

function toEmailOffer(row: {
  id: string;
  title: string;
  summary: string | null;
  zone: string | null;
  modality: "Full-time" | "Part-time" | "A convenir" | null;
  categories: string[];
  source: string;
  applyUrl: string | null;
  applyEmail: string | null;
  applyWhatsapp: string | null;
}): DigestEmailOffer | null {
  if (!row.summary) {
    return null;
  }
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    zone: row.zone ?? "No especifica",
    modality: row.modality ?? "A convenir",
    categories: row.categories,
    sourceLabel: SOURCE_LABELS[row.source] ?? row.source,
    applyUrl: safeHttpUrl(row.applyUrl),
    mailto: mailtoHref(row.applyEmail),
    whatsappUrl: whatsappUrl(row.applyWhatsapp),
  };
}

export function createResendSender(apiKey: string, from: string): EmailSender {
  const resend = new Resend(apiKey);
  return {
    async sendBatch(emails, idempotencyKey) {
      const response = await resend.batch.send(
        emails.map((email) => toResendPayload(from, email)),
        { idempotencyKey, batchValidation: "strict" },
      );
      if (response.error || !response.data) {
        logger.error({ err: response.error?.message ?? "batch failed" }, "digest batch failed");
        return { ok: false, error: response.error?.message ?? "Resend batch failed" };
      }
      return { ok: true };
    },
    async sendOne(email) {
      const response = await resend.emails.send(toResendPayload(from, email), {
        idempotencyKey: email.idempotencyKey,
      });
      if (response.error || !response.data) {
        logger.error({ err: publicErrorMessage(new Error(response.error?.message ?? "send failed")) }, "digest send failed");
        return { ok: false, error: response.error?.message ?? "Resend send failed" };
      }
      return { ok: true };
    },
  };
}

function toResendPayload(from: string, email: OutboundEmail) {
  return {
    from,
    to: email.to,
    subject: email.subject,
    react: email.react,
    text: email.text,
    headers: email.headers,
  };
}
