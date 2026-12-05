import { logger, publicErrorMessage } from "../config/logger.js";
import { SOURCES, type SourceId } from "../domain/constants.js";
import { recordScrapeRun } from "../db/repositories/logs.repository.js";
import { insertOffers } from "../db/repositories/jobs.repository.js";
import type { BaseScraper } from "./base.scraper.js";
import { ComputrabajoScraper } from "./computrabajo.scraper.js";
import { EldiaScraper } from "./eldia.scraper.js";
import { UnlpScraper } from "./unlp.scraper.js";

export interface SourceRunResult {
  source: string;
  status: "success" | "failed" | "skipped";
  found: number;
  inserted: number;
  duplicates: number;
  error?: string;
}

const SCRAPERS: BaseScraper[] = [new EldiaScraper(), new ComputrabajoScraper(), new UnlpScraper()];

export function assertSources(sources: readonly string[] | undefined): SourceId[] | undefined {
  if (!sources) {
    return undefined;
  }
  const unknown = sources.filter((source) => !(SOURCES as readonly string[]).includes(source));
  if (unknown.length > 0) {
    throw new InvalidSourceError(unknown);
  }
  return sources as SourceId[];
}

export class InvalidSourceError extends Error {
  constructor(readonly sources: string[]) {
    super("Unknown source");
    this.name = "InvalidSourceError";
  }
}

export async function runScrapers(sources?: readonly string[]): Promise<SourceRunResult[]> {
  const selected = assertSources(sources);
  const scrapers = SCRAPERS.filter((scraper) => !selected || selected.includes(scraper.source as SourceId));
  const results: SourceRunResult[] = [];

  for (const scraper of scrapers) {
    results.push(await runOne(scraper));
  }
  return results;
}

async function runOne(scraper: BaseScraper): Promise<SourceRunResult> {
  if (!scraper.enabled) {
    return {
      source: scraper.source,
      status: "skipped",
      found: 0,
      inserted: 0,
      duplicates: 0,
      error: "disabled",
    };
  }

  const startedAt = new Date();
  try {
    const offers = await scraper.run();
    const persisted = await insertOffers(offers);
    await recordScrapeRun({
      source: scraper.source,
      status: "success",
      foundCount: persisted.found,
      insertedCount: persisted.inserted,
      duplicateCount: persisted.duplicates,
      startedAt,
      finishedAt: new Date(),
    });
    return {
      source: scraper.source,
      status: "success",
      found: persisted.found,
      inserted: persisted.inserted,
      duplicates: persisted.duplicates,
    };
  } catch (error) {
    const message = publicErrorMessage(error);
    logger.error({ source: scraper.source, err: message }, "scraper failed");
    await recordScrapeRun({
      source: scraper.source,
      status: "failed",
      foundCount: 0,
      insertedCount: 0,
      duplicateCount: 0,
      errorMessage: message,
      startedAt,
      finishedAt: new Date(),
    }).catch((logError: unknown) => {
      logger.error({ source: scraper.source, err: publicErrorMessage(logError) }, "failed to persist scrape run");
    });
    return {
      source: scraper.source,
      status: "failed",
      found: 0,
      inserted: 0,
      duplicates: 0,
      error: message,
    };
  }
}
