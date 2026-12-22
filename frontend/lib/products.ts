// Product names for people (spec-pages §1.5 "Product names"). The Indonesian label equals the catalog's name
// (backend/billing/plans.py, exported to lib/catalog.json); English is its translation. Pure: tested by
// products.test.mjs.
import type { Locale } from "./locale.ts";

const LABELS: Record<string, { id: string; en: string }> = {
  keluarga_year: { id: "Keluarga · 1 tahun", en: "Keluarga · 1 year" },
  keluarga_month: { id: "Keluarga · 1 bulan", en: "Keluarga · 1 month" },
  warisan: { id: "Warisan · seumur hidup", en: "Warisan · lifetime" },
  paguyuban_500_year: { id: "Paguyuban 500 · 1 tahun", en: "Paguyuban 500 · 1 year" },
  paguyuban_2000_year: { id: "Paguyuban 2000 · 1 tahun", en: "Paguyuban 2000 · 1 year" },
  paguyuban_plus_year: { id: "Paguyuban Plus · 1 tahun", en: "Paguyuban Plus · 1 year" },
  poster_a2: { id: "Poster pohon keluarga · A2", en: "Family tree poster · A2" },
  poster_a1: { id: "Poster pohon keluarga · A1", en: "Family tree poster · A1" },
  poster_a1_framed: { id: "Poster pohon keluarga · A1 berbingkai", en: "Family tree poster · A1, framed" },
  book: { id: "Buku silsilah · sampul keras", en: "Family book · hardcover" },
};

/** "Keluarga · 1 tahun" for a product code; an unknown code gives `fallback` (callers pass the stored description). */
export function productLabel(code: string, locale: Locale, fallback = code): string {
  return LABELS[code]?.[locale] ?? fallback;
}
