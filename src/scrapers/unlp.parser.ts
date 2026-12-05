import * as cheerio from "cheerio";
import { extractEmail, extractWhatsapp, safeHttpUrl, toPlainText } from "../services/sanitize.js";
import type { RawOffer } from "./base.scraper.js";

export const UNLP_BOLSA_URL = "https://www.unlp.edu.ar/";

export function parseUnlpHtml(html: string, pageUrl: string = UNLP_BOLSA_URL): RawOffer[] {
  const $ = cheerio.load(html);
  const offers: RawOffer[] = [];
  $("li.oferta").each((_, element) => {
    const node = $(element);
    const link = node.find("a").first();
    const title = toPlainText(link.text()).slice(0, 140);
    const description = toPlainText(node.find("p").text() || node.text());
    if (!title || description.length < 12) {
      return;
    }
    const href = link.attr("href");
    let applyUrl: string | null = null;
    if (href) {
      try {
        applyUrl = safeHttpUrl(new URL(href, pageUrl).toString());
      } catch {
        applyUrl = null;
      }
    }
    offers.push({
      source: "unlp",
      title,
      company: "UNLP",
      rawDescription: description.slice(0, 8000),
      applyUrl,
      applyEmail: extractEmail(description),
      applyWhatsapp: extractWhatsapp(description),
    });
  });
  return offers;
}
