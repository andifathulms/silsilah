import { buildVignette, ID, type VignetteKey } from "@/lib/landing-fixture";
import MiniTree, { type MiniLabel } from "./MiniTree";
import { Sample, SectionHead, type SectionProps } from "./parts";

const AHMAD = { id: ID.ahmad, text: "Ahmad Rahman" };
const NADIA = { id: ID.nadia, text: "Nadia" };
const RINA = { id: ID.rina, text: "Rina" };
const BUDI = { id: ID.budi, text: "Budi", below: true };
const CITRA = { id: ID.citra, text: "Citra", below: true };
const EKA = { id: ID.eka, text: "Eka", below: true };
/** Phone: two cards fit side by side, so the adopted child and the unknown parents are drawn as cards, with the ring and
 * the words their text names. Three do not: those two are overview bars, everyone in them named, with the chips. */
const PHONE: Record<VignetteKey, { k: number; labels?: MiniLabel[]; chipsFor?: number[] }> = {
  remarriage: { k: 0.565, labels: [NADIA, AHMAD, RINA, BUDI, CITRA, EKA], chipsFor: [ID.ahmad] },
  adopted: { k: 0.9 },
  halfsib: { k: 0.565, labels: [NADIA, AHMAD, RINA, CITRA, EKA], chipsFor: [ID.ahmad] },
  unknown: { k: 0.9 },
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
                  <div className="ld-phone"><MiniTree d={phone} w={348} h={240} locale={locale} {...PHONE[key]} /></div>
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
