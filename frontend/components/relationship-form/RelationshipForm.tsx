"use client";

import { useEffect, useMemo, useState } from "react";
import { ChangeSet } from "@/lib/changes";
import { linkKindOf, NO_DATE, type LinkKind } from "@/lib/composer";
import { GATES } from "@/lib/gates";
import { useI18n } from "@/lib/i18n";
import { reach } from "@/lib/person-search";
import Dialog from "@/components/ui/Dialog";
import PersonPicker, { usePersonIndex } from "@/components/ui/PersonPicker";
import SegmentedControl from "@/components/ui/SegmentedControl";
import type { WorkspaceState } from "@/components/workspace/Workspace";
import { ViewAlert } from "@/components/workspace/views/MarriageView";
import MarriageForm, { effectiveEnd, endBeforeStart, type MarriageValues } from "./MarriageForm";
import { DialogFoot, useDialogSave } from "./dialog-save";

type Role = "parent" | "child" | "spouse";
/** How many parents of each kind a child may have (people/rules.py LIMITS). */
const LIMIT: Record<LinkKind, number> = { bio: 2, adopted: 2, raised: 4 };

/**
 * "Hubungkan dua orang" (spec-editor §4.13): a sentence, so the direction is never in doubt: "[A] adalah [Orang tua ·
 * Anak · Pasangan] dari [B]". The link rules the server applies are checked first, in its own words.
 */
export default function RelationshipForm({ ws, anchorId, open, onClose }: { ws: WorkspaceState; anchorId: number | null; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { people, relationships } = ws;
  const index = usePersonIndex(people, relationships);
  const [first, setFirst] = useState<number | null>(anchorId != null && anchorId > 0 ? anchorId : null);
  const [second, setSecond] = useState<number | null>(null);
  const [role, setRole] = useState<Role>("parent");
  const [kind, setKind] = useState<LinkKind>("bio");
  const [marriage, setMarriage] = useState<MarriageValues>({ start: NO_DATE, end: null, status: "married", died: null });
  const [badDate, setBadDate] = useState<Record<string, boolean>>({});
  const save = useDialogSave(ws, onClose);
  const dirty = second != null || role !== "parent" || first !== (anchorId ?? null);
  const setDirty = save.setDirty;
  useEffect(() => setDirty(dirty), [dirty, setDirty]);
  const setAlert = save.setAlert;
  useEffect(() => setAlert(null), [first, second, role, kind, setAlert]);

  const a = first != null ? index.byId.get(first) ?? null : null;
  const b = second != null ? index.byId.get(second) ?? null : null;
  const kinds: LinkKind[] = GATES.asuh ? ["bio", "adopted", "raised"] : ["bio", "adopted"];
  // parent_child: person_a is the parent.
  const parent = role === "parent" ? a : b;
  const child = role === "parent" ? b : a;
  const live = useMemo(() => relationships.filter((r) => !r._pending), [relationships]);

  /** The server's refusal for this link, before any request, in its order (people/rules.py check_relationship). */
  function refusal(): string | null {
    if (!a || !b) return null;
    if (a.id === b.id) return t("error.self_link");
    if (role === "spouse") {
      if (live.some((r) => r.type === "spouse" && ((r.person_a === a.id && r.person_b === b.id) || (r.person_a === b.id && r.person_b === a.id))))
        return t("error.duplicate_link");
      if (reach(index.parents, a.id).has(b.id) || reach(index.parents, b.id).has(a.id)) return t("error.direct_line_spouse", { a: a.name, b: b.name });
      return null;
    }
    const p = parent!;
    const c = child!;
    if (live.some((r) => r.type === "parent_child" && r.person_a === p.id && r.person_b === c.id)) return t("error.duplicate_link");
    const above = reach(index.parents, p.id);
    if (above.has(c.id)) return t("error.cycle", { a: p.name, b: c.name });
    // No parent link that puts an existing couple on one line.
    const up = new Set([...above, p.id]);
    const down = new Set([...reach(index.children, c.id), c.id]);
    const clash = live.find((r) => r.type === "spouse" && ((up.has(r.person_a) && down.has(r.person_b)) || (down.has(r.person_a) && up.has(r.person_b))));
    if (clash) {
      const x = index.byId.get(clash.person_a);
      const y = index.byId.get(clash.person_b);
      if (x && y) return t("error.direct_line_spouse", { a: x.name, b: y.name });
    }
    const same = live.filter((r) => r.type === "parent_child" && r.person_b === c.id && index.byId.has(r.person_a) && linkKindOf(r) === kind).length;
    if (same >= LIMIT[kind])
      return kind === "raised"
        ? t("error.too_many_parents.raised", { child: c.name })
        : t("error.too_many_parents", { child: c.name, kind_word: t(`error.word.${kind}`) });
    return null;
  }

  function preview(): string | null {
    if (!a || !b || a.id === b.id) return null;
    if (role === "spouse") return t("connect.previewMarried", { a: a.name, b: b.name });
    const p = parent!;
    const word = `${t(`composer.parentWord.${p.gender === "male" || p.gender === "female" ? p.gender : "none"}`)} ${t(`composer.kind.${kind}`)}`;
    return t("composer.s.parent", { name: p.name, word, anchor: child!.name });
  }

  function submit() {
    if (!a || !b || save.busy) return;
    const why = refusal();
    if (why) {
      save.setAlert(why);
      return;
    }
    const changes = new ChangeSet();
    if (role === "spouse") {
      const end = effectiveEnd(marriage, a, b);
      const died = marriage.status === "death" && marriage.died != null ? [a, b].find((x) => x.id === marriage.died) : undefined;
      if (died) changes.updatePerson(died, { is_living: false });
      changes.link("spouse", a.id, b.id, {
        start_date: marriage.start.date,
        start_date_precision: marriage.start.date ? marriage.start.precision : "exact",
        end_date: end.date,
        end_date_precision: end.date ? end.precision : "exact",
        end_reason: marriage.status === "married" ? "" : marriage.status,
      });
    } else {
      changes.link("parent_child", parent!.id, child!.id, { is_biological: kind === "bio", nonbio_kind: kind === "bio" ? "" : kind });
    }
    const names = { a: a.name, b: b.name };
    void save.run(changes, { summary: t("connect.done", names), pending: t("undo.pending", { summary: t("connect.done", names) }) });
  }

  const blocked = !a || !b || (role === "spouse" && (!!badDate.start || !!badDate.end || endBeforeStart(marriage, a, b)));
  const line = preview();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("connect.title")}
      isDirty={() => dirty && !save.busy}
      footer={<DialogFoot save={save} submitLabel={ws.proposing ? t("composer.submit.propose") : t("connect.submit")} disabled={blocked} onSubmit={submit} />}
    >
      <fieldset className="dlg-fields" disabled={save.readOnly}>
        <PersonPicker people={people} relationships={relationships} index={index} anchorId={second} label={t("connect.first")}
          value={first} onChange={setFirst} recent={ws.recent} youId={ws.tree?.my_person ?? null} />
        <p className="dlg-word">{t("connect.is")}</p>
        <SegmentedControl
          label={t("composer.kindLabel")}
          options={(["parent", "child", "spouse"] as Role[]).map((r) => ({ value: r, label: t(`connect.${r}`) }))}
          value={role}
          onChange={setRole}
        />
        <p className="dlg-word">{t("connect.of")}</p>
        <PersonPicker people={people} relationships={relationships} index={index} anchorId={first} label={t("connect.second")}
          value={second} onChange={setSecond} recent={ws.recent} youId={ws.tree?.my_person ?? null} />
        {role === "spouse" ? (
          a && b && (
            <MarriageForm
              start={marriage.start}
              end={marriage.end}
              status={marriage.status}
              died={marriage.died}
              a={a}
              b={b}
              onChange={(patch) => setMarriage((m) => ({ ...m, ...patch }))}
              onValidity={(field, ok) => setBadDate((d) => (d[field] === !ok ? d : { ...d, [field]: !ok }))}
            />
          )
        ) : (
          <div className="rc-group">
            <span className="rc-label">{t("composer.linkLabel")}</span>
            <SegmentedControl
              label={t("composer.linkLabel")}
              options={kinds.map((k) => ({ value: k, label: t(`composer.seg.${k}`) }))}
              value={kind}
              onChange={setKind}
            />
          </div>
        )}
        {line && <p className="dlg-preview">{line}</p>}
      </fieldset>
      <ViewAlert text={save.alert} />
    </Dialog>
  );
}

