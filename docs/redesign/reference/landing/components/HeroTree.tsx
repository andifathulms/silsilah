import TreeScene from "@/components/tree-view/TreeScene";
import TreeLines from "@/components/tree-view/TreeLines";
import { buildHero } from "@/lib/landing-fixture";
import HeroTreeIsland from "./HeroTreeIsland";
import { Sample, type SectionProps } from "./parts";

/** Runs while the page is parsed, right after the tree: hides the tree until the fonts are ready (300 ms at most), then
 * lets it grow, once per session. Without JavaScript, with reduced motion or on a second visit the tree is simply there
 * (DECISIONS §7.5, §11.14). */
const REVEAL = `(function(){var h=document.documentElement,k="silsilah_reveal_/",s;
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
try{s=sessionStorage;if(s.getItem(k))return;s.setItem(k,"1")}catch(e){return}
h.setAttribute("data-hero","wait");var go=0;
function play(){if(go||h.getAttribute("data-hero")!=="wait")return;go=1;h.setAttribute("data-hero","play");
setTimeout(function(){h.removeAttribute("data-hero")},700)}
setTimeout(play,300);if(document.fonts)document.fonts.ready.then(play)})()`;

/** The hero's tree: the real renderer on the fictional Rahman family, Citra centred, Dewi picked. */
export default function HeroTree({ c, locale }: SectionProps) {
  const h = buildHero(locale);
  const onPath = new Set(h.paths[h.selectedId!]);
  const row = h.rows.map((ids, i) => ids.map((id) => `.ld-cam [data-node="${id}"]{--row:${i}}`).join("")).join("");
  return (
    <div className="ld-hero-card" role="group" aria-label={c.hero.card}>
      <div className="ld-hero-top"><Sample c={c} /><p className="ld-label">{c.familyName}</p></div>
      <HeroTreeIsland answers={h.answers} paths={h.paths} rows={h.rows} defaultId={h.selectedId!}>
        <style>{row}</style>
        <div className="ld-cam">
          <svg className="tree-svg" width={h.layout.width} height={h.layout.height} aria-hidden="true">
            {h.lines.map((l) => (
              <g key={l.id} data-seg={l.id} className={`grow-${l.grow}`} style={{ "--row": l.row, "--grow-from": l.from } as React.CSSProperties}>
                <TreeLines items={[onPath.has(l.id) ? { ...l.item, seg: { ...l.item.seg, onPath: true } } : l.item]} />
              </g>
            ))}
          </svg>
          <TreeScene
            layout={h.layout} people={new Map(h.people.map((p) => [p.id, p]))} relationships={h.relationships}
            preset="compact" locale={locale} privateMarks selectedId={h.selectedId} centredId={h.centredId}
            tabStopId={h.selectedId}
          />
        </div>
        <span className="ld-hero-sample"><Sample c={c} /></span>
      </HeroTreeIsland>
      <script dangerouslySetInnerHTML={{ __html: REVEAL }} />
    </div>
  );
}
