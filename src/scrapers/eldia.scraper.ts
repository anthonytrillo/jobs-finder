import { BaseScraper, type RawOffer } from "./base.scraper.js";
import { ELDIA_EMPLEOS_URL, parseEldiaHtml } from "./eldia.parser.js";
import { fetchText } from "./http.js";

export class EldiaScraper extends BaseScraper {
  readonly source = "eldia";
  readonly enabled = true;

  protected async fetchOffers(): Promise<RawOffer[]> {
    const html = await fetchText(ELDIA_EMPLEOS_URL);
    return parseEldiaHtml(html, ELDIA_EMPLEOS_URL);
  }
}
