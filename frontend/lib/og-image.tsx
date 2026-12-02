import { ImageResponse } from "next/og";
import { LANDING, type LandingLocale } from "./landing-copy";

export const OG_SIZE = { width: 1200, height: 630 };

/** Loads a Google font subset as TTF (served to clients that don't advertise
 * woff2, which is what ImageResponse needs). Returns null when the fetch
 * fails (offline build), and the image falls back to the built-in sans. */
export async function loadFont(family: string, text: string): Promise<ArrayBuffer | null> {
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`,
      { cache: "force-cache", signal: AbortSignal.timeout(3000) }
    );
    if (!cssRes.ok) return null;
    const url = (await cssRes.text()).match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const fontRes = await fetch(url, { cache: "force-cache", signal: AbortSignal.timeout(3000) });
    if (!fontRes.ok) return null;
    const data = await fontRes.arrayBuffer();
    // Only hand the renderer a real TrueType/OpenType file: a throttled or
    // error response would otherwise crash the build (seen as a flaky
    // "reading 'split'" while prerendering /opengraph-image).
    return isFont(data) ? data : null;
  } catch {
    return null;
  }
}

function isFont(data: ArrayBuffer): boolean {
  if (data.byteLength < 12) return false;
  const tag = new DataView(data).getUint32(0);
  // 0x00010000 = TrueType, "OTTO" = CFF OpenType, "true" = legacy Apple TrueType.
  return tag === 0x00010000 || tag === 0x4f54544f || tag === 0x74727565;
}

/** The 1200×630 share card for one language of the landing page. */
export async function renderOgImage(locale: LandingLocale) {
  const m = LANDING[locale].meta;
  const [font, sans] = await Promise.all([
    loadFont("Fraunces:ital,wght@1,400", m.ogTitle),
    loadFont("Inter:wght@500", `Silsilah${m.ogKicker.toUpperCase()}`),
  ]);
  const dots: [number, number, string][] = [
    [600, 60, "#e0b84c"], [420, 150, "#e0b84c"], [780, 150, "#e0b84c"],
    [330, 240, "#c6dccf"], [510, 240, "#c6dccf"], [690, 240, "#c6dccf"], [870, 240, "#c6dccf"],
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)",
          color: "#f5ecd6",
          position: "relative",
          fontFamily: sans ? "Inter" : undefined,
        }}
      >
        {/* Faint lineage motif in the top-right corner */}
        <svg width="1200" height="300" viewBox="0 0 1200 300" style={{ position: "absolute", top: 0, left: 300, opacity: 0.35 }}>
          <path d="M600 60 V105 H420 V150 M600 105 H780 V150 M420 150 V195 H330 V240 M420 195 H510 V240 M780 150 V195 H690 V240 M780 195 H870 V240" stroke="#58ad86" strokeWidth="3" fill="none" />
          {dots.map(([x, y, c]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="14" fill={c} />)}
        </svg>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 1, color: "#e8d9ad" }}>
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#e0b84c" strokeWidth="1.7" strokeLinecap="round">
            <circle cx="12" cy="5" r="2.4" />
            <circle cx="5.5" cy="19" r="2.4" />
            <circle cx="18.5" cy="19" r="2.4" />
            <path d="M12 7.4V12M5.5 16.6V14a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2.6" />
          </svg>
          Silsilah
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontFamily: font ? "Fraunces" : undefined,
              fontStyle: font ? "italic" : "normal",
              fontSize: 76,
              lineHeight: 1.08,
              maxWidth: 900,
              color: "#f5ecd6",
            }}
          >
            {m.ogTitle}
          </div>
          <div style={{ fontSize: 26, color: "#b9cfc2", letterSpacing: 2, textTransform: "uppercase" }}>{m.ogKicker}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      ...ogFonts([
        sans && { name: "Inter", data: sans, style: "normal" as const, weight: 500 as const },
        font && { name: "Fraunces", data: font, style: "italic" as const, weight: 400 as const },
      ]),
    }
  );
}

type OgFont = { name: string; data: ArrayBuffer; style: "normal" | "italic"; weight: 400 | 500 };

/** The `fonts` option, left out entirely when none loaded: an empty list
 * makes the renderer crash instead of using its built-in sans. */
export function ogFonts(list: (OgFont | null | false)[]): { fonts?: OgFont[] } {
  const fonts = list.filter(Boolean) as OgFont[];
  return fonts.length ? { fonts } : {};
}

