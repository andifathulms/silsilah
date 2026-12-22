import { ArrowRight } from "lucide-react";
import PublicHeader from "@/components/chrome/PublicHeader";
import Footer from "@/components/landing/Footer";
import { StartLink } from "@/components/landing/parts";
import { CATALOG } from "@/lib/catalog-data";
import { fill, priceVars } from "@/lib/prices";

/** Every blog page: the landing's public header (with "Blog" current) and footer. The page brings its own
 * `<main id="isi">`, the header's skip target. Never the app's site header: it brings the i18n runtime. */
export function BlogShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bl">
      <PublicHeader locale="id" current="blog" />
      {children}
      <Footer locale="id" />
    </div>
  );
}

const CTA_TEXT =
  "Undang keluarga lewat WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak cucu. Gratis untuk {gratisPeople} orang dan {gratisGens} generasi.";

/** The call to start a tree that every blog page ends with; its button is the page's only filled one. */
export function BlogCta() {
  return (
    <section className="bl-cta" aria-labelledby="bl-cta-title">
      <div className="bl-cta-text">
        <h2 id="bl-cta-title" className="bl-h2">Mulai pohon keluarga Anda</h2>
        <p>{fill(CTA_TEXT, priceVars(CATALOG, "id"))}</p>
      </div>
      {/* Grid items: full width on a phone (DECISIONS §5.5), their own width beside the text from 760. */}
      <StartLink locale="id" className="btn btn-filled btn-lg">
        Buat pohon keluarga, gratis <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" />
      </StartLink>
    </section>
  );
}
