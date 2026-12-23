import { TEXT_METRICS } from "./textmetrics.ts";
import { wordFill, type FitWords, type TreeWords } from "./tree-words.ts";

/** Width in px of `text` as the tree draws it: 500 and 600 = the years-line style (14 px, letter-spacing 0.01em
 * included), 700 = the card name (16 px, no letter-spacing). */
export type Measure = (text: string, weight: 500 | 600 | 700) => number;

/** 0.01em letter-spacing of the years line at 14 px, added after every character. */
export const YEARS_LETTER_SPACING = 0.14;
/** Text column of a card's name and years line (DECISIONS §8.2): FULL 128 px, COMPACT 96 px. */
export const TEXT_COLUMN = { full: 128, compact: 96 } as const;
/** An icon in the years line (state slot or lead icon) takes 16 px + a 4 px gap. */
export const YEARS_ICON = 20;
/** Card padding left and right per preset (DECISIONS §8.2); the text column is w - 2 * pad - 32 (glyph 24 + gap 8). */
export const CARD_PAD_X = { full: 12, compact: 10 } as const;
/** An academic suffix after ", " (DECISIONS §4.8). */
export const SUFFIX_RE = /,\s*((?:[SMD]\.|Dr\.|Ir\.|Lc\.|A\.Md\.|Ph\.D\.)[\w.,\s]*)$/;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The measured table (`lib/textmetrics.ts`): the server, tests, and the first paint before fonts load. */
export const tableMeasure: Measure = (text, weight) => {
  const t = TEXT_METRICS[weight === 700 ? "name" : weight === 600 ? "chip" : "years"];
  let w = 0;
  for (const ch of text) w += (t[ch] ?? t.n) + (weight === 700 ? 0 : YEARS_LETTER_SPACING);
  return round2(w);
};

/** The real font in the browser (canvas measureText with the loaded faces), cached per weight and string. Falls back
 * to `tableMeasure` without a DOM, or until `document.fonts` has loaded. */
export function canvasMeasure(): Measure {
  if (typeof document === "undefined") return tableMeasure;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return tableMeasure;
  const family = getComputedStyle(document.body).fontFamily;
  const cache = new Map<string, number>();
  return (text, weight) => {
    if (document.fonts && document.fonts.status !== "loaded") return tableMeasure(text, weight);
    const key = weight + "|" + text;
    let w = cache.get(key);
    if (w == null) {
      ctx.font = `${weight} ${weight === 700 ? 16 : 14}px ${family}`;
      w = round2(ctx.measureText(text).width + (weight === 700 ? 0 : [...text].length * YEARS_LETTER_SPACING));
      cache.set(key, w);
    }
    return w;
  };
}

/** Width of a string in the years-line style (14 px, 500 or 600, letter-spacing included). */
export function yearsTextWidth(s: string, opts: { weight?: 500 | 600; measure?: Measure } = {}): number {
  return round2((opts.measure ?? tableMeasure)(String(s), opts.weight ?? 500));
}

export interface FitInput {
  name?: string;
  years?: string;
  preset?: "full" | "compact";
  column?: number;
  slot?: boolean;
  lead?: boolean;
  keepName?: boolean;
  weight?: 500 | 600;
  measure?: Measure;
  words?: FitWords;
}
export interface FitResult {
  name: string;
  years: string;
  steps: number[];
  step: number;
  ellipsis: boolean;
  avail: number;
  width: number;
  full: { name: string; years: string };
}

const ID_FIT: FitWords = { andaSuffix: " Anda", shorten: [["wafat, tahun belum diisi", "wafat"], ["tahun belum diisi", "belum diisi"]] };

/**
 * DECISIONS §12.2 and §12.12: the years line is one line that always fits its text column (FULL 128, COMPACT 96;
 * less 20 with a state-slot icon, less 20 with a lead icon). An academic suffix moves to the start of the years line
 * (§4.8), then, while the line does not fit: 1 the suffix goes back to the end of the name (whose 2-line clamp may
 * end in "…"; nothing is dropped); 2 a relation word drops " Anda"; 3 "wafat, tahun belum diisi" -> "wafat";
 * 4 "tahun belum diisi" -> "belum diisi"; 5 the text is cut and ends in "…" (title and aria-label keep it whole).
 * A port of docs/redesign/reference/kit/tree-draw.mjs fitYearsLine with `metrics` replaced by `measure`.
 */
export function fitYearsLine(input: FitInput): FitResult {
  return cutYearsLine(input, wordYearsLine(input));
}

/** Steps 1-4 of fitYearsLine: the words of the years line before any cut. */
function wordYearsLine(input: FitInput): { name: string; out: string; steps: number[]; avail: number; fits: (s: string) => boolean; width: (s: string) => number } {
  const { name = "", years = "", preset = "full", column, slot = false, lead = false, keepName = false, weight = 500 } = input;
  const measure = input.measure ?? tableMeasure;
  const words = input.words ?? ID_FIT;
  const avail = (column ?? TEXT_COLUMN[preset] ?? TEXT_COLUMN.full) - (slot ? YEARS_ICON : 0) - (lead ? YEARS_ICON : 0);
  const width = (s: string) => measure(s, weight);
  const fits = (s: string) => width(s) <= avail + 0.01;
  const sm = keepName ? null : String(name).match(SUFFIX_RE);
  let outName = name;
  let out = years;
  if (sm) {
    outName = name.slice(0, sm.index);
    out = sm[1].trim() + (years ? " · " + years : "");
  }
  const steps: number[] = [];
  if (!fits(out) && sm) {
    outName = name;
    out = years;
    steps.push(1);
  }
  const anda = words.andaSuffix;
  if (!fits(out) && anda && out.endsWith(anda)) {
    out = out.slice(0, -anda.length);
    steps.push(2);
  }
  const [s3, s4] = words.shorten;
  if (!fits(out) && s3 && out === s3[0]) {
    out = s3[1];
    steps.push(3);
  }
  if (!fits(out) && s4 && out === s4[0]) {
    out = s4[1];
    steps.push(4);
  }
  return { name: outName, out, steps, avail, fits, width };
}

/** Step 5 of fitYearsLine: a line that still does not fit is cut and ends in "…". */
function cutYearsLine(input: FitInput, w: ReturnType<typeof wordYearsLine>): FitResult {
  const { name = "", years = "" } = input;
  const { fits, width, steps, avail } = w;
  const outName = w.name;
  let out = w.out;
  let ellipsis = false;
  if (!fits(out)) {
    const chars = [...out];
    let n = chars.length;
    let cut = "";
    for (; n > 0; n--) {
      cut = chars.slice(0, n).join("").replace(/[\s·,]+$/, "");
      if (fits(cut + "…")) break;
    }
    out = (n > 0 ? cut : "") + "…";
    ellipsis = true;
    steps.push(5);
  }
  return { name: outName, years: out, steps, step: steps.length ? steps[steps.length - 1] : 0, ellipsis, avail, width: width(out), full: { name, years } };
}

/** The "Anda" tab's rectangle relative to its card's top-left (DECISIONS §8.2, §12.3): left 12, 24 tall above the
 * top edge; FULL user 16 + "Anda", COMPACT the word only. 14/700 is measured as 14/600 + 2 %. */
export function andaTabRect(preset: "full" | "compact" = "full", word = "Anda", measure: Measure = tableMeasure): { x: number; y: number; w: number; h: number } {
  const ww = (measure(word, 600) - [...word].length * YEARS_LETTER_SPACING) * 1.02;
  return { x: 12, y: -24, w: Math.ceil(8 + (preset === "compact" ? 0 : 16 + 4) + ww + 8), h: 24 };
}

/** Lines a card name takes in `column` px, broken at spaces. */
function nameLineCount(name: string, column: number, measure: Measure): number {
  let lines = 1;
  let line = "";
  for (const word of name.split(" ")) {
    const next = line ? line + " " + word : word;
    if (line && measure(next, 700) > column) {
      lines++;
      line = word;
    } else line = next;
  }
  return lines;
}

export type CardState =
  | "deceased" | "redacted" | "pending" | "pendingEdit" | "centred" | "claimed" | "archived" | "placeholderPerson"
  | "selected" | "anda" | "reference";

export interface CardInput {
  /** The stored display name (lib/people.ts fullName), or "{a} & {b}" for a Leluhur couple met again. */
  name: string;
  /** The §4.7 card years line (lib/format.ts lifespan). */
  yearsLine: string;
  states: CardState[];
  /** Share: the relation word that replaces "Masih hidup" on a redacted living card ("Sepupu Anda"). */
  kinWord?: string | null;
  preset: "full" | "compact";
  /** The years line is a "not filled in" form ("tahun belum diisi", "wafat, tahun belum diisi"): --muted. The
   * renderer sets it from the data (no year at all); a line containing "belum diisi" is muted too. */
  yearsMuted?: boolean;
  /** Card width; default 184 (FULL) or 148 (COMPACT). */
  w?: number;
  keepName?: boolean;
  /** The stored gender ("male", "female" or ""): its word follows the name in the aria-label, because the glyph's
   * shape is the only visual cue (spec-editor §11.2, §11.4). Left out, the label is the kit's. */
  gender?: string;
}

export interface CardModel {
  name: string;
  /** Set when an academic suffix does not fit the card's two lines: the two lines before ", S.Pd.". The
   * card breaks the line there, so its two-line clamp ends in "Rahman…", never "Rahman,…". The whole name stays in the
   * DOM (like `yearsText`), the aria-label and the title. */
  nameCut: string | null;
  /** The years line as the card's DOM holds it: before step 5's cut. CSS ends it in "…" where it overflows, so the
   * visible text stays a run inside the aria-label (owner ruling 2026-12-21, WCAG 2.5.3). `years` is the measured cut. */
  yearsText: string;
  years: string;
  fit: FitResult | null;
  yearsTone: "soft" | "muted" | "pending";
  yearsWeight: 500 | 600;
  nameTone: "ink" | "soft";
  lead: "clock" | "circle-help" | "arrow-up-right" | null;
  leadTone: "pending" | "muted" | null;
  slot: { icon: "clock" | "locate-fixed" | "user-check" | "archive"; tone: "pending" | "soft" | "link"; sr: string } | null;
  glyph: boolean;
  aria: string;
  title: string;
  tab: { icon: boolean; word: string } | null;
  frame: "living" | "deceased" | "pending" | "archived" | "reference";
  selected: boolean;
}

/**
 * Everything a card shows, as words and tones (classes map tones to tokens in tree.css). A port of the kit's
 * nodeModel (docs/redesign/reference/kit/tree-draw.mjs) without the literal styles: DECISIONS §8.2, §12.1-§12.3.
 */
export function cardModel(input: CardInput, words: TreeWords, measure: Measure = tableMeasure): CardModel {
  const has = (s: CardState) => input.states.includes(s);
  const isRef = has("reference");
  const isPend = !isRef && has("pending");
  const isDec = !isRef && has("deceased");
  const isArch = !isRef && has("archived");
  const w = input.w ?? (input.preset === "compact" ? 148 : 184);
  const full = input.name;
  let base = input.yearsLine;
  let yearsTone: CardModel["yearsTone"] = "soft";
  let yearsWeight: 500 | 600 = 500;
  if (has("redacted")) {
    base = input.kinWord || words.redactedLiving;
    if (!input.kinWord) yearsTone = "muted";
  }
  const missing = !!input.yearsMuted || /belum diisi/.test(input.yearsLine);
  if (missing && !has("redacted")) yearsTone = "muted";
  if (isArch) base = words.archived;
  let lead: CardModel["lead"] = null;
  let leadTone: CardModel["leadTone"] = null;
  if (isPend) {
    lead = "clock";
    leadTone = "pending";
    base = words.pending;
    yearsTone = "pending";
    yearsWeight = 600;
  }
  if (!isRef && has("placeholderPerson")) {
    lead = "circle-help";
    leadTone = "muted";
    base = words.unknownPerson;
    yearsTone = "muted";
  }
  let slot: CardModel["slot"] = null;
  if (!isRef) {
    if (has("pendingEdit")) slot = { icon: "clock", tone: "pending", sr: words.slot.pendingEdit };
    else if (has("centred")) slot = { icon: "locate-fixed", tone: "soft", sr: words.slot.centred };
    else if (has("claimed")) slot = { icon: "user-check", tone: "link", sr: words.slot.claimed };
    else if (isArch) slot = { icon: "archive", tone: "soft", sr: words.slot.archived };
  }
  let name = full;
  let years = base;
  let yearsText = base;
  let fit: FitResult | null = null;
  let nameTone: CardModel["nameTone"] = "ink";
  const fitColumn = w - 2 * CARD_PAD_X[input.preset] - 32;
  if (isRef) {
    years = words.shownElsewhere;
    yearsText = years;
    lead = "arrow-up-right";
    leadTone = "muted";
    yearsTone = "muted";
    nameTone = "soft";
  } else {
    const args: FitInput = { name, years: base, column: fitColumn, slot: !!slot, lead: !!lead, keepName: !!input.keepName, weight: yearsWeight, measure, words: words.fit };
    const worded = wordYearsLine(args);
    yearsText = worded.out;
    fit = cutYearsLine(args, worded);
    name = fit.name;
    years = fit.years;
  }
  const sm = fit && fit.steps.includes(1) ? name.match(SUFFIX_RE) : null;
  const bareName = sm ? name.slice(0, sm.index) : "";
  const nameCut = sm && nameLineCount(name, fitColumn, measure) > 2 && nameLineCount(bareName, fitColumn, measure) === 2 ? bareName : null;
  // The name starts with the card's visible text, the gender word after it (owner ruling 2026-12-21: WCAG 2.5.3, axe
  // label-content-name-mismatch).
  const g = input.gender === "male" ? ", " + words.aria.male : input.gender === "female" ? ", " + words.aria.female : "";
  let aria = full + g;
  if (isRef) aria = wordFill(words.aria.reference, { name: full });
  else if (isDec) aria = input.yearsLine && !missing ? full + ", " + input.yearsLine + g + ", " + words.aria.deceased : full + ", " + words.aria.deceased + g;
  else if (isPend) aria = full + ", " + words.aria.pending + g;
  else if (has("redacted")) aria = full + ", " + (input.kinWord || words.aria.redactedLiving) + g;
  else if (has("placeholderPerson")) aria = full + ", " + words.aria.unknownPerson + g;
  else if (input.yearsLine) aria = full + ", " + input.yearsLine + g;
  if (slot) aria += ", " + slot.sr;
  if (has("anda")) aria = words.aria.you + aria;
  const title = fit && fit.ellipsis ? full + " · " + fit.full.years : full;
  const frame: CardModel["frame"] = isRef ? "reference" : isPend ? "pending" : isDec ? "deceased" : isArch ? "archived" : "living";
  return {
    name, nameCut, years, yearsText, fit, yearsTone, yearsWeight, nameTone, lead, leadTone, slot, glyph: !isRef, aria, title,
    tab: has("anda") && !isRef ? { icon: input.preset !== "compact", word: words.you } : null,
    frame, selected: !isRef && has("selected"),
  };
}
