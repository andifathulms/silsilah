import { Check, Minus, ShieldCheck, UserCog, Users } from "lucide-react";
import { Fragment, Point, Sample, SectionHead, type SectionProps } from "./parts";

const ICON = { size: 24, strokeWidth: 1.75, "aria-hidden": true } as const;
/** A neutral placeholder pattern, not a real code (BOARDS §4.1 item 5). 1 = dark. */
const QR = "111011" + "100110" + "101001" + "011101" + "110010" + "101111";

export default function FamilySection({ c, f }: SectionProps) {
  const s = c.together;
  const cell = (text: string | undefined, yes: boolean) => (
    <td className={yes ? "is-yes" : undefined}>
      <span>{yes ? <Check size={16} strokeWidth={1.75} aria-hidden="true" /> : <Minus size={16} strokeWidth={1.75} aria-hidden="true" />}{f(text ?? s.yes)}</span>
    </td>
  );
  return (
    <section className="ld-section" id="family">
      <div className="ld-wrap ld-stack">
        <SectionHead eyebrow={s.eyebrow} title={s.title} lede={s.lede} />
        <div className="ld-family">
          <table className="ld-table ld-rights">
            <caption className="ld-h3">{s.caption}</caption>
            <thead>
              <tr>
                <th scope="col"><span className="ld-sr">{s.colRight}</span></th>
                <th scope="col">{s.colFree}</th>
                <th scope="col">{s.colPaid}<span className="ld-sr"> {s.colPaidMore}</span></th>
              </tr>
            </thead>
            <tbody>
              {s.rows.map((r) => <tr key={r.what}><th scope="row">{r.what}</th>{cell(r.free, !r.free)}{cell(r.paid, true)}</tr>)}
            </tbody>
          </table>
          <div className="ld-family-side">
            <Fragment sr={s.invite.sr} sample={<Sample c={c} />} head={<p className="ld-strong">{s.invite.title}</p>}>
              <p className="code">RAHMA-7K4PQ9</p>
              <div className="ld-invite">
                <svg className="ld-qr" width={96} height={96} viewBox="0 0 6 6" shapeRendering="crispEdges">
                  {[...QR].map((v, i) => v === "1" && <rect key={i} x={i % 6} y={Math.floor(i / 6)} width={1} height={1} />)}
                </svg>
                <div><p className="small">{s.invite.hint}</p><span className="btn">{s.invite.big}</span></div>
              </div>
            </Fragment>
            <Fragment className="ld-from-tablet" sr={s.history.sr} sample={<Sample c={c} />} head={<p className="ld-strong">{s.history.title}</p>}>
              <div>
                {s.history.rows.map((r) => (
                  <div key={r.what} className="ld-history"><div><p>{r.what}</p><p className="ld-muted">{r.when}</p></div><span className="btn btn-text">{s.history.undo}</span></div>
                ))}
              </div>
            </Fragment>
          </div>
        </div>
        <div className="ld-points">
          <Point icon={<Users {...ICON} />} {...s.points[0]} />
          <Point icon={<ShieldCheck {...ICON} />} {...s.points[1]} />
          <Point icon={<UserCog {...ICON} />} {...s.points[2]} />
        </div>
      </div>
    </section>
  );
}
