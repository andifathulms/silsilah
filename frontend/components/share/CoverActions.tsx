"use client";

import { useEffect } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import Dialog from "@/components/ui/Dialog";
import { useI18n } from "@/lib/i18n";
import { useShare } from "./ShareState";

/** The cover's section: it leaves upwards and fades (Appendix 1 #3), then is removed. Over the page while it shows. */
export function CoverLeave({ children }: { children: React.ReactNode }) {
  const { cover } = useShare();
  // The page under the cover does not scroll while the cover shows (05 Task 13.4).
  useEffect(() => {
    if (cover === "gone") return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [cover]);
  if (cover === "gone") return null;
  return (
    <section
      className={`cover${cover === "leaving" ? " is-leaving" : ""}`}
      data-theme="light"
      data-testid="share-cover"
      aria-labelledby="cover-title"
      inert={cover === "leaving"}
    >
      {children}
    </section>
  );
}

/**
 * "Lihat pohon keluarga" and "Saya yang mana?": plain links to the list without JavaScript; with it they open the tree.
 * The tree's code is not part of the page: it starts downloading when a finger or the focus reaches a button
 * (owner ruling, 21 Dec), and the cover leaves once it and the family are here.
 */
export function CoverActions() {
  const { t } = useI18n();
  const { leaveCover, opening, preload, open } = useShare();
  const go = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // a new tab still gets the list
    e.preventDefault();
    leaveCover();
  };
  return (
    <div className="cover-actions">
      <a
        className="btn btn-filled btn-lg"
        href="?v=daftar"
        onPointerDown={preload}
        onFocus={preload}
        onClick={go}
        aria-busy={opening || undefined}
      >
        {opening ? (
          <>
            <LoaderCircle className="spinner" size={16} aria-hidden />
            {t("cover.opening")}
          </>
        ) : (
          <>
            {t("cover.open")}
            <ArrowRight className="icon" aria-hidden />
          </>
        )}
      </a>
      {/* The picker opens over the cover; choosing a name opens the tree on that person (05 Task 18). */}
      <a
        className="btn btn-text"
        href="?v=daftar#cari"
        onPointerDown={preload}
        onFocus={preload}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          open("picker");
        }}
      >
        {t("cover.whoAmI")}
      </a>
    </div>
  );
}

/** "Selengkapnya" under the lock line: what a public link shows and hides. */
export function CoverMore() {
  const { t } = useI18n();
  const { open } = useShare();
  return (
    <button type="button" className="btn btn-text" onClick={() => open("privacy")}>
      {t("common.learnMore")}
    </button>
  );
}

/** The five privacy texts in a plain dialog; 05 Task 19 replaces it with the privacy sheet. */
export function PrivacyDialog() {
  const { t } = useI18n();
  const { sheet, close } = useShare();
  return (
    <Dialog
      open={sheet === "privacy"}
      onClose={close}
      title={t("privacy.title")}
      width={440}
      footer={<button type="button" className="btn" onClick={close}>{t("privacy.ok")}</button>}
    >
      <div className="privacy-text">
        <p>{t("privacy.visible")}</p>
        <p>{t("privacy.hidden")}</p>
        <p>{t("privacy.never")}</p>
        <p>{t("privacy.revoke")}</p>
      </div>
    </Dialog>
  );
}
