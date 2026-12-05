CREATE TYPE "public"."modality" AS ENUM('Full-time', 'Part-time', 'A convenir');--> statement-breakpoint
CREATE TYPE "public"."scrape_status" AS ENUM('success', 'failed');--> statement-breakpoint
CREATE TABLE "digest_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subscriber_id" uuid NOT NULL,
	"job_offer_id" uuid NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_hash" char(64) NOT NULL,
	"source" text NOT NULL,
	"title" text NOT NULL,
	"company" text,
	"raw_description" text NOT NULL,
	"summary" text,
	"categories" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"zone" text,
	"modality" "modality",
	"apply_url" text,
	"apply_email" text,
	"apply_whatsapp" text,
	"scraped_at" timestamp with time zone DEFAULT now() NOT NULL,
	"classified_at" timestamp with time zone,
	"classification_error" text,
	"sent_in_digest" boolean DEFAULT false NOT NULL,
	CONSTRAINT "job_offers_categories_known" CHECK ("job_offers"."categories" <@ ARRAY['OFICIOS','ESTUDIANTES','ADMINISTRATIVO']::text[])
);
--> statement-breakpoint
CREATE TABLE "scrape_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"status" "scrape_status" NOT NULL,
	"found_count" integer DEFAULT 0 NOT NULL,
	"inserted_count" integer DEFAULT 0 NOT NULL,
	"duplicate_count" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "subscribers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"interests" text[] NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"unsubscribe_token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscribers_interests_known" CHECK ("subscribers"."interests" <@ ARRAY['OFICIOS','ESTUDIANTES','ADMINISTRATIVO']::text[] AND cardinality("subscribers"."interests") > 0)
);
--> statement-breakpoint
ALTER TABLE "digest_deliveries" ADD CONSTRAINT "digest_deliveries_subscriber_id_subscribers_id_fk" FOREIGN KEY ("subscriber_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digest_deliveries" ADD CONSTRAINT "digest_deliveries_job_offer_id_job_offers_id_fk" FOREIGN KEY ("job_offer_id") REFERENCES "public"."job_offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "digest_deliveries_subscriber_job_idx" ON "digest_deliveries" USING btree ("subscriber_id","job_offer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "job_offers_external_hash_idx" ON "job_offers" USING btree ("external_hash");--> statement-breakpoint
CREATE INDEX "job_offers_scraped_at_idx" ON "job_offers" USING btree ("scraped_at");--> statement-breakpoint
CREATE INDEX "job_offers_classified_at_idx" ON "job_offers" USING btree ("classified_at");--> statement-breakpoint
CREATE INDEX "scrape_runs_source_started_idx" ON "scrape_runs" USING btree ("source","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "subscribers_email_idx" ON "subscribers" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "subscribers_unsubscribe_token_idx" ON "subscribers" USING btree ("unsubscribe_token");