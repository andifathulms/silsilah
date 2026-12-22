"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import IconButton from "./IconButton";

export interface LightboxImage {
  src: string;
  alt: string;
  caption?: string;
}
export interface LightboxProps {
  images: LightboxImage[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  /** Beside the close button: the app's ⋯ with "Hapus foto" (07 Task 26). */
  actions?: React.ReactNode;
}

const SWIPE = 48;

/** Row 35 (DECISIONS §9, §12.7): photos full screen on the toast's dark backdrop, no blur. Arrows, buttons from 760 and
 *  a swipe move between them; the ends do not wrap. Pinch zoom is the browser's own. Focus returns to the opener. */
export default function Lightbox({ images, index, onIndexChange, onClose, actions }: LightboxProps) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const latest = useRef({ index, onIndexChange, onClose, n: images.length });
  useEffect(() => {
    latest.current = { index, onIndexChange, onClose, n: images.length };
  });
  const img = images[index];
  const first = index <= 0;
  const last = index >= images.length - 1;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>(".lightbox-close")?.focus();
    const drop = pushLayer(() => latest.current.onClose());
    return () => {
      drop();
      if (el.open) el.close();
      opener?.focus?.();
    };
  }, []);

  // The neighbours load before they are asked for.
  useEffect(() => {
    for (const i of [index - 1, index + 1]) {
      const n = images[i];
      if (n) new Image().src = n.src;
    }
  }, [index, images]);

  const go = (step: -1 | 1) => {
    const { index: i, n, onIndexChange: change } = latest.current;
    const next = i + step;
    if (next >= 0 && next < n) change(next);
  };
  if (!img) return null;
  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={img.caption || img.alt}
      onCancel={(e) => {
        e.preventDefault(); // Escape and Back go through lib/layers.ts
        latest.current.onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        else if (e.key === "ArrowRight") go(1);
      }}
    >
      <span className="lightbox-close">
        {actions}
        <IconButton kind="close" label={t("common.close")} onClick={onClose} />
      </span>
      <figure
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s || images.length < 2) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.src} alt={img.alt} />
        <figcaption>
          {img.caption && <span>{img.caption}</span>}
          {images.length > 1 && <span className="num">{t("lightbox.count", { n: index + 1, of: images.length })}</span>}
        </figcaption>
      </figure>
      {images.length > 1 && (
        <>
          <button type="button" className="icon-btn lightbox-nav is-prev" aria-label={t("lightbox.prev")} title={t("lightbox.prev")} disabled={first} onClick={() => go(-1)}>
            <ChevronLeft className="icon" aria-hidden />
          </button>
          <button type="button" className="icon-btn lightbox-nav is-next" aria-label={t("lightbox.next")} title={t("lightbox.next")} disabled={last} onClick={() => go(1)}>
            <ChevronRight className="icon" aria-hidden />
          </button>
        </>
      )}
    </dialog>
  );
}
