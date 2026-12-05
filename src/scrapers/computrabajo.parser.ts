import * as cheerio from "cheerio";
import { extractEmail, extractWhatsapp, safeHttpUrl, toPlainText } from "../services/sanitize.js";
import type { RawOffer } from "./base.scraper.js";

export const COMPUTRABAJO_SEARCH_URL = "https://ar.computrabajo.com/trabajo-en-la-plata";

export function parseComputrabajoHtml(html: string, pageUrl: string = COMPUTRABAJO_SEARCH_URL): RawOffer[] {
  const $ = cheerio.load(html);
  const offers: RawOffer[] = [];
  $("article.job-offer").each((_, element) => {
    const node = $(element);
    const title = toPlainText(node.find("h2").first().text()).slice(0, 140);
    const description = toPlainText(node.find("p.description").text() || node.text());
    if (!title || description.length < 12) {
      return;
    }
    const href = node.attr("data-url") ?? node.find("a").first().attr("href");
    offers.push({
      source: "computrabajo",
      title,
      company: toPlainText(node.find(".company").text()).slice(0, 160) || null,
      rawDescription: description.slice(0, 8000),
      applyUrl: resolveHttpUrl(pageUrl, href),
      applyEmail: extractEmail(description),
      applyWhatsapp: extractWhatsapp(description),
    });
  });
  return offers;
}

function resolveHttpUrl(pageUrl: string, href: string | undefined): string | null {
  if (!href) {
    return safeHttpUrl(pageUrl);
  }
  try {
    return safeHttpUrl(new URL(href, pageUrl).toString());
  } catch {
    return safeHttpUrl(pageUrl);
  }
}
