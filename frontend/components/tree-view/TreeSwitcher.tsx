"use client";

import { useState } from "react";
import { Check, ChevronDown, LayoutGrid } from "lucide-react";
import { api } from "@/lib/api";
import type { Tree } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";

/** The tree's own name in the top bar; opens a list of your other trees (spec-editor §2.2 item 2). The name is not the
 *  page's h1: the workspace has a visually hidden "Pohon {tree}". */
export default function TreeSwitcher({ currentId, name }: { currentId: number; name: string }) {
  const { t } = useI18n();
  const [trees, setTrees] = useState<Tree[] | null>(null);
  return (
    <Menu
      label={`${name}, ${t("tree.switchTree")}`}
      title={name}
      align="start"
      triggerClassName="wk-switch"
      onOpenChange={(open) => {
        if (open && trees === null) api.listTrees().then(setTrees).catch(() => setTrees([]));
      }}
      trigger={
        <>
          <span>{name}</span>
          <ChevronDown size={20} aria-hidden />
        </>
      }
    >
      {(trees ?? []).map((tr) => {
        const current = tr.id === currentId;
        const count = tr.people_count != null ? t("tree.people", { count: tr.people_count }) : null;
        return (
          <MenuItem
            key={tr.id}
            href={`/trees/${tr.id}`}
            icon={current ? <Check size={20} aria-hidden /> : <span style={{ width: 20, flex: "none" }} aria-hidden />}
            hint={current ? [count, t("workspace.current")].filter(Boolean).join(" · ") : count}
          >
            {tr.name}
          </MenuItem>
        );
      })}
      {trees === null && <MenuItem disabled>{t("common.loading")}</MenuItem>}
      <MenuSeparator />
      <MenuItem href="/trees" icon={<LayoutGrid size={20} aria-hidden />}>{t("tree.allTrees")}</MenuItem>
    </Menu>
  );
}
