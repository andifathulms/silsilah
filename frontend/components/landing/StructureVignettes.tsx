import { buildVignette, ID, type VignetteKey } from "@/lib/landing-fixture";
import MiniTree, { type MiniLabel } from "./MiniTree";
import { Sample, SectionHead, type SectionProps } from "./parts";

const AHMAD = { id: ID.ahmad, text: "Ahmad Rahman" };
const NADIA = { id: ID.nadia, text: "Nadia" };
const RINA = { id: ID.rina, text: "Rina" };
/** Phone: the names that stand on the overview bars, and whose chips show (BOARDS §4.2 T-LP2 to T-LP5). */
const PHONE: Record<VignetteKey, { labels: MiniLabel[]; chipsFor: number[] }> = {
  remarriage: { labels: [NADIA, AHMAD, RINA], chipsFor: [ID.ahmad] },
  adopted: { labels: [AHMAD, RINA, { id: ID.fajar, text: "Fajar", below: true }], chipsFor: [ID.fajar] },
  halfsib: { labels: [NADIA, AHMAD, RINA, { id: ID.eka, text: "Eka" }], chipsFor: [] },
  unknown: { labels: [{ id: ID.gita, text: "Gita" }], chipsFor: [] },
};

/** "Bisa mencatat yang tak muat di bagan kertas.": four structures drawn by the app's renderer. */
export default function StructureVignettes({ c, locale }: SectionProps) {
  const s = c.structures;
  return (
    <section className="ld-section" aria-label={s.title}>
      <div className="ld-wrap ld-stack">
        <SectionHead title={s.title} lede={s.lede}><Sample c={c} /></SectionHead>
        <div className="ld-vignettes">
          {(Object.keys(PHONE) as VignetteKey[]).map((key) => {
            const phone = buildVignette(key, true);
            return (
              <article key={key} className="ld-card ld-vignette">
                <div className="ld-draw" aria-hidden="true">
                  <div className="ld-from-tablet"><MiniTree d={buildVignette(key, false)} w={512} h={300} k={0.9} locale={locale} /></div>
                  <div className="ld-phone"><MiniTree d={phone} w={348} h={220} k={0.565} locale={locale} {...PHONE[key]} /></div>
                </div>
                <div className="ld-vignette-text"><h3 className="ld-h3">{s.items[key].t}</h3><p>{s.items[key].d}</p></div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
