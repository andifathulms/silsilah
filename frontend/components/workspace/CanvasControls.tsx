"use client";

import type { RefObject } from "react";
import { useBreakpoint } from "@/lib/breakpoints";
import Legend from "@/components/tree-view/Legend";
import ZoomBar from "@/components/tree-view/ZoomBar";
import type { TreeCameraHandle, TreeViewMode } from "@/components/tree-view/TreeView";
import ViewSwitch, { type ViewPill } from "./ViewSwitch";

export interface CanvasControlsProps {
  view: TreeViewMode;
  onView: (v: TreeViewMode) => void;
  pill: ViewPill | null;
  /** Pemilik and Kontributor see every mark; Pembaca the redacted legend (§12.17). */
  member: boolean;
  camera: RefObject<TreeCameraHandle | null>;
  k: number;
  /** From 1280 (JS only, §12.10). */
  wide: boolean;
  toMe?: () => void;
  /** Phones: the sheet stands at half or full and covers the bottom groups. */
  covered: boolean;
  /** Which group to render: the view switch goes before the tree and the bottom groups after the context bar, so Tab
   *  meets them in spec-editor §11.1's order. */
  part: "top" | "bottom";
}

/**
 * The controls on the canvas in their final places (DECISIONS §12.10): the view switch top-left, "Keterangan"
 * bottom-left, the zoom bar with "Ke Anda" bottom-right; on phones one row above the sheet's peek.
 */
export default function CanvasControls({ view, onView, pill, member, camera, k, wide, toMe, covered, part }: CanvasControlsProps) {
  const bp = useBreakpoint();
  const phone = bp === "phone";
  const cover = phone && covered ? " is-covered" : "";
  if (part === "top")
    return (
      <div className="wk-float wk-top-left">
        <ViewSwitch view={view} onChange={onView} pill={pill} />
      </div>
    );
  return (
    <>
      <div className={`wk-float wk-bottom-left${cover}`}>
        <span className="wk-legend">
          <Legend audience={member ? "member" : "redacted"} leluhur={view === "ancestors"} presentation={phone ? "sheet" : "popover"} />
        </span>
      </div>
      <div className={`wk-float wk-bottom-right${cover}`}>
        <ZoomBar camera={camera} k={k} showReadout={bp === "tablet" || (bp === "desktop" && wide)} toMe={toMe} />
      </div>
    </>
  );
}
