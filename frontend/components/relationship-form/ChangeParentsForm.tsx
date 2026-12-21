"use client";

import { useEffect, useMemo, useState } from "react";
import { ChangeSet } from "@/lib/changes";
import { linkKindOf, type LinkKind } from "@/lib/composer";
import { GATES } from "@/lib/gates";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { reach } from "@/lib/person-search";
import { treeWords, wordFill } from "@/lib/tree-words";
import type { Person } from "@/lib/types";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";
import PersonPicker, { usePersonIndex, type Couple } from "@/components/ui/PersonPicker";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Switch from "@/components/ui/Switch";
import type { WorkspaceState } from "@/components/workspace/Workspace";
import { DialogFoot, useDialogSave } from "./dialog-save";
import { ViewAlert } from "@/components/workspace/views/MarriageView";

const KIND_LINE: Record<LinkKind, string> = { bio: "changeParents.nowBio", adopted: "changeParents.nowAdopted", raised: "changeParents.nowRaised" };

/**
 * "Ganti orang tua" (spec-editor §4.8): move a child, and everyone below them, to other parents of one kind; parents of
 * the other kinds stay. A couple from the tree, or two people chosen one by one. One bundle: every unlink first.
 */
export default function ChangeParentsForm({ ws, child, open, onClose }: { ws: WorkspaceState; child: Person; open: boolean; onClose: () => void }) {
  const { t, locale } = useI18n();
  const words = treeWords(locale);
  const { people, relationships } = ws;
  const index = usePersonIndex(people, relationships);
  const live = useMemo(() => relationships.filter((r) => !r._pending), [relationships]);
  const nameOf = (id: number) => {
    const p = index.byId.get(id);
    return p ? p.name : "";
  };

  // The child's parents by kind, as recorded now.
  const current = useMemo(() => {
    const out: Record<LinkKind, { id: number; rel: (typeof live)[number] }[]> = { bio: [], adopted: [], raised: [] };
    for (const r of live) if (r.type === "parent_child" && r.person_b === child.id) out[linkKindOf(r)].push({ id: r.person_a, rel: r });
    return out;
  }, [live, child.id]);
  const kinds: LinkKind[] = GATES.asuh ? ["bio", "adopted", "raised"] : ["bio", "adopted"];
  const startKind: LinkKind = (["bio", "adopted", "raised"] as LinkKind[]).find((k) => current[k].length > 0 && kinds.includes(k)) ?? "bio";
  const [kind, setKind] = useState<LinkKind>(startKind);

  // Who can't be chosen: the child's descendants and spouses (spec-editor §4.8).
  const exclude = useMemo(() => {
    const m = new Map<number, string>();
    const anchor = child.name;
    for (const id of reach(index.children, child.id)) m.set(id, t("picker.no.descendant", { anchor }));
    for (const id of index.spouses.get(child.id) ?? []) {
      const g = index.byId.get(id)?.gender;
      m.set(id, t("picker.no.already", { word: t(`composer.spouseWord.${g === "male" || g === "female" ? g : "none"}`), anchor }));
    }
    m.set(child.id, t("picker.no.self", { anchor }));
    return m;
  }, [index, child.id, child.name, t]);

  // Couples: two people married in the tree, or sharing a child. "{a} & {b}", "3 anak".
  const couples = useMemo(() => {
    const kids = new Map<string, Set<number>>();
    const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
    for (const r of live) if (r.type === "spouse") kids.set(key(r.person_a, r.person_b), kids.get(key(r.person_a, r.person_b)) ?? new Set());
    for (const [c, ps] of index.parents) {
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++) {
          const k = key(ps[i], ps[j]);
          if (!kids.has(k)) kids.set(k, new Set());
          kids.get(k)!.add(c);
        }
    }
    const out: Couple[] = [];
    for (const [k, set] of kids) {
      const [a, b] = k.split(",").map(Number) as [number, number];
      if (exclude.has(a) || exclude.has(b) || !index.byId.has(a) || !index.byId.has(b)) continue;
      // Husband first, as the tree stands them.
      const [x, y] = index.byId.get(b)?.gender === "male" && index.byId.get(a)?.gender !== "male" ? [b, a] : [a, b];
      const n = set.size;
      out.push({ ids: [x, y], label: `${fullName(index.byId.get(x)!)} & ${fullName(index.byId.get(y)!)}`, meta: n === 1 ? words.fold.child : wordFill(words.fold.children, { n }) });
    }
    return out.sort((p, q) => p.label.localeCompare(q.label));
  }, [live, index, exclude, words]);

  const [two, setTwo] = useState(false);
  const [picked, setPicked] = useState<{ ids: number[]; couple: Couple | null }>({ ids: [], couple: null });
  const [father, setFather] = useState<number | null>(null);
  const [mother, setMother] = useState<number | null>(null);
  const [married, setMarried] = useState(false);
  const chosen = two ? [father, mother].filter((x): x is number => x != null) : picked.ids;
  const pairMarried =
    father != null && mother != null && live.some((r) => r.type === "spouse" && ((r.person_a === father && r.person_b === mother) || (r.person_a === mother && r.person_b === father)));
  const askMarried = two && father != null && mother != null && !pairMarried;
  const save = useDialogSave(ws, onClose);
  const dirty = chosen.length > 0 || kind !== startKind;
  const setDirty = save.setDirty;
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  function build(): ChangeSet {
    const changes = new ChangeSet();
    const data = { is_biological: kind === "bio", nonbio_kind: kind === "bio" ? "" : kind } as const;
    const keep = new Set(chosen);
    // Every unlink first: the parent caps are checked op by op (spec-kinship §1.6).
    for (const { id, rel } of current[kind]) if (!keep.has(id)) changes.unlink(rel.id);
    for (const id of chosen) {
      if (current[kind].some((c) => c.id === id)) continue;
      const other = (["bio", "adopted", "raised"] as LinkKind[]).flatMap((k) => current[k]).find((c) => c.id === id);
      if (other) changes.updateRelationship(other.rel, data);
      else changes.link("parent_child", id, child.id, data);
    }
    if (askMarried && married) changes.link("spouse", father!, mother!);
    return changes;
  }

  function submit() {
    if (!chosen.length || save.busy) return;
    const changes = build();
    if (changes.empty) {
      onClose();
      return;
    }
    const names = chosen.map(nameOf).join(" & ");
    const summary = t("changeParents.doneFor", { name: child.name, names });
    void save.run(changes, { summary, pending: t("undo.pending", { summary: t("cr.titleEdit", { name: child.name }) }) });
  }

  const trusted = ws.tree?.my_write_mode === "trusted";
  const lines = (["bio", "adopted", "raised"] as LinkKind[])
    .filter((k) => current[k].length)
    .map((k) => t(KIND_LINE[k], { names: current[k].map((c) => nameOf(c.id)).join(" & ") }));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("changeParents.titleFor", { name: fullName(child) })}
      isDirty={() => dirty && !save.busy}
      footer={
        <DialogFoot
          save={save}
          submitLabel={ws.proposing || trusted ? t("composer.submit.propose") : t("changeParents.submit")}
          disabled={!chosen.length}
          onSubmit={submit}
        />
      }
    >
      <fieldset className="dlg-fields" disabled={save.readOnly}>
        <div className="dlg-lines">
          {lines.length ? lines.map((l) => <p key={l}>{l}</p>) : <p>{t("changeParents.none", { name: child.name })}</p>}
        </div>
        <div className="rc-group">
          <span className="rc-label">{t("composer.linkLabel")}</span>
          <SegmentedControl
            label={t("composer.linkLabel")}
            options={kinds.map((k) => ({ value: k, label: t(`composer.seg.${k}`) }))}
            value={kind}
            onChange={setKind}
          />
        </div>
        {two ? (
          <>
            <PersonPicker people={people} relationships={relationships} index={index} anchorId={child.id} label={t("composer.father")}
              value={father} onChange={setFather} exclude={exclude}
              impossible={(n) => t("picker.impossible", { n })} />
            <PersonPicker people={people} relationships={relationships} index={index} anchorId={child.id} label={t("composer.mother")}
              value={mother} onChange={setMother} exclude={exclude}
              impossible={(n) => t("picker.impossible", { n })} />
            {askMarried && <Switch checked={married} onChange={setMarried} label={t("composer.married")} />}
          </>
        ) : picked.couple ? (
          <div className="picker">
            <span className="picker-label" id="cp-couple-label">{t("changeParents.pick")}</span>
            <div className="picker-chip" role="group" aria-labelledby="cp-couple-label">
              <span className="picker-glyphs" aria-hidden>
                {picked.couple.ids.map((id) => <GenderGlyph key={id} gender={index.byId.get(id)?.gender ?? ""} size={16} />)}
              </span>
              <span className="picker-name" title={picked.couple.label}>{picked.couple.label}</span>
              <span className="picker-years">{picked.couple.meta}</span>
              <IconButton kind="close" size={ws.isPhone ? 48 : 40} label={t("picker.clear", { name: picked.couple.label })}
                onClick={() => setPicked({ ids: [], couple: null })} />
            </div>
          </div>
        ) : (
          <PersonPicker
            people={people}
            relationships={relationships}
            index={index}
            anchorId={child.id}
            label={t("changeParents.pick")}
            placeholder={t("changeParents.pickPh")}
            value={picked.ids.length === 1 ? picked.ids[0] : null}
            onChange={(id) => setPicked({ ids: id == null ? [] : [id], couple: null })}
            couples={couples}
            onCouple={(c) => setPicked({ ids: [...c.ids], couple: c })}
            exclude={exclude}
            impossible={(n) => t("picker.impossible", { n })}
            autoFocus={!ws.isPhone}
          />
        )}
        <div>
          <Button variant="text" size={ws.isPhone ? 48 : 40} onClick={() => {
            setTwo((v) => !v);
            setPicked({ ids: [], couple: null });
            setFather(null);
            setMother(null);
            setMarried(false);
          }}>
            {two ? t("changeParents.pickCouple") : t("changeParents.pickTwo")}
          </Button>
        </div>
        <p className="rc-muted">{t("changeParents.hint", { name: child.name })}</p>
        {trusted && <p className="rc-muted">{t("link.needsReview")}</p>}
      </fieldset>
      <ViewAlert text={save.alert} />
    </Dialog>
  );
}
