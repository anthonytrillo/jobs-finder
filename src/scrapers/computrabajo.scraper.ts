import { BaseScraper, type RawOffer } from "./base.scraper.js";
import { readPageHtml } from "./browser.js";
import { COMPUTRABAJO_SEARCH_URL, parseComputrabajoHtml } from "./computrabajo.parser.js";

export class ComputrabajoScraper extends BaseScraper {
  readonly source = "computrabajo";
  readonly enabled = false;

  protected async fetchOffers(): Promise<RawOffer[]> {
    const html = await readPageHtml(COMPUTRABAJO_SEARCH_URL);
    return parseComputrabajoHtml(html, COMPUTRABAJO_SEARCH_URL);
  }
}
