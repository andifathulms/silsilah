import { num } from "./format.ts";

/** "Rp 249.000" — whole rupiah, Indonesian grouping in both locales. */
export function formatIDR(amount: number): string {
  return "Rp " + num(Math.round(amount));
}

/** "Rp 2,5 jt" style compact amount for tight spots. */
export function formatIDRShort(amount: number, locale: string): string {
  if (amount >= 1_000_000) {
    const v = num(amount / 1_000_000, locale === "id" ? "id" : "en", 1);
    return `Rp ${v} ${locale === "id" ? "jt" : "M"}`;
  }
  return formatIDR(amount);
}

/** "2,3 MB" (ID) · "2.3 MB" (EN) · "20 GB": one decimal at most, none when it is zero. */
export function formatBytes(bytes: number, locale: "id" | "en" = "id"): string {
  if (bytes < 1024 * 1024) return `${num(Math.max(0, Math.round(bytes / 1024)), locale)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${num(bytes / 1024 / 1024, locale, 1)} MB`;
  return `${num(bytes / 1024 / 1024 / 1024, locale, 1)} GB`;
}
