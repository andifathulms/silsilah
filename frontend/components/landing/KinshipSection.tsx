import { ArrowUp } from "lucide-react";
import { buildKinRows } from "@/lib/landing-fixture";
import { Sample, SectionHead, type SectionProps } from "./parts";

export default function KinshipSection({ c, locale }: SectionProps) {
  const s = c.kinship;
  return (
    <section className="ld-section" id="kinship">
      <div className="ld-wrap ld-kinship">
        <div className="ld-kinship-copy">
          <SectionHead eyebrow={s.eyebrow} title={s.title} lede={s.lede} />
          <p className="ld-muted">{s.note}</p>
          <a href="#top" className="btn btn-text ld-flush">{s.link} <ArrowUp size={20} strokeWidth={1.75} aria-hidden="true" /></a>
        </div>
        <div className="ld-kinship-table">
          <div className="ld-row"><Sample c={c} /><p className="ld-label">{c.familyName}</p></div>
          {/* Explicit roles: below 760 the rows are grids, which would otherwise drop the table's semantics. */}
          <table className="ld-table ld-kin" role="table">
            <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{s.colPair}</th><th scope="col" role="columnheader">{s.colTerm}</th><th scope="col" role="columnheader">{s.colCall}</th></tr></thead>
            <tbody role="rowgroup">
              {buildKinRows(locale, s.pair).map((r) => (
                <tr key={r.pair} role="row"><th scope="row" role="rowheader">{r.pair}</th><td role="cell">{r.term}</td><td role="cell" lang="id" className="ld-call">{r.call}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
