// The poster studio's arithmetic (07 Task 29, spec-pages §1.8, DECISIONS §8.6, §11.22): the options and their URL, who
// is on the poster, the paper, the scale, the printed name size and the preview's labels. Pure: tested by
// poster.test.mjs.
import { descendantSet, drawnParents, familyGraph } from "./lineage.ts";
import { computeTreeLayout, GEOMETRY_FULL, type TreeLayout } from "./tree-layout.ts";
import type { Person, Relationship } from "./types.ts";

export type PaperSize = "a4" | "a3" | "a2" | "a1";
export type Content = "semua" | "keturunan" | "leluhur";
export type Direction = "auto" | "mendatar" | "tegak";
export interface PosterOptions {
  isi: Content;
  dari: number | null;
  /** null = every generation. */
  gen: number | null;
  ukuran: PaperSize;
  arah: Direction;
  judul: string;
  sub: string;
  tahun: boolean;
  foto: boolean;
  panggilan: boolean;
  qr: boolean;
}
export type PosterQuery = Record<string, string>;

/** Millimetres, portrait. */
export const PAPERS: Record<PaperSize, { w: number; h: number; label: string }> = {
  a4: { w: 210, h: 297, label: "A4 · 21 × 29,7 cm" },
  a3: { w: 297, h: 420, label: "A3 · 29,7 × 42 cm" },
  a2: { w: 420, h: 594, label: "A2 · 42 × 59,4 cm" },
  a1: { w: 594, h: 841, label: "A1 · 59,4 × 84,1 cm" },
};
export const PAPER_SIZES: PaperSize[] = ["a4", "a3", "a2", "a1"];
/** mm, mm, mm, mm (with a QR code, which is 22 tall), mm per px. */
export const MARGIN = 10, TITLE_BAND = 28, FOOTER_BAND = 14, FOOTER_BAND_QR = 24, MAX_SCALE = 0.8;
/** The card name's size on screen (DECISIONS §8.2). */
export const NAME_PX = 16;
/** Titles are cut here. */
export const TEXT_MAX = 80;

const CONTENTS: Content[] = ["semua", "keturunan", "leluhur"];
const DIRECTIONS: Direction[] = ["auto", "mendatar", "tegak"];
const FLAGS = ["tahun", "foto", "panggilan", "qr"] as const;

/** The query of `o`: only what differs from `defaults`; booleans `1`/`0`. */
export function toQuery(o: PosterOptions, defaults: PosterOptions): PosterQuery {
  const q: PosterQuery = {};
  if (o.isi !== defaults.isi) q.isi = o.isi;
  if (o.dari != null && o.dari !== defaults.dari) q.dari = String(o.dari);
  if (o.gen != null && o.gen !== defaults.gen) q.gen = String(o.gen);
  if (o.ukuran !== defaults.ukuran) q.ukuran = o.ukuran;
  if (o.arah !== defaults.arah) q.arah = o.arah;
  const judul = o.judul.slice(0, TEXT_MAX);
  if (judul !== defaults.judul) q.judul = judul;
  const sub = o.sub.slice(0, TEXT_MAX);
  if (sub !== defaults.sub) q.sub = sub;
  for (const f of FLAGS) if (o[f] !== defaults[f]) q[f] = o[f] ? "1" : "0";
  return q;
}

/** The options of a query; whatever is missing or not valid keeps its default. */
export function fromQuery(q: URLSearchParams, defaults: PosterOptions): PosterOptions {
  const o: PosterOptions = { ...defaults };
  const isi = q.get("isi");
  if (isi && (CONTENTS as string[]).includes(isi)) o.isi = isi as Content;
  const whole = (v: string | null) => (v != null && /^\d+$/.test(v) && Number(v) >= 1 ? Number(v) : null);
  const dari = whole(q.get("dari"));
  if (dari != null) o.dari = dari;
  const gen = whole(q.get("gen"));
  if (gen != null) o.gen = gen;
  const ukuran = q.get("ukuran");
  if (ukuran && ukuran in PAPERS) o.ukuran = ukuran as PaperSize;
  const arah = q.get("arah");
  if (arah && (DIRECTIONS as string[]).includes(arah)) o.arah = arah as Direction;
  const judul = q.get("judul");
  if (judul != null) o.judul = judul.slice(0, TEXT_MAX);
  const sub = q.get("sub");
  if (sub != null) o.sub = sub.slice(0, TEXT_MAX);
  for (const f of FLAGS) {
    const v = q.get(f);
    if (v === "1" || v === "0") o[f] = v === "1";
  }
  return o;
}

/** The graph's people and links without pending ones. */
export function settled(people: Person[], relationships: Relationship[]): { people: Person[]; relationships: Relationship[] } {
  const ps = people.filter((p) => p._pending == null);
  const ids = new Set(ps.map((p) => p.id));
  return { people: ps, relationships: relationships.filter((r) => r._pending == null && ids.has(r.person_a) && ids.has(r.person_b)) };
}

const within = (people: Person[], relationships: Relationship[], ids: Set<number>) => ({
  people: people.filter((p) => ids.has(p.id)),
  relationships: relationships.filter((r) => ids.has(r.person_a) && ids.has(r.person_b)),
});

/**
 * Who is on the poster, and how many generations that set has before `gen` cuts it. `semua`: everyone; `keturunan`:
 * `descendantSet` of `dari` (partners included); `leluhur`: `dari` and every ancestor through the parents each child
 * is drawn under. With `gen = n`, `semua` and `keturunan` keep the rows 0 … n-1 of the set's layout, `leluhur` the
 * person and n-1 generations above.
 */
export function posterPeople(people: Person[], relationships: Relationship[], o: PosterOptions): { ids: Set<number>; generations: number } {
  const s = settled(people, relationships);
  const known = new Set(s.people.map((p) => p.id));
  const from = o.dari != null && known.has(o.dari) ? o.dari : null;
  if (o.isi === "leluhur" && from != null) {
    const g = familyGraph(s.people, s.relationships);
    const depth = new Map<number, number>([[from, 0]]);
    const queue = [from];
    while (queue.length) {
      const x = queue.shift()!;
      for (const p of drawnParents(g, x)) if (!depth.has(p)) {
        depth.set(p, depth.get(x)! + 1);
        queue.push(p);
      }
    }
    const generations = Math.max(...depth.values()) + 1;
    const ids = new Set([...depth].filter(([, d]) => o.gen == null || d < o.gen).map(([id]) => id));
    return { ids, generations };
  }
  let set = known;
  if (o.isi === "keturunan" && from != null) set = descendantSet(familyGraph(s.people, s.relationships), from);
  const sub = within(s.people, s.relationships, set);
  const layout = computeTreeLayout(sub.people, sub.relationships, { geometry: GEOMETRY_FULL });
  const rows = layout.nodes.map((n) => n.row ?? 0);
  const generations = rows.length ? Math.max(...rows) + 1 : 0;
  if (o.gen == null || o.gen >= generations) return { ids: new Set(set), generations };
  return { ids: new Set(layout.nodes.filter((n) => (n.row ?? 0) < o.gen!).map((n) => n.id)), generations };
}

/** The paper (mm, as it lies), its orientation, the tree's scale in mm per layout px and the printed name size. */
export function sheetFit(layout: { width: number; height: number }, ukuran: PaperSize, arah: Direction, qr: boolean):
  { w: number; h: number; landscape: boolean; scale: number; namePt: number } {
  const paper = PAPERS[ukuran];
  const fit = (landscape: boolean) => {
    const w = landscape ? paper.h : paper.w;
    const h = landscape ? paper.w : paper.h;
    const areaW = w - 2 * MARGIN;
    const areaH = h - 2 * MARGIN - TITLE_BAND - (qr ? FOOTER_BAND_QR : FOOTER_BAND);
    const scale = Math.min(layout.width > 0 ? areaW / layout.width : Infinity, layout.height > 0 ? areaH / layout.height : Infinity, MAX_SCALE);
    return { w, h, landscape, scale, namePt: (NAME_PX * scale * 72) / 25.4 };
  };
  if (arah === "mendatar") return fit(true);
  if (arah === "tegak") return fit(false);
  const wide = fit(true);
  const tall = fit(false);
  return tall.scale > wide.scale ? tall : wide;
}

export function readability(namePt: number): "good" | "small" | "tooSmall" {
  return namePt >= 7 ? "good" : namePt >= 5 ? "small" : "tooSmall";
}

/** "23,2" (one decimal; a comma in Indonesian). */
export function pointText(namePt: number, locale: "id" | "en"): string {
  const s = (Math.round(namePt * 10) / 10).toFixed(1);
  return locale === "id" ? s.replace(".", ",") : s;
}

export const LABEL_H = 24;
export const MAX_LABELS = 40;

/**
 * The preview's names (OverviewLayer's rule without a selection, DECISIONS §8.6): people with children first, by their
 * number of drawn descendants (most first, ties by lower id), then everyone else in reading order. A label is
 * `width(name) + 14` by 24, centred on its bar; it is placed when it overlaps no placed label and stays inside the
 * scaled sheet. At most 40. Returns each label's centre in scaled px.
 */
export function previewLabels(layout: TreeLayout, k: number, names: Map<number, string>, width: (text: string) => number):
  { id: number; x: number; y: number }[] {
  const nodeW = layout.geometry?.nodeW ?? GEOMETRY_FULL.nodeW;
  const nodeH = layout.geometry?.nodeH ?? GEOMETRY_FULL.nodeH;
  const kids = new Map<number, number[]>();
  for (const f of layout.families) for (const p of f.parents) kids.set(p, [...(kids.get(p) ?? []), ...f.children]);
  const count = (id: number) => {
    const seen = new Set<number>();
    const stack = [...(kids.get(id) ?? [])];
    while (stack.length) {
      const x = stack.pop()!;
      if (seen.has(x) || x === id) continue;
      seen.add(x);
      stack.push(...(kids.get(x) ?? []));
    }
    return seen.size;
  };
  const parents = layout.nodes.filter((n) => kids.get(n.id)?.length).map((n) => ({ n, c: count(n.id) }))
    .sort((a, b) => b.c - a.c || a.n.id - b.n.id).map((q) => q.n);
  const chosen = new Set(parents.map((n) => n.id));
  const rest = layout.nodes.filter((n) => !chosen.has(n.id)).sort((a, b) => a.y - b.y || a.x - b.x || a.id - b.id);
  const W = layout.width * k;
  const H = layout.height * k;
  const placed: { id: number; x: number; y: number; l: number; t: number; r: number; b: number }[] = [];
  for (const n of [...parents, ...rest]) {
    if (placed.length >= MAX_LABELS) break;
    const name = names.get(n.id);
    if (!name) continue;
    const w = width(name) + 14;
    const x = (n.x + nodeW / 2) * k;
    const y = (n.y + nodeH / 2) * k;
    const box = { l: x - w / 2, t: y - LABEL_H / 2, r: x + w / 2, b: y + LABEL_H / 2 };
    if (box.l < 0 || box.t < 0 || box.r > W || box.b > H) continue;
    if (placed.some((q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t)) continue;
    placed.push({ id: n.id, x, y, ...box });
  }
  return placed.map(({ id, x, y }) => ({ id, x, y }));
}

/** In-app browsers (WhatsApp, Facebook, Instagram, LINE, Android web views) cannot print. */
export function cannotPrint(userAgent: string): boolean {
  return /WhatsApp|FBAN|FBAV|Instagram|Line\/|; wv\)/.test(userAgent);
}
