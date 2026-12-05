import { BaseScraper, type RawOffer } from "./base.scraper.js";
import { fetchText } from "./http.js";
import { UNLP_BOLSA_URL, parseUnlpHtml } from "./unlp.parser.js";

export class UnlpScraper extends BaseScraper {
  readonly source = "unlp";
  readonly enabled = false;

  protected async fetchOffers(): Promise<RawOffer[]> {
    const html = await fetchText(UNLP_BOLSA_URL);
    return parseUnlpHtml(html, UNLP_BOLSA_URL);
  }
}
