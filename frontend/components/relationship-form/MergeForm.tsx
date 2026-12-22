"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { mediaUrl } from "@/lib/api";
import { ChangeSet, type PersonField, type PersonValues } from "@/lib/changes";
import { linkKindOf } from "@/lib/composer";
import { likelyDuplicates, normName } from "@/lib/duplicates";
import { day } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { reach } from "@/lib/person-search";
import type { Person } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Dialog from "@/components/ui/Dialog";
import Field, { Input } from "@/components/ui/Field";
import GenderGlyph from "@/components/ui/GenderGlyph";
import PersonPicker, { usePersonIndex } from "@/components/ui/PersonPicker";
import RadioCardGroup from "@/components/ui/RadioCard";
import type { WorkspaceState } from "@/components/workspace/Workspace";
import { DialogAlert, DialogFoot, useDialogSave } from "./dialog-save";

/** Details compared side by side. A date carries its precision with it. */
const COMPARED: PersonField[] = [
  "name",
  "title_prefix",
  "title_suffix",
  "nickname",
  "marga",
  "gender",
  "is_living",
  "birth_date",
  "death_date",
  "birth_order",
  "twin_group",
  "birth_place",
  "origin_place",
  "domicile",
  "death_place",
  "burial_place",
  "burial_plot",
  "religion",
  "ethnicity",
];
const CARRIED: Partial<Record<PersonField, PersonField[]>> = {
  birth_date: ["birth_date_precision"],
  death_date: ["death_date_precision"],
  burial_place: ["burial_lat", "burial_lng"],
};

const raw = (p: Person, f: string) => (p as unknown as Record<string, unknown>)[f];
const blank = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
const words = (name: string) => new Set(normName(name).split(" ").filter(Boolean));
const yearOf = (p: Person) => (p.birth_date ? Number(p.birth_date.slice(0, 4)) : null);

/**
 * "Gabungkan data ganda" (spec-editor §4.16; BOARDS Ubah 9): the same person entered twice. Pick the other copy (those
 * who can't be the same are set aside with the reason), which record stays (the claimed one by default, since an
 * account hangs on it), and which value wins where the two disagree. Empty details are filled from the copy; links,
 * photos, stories and the claim move over; the copy is archived. One bundle, undone with "Urungkan".
 */
export default function MergeForm({ ws, person, initialOther, open, onClose }: {
  ws: WorkspaceState;
  person: Person;
  initialOther?: number;
  open: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const uid = useId();
  const { people, relationships } = ws;
  const index = usePersonIndex(people, relationships);
  const live = useMemo(() => relationships.filter((r) => !r._pending), [relationships]);

  // Who can't be the same person, and why (BOARDS Ubah 9).
  const exclude = useMemo(() => {
    const m = new Map<number, string>();
    const name = person.name;
    m.set(person.id, t("picker.no.self", { anchor: name }));
    for (const id of [...reach(index.parents, person.id), ...reach(index.children, person.id)]) m.set(id, t("merge.no.line", { name }));
    for (const id of index.spouses.get(person.id) ?? []) m.set(id, t("merge.no.spouse", { name }));
    const mine = words(person.name);
    const born = yearOf(person);
    for (const parent of index.parents.get(person.id) ?? [])
      for (const id of index.children.get(parent) ?? []) {
        const s = index.byId.get(id);
        if (!s || m.has(id)) continue;
        const theirs = yearOf(s);
        const shared = [...words(s.name)].some((w) => mine.has(w));
        if (born != null && theirs != null && born !== theirs && !shared) m.set(id, t("merge.no.sibling", { name }));
      }
    if (person.claimed_by)
      for (const p of index.byId.values()) if (p.claimed_by && p.claimed_by !== person.claimed_by && !m.has(p.id)) m.set(p.id, t("merge.no.accounts"));
    return m;
  }, [index, person, t]);

  const likely = useMemo(() => likelyDuplicates(person, people, relationships).filter((p) => !exclude.has(p.id)), [person, people, relationships, exclude]);
  const start = initialOther != null && !exclude.has(initialOther) && index.byId.has(initialOther) ? initialOther : likely[0]?.id ?? null;
  const [otherId, setOtherId] = useState<number | null>(start);
  const other = otherId == null ? null : index.byId.get(otherId) ?? null;

  const linkCount = (id: number) => live.filter((r) => r.person_a === id || r.person_b === id).length;
  /** When exactly one of the two is not identified yet, the known one is kept: no choice. */
  const knownOf = (o: Person) => (!!o.is_placeholder === !!person.is_placeholder ? null : o.is_placeholder ? person.id : o.id);
  const defaultKeep = (o: Person) => {
    const known = knownOf(o);
    if (known != null) return known;
    if (person.claimed_by && !o.claimed_by) return person.id;
    if (o.claimed_by && !person.claimed_by) return o.id;
    return linkCount(o.id) > linkCount(person.id) ? o.id : person.id;
  };
  const [keepId, setKeepId] = useState<number | null>(() => (other ? defaultKeep(other) : null));
  const [picks, setPicks] = useState<Partial<Record<PersonField, "keep" | "drop">>>({});
  const [photoFrom, setPhotoFrom] = useState<"keep" | "drop">("keep");
  const [note, setNote] = useState("");
  const save = useDialogSave(ws, onClose);
  const dirty = otherId !== start || Object.keys(picks).length > 0 || photoFrom !== "keep" || note.trim() !== "";
  const setDirty = save.setDirty;
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  function chooseOther(id: number | null) {
    setOtherId(id);
    setPicks({});
    setPhotoFrom("keep");
    const o = id == null ? null : index.byId.get(id) ?? null;
    setKeepId(o ? defaultKeep(o) : null);
    save.setAlert(null);
  }

  const knownId = other ? knownOf(other) : null;
  const keep = other && keepId != null ? (keepId === person.id ? person : other) : null;
  const drop = keep && other ? (keep.id === person.id ? other : person) : null;

  /** Fields where both have a value and they differ: the author chooses. */
  const conflicts = useMemo(() => {
    if (!keep || !drop) return [];
    return COMPARED.filter((f) => {
      const a = raw(keep, f);
      const b = raw(drop, f);
      if (f === "is_living") return a !== b;
      return !blank(a) && !blank(b) && String(a) !== String(b);
    });
  }, [keep, drop]);
  /** Fields only the duplicate has: filled in automatically. */
  const filled = useMemo(() => {
    if (!keep || !drop) return [];
    return COMPARED.filter((f) => f !== "is_living" && blank(raw(keep, f)) && !blank(raw(drop, f)));
  }, [keep, drop]);

  const bioParentsAfter = useMemo(() => {
    if (!keep || !drop) return [];
    const ids = new Set(
      live
        .filter((r) => r.type === "parent_child" && linkKindOf(r) === "bio" && (r.person_b === keep.id || r.person_b === drop.id))
        .map((r) => r.person_a)
        .filter((id) => id !== keep.id && id !== drop.id)
    );
    return [...ids].map((id) => index.byId.get(id)?.name ?? "");
  }, [keep, drop, live, index]);

  function fmt(f: PersonField, p: Person): string {
    const v = raw(p, f);
    if (f === "is_living") return v ? t("person.living") : t("person.deceased");
    if (f === "twin_group") return blank(v) ? t("cr.no") : t("cr.yes");
    if (blank(v)) return "—";
    if (f === "gender") return t(`gender.${v}`);
    if (f === "birth_date" || f === "death_date") return day(String(v), (raw(p, `${f}_precision`) as never) ?? "exact", locale);
    return String(v);
  }

  function submit() {
    if (!keep || !drop || save.busy) return;
    const values: PersonValues = {};
    const take = (f: PersonField) => {
      values[f] = raw(drop, f);
      for (const c of CARRIED[f] ?? []) values[c] = raw(drop, c);
    };
    filled.forEach(take);
    conflicts.forEach((f) => picks[f] === "drop" && take(f));
    // Death is a fact: taking the copy's "wafat" also takes its dates.
    if (picks.is_living === "drop" && !drop.is_living && blank(values.death_date) && !blank(drop.death_date)) take("death_date");
    const names = new Set([...(keep.other_names ?? []), ...(drop.other_names ?? [])]);
    if (normName(drop.name) !== normName(keep.name) && picks.name !== "drop") names.add(drop.name);
    if (picks.name === "drop") names.add(keep.name);
    if (names.size !== (keep.other_names ?? []).length) values.other_names = [...names];
    const notes = [keep.notes, drop.notes].map((n) => (n ?? "").trim()).filter(Boolean);
    if (notes.length === 2 && notes[0] !== notes[1]) values.notes = notes.join("\n\n");
    const takePhoto = !!drop.photo && (!keep.photo || photoFrom === "drop");
    const changes = new ChangeSet().updatePerson(keep, values).merge(drop.id, keep.id, takePhoto);
    const keptName = picks.name === "drop" ? drop.name : keep.name;
    const summary = t("merge.doneInto", { copy: drop.name, kept: keptName });
    const keepId = keep.id;
    void save.run(changes, {
      summary,
      note: note.trim(),
      pending: t("undo.pending", { summary }),
      after: (result) => {
        if (result.applied) ws.select(keepId);
      },
    });
  }

  function card(p: Person, heading: string) {
    const parents = live
      .filter((r) => r.type === "parent_child" && r.person_b === p.id)
      .map((r) => index.byId.get(r.person_a)?.name)
      .filter(Boolean);
    const on = keepId === p.id;
    // The person not identified yet can't be the one kept (the reason line says why).
    const locked = knownId != null && knownId !== p.id;
    const account = p.claimed_by_name || p.claimed_by_username;
    return (
      <section className="merge-side" key={p.id}>
        <h3 className="merge-head">{heading}</h3>
        <div className="merge-who">
          <GenderGlyph gender={p.gender} />
          <span className="merge-name">{fullName(p)}</span>
        </div>
        <p>{parents.length ? t("merge.childOf", { names: parents.join(" & ") }) : t("merge.noParents")}</p>
        <p>{t("merge.links", { n: linkCount(p.id) })}</p>
        <p>{p.claimed_by ? t("merge.account", { name: account ?? "" }) : t("merge.noAccount")}</p>
        <label className="radio-card">
          <input
            type="radio"
            name={`${uid}-keep`}
            value={p.id}
            checked={on}
            aria-disabled={locked || undefined}
            aria-describedby={locked ? `${uid}-known` : undefined}
            onChange={() => {
              if (!locked) setKeepId(p.id);
            }}
          />
          <span className="words"><span className="title">{t("merge.keep")}</span></span>
          {on && <span className="picked" aria-hidden><Check className="icon" />{t("status.selected")}</span>}
        </label>
      </section>
    );
  }

  const trusted = ws.tree?.my_write_mode === "trusted";
  const differs = conflicts.length > 0 || !!(keep?.photo && drop?.photo && keep.photo !== drop.photo);
  return (
    <Dialog
      open={open}
      onClose={save.discard}
      title={t("merge.title")}
      width={640}
      isDirty={save.isDirty}
      footer={
        <DialogFoot save={save} submitLabel={ws.proposing || trusted ? t("composer.submit.propose") : t("merge.submit")} disabled={!keep || !drop} onSubmit={submit} />
      }
    >
      <fieldset className="dlg-fields" disabled={save.readOnly}>
        <PersonPicker
          people={people}
          relationships={relationships}
          index={index}
          anchorId={person.id}
          label={t("merge.sameAs")}
          value={otherId}
          onChange={chooseOther}
          exclude={exclude}
          impossible={(n) => t("merge.impossible", { n })}
        />

        {keep && drop && other && (
          <>
            <div className="merge-sides" role="radiogroup" aria-label={t("merge.keep")}>
              {card(person, t("merge.this"))}
              {card(other, t("merge.copy"))}
            </div>
            {knownId != null && <p id={`${uid}-known`} className="rc-muted">{t("error.merge_keep_placeholder")}</p>}

            {differs && (
              <div className="merge-diffs">
                <p className="dlg-strong">{t("merge.differ")}</p>
                {conflicts.map((f) => (
                  <div key={f} className="merge-diff">
                    <RadioCardGroup
                      label={t(`cr.field.${f}`)}
                      name={`${uid}-${f}`}
                      options={(["keep", "drop"] as const).map((side) => ({ value: side, title: fmt(f, side === "keep" ? keep : drop) }))}
                      value={picks[f] ?? "keep"}
                      onChange={(side) => setPicks((prev) => ({ ...prev, [f]: side }))}
                    />
                  </div>
                ))}
                {keep.photo && drop.photo && keep.photo !== drop.photo && (
                  <div className="merge-diff is-photo">
                    <fieldset className="radio-cards">
                      <legend className="label">{t("merge.photo")}</legend>
                      {(["keep", "drop"] as const).map((side) => {
                        const p = side === "keep" ? keep : drop;
                        return (
                          <label key={side} className="radio-card">
                            <input type="radio" name={`${uid}-photo`} value={side} checked={photoFrom === side} onChange={() => setPhotoFrom(side)}
                              aria-label={fullName(p)} />
                            <Avatar person={p} photoUrl={mediaUrl(p.photo)} />
                            {photoFrom === side && <span className="picked" aria-hidden><Check className="icon" />{t("status.selected")}</span>}
                          </label>
                        );
                      })}
                    </fieldset>
                  </div>
                )}
              </div>
            )}

            {filled.length > 0 && (
              <p className="rc-muted">{t("merge.filled", { fields: filled.map((f) => t(`cr.field.${f}`).toLowerCase()).join(", ") })}</p>
            )}
            {bioParentsAfter.length > 2 && (
              <p className="rc-muted">{t("merge.manyParents", { name: keep.name, n: bioParentsAfter.length, names: bioParentsAfter.join(", ") })}</p>
            )}
            <p className="dlg-summary">{t("merge.summary", { copy: drop.name, kept: picks.name === "drop" ? drop.name : keep.name })}</p>
            {trusted && <p className="rc-muted">{t("link.needsReview")}</p>}

            {ws.proposing && (
              <Field label={t("proposals.noteLabel")}>
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            )}
          </>
        )}
      </fieldset>
      <DialogAlert save={save} phone={ws.isPhone} />
    </Dialog>
  );
}
