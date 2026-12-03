"use client";

import { useState } from "react";
import { Check, ChevronDown, LayoutGrid } from "lucide-react";
import { api } from "@/lib/api";
import type { Tree } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import Menu, { MenuItem, MenuSeparator } from "@/components/ui/Menu";

/** The tree's own name in the top bar; opens a list of your other trees. It
 * never shrinks away (it used to collapse to nothing next to "Pohon saya"). */
export default function TreeSwitcher({ currentId, name }: { currentId: number; name: string }) {
  const { t } = useI18n();
  const [trees, setTrees] = useState<Tree[] | null>(null);
  return (
    <Menu
      label={t("tree.switchTree")}
      triggerClassName="ghost ws-switch"
      onOpenChange={(open) => {
        if (open && trees === null) api.listTrees().then(setTrees).catch(() => setTrees([]));
      }}
      trigger={
        <>
          <h1 className="ws-title truncate" title={name}>{name}</h1>
          <ChevronDown size={15} className="muted" />
        </>
      }
    >
      {(trees ?? []).map((tr) => (
        <MenuItem key={tr.id} href={`/trees/${tr.id}`} icon={tr.id === currentId ? <Check size={16} /> : <span style={{ width: 16 }} />}>
          {tr.name}
        </MenuItem>
      ))}
      {trees === null && <MenuItem disabled>{t("common.loading")}</MenuItem>}
      <MenuSeparator />
      <MenuItem href="/trees" icon={<LayoutGrid size={16} />}>{t("tree.allTrees")}</MenuItem>
    </Menu>
  );
}
