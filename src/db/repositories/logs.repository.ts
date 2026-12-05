import { db } from "../client.js";
import { scrapeRuns } from "../schema.js";

export async function recordScrapeRun(input: {
  source: string;
  status: "success" | "failed";
  foundCount: number;
  insertedCount: number;
  duplicateCount: number;
  errorMessage?: string;
  startedAt: Date;
  finishedAt: Date;
}): Promise<void> {
  await db.insert(scrapeRuns).values({
    source: input.source,
    status: input.status,
    foundCount: input.foundCount,
    insertedCount: input.insertedCount,
    duplicateCount: input.duplicateCount,
    errorMessage: input.errorMessage ?? null,
    startedAt: input.startedAt,
    finishedAt: input.finishedAt,
  });
}
