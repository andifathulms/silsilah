"use client";

import { useId, useMemo, useState } from "react";
import { AlertTriangle, BadgeCheck } from "lucide-react";
import { ChangeSet, commit, type CommitResult, type PersonField, type PersonValues } from "@/lib/changes";
import { likelyDuplicates, normName } from "@/lib/duplicates";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { mediaUrl } from "@/lib/api";
import { formatPersonDate, genderClass, initials } from "@/lib/people";
import type { Person, Relationship } from "@/lib/types";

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

/**
 * "Gabungkan duplikat": the same person entered twice. Pick the other copy,
 * which record stays (the claimed one by default, since an account hangs on
 * it), and which value wins where the two disagree. Empty details are filled
 * from the copy; links, photos, stories and the claim all move over; the
 * copy is archived. One proposal, revertable from Usulan.
 */
export default function MergeForm({
  treeId,
  person,
  initialOther,
  people,
  relationships,
  proposing,
  onDone,
  onCancel,
}: {
  treeId: number;
  person: Person;
  initialOther?: number;
  people: Person[];
  relationships: Relationship[];
  proposing?: boolean;
  onDone: (result: CommitResult | null, keepId: number) => void;
  onCancel: () => void;
}) {
  const { t, locale } = useI18n();
  const uid = useId();
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const live = useMemo(() => relationships.filter((r) => !r._pending), [relationships]);

  const likely = useMemo(() => likelyDuplicates(person, people, relationships), [person, people, relationships]);
  const others = useMemo(() => {
    const name = normName(person.name);
    const rest = people.filter((p) => p.id !== person.id && p.id > 0 && !p.is_archived && !likely.includes(p));
    // Same or similar names first, then everyone A–Z.
    const score = (p: Person) => {
      const n = normName(p.name);
      return n === name ? 0 : n.includes(name) || name.includes(n) ? 1 : 2;
    };
    return rest.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
  }, [people, person, likely]);

  const [otherId, setOtherId] = useState<number | "">(initialOther ?? likely[0]?.id ?? "");
  const other = otherId === "" ? null : byId.get(otherId) ?? null;

  const linkCount = (id: number) => live.filter((r) => r.person_a === id || r.person_b === id).length;
  const defaultKeep = (o: Person) => {
    if (person.claimed_by && !o.claimed_by) return person.id;
    if (o.claimed_by && !person.claimed_by) return o.id;
    return linkCount(o.id) > linkCount(person.id) ? o.id : person.id;
  };
  const [keepId, setKeepId] = useState<number | null>(() => (other ? defaultKeep(other) : null));
  const [picks, setPicks] = useState<Partial<Record<PersonField, "keep" | "drop">>>({});
  const [photoFrom, setPhotoFrom] = useState<"keep" | "drop">("keep");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function chooseOther(id: number | "") {
    setOtherId(id);
    setPicks({});
    setPhotoFrom("keep");
    const o = id === "" ? null : byId.get(id) ?? null;
    setKeepId(o ? defaultKeep(o) : null);
  }

  const keep = other && keepId != null ? (keepId === person.id ? person : other) : null;
  const drop = keep && other ? (keep.id === person.id ? other : person) : null;

  const bothClaimed = !!(keep?.claimed_by && drop?.claimed_by && keep.claimed_by !== drop.claimed_by);
  const linked = !!(
    keep &&
    drop &&
    live.some(
      (r) =>
        r.type === "parent_child" &&
        ((r.person_a === keep.id && r.person_b === drop.id) || (r.person_a === drop.id && r.person_b === keep.id))
    )
  );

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

  const parentsAfter = useMemo(() => {
    if (!keep || !drop) return [];
    const ids = new Set(
      live
        .filter((r) => r.type === "parent_child" && (r.person_b === keep.id || r.person_b === drop.id))
        .map((r) => r.person_a)
        .filter((id) => id !== keep.id && id !== drop.id)
    );
    return [...ids].map((id) => byId.get(id)?.name ?? "?");
  }, [keep, drop, live, byId]);

  function fmt(f: PersonField, p: Person): string {
    const v = raw(p, f);
    if (f === "is_living") return v ? t("person.living") : t("person.deceased");
    if (blank(v)) return "—";
    if (f === "gender") return t(`gender.${v}`);
    if (f === "birth_date" || f === "death_date")
      return formatPersonDate(String(v), raw(p, `${f}_precision`) as never, locale);
    return String(v);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!keep || !drop) return;
    setBusy(true);
    setError(null);
    try {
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
      onDone(await commit(treeId, changes, note.trim()), keep.id);
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  const card = (p: Person) => {
    const parents = live
      .filter((r) => r.type === "parent_child" && r.person_b === p.id)
      .map((r) => byId.get(r.person_a)?.name)
      .filter(Boolean);
    const photo = mediaUrl(p.photo);
    return (
      <label key={p.id} className={`merge-card${keepId === p.id ? " active" : ""}`}>
        <input type="radio" name={`${uid}-keep`} checked={keepId === p.id} onChange={() => setKeepId(p.id)} />
        <span className={`avatar ${genderClass(p.gender)}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" /> : initials(p.name)}
        </span>
        <span className="merge-card-body">
          <span className="strong truncate">{p.name}</span>
          <span className="muted text-xs">
            {parents.length ? t("merge.childOf", { names: parents.join(" & ") }) : t("merge.noParents")}
          </span>
          <span className="muted text-xs">{t("merge.links", { n: linkCount(p.id) })}</span>
          {p.claimed_by_username && (
            <span className="merge-claim text-xs"><BadgeCheck size={12} /> {p.claimed_by_username}</span>
          )}
        </span>
        <span className="merge-card-tag text-xs">{keepId === p.id ? t("merge.kept") : t("merge.archived")}</span>
      </label>
    );
  };

  return (
    <form onSubmit={submit} className="merge-form">
      <p className="muted text-sm mt-0">{t("merge.intro", { name: person.name })}</p>
      <div className="field">
        <label htmlFor={`${uid}-other`}>{t("merge.sameAs")}</label>
        <select id={`${uid}-other`} value={otherId} onChange={(e) => chooseOther(e.target.value ? Number(e.target.value) : "")}>
          <option value="">{t("addrel.selectPerson")}</option>
          {likely.length > 0 && (
            <optgroup label={t("merge.likely")}>
              {likely.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>
          )}
          <optgroup label={t("merge.everyone")}>
            {others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </optgroup>
        </select>
      </div>

      {keep && drop && other && (
        <>
          <div className="field">
            <span className="label-like">{t("merge.whichStays")}</span>
            <div className="merge-cards">{[person, other].map(card)}</div>
          </div>

          {conflicts.length > 0 && (
            <div className="field">
              <span className="label-like">{t("merge.differ")}</span>
              <div className="merge-diffs">
                {conflicts.map((f) => (
                  <div key={f} className="merge-diff">
                    <span className="merge-diff-field">{t(`cr.field.${f}`)}</span>
                    {(["keep", "drop"] as const).map((side) => (
                      <label key={side} className={`merge-choice${(picks[f] ?? "keep") === side ? " active" : ""}`}>
                        <input
                          type="radio"
                          name={`${uid}-${f}`}
                          checked={(picks[f] ?? "keep") === side}
                          onChange={() => setPicks((prev) => ({ ...prev, [f]: side }))}
                        />
                        <span className="truncate">{fmt(f, side === "keep" ? keep : drop)}</span>
                      </label>
                    ))}
                  </div>
                ))}
                {keep.photo && drop.photo && keep.photo !== drop.photo && (
                  <div className="merge-diff">
                    <span className="merge-diff-field">{t("merge.photo")}</span>
                    {(["keep", "drop"] as const).map((side) => (
                      <label key={side} className={`merge-choice${photoFrom === side ? " active" : ""}`}>
                        <input type="radio" name={`${uid}-photo`} checked={photoFrom === side} onChange={() => setPhotoFrom(side)} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="merge-thumb" src={mediaUrl(side === "keep" ? keep.photo : drop.photo) ?? ""} alt="" />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <ul className="merge-summary text-sm">
            {filled.length > 0 && (
              <li>{t("merge.filled", { fields: filled.map((f) => t(`cr.field.${f}`).toLowerCase()).join(", ") })}</li>
            )}
            <li>
              {drop.claimed_by && !keep.claimed_by
                ? t("merge.movesClaim", { name: drop.name, user: drop.claimed_by_username ?? "" })
                : t("merge.moves", { name: drop.name })}
            </li>
            <li>{t("merge.archives", { name: drop.name })}</li>
          </ul>

          {parentsAfter.length > 2 && (
            <p className="legacy-note text-sm">
              <AlertTriangle size={15} /> {t("merge.manyParents", { name: keep.name, n: parentsAfter.length, names: parentsAfter.join(", ") })}
            </p>
          )}
          {bothClaimed && <p className="error">{t("merge.bothClaimed")}</p>}
          {linked && <p className="error">{t("merge.linked")}</p>}

          {proposing && (
            <div className="field">
              <label htmlFor={`${uid}-note`}>{t("proposals.noteLabel")}</label>
              <input id={`${uid}-note`} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
        </>
      )}

      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button type="submit" className="primary" disabled={busy || !keep || bothClaimed || linked}>
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : t("merge.submit")}
        </button>
      </div>
    </form>
  );
}
