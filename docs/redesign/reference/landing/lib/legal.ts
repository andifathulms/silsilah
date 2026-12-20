import { LEGAL, OWNER, type LegalSlug } from "./legal-copy.ts";
import type { Locale } from "./locale";

export interface LegalPageInfo {
  slug: LegalSlug;
  route: Record<Locale, string>;
  title: Record<Locale, string>;
}

const page = (slug: LegalSlug, id: string, en: string): LegalPageInfo => ({
  slug, route: { id, en }, title: { id: LEGAL[slug].id.title, en: LEGAL[slug].en.title },
});

/** The eight legal routes, in footer order (DECISIONS §11.23). */
export const LEGAL_PAGES: LegalPageInfo[] = [
  page("privacy", "/privasi", "/en/privacy"),
  page("terms", "/ketentuan", "/en/terms"),
  page("refunds", "/pengembalian-dana", "/en/refunds"),
  page("contact", "/kontak", "/en/contact"),
];

export const legalRoute = (slug: LegalSlug, locale: Locale): string => LEGAL_PAGES.find((p) => p.slug === slug)!.route[locale];

/** True when the page's copy, in both languages, has no owner placeholder left. Gates its links. */
export function legalReady(slug: LegalSlug): boolean {
  const copy = JSON.stringify(slug === "contact" ? [LEGAL.contact, OWNER.whatsapp, OWNER.email, OWNER.address] : LEGAL[slug]);
  return !copy.includes("{{OWNER_");
}
