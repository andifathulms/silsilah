"use client";

import { useEffect, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { useI18n } from "@/lib/i18n";

/** "?" (spec-editor §8.1, navigation keys): the workspace's keys and the canvas keys phase 02 handles. */
export default function KeyboardHelp({ open, onClose, writes = false }: { open: boolean; onClose: () => void; writes?: boolean }) {
  const { t } = useI18n();
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    if (/mac|iphone|ipad/i.test(nav.userAgentData?.platform ?? navigator.platform)) setMod("⌘");
  }, []);
  const rows: [string[], string][] = [
    [[mod, "K"], t("keys.palette")],
    [["/"], t("keys.palette")],
    [["Home"], t("keys.you")],
    [["End"], t("keys.root")],
    [["C"], t("keys.centre")],
    [["1", "2", "3", "4"], t("keys.views")],
    [["F"], t("keys.fold")],
    [["I"], t("keys.inbox")],
    [["?"], t("keys.help")],
    [["Esc"], t("keys.close")],
    [["↑", "↓"], t("keys.parentChild")],
    [["←", "→"], t("keys.sameGen")],
    [["Enter"], t("keys.select")],
    [["Shift", "Enter"], t("keys.profile")],
    [["+", "−"], t("keys.zoomInOut")],
    [["0"], t("keys.fitAll")],
    [["↑", "↓", "←", "→"], t("keys.pan")],
  ];
  // Mengubah pohon (spec-editor §8.1): members with a write mode.
  const editing: [string[], string][] = [
    [["T"], t("keys.addFamily")],
    [["O", "P", "A", "S"], t("keys.addKinds")],
    [["U"], t("keys.edit")],
    [["W"], t("keys.wafat")],
    [["Delete"], t("keys.archive")],
    [[mod, "Z"], t("keys.undo")],
    [[mod, "Enter"], t("keys.save")],
  ];
  const list = (items: [string[], string][]) => (
    <dl className="keys">
      {items.map(([keys, what], i) => (
        <div key={i} style={{ display: "contents" }}>
          <dt>
            {keys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
          </dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <Dialog open={open} onClose={onClose} title={t("keys.title")}>
      {list(rows)}
      {writes && (
        <>
          <h3 className="keys-head">{t("keys.editing")}</h3>
          {list(editing)}
        </>
      )}
      <p className="pv-sub">{t("keys.foot", { mod })}</p>
    </Dialog>
  );
}
