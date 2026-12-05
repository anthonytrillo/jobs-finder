import * as cheerio from "cheerio";
import { externalHash } from "../services/deduplicator/hash.js";
import { extractEmail, extractWhatsapp, safeHttpUrl, toPlainText } from "../services/sanitize.js";
import type { RawOffer } from "./base.scraper.js";

export const ELDIA_EMPLEOS_URL = "https://clasificados.eldia.com/empleos-la-plata";

const INCLUDED_CATEGORY = [/GASTRONOMIC/i, /EMPLEOS\s+PEDIDOS/i];

export function parseEldiaHtml(html: string, pageUrl: string = ELDIA_EMPLEOS_URL): RawOffer[] {
  const $ = cheerio.load(html);
  const offers: RawOffer[] = [];
  const seen = new Set<string>();
  const applyUrl = safeHttpUrl(pageUrl);

  $("details.category").each((_, element) => {
    const category = fold($(element).find(".category-title").text());
    if (!INCLUDED_CATEGORY.some((pattern) => pattern.test(category))) {
      return;
    }

    let sibling = $(element).next();
    while (sibling.length > 0 && !sibling.is("details.category")) {
      const nodes = sibling.is("p.pago, .avisosconfoto")
        ? sibling
        : sibling.find("p.pago, .avisosconfoto");
      nodes.each((__, node) => {
        const offer = offerFromHtml($.html(node), applyUrl);
        if (!offer) {
          return;
        }
        const hash = externalHash({
          title: offer.title,
          company: offer.company,
          email: offer.applyEmail,
          whatsapp: offer.applyWhatsapp,
          description: offer.rawDescription,
        });
        if (seen.has(hash)) {
          return;
        }
        seen.add(hash);
        offers.push(offer);
      });
      sibling = sibling.next();
    }
  });

  return offers;
}

function offerFromHtml(fragment: string, applyUrl: string | null): RawOffer | null {
  const description = toPlainText(fragment);
  if (description.length < 12) {
    return null;
  }
  const title = titleFrom(description);
  return {
    source: "eldia",
    title,
    company: null,
    rawDescription: description.slice(0, 8000),
    applyUrl,
    applyEmail: extractEmail(description),
    applyWhatsapp: extractWhatsapp(description),
  };
}

function titleFrom(description: string): string {
  const cleaned = description.replace(/^[^0-9\p{L}]+/u, "").trim();
  const line = cleaned
    .split("\n")
    .map((part) => part.trim())
    .find((part) => part.length > 0) ?? cleaned;
  const sentence = line
    .split(/[.!?]/)
    .map((part) => part.trim())
    .find((part) => part.length > 0) ?? line;
  const title = sentence.slice(0, 140).trim();
  return title.length > 0 ? title : "Oferta laboral";
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
}
