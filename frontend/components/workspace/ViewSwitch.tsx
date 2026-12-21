"use client";

import { Check, ChevronDown } from "lucide-react";
import type { TreeViewMode } from "@/components/tree-view/TreeView";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useBreakpoint } from "@/lib/breakpoints";
import { useI18n } from "@/lib/i18n";
import { treeWords } from "@/lib/tree-words";

export const VIEW_ORDER: TreeViewMode[] = ["lineage", "all", "ancestors", "descendants"];

/** The line pill: drawn only when the view does not show what the viewer would expect. */
export interface ViewPill {
  label: string;
  items: { label: string; onSelect: () => void }[];
}

export interface ViewSwitchProps {
  view: TreeViewMode;
  onChange: (v: TreeViewMode) => void;
  pill?: ViewPill | null;
}

/** "Garis keturunan · Semua · Leluhur · Keturunan" (DECISIONS §9 row 5, §11.16): from 760 a segmented control, below
 *  it a "Tampilan: {view}" menu. The line pill sits beside it (from 760) or inside that menu (below). */
export default function ViewSwitch({ view, onChange, pill }: ViewSwitchProps) {
  const { t, locale } = useI18n();
  const words = treeWords(locale);
  const phone = useBreakpoint() === "phone";

  if (phone) {
    const label = t("view.button", { view: words.views[view] });
    return (
      <Menu
        label={label}
        align="start"
        triggerClassName="btn"
        trigger={
          <>
            <span>{label}</span>
            <ChevronDown className="icon" aria-hidden />
          </>
        }
      >
        {VIEW_ORDER.map((v) => (
          <MenuItem key={v} icon={v === view ? <Check className="icon" aria-hidden /> : <span className="icon" aria-hidden />} onSelect={() => onChange(v)}>
            <span style={{ display: "grid" }}>
              <span>{words.views[v]}</span>
              <span className="menu-hint">{t(`view.hint.${v}`)}</span>
            </span>
          </MenuItem>
        ))}
        {pill && (
          <>
            <MenuSeparator />
            {pill.items.map((it) => (
              <MenuItem key={it.label} onSelect={it.onSelect}>{it.label}</MenuItem>
            ))}
          </>
        )}
      </Menu>
    );
  }

  return (
    <>
      <SegmentedControl
        label={words.viewsLabel}
        value={view}
        onChange={onChange}
        options={VIEW_ORDER.map((v) => ({ value: v, label: words.views[v] }))}
      />
      {pill && (
        <Menu
          label={pill.label}
          align="start"
          triggerClassName="btn wk-pill"
          trigger={
            <>
              <span>{pill.label}</span>
              <ChevronDown className="icon" aria-hidden />
            </>
          }
        >
          {pill.items.map((it) => (
            <MenuItem key={it.label} onSelect={it.onSelect}>{it.label}</MenuItem>
          ))}
        </Menu>
      )}
    </>
  );
}
