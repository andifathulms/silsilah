import { Clock } from "lucide-react";
import Mark from "@/components/brand/Mark";
import { Fragment, Sample, SectionHead, type SectionProps } from "./parts";

export default function HowSteps({ c }: SectionProps) {
  const s = c.how;
  const sample = <Sample c={c} />;
  const fragments = [
    <Fragment key="1" sr={s.steps[0].sr} sample={sample} head={<><p className="ld-muted ld-from-tablet">{s.parents.step}</p><p className="ld-h3 ld-phone">{s.parents.q}</p></>}>
      <p className="ld-h3 ld-from-tablet">{s.parents.q}</p>
      <div className="ld-two">
        <span className="field"><b>{s.parents.father}</b><span className="input">Ahmad Rahman</span></span>
        <span className="field"><b>{s.parents.mother}</b><span className="input">Nadia</span></span>
      </div>
      <div className="ld-from-tablet"><span className="btn">{s.parents.next}</span></div>
    </Fragment>,
    <Fragment key="2" sr={s.steps[1].sr} sample={sample} className="ld-frag-link">
      <div className="ld-link-card">
        <span className="ld-link-thumb"><Mark size={32} tone="deep" /></span>
        <div><p className="ld-strong">{s.link.title}</p><p className="small tnum">{s.link.text}</p><div className="ld-link-foot"><p className="ld-muted">{c.footer.domain}</p><span className="ld-phone">{sample}</span></div></div>
      </div>
    </Fragment>,
    <Fragment key="3" sr={s.steps[2].sr} sample={sample} head={<span className="status is-pending"><Clock size={16} strokeWidth={1.75} />{s.proposal.status}</span>}>
      <div>
        <p className="ld-strong">{s.proposal.title}</p>
        <p className="small tnum">{s.proposal.change}</p>
        <p className="ld-muted ld-from-tablet">{s.proposal.note}</p>
      </div>
      <div className="ld-row ld-from-tablet"><span className="btn btn-danger">{s.proposal.reject}</span><span className="btn">{s.proposal.approve}</span></div>
    </Fragment>,
  ];
  return (
    <section className="ld-section" id="how">
      <div className="ld-wrap ld-stack">
        <SectionHead eyebrow={s.eyebrow} title={s.title} />
        <ol className="ld-steps">
          {s.steps.map((x, i) => (
            <li key={x.t}>
              <div className="ld-step-head"><span className="ld-step-no">{i + 1}</span><span className="ld-label tnum">{x.time}</span></div>
              <div className="ld-step-text"><h3 className="ld-h3">{x.t}</h3><p>{x.d}</p></div>
              {fragments[i]}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
