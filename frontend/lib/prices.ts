import type { Catalog, CatalogPlan, Product } from "./types";
import type { Locale } from "./locale";

/** The committed catalog (lib/catalog.json). `warisan_left` is live data and only comes from the API. */
export type PublicCatalog = Omit<Catalog, "warisan_left">;

/** 1234567 → "1.234.567" (ID) or "1,234,567" (EN). */
export function groupDigits(n: number, locale: Locale = "id"): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, locale === "en" ? "," : ".");
}

/** "Rp 249.000": whole rupiah, Indonesian grouping in both languages, as lib/money.ts. */
export function formatRupiah(n: number): string {
  return `Rp ${groupDigits(n, "id")}`;
}

export function plan(c: PublicCatalog, code: string): CatalogPlan {
  const p = c.plans.find((x) => x.code === code);
  if (!p) throw new Error(`catalog.json has no plan "${code}"`);
  return p;
}

export function product(c: PublicCatalog, code: string): Product {
  const p = c.products.find((x) => x.code === code);
  if (!p) throw new Error(`catalog.json has no product "${code}"`);
  return p;
}

const gb = (mb: number) => `${Math.round(mb / 1024)} GB`;

/** Every number the marketing copy may show, by placeholder name. */
export function priceVars(c: PublicCatalog, locale: Locale): Record<string, string> {
  // "Rp 10.000" and "20 GB" never break across lines: their space is U+00A0 in page copy.
  const v = numbers(c, locale);
  return Object.fromEntries(Object.entries(v).map(([k, s]) => [k, s.replace(/ /g, "\u00a0")]));
}

function numbers(c: PublicCatalog, locale: Locale): Record<string, string> {
  const year = product(c, "keluarga_year").price;
  const month = product(c, "keluarga_month").price;
  const book = product(c, "book");
  const p500 = plan(c, "paguyuban_500");
  const p2000 = plan(c, "paguyuban_2000");
  const plus = plan(c, "paguyuban_plus");
  return {
    gratisPeople: groupDigits(plan(c, "gratis").max_people ?? 0, locale),
    gratisGens: String(plan(c, "gratis").max_generations ?? 0),
    keluargaYear: formatRupiah(year),
    keluargaMonth: formatRupiah(month),
    keluargaPerMonth: formatRupiah(year / 12),
    yearSavingPct: String(Math.floor(((12 * month - year) / (12 * month)) * 100)),
    keluargaStorage: gb(plan(c, "keluarga").storage_mb),
    warisan: formatRupiah(product(c, "warisan").price),
    warisanCap: groupDigits(c.warisan_cap, locale),
    p500: formatRupiah(product(c, "paguyuban_500_year").price),
    p2000: formatRupiah(product(c, "paguyuban_2000_year").price),
    pPlus: formatRupiah(product(c, "paguyuban_plus_year").price),
    cap500: groupDigits(p500.max_people ?? 0, locale),
    cap2000: groupDigits(p2000.max_people ?? 0, locale),
    disc500: String(p500.print_discount_pct),
    discPlus: String(plus.print_discount_pct),
    storage500: gb(p500.storage_mb),
    storagePlus: gb(plus.storage_mb),
    minContribution: formatRupiah(c.min_contribution),
    posterA2: formatRupiah(product(c, "poster_a2").price),
    posterA1: formatRupiah(product(c, "poster_a1").price),
    posterA1Framed: formatRupiah(product(c, "poster_a1_framed").price),
    book: formatRupiah(book.price),
    bookBulkPct: String(book.bulk_discount_pct),
    bookBulkMin: String(book.bulk_min ?? 0),
  };
}

/** Fills "{name}" placeholders; an unknown name throws, so the build fails instead of showing braces. */
export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (!(k in vars)) throw new Error(`no value for {${k}} in "${template}"`);
    return vars[k];
  });
}
