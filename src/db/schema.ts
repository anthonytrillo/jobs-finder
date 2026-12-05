import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const modalityEnum = pgEnum("modality", ["Full-time", "Part-time", "A convenir"]);
export const scrapeStatusEnum = pgEnum("scrape_status", ["success", "failed"]);

export const jobOffers = pgTable(
  "job_offers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    externalHash: char("external_hash", { length: 64 }).notNull(),
    source: text("source").notNull(),
    title: text("title").notNull(),
    company: text("company"),
    rawDescription: text("raw_description").notNull(),
    summary: text("summary"),
    categories: text("categories").array().notNull().default(sql`ARRAY[]::text[]`),
    zone: text("zone"),
    modality: modalityEnum("modality"),
    applyUrl: text("apply_url"),
    applyEmail: text("apply_email"),
    applyWhatsapp: text("apply_whatsapp"),
    scrapedAt: timestamp("scraped_at", { withTimezone: true }).notNull().defaultNow(),
    classifiedAt: timestamp("classified_at", { withTimezone: true }),
    classificationError: text("classification_error"),
    sentInDigest: boolean("sent_in_digest").notNull().default(false),
  },
  (table) => [
    uniqueIndex("job_offers_external_hash_idx").on(table.externalHash),
    index("job_offers_scraped_at_idx").on(table.scrapedAt),
    index("job_offers_classified_at_idx").on(table.classifiedAt),
    check(
      "job_offers_categories_known",
      sql`${table.categories} <@ ARRAY['OFICIOS','ESTUDIANTES','ADMINISTRATIVO']::text[]`,
    ),
  ],
);

export const subscribers = pgTable(
  "subscribers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    interests: text("interests").array().notNull(),
    isActive: boolean("is_active").notNull().default(true),
    unsubscribeToken: uuid("unsubscribe_token").notNull().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("subscribers_email_idx").on(table.email),
    uniqueIndex("subscribers_unsubscribe_token_idx").on(table.unsubscribeToken),
    check(
      "subscribers_interests_known",
      sql`${table.interests} <@ ARRAY['OFICIOS','ESTUDIANTES','ADMINISTRATIVO']::text[] AND cardinality(${table.interests}) > 0`,
    ),
  ],
);

export const digestDeliveries = pgTable(
  "digest_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    subscriberId: uuid("subscriber_id")
      .notNull()
      .references(() => subscribers.id, { onDelete: "cascade" }),
    jobOfferId: uuid("job_offer_id")
      .notNull()
      .references(() => jobOffers.id, { onDelete: "cascade" }),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("digest_deliveries_subscriber_job_idx").on(table.subscriberId, table.jobOfferId),
  ],
);

export const scrapeRuns = pgTable(
  "scrape_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    source: text("source").notNull(),
    status: scrapeStatusEnum("status").notNull(),
    foundCount: integer("found_count").notNull().default(0),
    insertedCount: integer("inserted_count").notNull().default(0),
    duplicateCount: integer("duplicate_count").notNull().default(0),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [index("scrape_runs_source_started_idx").on(table.source, table.startedAt)],
);
