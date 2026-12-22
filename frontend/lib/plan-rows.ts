// The rows of a plan in the billing page's comparison table (07 Task 17; spec-pages §1.5; DECISIONS §12.19: no print
// discount). Pure: no JSON import, callers pass the catalog's plan. Tested by plan-rows.test.mjs.
import { num } from "./format.ts";
import type { Locale } from "./locale.ts";
import type { CatalogPlan } from "./types.ts";

export interface PlanRow {
  key: "people" | "generations" | "editors" | "gallery" | "watermark" | "reunions" | "branding" | "duration";
  label: string;
  value: string;
  /** A check; false: a dash and `--muted`. */
  on: boolean;
}

const WORDS = {
  id: {
    people: "Orang",
    generations: "Generasi",
    editors: "Kontributor yang ikut mengisi",
    gallery: "Galeri foto, dokumen & rekaman",
    watermark: "Poster tanpa tanda air",
    reunions: "Reuni & RSVP",
    branding: "Nama paguyuban di poster",
    duration: "Masa berlaku",
    unlimited: "Tanpa batas",
    upTo: "Hingga {n}",
    yes: "Termasuk",
    no: "Tidak termasuk",
    profileOnly: "Foto profil saja",
    forever: "Selamanya",
    lifetime: "Seumur hidup",
    year: "1 tahun",
    month: "1 bulan",
    days: "{n} hari",
  },
  en: {
    people: "People",
    generations: "Generations",
    editors: "Editors who help fill it in",
    gallery: "Photo, document & recording gallery",
    watermark: "Posters without a watermark",
    reunions: "Reunions & RSVP",
    branding: "Association name on posters",
    duration: "Valid for",
    unlimited: "Unlimited",
    upTo: "Up to {n}",
    yes: "Included",
    no: "Not included",
    profileOnly: "Profile photo only",
    forever: "Forever",
    lifetime: "Lifetime",
    year: "1 year",
    month: "1 month",
    days: "{n} days",
  },
} as const;

/** Every row of one plan. `days`: the chosen product's length (365, 30, or null for a lifetime plan). */
export function planRows(plan: CatalogPlan, days: number | null, locale: Locale): PlanRow[] {
  const w = WORDS[locale];
  const limit = (n: number | null) => (n == null ? w.unlimited : w.upTo.replace("{n}", num(n, locale)));
  const feature = (on: boolean) => ({ value: on ? w.yes : w.no, on });
  const duration =
    plan.code === "gratis" ? w.forever : days == null ? w.lifetime : days === 365 ? w.year : days === 30 ? w.month : w.days.replace("{n}", String(days));
  return [
    { key: "people", label: w.people, value: limit(plan.max_people), on: true },
    { key: "generations", label: w.generations, value: limit(plan.max_generations), on: true },
    {
      key: "editors",
      label: w.editors,
      ...(plan.max_editors === 0 ? { value: w.no, on: false } : { value: limit(plan.max_editors), on: true }),
    },
    {
      key: "gallery",
      label: w.gallery,
      value: plan.gallery ? `${num(plan.storage_mb / 1024, locale, 1)} GB` : w.profileOnly,
      on: true,
    },
    { key: "watermark", label: w.watermark, ...feature(plan.hd_export) },
    { key: "reunions", label: w.reunions, ...feature(plan.reunions) },
    { key: "branding", label: w.branding, ...feature(plan.branding) },
    { key: "duration", label: w.duration, value: duration, on: true },
  ];
}
