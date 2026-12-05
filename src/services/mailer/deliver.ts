import { createHash } from "node:crypto";
import { render } from "@react-email/render";
import type { ReactNode } from "react";
import { DailyDigestEmail, type DigestEmailOffer } from "../../templates/daily-digest.js";

export interface PlannedDigest {
  subscriberId: string;
  to: string;
  name: string;
  unsubscribeUrl: string;
  offers: DigestEmailOffer[];
}

export interface OutboundEmail {
  to: string;
  subject: string;
  react: ReactNode;
  text: string;
  headers: Record<string, string>;
  idempotencyKey: string;
}

export interface EmailSender {
  sendBatch(emails: OutboundEmail[], idempotencyKey: string): Promise<{ ok: true } | { ok: false; error: string }>;
  sendOne(email: OutboundEmail): Promise<{ ok: true } | { ok: false; error: string }>;
}

export interface DigestSendResult {
  sent: number;
  skipped: number;
  failed: number;
  offersSent: number;
}

const BATCH_SIZE = 50;

export async function deliverDigests(
  items: PlannedDigest[],
  sender: EmailSender,
  recordDelivery: (subscriberId: string, jobIds: string[]) => Promise<void>,
  now: Date = new Date(),
): Promise<DigestSendResult> {
  const ready: PlannedDigest[] = [];
  let skipped = 0;
  for (const item of items) {
    if (item.offers.length === 0) {
      skipped += 1;
      continue;
    }
    ready.push(item);
  }

  let sent = 0;
  let failed = 0;
  let offersSent = 0;
  const day = now.toISOString().slice(0, 10);

  for (let index = 0; index < ready.length; index += BATCH_SIZE) {
    const chunk = ready.slice(index, index + BATCH_SIZE);
    const messages = await Promise.all(chunk.map((item) => renderDigest(item, day)));
    const batchKey = batchIdempotencyKey(chunk, day);
    const batch = await sender.sendBatch(messages, batchKey);
    if (batch.ok) {
      for (const item of chunk) {
        await recordDelivery(item.subscriberId, item.offers.map((offer) => offer.id));
        sent += 1;
        offersSent += item.offers.length;
      }
      continue;
    }

    for (const item of chunk) {
      const message = await renderDigest(item, day);
      const single = await sender.sendOne(message);
      if (!single.ok) {
        failed += 1;
        continue;
      }
      await recordDelivery(item.subscriberId, item.offers.map((offer) => offer.id));
      sent += 1;
      offersSent += item.offers.length;
    }
  }

  return { sent, skipped, failed, offersSent };
}

async function renderDigest(item: PlannedDigest, day: string): Promise<OutboundEmail> {
  const props = {
    name: item.name,
    offers: item.offers,
    unsubscribeUrl: item.unsubscribeUrl,
  };
  const text = await render(DailyDigestEmail(props), { plainText: true });
  const count = item.offers.length;
  const noun = count === 1 ? "oferta nueva" : "ofertas nuevas";
  return {
    to: item.to,
    subject: `LaPlataJobs: ${count} ${noun}`,
    react: DailyDigestEmail(props),
    text,
    headers: {
      "List-Unsubscribe": `<${item.unsubscribeUrl}>`,
    },
    idempotencyKey: `digest-${item.subscriberId}-${day}`.slice(0, 256),
  };
}

function batchIdempotencyKey(items: PlannedDigest[], day: string): string {
  const fingerprint = items
    .map((item) => `${item.subscriberId}:${item.offers.map((offer) => offer.id).join(",")}`)
    .sort()
    .join("|");
  const hash = createHash("sha256").update(`${day}|${fingerprint}`).digest("hex");
  return `digest-batch-${hash}`.slice(0, 256);
}
