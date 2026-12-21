"use client";

import type { RefObject } from "react";
import { LocateFixed, Maximize, Minus, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import { K_MAX, K_MIN } from "@/components/tree-view/camera";
import type { TreeCameraHandle } from "@/components/tree-view/TreeView";
import { useBreakpoint } from "@/lib/breakpoints";
import { useI18n } from "@/lib/i18n";
import { treeWords } from "@/lib/tree-words";

export interface ZoomBarProps {
  camera: RefObject<TreeCameraHandle | null>;
  k: number;
  /** False below 760 and, in the workspace, from 1024 to 1279 (§9 row 24, §12.10, §12.12). */
  showReadout: boolean;
  /** Renders "Ke Anda" beside the bar: a text button from 760, an icon-only 48 x 48 button below (§12.17). */
  toMe?: () => void;
}

/**
 * The zoom bar (DECISIONS §9 row 24, §12.7, §12.10; the kit recipe `zoomBar`): minus, the readout, plus and "Lihat
 * semua", with "Ke Anda" beside it.
 */
export default function ZoomBar({ camera, k, showReadout, toMe }: ZoomBarProps) {
  const { locale } = useI18n();
  const words = treeWords(locale);
  const phone = useBreakpoint() === "phone";
  return (
    <div className="zoom-wrap">
      {toMe && (
        <span className="zoom-float">
          {phone ? (
            <button type="button" className="btn to-me" aria-label={words.zoom.toMe} title={words.zoom.toMe} onClick={toMe}>
              <LocateFixed size={20} aria-hidden="true" />
            </button>
          ) : (
            <Button variant="outline" icon={LocateFixed} onClick={toMe}>{words.zoom.toMe}</Button>
          )}
        </span>
      )}
      <div role="toolbar" aria-label={words.zoom.toolbar} className="zoom-bar" data-testid="zoom-bar">
        <button type="button" className="icon" aria-label={words.zoom.zoomOut} disabled={k <= K_MIN}
          onClick={() => camera.current?.zoomBy(-1)}>
          <Minus size={20} aria-hidden="true" />
        </button>
        {showReadout && <span className="read" aria-live="polite">{Math.round(k * 100)}%</span>}
        <button type="button" className="icon" aria-label={words.zoom.zoomIn} disabled={k >= K_MAX}
          onClick={() => camera.current?.zoomBy(1)}>
          <Plus size={20} aria-hidden="true" />
        </button>
        <span className="sep" aria-hidden="true" />
        <button type="button" className="text" onClick={() => camera.current?.fitAll()}>
          <Maximize size={20} aria-hidden="true" />
          {words.zoom.fitAll}
        </button>
      </div>
    </div>
  );
}
