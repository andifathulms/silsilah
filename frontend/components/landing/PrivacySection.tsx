import { Ban, Download, Eye, Lock, UserCheck } from "lucide-react";
import { Point, Sample, SectionHead, type SectionProps } from "./parts";

const ICON = { size: 24, strokeWidth: 1.75, "aria-hidden": true } as const;

export default function PrivacySection({ c }: SectionProps) {
  const s = c.privacy;
  const lock = <Lock size={16} strokeWidth={1.75} aria-hidden="true" />;
  const row = (label: string, value: React.ReactNode) => <div key={label}><span className="ld-muted">{label}</span><span className="tnum">{value}</span></div>;
  return (
    <section className="ld-band" id="privacy">
      <div className="ld-wrap ld-privacy">
        <div className="ld-privacy-copy">
          <SectionHead eyebrow={s.eyebrow} title={s.title} lede={s.lede} />
          <div className="ld-point-list">
            <Point icon={<Eye {...ICON} />} {...s.points[0]} />
            <Point icon={<UserCheck {...ICON} />} {...s.points[1]} />
            <Point icon={<Ban {...ICON} />} {...s.points[2]} />
            <Point icon={<Download {...ICON} />} {...s.points[3]} />
          </div>
        </div>
        <div className="ld-compare" role="img" aria-label={s.compare}>
          <div className="ld-compare-cards">
            <div className="ld-compare-card">
              <p className="ld-label">{s.full}</p>
              <div className="ld-compare-photo"><span className="ld-initial">N</span></div>
              <div className="ld-compare-rows">{row(s.name, "Nadia")}{s.fields.map((x) => row(x.label, x.value))}</div>
            </div>
            <div className="ld-compare-card">
              <p className="ld-label">{s.redacted}</p>
              <div className="ld-compare-photo"><span className="ld-nophoto"><Lock size={24} strokeWidth={1.75} aria-hidden="true" /></span><span className="ld-muted">{s.photoHidden}</span></div>
              <div className="ld-compare-rows">{row(s.name, "Nadia")}{s.fields.map((x) => row(x.label, <span className="ld-private">{lock}{s.hidden}</span>))}</div>
            </div>
          </div>
          <Sample c={c} />
        </div>
      </div>
    </section>
  );
}
