import { ImageResponse } from "next/og";
import { fetchShareSummary } from "@/lib/share-server";
import { OG_SIZE, loadFont, ogFonts } from "@/lib/og-image";
import { SITE_URL } from "@/lib/site";

const HOST = SITE_URL.replace(/^https?:\/\//, "");

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Pohon keluarga di Silsilah";

const GOLD = "#e0b84c";
const CREAM = "#f5ecd6";
const SAGE = "#b9cfc2";

/**
 * The family's own preview card: its name, size and age, and the outline of
 * its main line drawn from the real parent–child links. Dots and lines only:
 * no names, faces or dates of anyone in it.
 */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await fetchShareSummary(token);
  const name = s?.tree_name ?? "Silsilah";
  const facts = s
    ? [`${s.people} orang`, s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""]
        .filter(Boolean)
        .join("  ·  ")
    : "Pohon keluarga";
  const kicker = s?.scope === "branch" ? "Satu cabang keluarga" : "Pohon keluarga";
  const [serif, sans] = await Promise.all([
    loadFont("Fraunces:wght@500", name),
    loadFont("Inter:wght@500", `${facts}${kicker.toUpperCase()}${HOST}`),
  ]);

  // Outline box on the right half.
  const W = 500;
  const H = 470;
  const nodes = s?.shape.nodes ?? [];
  const rows = Math.max(1, ...nodes.map(([, g]) => g + 1));
  const px = (x: number) => 30 + x * (W - 60);
  const py = (g: number) => (rows === 1 ? H / 2 : 30 + (g / (rows - 1)) * (H - 60));
  const r = (g: number) => Math.max(4, 11 - g * 1.6);
  // Children hang from the middle of a couple, not from one of them.
  const coupleMid = new Map<number, number>();
  for (const [a, b] of s?.shape.edges ?? [])
    if (nodes[a] && nodes[b] && nodes[a][1] === nodes[b][1]) coupleMid.set(a, (nodes[a][0] + nodes[b][0]) / 2);
  const titleSize = name.length > 34 ? 58 : name.length > 22 ? 68 : 80;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)",
          color: CREAM,
          fontFamily: sans ? "Inter" : undefined,
          position: "relative",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 640, padding: "0 0 0 72px", gap: 22 }}>
          <div style={{ fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: GOLD }}>{kicker}</div>
          <div style={{ fontFamily: serif ? "Fraunces" : undefined, fontSize: titleSize, lineHeight: 1.04, letterSpacing: -1 }}>
            {name}
          </div>
          <div style={{ fontSize: 28, color: SAGE }}>{facts}</div>
        </div>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", right: 50, top: 80 }}>
          {(s?.shape.edges ?? []).map(([a, b], i) => {
            const [ax, ag] = nodes[a];
            const [bx, bg] = nodes[b];
            if (ag === bg)
              return <path key={i} d={`M${px(ax)} ${py(ag)} H${px(bx)}`} stroke={GOLD} strokeOpacity={0.7} strokeWidth={2.5} fill="none" />;
            const mid = (py(ag) + py(bg)) / 2;
            const from = px(coupleMid.get(a) ?? ax);
            return (
              <path
                key={i}
                d={`M${from} ${py(ag)} V${mid} H${px(bx)} V${py(bg)}`}
                stroke={GOLD}
                strokeOpacity={0.45}
                strokeWidth={2}
                fill="none"
              />
            );
          })}
          {nodes.map(([x, g], i) => (
            <circle key={i} cx={px(x)} cy={py(g)} r={r(g)} fill={g === 0 ? GOLD : CREAM} fillOpacity={g === 0 ? 1 : Math.max(0.55, 1 - g * 0.12)} />
          ))}
        </svg>
        <div style={{ position: "absolute", left: 72, bottom: 48, fontSize: 22, color: SAGE, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 10, height: 10, borderRadius: 10, background: GOLD }} />
          {HOST}
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      ...ogFonts([
        sans && { name: "Inter", data: sans, style: "normal" as const, weight: 500 as const },
        serif && { name: "Fraunces", data: serif, style: "normal" as const, weight: 500 as const },
      ]),
    }
  );
}
