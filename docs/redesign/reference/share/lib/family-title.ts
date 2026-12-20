import type { Locale } from "./locale.ts";

/** A tree's name as a title, without saying "keluarga" or "pohon" twice (spec-share §1.1): "Keluarga Besar Rahman" →
 * "Pohon Keluarga Besar Rahman"; "Rahman" → "Pohon Keluarga Rahman"; "Silsilah Bani Darmo" stays. */
export function familyTitle(name: string, locale: Locale): string {
  const clean = name.trim().replace(/\s+/g, " ");
  if (/^(pohon|silsilah)(\s|$)/i.test(clean)) return clean;
  const family = /^keluarga\s/i.test(clean);
  if (locale === "en") return family ? `${clean} family tree` : `${clean} · Family tree`;
  return family ? `Pohon ${clean}` : `Pohon Keluarga ${clean}`;
}
