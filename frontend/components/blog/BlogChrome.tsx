import PublicHeader from "@/components/chrome/PublicHeader";
import Footer from "@/components/landing/Footer";
import { StartLink } from "@/components/landing/parts";

/** The public header and footer, for /blog. Indonesian, like the articles. */
export function BlogNav() {
  return <PublicHeader locale="id" current="blog" />;
}

/** The closing band every blog page ends with: start a tree. */
export function BlogCta() {
  return (
    <section className="bl-cta">
      <div className="lp-wrap bl-cta-inner">
        <h2 className="lp-h2">Mulai pohon keluarga Anda</h2>
        <p>Undang keluarga lewat WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak cucu. Gratis untuk 4 generasi.</p>
        <StartLink locale="id" className="btn btn-deep btn-lg">Mulai gratis</StartLink>
      </div>
    </section>
  );
}

export function BlogFooter() {
  return <Footer locale="id" />;
}
