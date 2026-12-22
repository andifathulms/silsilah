"use client";

import { useEffect, useState } from "react";
import { ChangeSet } from "@/lib/changes";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person, PersonFamily } from "@/lib/types";
import Button from "@/components/ui/Button";
import type { WorkspaceState } from "./Workspace";

/** CONTRACTS §8.1: "Bukan" or "Ibu tiri" for this child and this suggested parent, remembered per browser. */
const storageKey = (treeId: number, childId: number, suggestedId: number) =>
  `silsilah_coparent_no_${treeId}_${childId}_${suggestedId}`;

/** The server's "Saran hubungan" (spec-kinship §1.10): a parent's spouse who may also be this child's parent. Null when
 *  there is none, when the person is not in the tree, or when this browser already answered no. Read after mount. */
export function useCoParentSuggestion(ws: WorkspaceState, child: Person, family: PersonFamily | null) {
  const s = family?.suggestions.co_parents[0];
  const suggested = s ? ws.people.find((p) => p.id === s.suggested) ?? null : null;
  const key = suggested ? storageKey(ws.treeId, child.id, suggested.id) : null;
  const [answered, setAnswered] = useState<Set<string>>(() => new Set());
  const [stored, setStored] = useState<string | null>(null);
  useEffect(() => {
    let v: string | null = null;
    try {
      v = key ? localStorage.getItem(key) : null;
    } catch {
      v = null;
    }
    setStored(key && v === "1" ? key : null);
  }, [key]);
  const hidden = !key || stored === key || answered.has(key);
  const dismiss = () => {
    if (!key) return;
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* private mode: asked again next time */
    }
    setAnswered((a) => new Set(a).add(key));
  };
  return hidden || !suggested ? null : { suggested, dismiss };
}

/** "Apakah Yuni juga ibu kandung Rizal?" with "Ya, ibu kandung", "Ibu tiri" and "Bukan". A step-parent is derived, so
 *  only "Ya" sends something. */
export default function CoParentQuestion({
  ws, child, suggested, dismiss,
}: { ws: WorkspaceState; child: Person; suggested: Person; dismiss: () => void }) {
  const { t } = useI18n();
  const sex = suggested.gender === "female" ? "Female" : suggested.gender === "male" ? "Male" : "None";
  const yes = () =>
    void ws.saveChanges(new ChangeSet().link("parent_child", suggested.id, child.id, { is_biological: true }), {
      summary: t("link.done.bio", { child: fullName(child), of: fullName(suggested) }),
    });
  return (
    <div className="pv-coparent">
      <p>{t(`family.askBirthParent${sex}`, { name: fullName(suggested), child: fullName(child) })}</p>
      <div className="pv-coparent-actions">
        <Button size={40} onClick={yes}>{t(`family.yes${sex}`)}</Button>
        <Button size={40} onClick={dismiss}>{t(`family.step${sex}`)}</Button>
        <Button size={40} variant="text" onClick={dismiss}>{t("family.no")}</Button>
      </div>
    </div>
  );
}
