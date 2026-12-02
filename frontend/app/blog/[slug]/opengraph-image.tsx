import { ImageResponse } from "next/og";
import { fetchArticle, fetchImageDataUrl } from "@/lib/blog-server";
import { OG_SIZE, loadFont, ogFonts } from "@/lib/og-image";
import { SITE_URL } from "@/lib/site";

const HOST = SITE_URL.replace(/^https?:\/\//, "");

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Artikel di blog Silsilah";

/** An article's link preview: its title and category on the forest card,
 * with the cover on the right when it has one. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await fetchArticle(slug);
  const a = found && found !== "missing" ? found : null;
  const title = a?.title ?? "Blog Silsilah";
  const kicker = a ? a.category_label : "Cerita keluarga, adat, dan leluhur";
  const foot = a ? `${a.reading_minutes} menit baca` : "";
  const cover = a ? await fetchImageDataUrl(a.cover) : null;
  const [serif, sans] = await Promise.all([
    loadFont("Fraunces:wght@500", title),
    loadFont("Inter:wght@500", `Silsilah · Blog${kicker.toUpperCase()}${HOST}/blog· ${foot}`),
  ]);
  const textW = cover ? 640 : 1000;
  const fontSize = title.length > 90 ? 44 : title.length > 60 ? 52 : 62;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "radial-gradient(120% 120% at 0% 0%, #1a6b4c 0%, #14503a 45%, #0b241a 100%)",
          color: "#f5ecd6",
          fontFamily: sans ? "Inter" : undefined,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 64px", width: textW + 128 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: "#e8d9ad" }}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#e0b84c" strokeWidth="1.7" strokeLinecap="round">
              <circle cx="12" cy="5" r="2.4" />
              <circle cx="5.5" cy="19" r="2.4" />
              <circle cx="18.5" cy="19" r="2.4" />
              <path d="M12 7.4V12M5.5 16.6V14a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2.6" />
            </svg>
            Silsilah · Blog
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ fontSize: 22, letterSpacing: 2, textTransform: "uppercase", color: "#e0b84c" }}>{kicker}</div>
            <div style={{ fontFamily: serif ? "Fraunces" : undefined, fontSize, lineHeight: 1.12, maxWidth: textW }}>
              {title}
            </div>
          </div>
          <div style={{ display: "flex", gap: 18, fontSize: 22, color: "#b9cfc2" }}>
            <span>{HOST}/blog</span>
            {foot && <span>· {foot}</span>}
          </div>
        </div>
        {cover && (
          <div style={{ display: "flex", flex: 1, padding: "40px 40px 40px 0" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt="" width={392} height={550} style={{ objectFit: "cover", borderRadius: 18, width: "100%", height: "100%" }} />
          </div>
        )}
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
