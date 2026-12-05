export interface RawOffer {
  source: string;
  title: string;
  company: string | null;
  rawDescription: string;
  applyUrl: string | null;
  applyEmail: string | null;
  applyWhatsapp: string | null;
}

export abstract class BaseScraper {
  abstract readonly source: string;
  abstract readonly enabled: boolean;

  protected abstract fetchOffers(): Promise<RawOffer[]>;

  async run(): Promise<RawOffer[]> {
    if (!this.enabled) {
      return [];
    }
    return this.fetchOffers();
  }
}
