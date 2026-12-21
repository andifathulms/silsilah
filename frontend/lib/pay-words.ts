// The words of a patungan link's WhatsApp preview (phase 05 Task 25; spec-share §3.4). Pure: no React, no i18n runtime,
// always Indonesian like the people sharing it. Tested by pay-words.test.mjs. Phase 07 replaces PLAN with productLabel.
import { familyTitle } from "./family-title.ts";
import { formatIDR } from "./money.ts";
import type { Patungan } from "./types.ts";

/** Plan products by code (backend/billing/plans.py), named the Indonesian way. */
const PLAN: Record<string, string> = {
  keluarga_year: "Keluarga · 1 tahun", keluarga_month: "Keluarga · 1 bulan", warisan: "Warisan · seumur hidup",
  paguyuban_500_year: "Paguyuban 500 · 1 tahun", paguyuban_2000_year: "Paguyuban 2000 · 1 tahun", paguyuban_plus_year: "Paguyuban Plus · 1 tahun",
};

/** "Keluarga · 1 tahun"; an unknown code keeps the product's own name. */
export function planLabel(p: Pick<Patungan, "product" | "product_name">): string {
  return PLAN[p.product] ?? p.product_name;
}

/** Whole percent raised, at most 100. */
export function payPct(raised: number, target: number): number {
  return target > 0 ? Math.min(100, Math.floor((raised / target) * 100)) : 0;
}

/** What the preview card draws (lib/og-image.tsx `ogCard`); null: the generic card. */
export interface PayCard {
  label: string;
  title: string;
  progress: { pct: number; words: string };
  foot: string;
}

export interface PayPreview { title: string; description: string; card: PayCard | null }

/** Title, description and card of a patungan link: open, funded, or closed (cancelled or unknown). */
export function payPreview(p: Patungan | null): PayPreview {
  if (!p || (p.status !== "open" && p.status !== "funded")) {
    return { title: "Patungan pohon keluarga · Jejak Silsilah", description: "Patungan ini sudah ditutup.", card: null };
  }
  const family = familyTitle(p.tree_name, "id");
  const plan = planLabel(p);
  const foot = `Paket ${plan} untuk seluruh keluarga`;
  if (p.status === "funded") {
    return {
      title: `Patungan ${family} sudah terkumpul`,
      description: `Terima kasih. Paket ${plan} sekarang aktif untuk seluruh keluarga.`,
      card: { label: "Patungan keluarga", title: p.tree_name, progress: { pct: 100, words: `${formatIDR(p.raised)} terkumpul` }, foot },
    };
  }
  const pct = payPct(p.raised, p.target_amount);
  return {
    title: `Ayo patungan untuk ${family}`,
    description: `${pct}% terkumpul dari ${formatIDR(p.target_amount)}. Paket ${plan} untuk seluruh keluarga.`,
    card: {
      label: "Patungan keluarga",
      title: p.tree_name,
      progress: { pct, words: `${formatIDR(p.raised)} dari ${formatIDR(p.target_amount)} terkumpul` },
      foot,
    },
  };
}
