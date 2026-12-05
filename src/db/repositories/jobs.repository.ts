import { and, arrayOverlaps, asc, eq, gte, inArray, isNotNull, isNull, notExists, sql } from "drizzle-orm";
import type { JobCategory, Modality, Zone } from "../../domain/constants.js";
import type { RawOffer } from "../../scrapers/base.scraper.js";
import { externalHash } from "../../services/deduplicator/hash.js";
import { extractEmail, extractWhatsapp, normalizeArMobile, safeHttpUrl, toPlainText } from "../../services/sanitize.js";
import { db } from "../client.js";
import { digestDeliveries, jobOffers } from "../schema.js";

export interface PersistedOfferCounts {
  found: number;
  inserted: number;
  duplicates: number;
}

export async function insertOffers(offers: RawOffer[]): Promise<PersistedOfferCounts> {
  let inserted = 0;
  let duplicates = 0;
  let found = 0;

  for (const offer of offers) {
    const description = toPlainText(offer.rawDescription).slice(0, 8000);
    const title = toPlainText(offer.title).slice(0, 180);
    if (!description || !title) {
      continue;
    }
    const email = extractEmail(offer.applyEmail ?? "") ?? extractEmail(description);
    const whatsapp = normalizeArMobile(offer.applyWhatsapp ?? "") ?? extractWhatsapp(description);
    const company = offer.company ? toPlainText(offer.company).slice(0, 160) || null : null;
    found += 1;
    const hash = externalHash({ title, company, email, whatsapp, description });
    const rows = await db
      .insert(jobOffers)
      .values({
        externalHash: hash,
        source: offer.source,
        title,
        company,
        rawDescription: description,
        applyUrl: safeHttpUrl(offer.applyUrl),
        applyEmail: email,
        applyWhatsapp: whatsapp,
      })
      .onConflictDoNothing({ target: jobOffers.externalHash })
      .returning({ id: jobOffers.id });
    if (rows.length > 0) {
      inserted += 1;
    } else {
      duplicates += 1;
    }
  }

  return { found, inserted, duplicates };
}

export async function listUnclassified(limit: number) {
  return db
    .select()
    .from(jobOffers)
    .where(isNull(jobOffers.classifiedAt))
    .orderBy(sql`${jobOffers.classificationError} asc nulls first`, asc(jobOffers.scrapedAt))
    .limit(limit);
}

export async function saveClassification(
  id: string,
  input: {
    summary: string;
    categories: JobCategory[];
    zone: Zone;
    modality: Modality;
    company: string | null;
    applyEmail: string | null;
    applyWhatsapp: string | null;
  },
): Promise<void> {
  await db
    .update(jobOffers)
    .set({
      summary: input.summary,
      categories: input.categories,
      zone: input.zone,
      modality: input.modality,
      company: input.company,
      applyEmail: input.applyEmail,
      applyWhatsapp: input.applyWhatsapp,
      classifiedAt: new Date(),
      classificationError: null,
    })
    .where(eq(jobOffers.id, id));
}

export async function markClassificationFailed(id: string, message: string): Promise<void> {
  await db
    .update(jobOffers)
    .set({ classificationError: message.slice(0, 500) })
    .where(eq(jobOffers.id, id));
}

export async function listForDigest(subscriberId: string, interests: string[], since: Date) {
  if (interests.length === 0) {
    return [];
  }
  return db
    .select()
    .from(jobOffers)
    .where(
      and(
        gte(jobOffers.scrapedAt, since),
        isNotNull(jobOffers.classifiedAt),
        arrayOverlaps(jobOffers.categories, interests),
        notExists(
          db
            .select({ id: digestDeliveries.id })
            .from(digestDeliveries)
            .where(
              and(
                eq(digestDeliveries.jobOfferId, jobOffers.id),
                eq(digestDeliveries.subscriberId, subscriberId),
              ),
            ),
        ),
      ),
    );
}

export async function recordDeliveries(subscriberId: string, jobIds: string[]): Promise<void> {
  if (jobIds.length === 0) {
    return;
  }
  await db.transaction(async (tx) => {
    await tx
      .insert(digestDeliveries)
      .values(jobIds.map((jobOfferId) => ({ subscriberId, jobOfferId })))
      .onConflictDoNothing();
    await tx.update(jobOffers).set({ sentInDigest: true }).where(inArray(jobOffers.id, jobIds));
  });
}
