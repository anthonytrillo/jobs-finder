import { classifyNewOffers } from "../classifier/classifier.service.js";
import { sendDigests } from "../mailer/mailer.service.js";
import { runScrapers, type SourceRunResult } from "../../scrapers/registry.js";

export async function runPipeline(options?: {
  sources?: string[];
  classifyLimit?: number;
}): Promise<{
  scrape: SourceRunResult[];
  classify: { processed: number; classified: number; failed: number };
  digests: { subscribers: number; sent: number; skipped: number; failed: number; offersSent: number };
}> {
  const scrape = await runScrapers(options?.sources);
  const classify = await classifyNewOffers(options?.classifyLimit ?? 50);
  const digests = await sendDigests();
  return { scrape, classify, digests };
}
