import type { Metadata } from "next";
import { fontVariables } from "./fonts";
import "./tokens.css";
import "./ui.css";
import "@/components/landing/landing.css";
import Button from "@/components/ui/Button";
import StateScreen from "@/components/ui/states/StateScreen";
import PublicHeader from "@/components/chrome/PublicHeader";
import Footer from "@/components/landing/Footer";

const T = {
  title: "Halaman tidak ditemukan",
  body: "Tautan ini mungkin salah ketik, sudah dipindahkan, atau dihapus.",
  home: "Ke beranda",
  trees: "Buka Pohon saya",
  blog: "Baca blog",
};

export const metadata: Metadata = {
  title: { absolute: `${T.title} · Jejak Silsilah` },
  robots: { index: false, follow: false },
};

/** Every unmatched URL (multiple root layouts need it, not-found.md). Indonesian, always light. */
export default function GlobalNotFound() {
  return (
    <html lang="id" data-theme="light" className={fontVariables} suppressHydrationWarning>
      <body>
        <div className="ld">
          <PublicHeader locale="id" />
          <main id="isi" className="page-narrow">
            <StateScreen
              title={T.title}
              body={T.body}
              actions={
                <>
                  <Button variant="filled" href="/">{T.home}</Button>
                  <Button variant="text" href="/trees">{T.trees}</Button>
                  <Button variant="text" href="/blog">{T.blog}</Button>
                </>
              }
            />
          </main>
          <Footer locale="id" />
        </div>
      </body>
    </html>
  );
}
