import Link from "next/link";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { NavAuth, StartLink } from "@/components/landing/AuthLinks";
import "@/components/landing/landing.css";
import "./blog.css";

/** The landing page's header and footer, for /blog. Indonesian, like the
 * articles. */
export function BlogNav() {
  return (
    <header className="lp-nav">
      <div className="lp-wrap lp-nav-inner">
        <Link href="/" className="brand" aria-label="Jejak Silsilah">
          <Logo size={24} /> Jejak Silsilah
        </Link>
        <nav className="lp-links" aria-label="Utama">
          <Link href="/#features">Fitur</Link>
          <Link href="/#pricing">Harga</Link>
          <Link href="/blog" aria-current="page">Blog</Link>
        </nav>
        <div className="lp-nav-actions">
          <ThemeToggle />
          <NavAuth login="Masuk" start="Mulai gratis" open="Buka pohon saya" />
        </div>
      </div>
    </header>
  );
}

/** The closing band every blog page ends with: start a tree. */
export function BlogCta() {
  return (
    <section className="bl-cta">
      <div className="lp-wrap bl-cta-inner">
        <h2 className="lp-h2">Mulai pohon keluarga <em>Anda</em></h2>
        <p>Undang keluarga lewat WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak cucu. Gratis untuk 4 generasi.</p>
        <StartLink className="btn lp-btn-light lg">Mulai gratis →</StartLink>
      </div>
    </section>
  );
}

export function BlogFooter() {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer-grid">
        <div className="lp-footer-about">
          <span className="brand"><Logo size={22} className="on-dark" /> Jejak Silsilah</span>
          <p>Aplikasi pohon keluarga online untuk keluarga Indonesia. Dibuat di Indonesia.</p>
        </div>
        <nav aria-label="Produk">
          <h2>Produk</h2>
          <ul>
            <li><Link href="/#features">Fitur</Link></li>
            <li><Link href="/#pricing">Harga</Link></li>
            <li><Link href="/blog">Blog</Link></li>
          </ul>
        </nav>
        <nav aria-label="Bantuan">
          <h2>Bantuan</h2>
          <ul>
            <li><Link href="/#faq">Tanya jawab</Link></li>
            <li><Link href="/login">Masuk</Link></li>
            <li><Link href="/login?mode=register">Buat akun</Link></li>
          </ul>
        </nav>
        <nav aria-label="Ikuti">
          <h2>Ikuti</h2>
          <ul>
            <li><a href="/blog/rss.xml">RSS blog</a></li>
            <li><Link href="/en" hrefLang="en" lang="en">English</Link></li>
          </ul>
        </nav>
        <div className="lp-footer-legal">
          <span>© {new Date().getFullYear()} Jejak Silsilah</span>
          <span>Setiap keluarga punya cerita.</span>
        </div>
      </div>
    </footer>
  );
}
