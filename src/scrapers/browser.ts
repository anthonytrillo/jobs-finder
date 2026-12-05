import type { Browser, Page } from "playwright";
import { pickUserAgent } from "./http.js";

export async function readPageHtml(url: string): Promise<string> {
  const { chromium } = await import("playwright");
  let browser: Browser | undefined;
  let page: Page | undefined;
  try {
    browser = await chromium.launch({ headless: true });
    page = await browser.newPage({ userAgent: pickUserAgent() });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    return await page.content();
  } finally {
    await page?.close();
    await browser?.close();
  }
}
