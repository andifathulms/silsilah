import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { DEEP, LEAF_ON_DEEP, MOTIF_ON_DEEP, ON_DEEP, ON_DEEP_SOFT, TRACK_OPACITY } from "./og-tokens";
import { COPY, type LandingLocale } from "./landing-copy";
import { SITE_URL } from "./site";

/** The one renderer of every 1200 x 630 preview card (DECISIONS §9.1, §11.21): flat --deep, everything that matters
 * inside the centre 630 square WhatsApp crops to, every line with a digit set in Literata. Fonts ship in the repo;
 * nothing is fetched. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";
export const OG_HOST = SITE_URL.replace(/^https?:\/\//, "");

export interface OgCardInput {
  kind?: "landing"; // the landing's own layout; only `title` is read
  label?: string; // "Pohon keluarga"
  title: string; // at most two lines (three with titleLines)
  titleLines?: 2 | 3;
  note?: string; // one line under the title: "Dewi mengundang Anda"
  stats?: string; // "12 orang · 4 generasi · sejak 1940"
  founders?: { label: string; names: string[]; more?: string }; // first name, the drawn "=", the others with " · "
  progress?: { pct: number; words: string }; // patungan
  foot?: string; // "Paket Keluarga · 1 tahun untuk seluruh keluarga"
}

// Two files per face: "… Ext" answers for letters the latin file lacks (Satori walks the family list per glyph).
export const SERIF = "Literata, Literata Ext";
export const SANS = "Atkinson, Atkinson Ext";
const COLUMN = 570; // x 315-885

type FontSpec = { name: string; file: string; weight: 500 | 600 };
// Whole paths: the QA check `og` reads the first one from this file.
const FONTS: FontSpec[] = [
  { name: "Literata", file: "lib/og-fonts/literata-600-latin.ttf", weight: 600 },
  { name: "Atkinson", file: "lib/og-fonts/atkinson-500-latin.ttf", weight: 500 },
  { name: "Atkinson", file: "lib/og-fonts/atkinson-600-latin.ttf", weight: 600 },
  { name: "Literata Ext", file: "lib/og-fonts/literata-600-latin-ext.ttf", weight: 600 },
  { name: "Atkinson Ext", file: "lib/og-fonts/atkinson-500-latin-ext.ttf", weight: 500 },
  { name: "Atkinson Ext", file: "lib/og-fonts/atkinson-600-latin-ext.ttf", weight: 600 },
];

/** A TrueType or OpenType file; anything else must fail the build, not the share. */
function isFont(data: Buffer): boolean {
  const tag = data.length < 12 ? 0 : data.readUInt32BE(0);
  return tag === 0x00010000 || tag === 0x4f54544f || tag === 0x74727565;
}

/** For the legacy blog card (phase 09 moves it to ogCard). */
export const OG_FONTS = Promise.all(
  FONTS.map(async ({ name, file, weight }) => {
    const data = await readFile(join(process.cwd(), file));
    if (!isFont(data)) throw new Error(`${file} is not a font`);
    return { name, data, weight, style: "normal" as const };
  })
);

const family = (text: string) => (/\d/.test(text) ? SERIF : SANS);
/** "a…" at most n characters. */
const cut = (text: string, n: number) => (text.length > n ? `${text.slice(0, n - 1).trimEnd()}…` : text);
const titleSize = (n: number): [number, number] => (n <= 22 ? [60, 64] : n <= 40 ? [52, 58] : [44, 50]);

function Mark({ size }: { size: 16 | 32 | 48 }) {
  if (size === 16)
    return (
      <svg width="16" height="16" viewBox="0 0 16 16">
        <rect x="1" y="2" width="5" height="5" rx="0.75" fill={ON_DEEP} />
        <circle cx="12.5" cy="4.5" r="2.5" fill={ON_DEEP} />
        <path d="M6 4.5H10M8 4.5V9.5" stroke={ON_DEEP} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 9.5 11 12.5 8 15.5 5 12.5Z" fill={LEAF_ON_DEEP} />
      </svg>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={ON_DEEP} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="10" height="10" rx="1.5" strokeWidth="2" />
      <circle cx="25" cy="9" r="5" strokeWidth="2" />
      <path d="M13 7.5H19M13 10.5H19" strokeWidth="1.5" />
      <path d="M16 10.5V19" strokeWidth="2" />
      <path d="M16 19.5 21.5 25 16 30.5 10.5 25Z" fill={LEAF_ON_DEEP} stroke="none" />
    </svg>
  );
}

function Fragment() {
  return (
    <svg
      width="360"
      height="240"
      viewBox="0 0 180 120"
      fill="none"
      stroke={MOTIF_ON_DEEP.stroke}
      strokeWidth="0.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ position: "absolute", top: 24, right: 24, opacity: MOTIF_ON_DEEP.opacity }}
    >
      <path d="M24 8.25H156M24 11.75H156M90 12V52M24 52H156M24 52V82M90 52V82M156 52V80" />
      <rect x="13" y="82" width="22" height="22" rx="2" />
      <circle cx="90" cy="93" r="11" />
      <path d="M156 80L169 93L156 106L143 93Z" />
    </svg>
  );
}

const Equals = () => (
  <svg width="28" height="10" viewBox="0 0 28 10" style={{ margin: "0 10px" }}>
    <path d="M0 2H28M0 8H28" stroke={ON_DEEP_SOFT} strokeWidth="2" />
  </svg>
);

function Line({ text, size, weight = 600, color = ON_DEEP_SOFT, top }: { text: string; size: number; weight?: 500 | 600; color?: string; top: number }) {
  const serif = family(text) === SERIF;
  return (
    <div style={{ display: "flex", marginTop: top, maxWidth: COLUMN, fontFamily: family(text), fontWeight: serif ? 600 : weight, fontSize: size, lineHeight: `${Math.round(size * 1.3)}px`, color, textAlign: "center" }}>
      {text}
    </div>
  );
}

/** Board OG, card 1: a larger lock-up, the H1 and the domain. */
async function landingCard(title: string): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40, position: "relative", background: DEEP, color: ON_DEEP, fontFamily: SANS }}>
        <Fragment />
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark size={48} />
          <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 40, lineHeight: "48px" }}>Jejak Silsilah</div>
        </div>
        <div style={{ display: "block", maxWidth: COLUMN, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: 52, lineHeight: "58px", lineClamp: 4 }}>{title}</div>
        <div style={{ display: "flex", fontFamily: family(OG_HOST), fontWeight: family(OG_HOST) === SERIF ? 600 : 500, fontSize: 24, lineHeight: "32px", color: ON_DEEP_SOFT }}>{OG_HOST}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: await OG_FONTS }
  );
}

export async function ogCard(input: OgCardInput): Promise<ImageResponse> {
  if (input.kind === "landing") return landingCard(input.title);
  const lines = input.titleLines ?? 2;
  const title = cut(input.title, lines === 3 ? 90 : 60);
  const [fs, lh] = lines === 3 ? [46, 52] : titleSize(title.length);
  const f = input.founders;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative", background: DEEP, color: ON_DEEP, fontFamily: SANS }}>
        <Fragment />
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 40 }}>
          <Mark size={32} />
          <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 26, lineHeight: "28px", color: ON_DEEP }}>Jejak Silsilah</div>
        </div>
        {input.label && <Line text={input.label} size={22} top={0} />}
        <div style={{ display: "block", marginTop: input.label ? 12 : 0, maxWidth: COLUMN, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: fs, lineHeight: `${lh}px`, color: ON_DEEP, lineClamp: lines }}>
          {title}
        </div>
        {input.note && <Line text={input.note} size={24} weight={500} color={ON_DEEP} top={16} />}
        {input.stats && <Line text={input.stats} size={28} top={24} />}
        {f && f.names.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 24 }}>
            <Line text={f.label} size={22} weight={500} top={0} />
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", marginTop: 8, maxWidth: COLUMN, fontFamily: SERIF, fontWeight: 600, fontSize: 28, lineHeight: "36px", color: ON_DEEP }}>
              <div style={{ display: "flex" }}>{f.names[0]}</div>
              {f.names.length > 1 && <Equals />}
              {f.names.length > 1 && <div style={{ display: "flex" }}>{[...f.names.slice(1), ...(f.more ? [f.more] : [])].join(" · ")}</div>}
            </div>
          </div>
        )}
        {input.progress && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 32 }}>
            <svg width="520" height="8" viewBox="0 0 520 8">
              <rect width="520" height="8" rx="4" fill={ON_DEEP_SOFT} opacity={TRACK_OPACITY} />
              <rect width={Math.round((520 * Math.min(100, Math.max(0, input.progress.pct))) / 100)} height="8" rx="4" fill={ON_DEEP} />
            </svg>
            <Line text={input.progress.words} size={24} color={ON_DEEP} top={16} />
          </div>
        )}
        {input.foot && <Line text={input.foot} size={22} weight={500} top={12} />}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 40 }}>
          <Mark size={16} />
          <div style={{ fontFamily: family(OG_HOST), fontWeight: family(OG_HOST) === SERIF ? 600 : 500, fontSize: 22, lineHeight: "28px", color: ON_DEEP_SOFT }}>{OG_HOST}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await OG_FONTS }
  );
}

/** The landing card in one language, and the card of a dead invitation or patungan; phase 06 gives it its own layout. */
export function renderOgImage(locale: LandingLocale) {
  return ogCard({ kind: "landing", title: COPY[locale].meta.ogTitle });
}
