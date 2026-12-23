import { ArrowRight, Cake, Calendar, FileDown, FileText, Image, MapPin, Mic, Minus, Plus } from "lucide-react";
import { buildPoster, ID } from "@/lib/landing-fixture";
import { fill } from "@/lib/prices";
import MiniTree from "./MiniTree";
import { Fragment, Point, Sample, SectionHead, StartLink, type SectionProps } from "./parts";

const ICON = { size: 24, strokeWidth: 1.75, "aria-hidden": true } as const;

/** Heritage and print: what families lose, what they keep here, and the poster. */
export default function HeritageSection({ c, locale }: SectionProps) {
  const s = c.heritage;
  const p = c.print;
  const poster = buildPoster();
  const n = { gens: String(poster.generations), people: String(poster.people.length) };
  const sample = <Sample c={c} />;
  const icons = [<Mic key="m" {...ICON} />, <Image key="i" {...ICON} />, <FileText key="f" {...ICON} />];
  const fragments = [
    <Fragment key="1" sr={s.items[0].sr} sample={sample} head={<span className="tag">{s.story.tag}</span>}>
      <div><p className="ld-strong">{s.story.title}</p><p className="ld-muted">{s.story.on}</p></div>
      <p className="tnum">{s.story.text}</p>
    </Fragment>,
    <Fragment key="2" sr={s.items[1].sr} sample={sample} head={<p className="ld-label">{s.memory.label}</p>}>
      <p className="ld-ink">{s.memory.text}</p><p className="ld-muted">{s.memory.by}</p>
    </Fragment>,
    <Fragment key="3" sr={s.items[2].sr} sample={sample} head={<p className="ld-strong">{s.source.title}</p>}>
      <div className="tnum"><p className="ld-ink">{s.source.a}</p><p className="ld-muted">{s.source.aSource}</p></div>
      <div className="tnum ld-ruled"><p className="ld-ink">{s.source.b}</p><p className="ld-muted">{s.source.bSource}</p></div>
    </Fragment>,
  ];
  const also = [Calendar, Cake, MapPin, FileDown];
  return (
    <section className="ld-section" id="heritage">
      <div className="ld-wrap ld-stack">
        <SectionHead eyebrow={s.eyebrow} title={s.title} />
        {/* Phone: the same three, folded like the questions. */}
        <div className="ld-fold ld-faq-list ld-phone">
          {s.items.map((x, i) => (
            <details key={x.where}>
              <summary><h3>{x.where}</h3><Plus size={20} strokeWidth={1.75} aria-hidden="true" /></summary>
              <div className="ld-fold-body"><p>{x.d}</p><Point icon={icons[i]} b={x.b} t={x.t} /></div>
            </details>
          ))}
        </div>
        <div className="ld-heritage">
          {s.items.map((x, i) => (
            <article key={x.where} className="ld-card ld-loss">
              <h3 className="ld-h3">{x.where}</h3>
              <p>{x.d}</p>
              <p className="ld-risk"><Minus size={16} strokeWidth={1.75} aria-hidden="true" />{x.risk}</p>
              <div className="ld-ruled"><Point icon={icons[i]} b={x.b} t={x.t} /></div>
              <div className="ld-from-tablet">{fragments[i]}</div>
            </article>
          ))}
        </div>
        <div className="ld-also">
          <h3 className="ld-h3">{s.also}</h3>
          <ul>{s.alsoItems.map((t, i) => { const I = also[i]; return <li key={t} className="tnum"><I size={20} strokeWidth={1.75} aria-hidden="true" />{t}</li>; })}</ul>
        </div>
        <div className="ld-print" id="print">
          <div className="ld-poster poster-sheet" role="img" aria-label={fill(p.poster, n)}>
            <div><p className="ld-poster-title">{c.familyName}</p><p className="ld-muted tnum ld-from-tablet">{fill(p.counts, n)}</p></div>
            <div className="ld-from-tablet">
              <MiniTree d={poster} w={248} h={256} k={248 / poster.layout.width} locale={locale} paper labels={[{ id: ID.rahman, text: "H. Bapak Rahman" }, { id: ID.nadia, text: "Nadia" }, { id: ID.budi, text: "Budi" }]} />
            </div>
            <div className="ld-phone"><MiniTree d={poster} w={138} h={140} k={138 / poster.layout.width} locale={locale} paper /></div>
            <p className="ld-muted"><span className="ld-from-tablet">{p.made}</span><span className="ld-phone">{c.footer.domain}</span></p>
          </div>
          <div className="ld-print-head"><p className="ld-label">{p.eyebrow}</p><h3 className="h2">{p.title}</h3></div>
          <div className="ld-print-body">
            <p>{p.lede}</p>
            <ul className="ld-prices tnum">
              {p.items.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <StartLink locale={locale} className="btn btn-text ld-flush">{p.link} <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" /></StartLink>
          </div>
        </div>
      </div>
    </section>
  );
}
