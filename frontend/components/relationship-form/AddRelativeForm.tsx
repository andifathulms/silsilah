"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { normName } from "@/lib/duplicates";
import { parseQuickName, type QuickName } from "@/lib/quick-names";
import { api } from "@/lib/api";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import { lifespan } from "@/lib/people";
import type { Person, PersonRef, Relatives } from "@/lib/types";
import PersonForm from "@/components/person-form/PersonForm";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";

export type RelativeKind = "parent" | "child" | "spouse" | "sibling";

interface Props {
  treeId: number;
  anchor: Person;
  kind: RelativeKind;
  /** Parent only: which side was asked for ("Ayah belum diisi" box). */
  side?: "father" | "mother";
  people: Person[];
  /** Changes go to the admin as a proposal. */
  proposing?: boolean;
  /** `personId` is the created/linked person once it is in the tree. */
  onDone: (result: CommitResult | null, personId: number | null) => void;
  onCancel: () => void;
}

type Gender = "" | "male" | "female";

/**
 * Add relatives in one short step. Names first; details can come later.
 *  - child / sibling: one name per line adds several at once, in birth order
 *  - parent: father and mother together, married to each other
 *  - spouse: one name
 * While typing, people already in the tree with a similar name are offered,
 * so the same grandmother isn't added twice. "Tambah detail" opens the full
 * form for a single person, and "Orang yang sudah ada" links someone.
 */
export default function AddRelativeForm({ treeId, anchor, kind, side, people, proposing, onDone, onCancel }: Props) {
  const { t } = useI18n();
  const uid = useId();
  const kindLabel = t(`kind.${kind}`);
  const [mode, setMode] = useState<"quick" | "full" | "existing">("quick");
  const [relatives, setRelatives] = useState<Relatives | null>(null);
  const [coParentIds, setCoParentIds] = useState<Set<number>>(new Set());
  const [existingId, setExistingId] = useState<number | "">("");
  const [names, setNames] = useState("");
  const [father, setFather] = useState("");
  const [mother, setMother] = useState("");
  const [gender, setGender] = useState<Gender>(
    kind === "spouse" ? (anchor.gender === "male" ? "female" : anchor.gender === "female" ? "male" : "") : ""
  );
  const [deceased, setDeceased] = useState(false);
  // Adding both parents: each has their own "sudah wafat".
  const [fatherDeceased, setFatherDeceased] = useState(false);
  const [motherDeceased, setMotherDeceased] = useState(false);
  // Several names at once: per-row taps on L / P / wafat, over what the
  // typed shorthand ("Ahmad L", "Almh. Siti") says. Keyed by row + name.
  const [rowEdits, setRowEdits] = useState<Record<string, Partial<QuickName>>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getRelatives(treeId, anchor.id)
      .then((r) => {
        setRelatives(r);
        setCoParentIds(new Set(r.spouses.map((s) => s.id)));
      })
      .catch(() =>
        setRelatives({ parents: [], children: [], spouses: [], siblings_full: [], siblings_half: [], grandparents: [] })
      );
  }, [treeId, anchor.id]);

  // People already in this relation — hide from the "existing" picker.
  const excluded = useMemo(() => {
    const set = new Set<number>([anchor.id]);
    if (!relatives) return set;
    const add = (list: Person[]) => list.forEach((p) => set.add(p.id));
    if (kind === "parent") add(relatives.parents);
    else if (kind === "spouse") add(relatives.spouses);
    else if (kind === "child") add(relatives.children);
    else if (kind === "sibling") {
      add(relatives.siblings_full);
      add(relatives.siblings_half);
      add(relatives.parents);
    }
    return set;
  }, [relatives, kind, anchor.id]);

  const candidates = useMemo(
    () => people.filter((p) => !excluded.has(p.id)).sort((a, b) => a.name.localeCompare(b.name)),
    [people, excluded]
  );

  const lines = useMemo(
    () => names.split("\n").map((s) => s.trim()).filter(Boolean),
    [names]
  );
  const multi = kind === "child" || kind === "sibling";
  const rows = useMemo(
    () =>
      lines.map((line, i) => {
        const quick = kind === "parent" ? null : parseQuickName(line);
        const parsed = quick ? { name: quick.bare, gender: quick.gender, deceased: quick.deceased } : { name: line, gender: "" as Gender, deceased: false };
        const key = `${i}|${parsed.name}`;
        return { key, ...parsed, ...rowEdits[key] };
      }),
    [lines, rowEdits, kind]
  );
  const manyRows = multi && rows.length > 1;
  const single = rows[0];
  const singleGender = (single?.gender || gender) as Gender;
  const singleDeceased = !!single?.deceased || deceased;
  function editRow(key: string, edit: Partial<QuickName>) {
    setRowEdits((prev) => ({ ...prev, [key]: { ...prev[key], ...edit } }));
  }
  /** One name: a chip tap wins over the typed shorthand, which is then taken out of the box. */
  function setSingle(edit: { gender?: Gender; deceased?: boolean }) {
    if (single && single.name !== lines[0]) setNames(single.name);
    setGender(edit.gender ?? singleGender);
    setDeceased(edit.deceased ?? singleDeceased);
  }
  // Adding a parent when one is already there: only the other one is asked
  // for, and the new parent is married to the one already there.
  const knownFather = relatives?.parents.find((p) => p.gender === "male") ?? null;
  const knownMother = relatives?.parents.find((p) => p.gender === "female") ?? null;
  const loneParent = relatives?.parents.length === 1 ? relatives.parents[0] : null;
  const focusMother = !!knownFather || (side === "mother" && !knownMother);
  const typed = kind === "parent" ? [father.trim(), mother.trim()].filter(Boolean) : rows.map((r) => r.name).filter(Boolean);

  /** Existing people whose name looks like something being typed. */
  const lookalikes = useMemo(() => {
    const out: { typed: string; person: Person }[] = [];
    for (const name of typed) {
      const n = normName(name);
      if (n.length < 3) continue;
      for (const p of candidates) {
        const pn = normName(p.name);
        if (pn === n || pn.includes(n) || n.includes(pn)) {
          if (!out.some((o) => o.person.id === p.id)) out.push({ typed: name, person: p });
        }
      }
    }
    return out.slice(0, 3);
  }, [typed, candidates]);

  function toggleCoParent(id: number) {
    setCoParentIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  /** Add the correct edges for `kind` to a target (existing id or new ref). */
  function addLinks(changes: ChangeSet, target: PersonRef) {
    if (kind === "spouse") {
      changes.link("spouse", anchor.id, target);
    } else if (kind === "parent") {
      changes.link("parent_child", target, anchor.id);
    } else if (kind === "child") {
      changes.link("parent_child", anchor.id, target);
      for (const spouseId of coParentIds) changes.link("parent_child", spouseId, target);
    } else if (kind === "sibling") {
      for (const parent of relatives?.parents ?? []) changes.link("parent_child", parent.id, target);
    }
  }

  async function run(build: (c: ChangeSet) => string | null, noteText = note) {
    setBusy(true);
    setError(null);
    try {
      const changes = new ChangeSet();
      const ref = build(changes);
      const result = await commit(treeId, changes, noteText.trim());
      const id = result?.applied && ref ? result.refs[ref] ?? null : null;
      onDone(result, id);
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  function quickSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.length) {
      setError(t("quick.needName"));
      return;
    }
    run((changes) => {
      if (kind === "parent") {
        const refs: string[] = [];
        if (father.trim())
          refs.push(changes.createPerson({ name: father.trim(), gender: "male", is_living: !fatherDeceased }));
        if (mother.trim())
          refs.push(changes.createPerson({ name: mother.trim(), gender: "female", is_living: !motherDeceased }));
        refs.forEach((r) => addLinks(changes, r));
        if (refs.length === 2) changes.link("spouse", refs[0], refs[1]);
        else if (refs.length === 1 && loneParent) changes.link("spouse", loneParent.id, refs[0]);
        return refs[0] ?? null;
      }
      if (manyRows) {
        // Order typed = birth order, continuing after existing siblings.
        const siblings = kind === "child" ? relatives?.children ?? [] : [anchor, ...(relatives?.siblings_full ?? [])];
        const start = Math.max(0, ...siblings.map((p) => p.birth_order ?? 0));
        let first: string | null = null;
        rows.forEach((row, i) => {
          const ref = changes.createPerson({
            name: row.name,
            gender: row.gender,
            is_living: !row.deceased,
            birth_order: start + i + 1,
          });
          addLinks(changes, ref);
          first = first ?? ref;
        });
        return first;
      }
      const ref = changes.createPerson({ name: single.name, gender: singleGender, is_living: !singleDeceased });
      addLinks(changes, ref);
      return ref;
    });
  }

  function linkExisting(id: number) {
    run((changes) => {
      addLinks(changes, id);
      return null;
    }).then(() => undefined);
  }

  const coParents =
    kind === "child" && (relatives?.spouses.length ?? 0) > 0 ? (
      <div className="coparent-box">
        <div className="label coparent-title">{t("addrel.alsoChildOf")}</div>
        {relatives!.spouses.map((s) => (
          <label key={s.id} className="check coparent-check">
            <input type="checkbox" checked={coParentIds.has(s.id)} onChange={() => toggleCoParent(s.id)} />
            {s.name}
          </label>
        ))}
      </div>
    ) : null;

  const siblingNote =
    kind === "sibling" && relatives ? (
      <div className="coparent-box">
        {relatives.parents.length > 0 ? (
          <span className="muted text-sm">
            {relatives.parents.length > 1 ? t("addrel.willShare") : t("addrel.willShareOne")}{" "}
            <strong>{relatives.parents.map((p) => p.name).join(" & ")}</strong>.
          </span>
        ) : (
          <span className="muted text-sm">{t("addrel.noParents", { name: anchor.name })}</span>
        )}
      </div>
    ) : null;

  return (
    <div>
      <p className="muted text-sm mt-0">
        {t("addrel.addingA")} <strong>{kindLabel}</strong> {t("addrel.of")} <strong>{anchor.name}</strong>.
      </p>

      <div className="segmented segmented-tight">
        <button type="button" className={mode !== "existing" ? "active" : ""} onClick={() => setMode("quick")}>
          {t("addrel.newPerson")}
        </button>
        <button type="button" className={mode === "existing" ? "active" : ""} onClick={() => setMode("existing")}>
          {t("addrel.existingPerson")}
        </button>
      </div>

      {coParents}
      {siblingNote}

      {mode === "quick" && (
        <form onSubmit={quickSubmit}>
          {kind === "parent" ? (
            <div className="field-row">
              <div className="field">
                <label htmlFor={`${uid}-father`}>{t("quick.father")}</label>
                {knownFather ? (
                  <input id={`${uid}-father`} value={knownFather.name} disabled />
                ) : (
                  <>
                    <input id={`${uid}-father`} value={father} onChange={(e) => setFather(e.target.value)} autoFocus={!focusMother} autoComplete="off" />
                    <button type="button" className={`chip-btn parent-deceased${fatherDeceased ? " on" : ""}`} aria-pressed={fatherDeceased} onClick={() => setFatherDeceased(!fatherDeceased)}>
                      {t("quick.deceased")}
                    </button>
                  </>
                )}
              </div>
              <div className="field">
                <label htmlFor={`${uid}-mother`}>{t("quick.mother")}</label>
                {knownMother ? (
                  <input id={`${uid}-mother`} value={knownMother.name} disabled />
                ) : (
                  <>
                    <input id={`${uid}-mother`} value={mother} onChange={(e) => setMother(e.target.value)} autoFocus={focusMother} autoComplete="off" />
                    <button type="button" className={`chip-btn parent-deceased${motherDeceased ? " on" : ""}`} aria-pressed={motherDeceased} onClick={() => setMotherDeceased(!motherDeceased)}>
                      {t("quick.deceased")}
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : multi ? (
            <div className="field">
              <label htmlFor={`${uid}-names`}>{t("quick.names")}</label>
              <textarea
                id={`${uid}-names`}
                rows={lines.length > 1 ? Math.min(8, lines.length + 1) : 2}
                value={names}
                onChange={(e) => setNames(e.target.value)}
                autoFocus
                placeholder={t("quick.namesHint")}
              />
              {manyRows ? (
                <>
                  <p className="hint">{t("quick.orderHint", { n: rows.length })}</p>
                  <ol className="quick-rows">
                    {rows.map((row, i) => (
                      <li key={row.key}>
                        <span className="quick-rows-n num">{i + 1}</span>
                        <span className="grow truncate">{row.name}</span>
                        <button
                          type="button"
                          className={`chip-btn sm${row.gender === "male" ? " on" : ""}`}
                          aria-pressed={row.gender === "male"}
                          aria-label={`${row.name}: ${t("gender.male")}`}
                          onClick={() => editRow(row.key, { gender: row.gender === "male" ? "" : "male" })}
                        >
                          {t("quick.maleShort")}
                        </button>
                        <button
                          type="button"
                          className={`chip-btn sm${row.gender === "female" ? " on" : ""}`}
                          aria-pressed={row.gender === "female"}
                          aria-label={`${row.name}: ${t("gender.female")}`}
                          onClick={() => editRow(row.key, { gender: row.gender === "female" ? "" : "female" })}
                        >
                          {t("quick.femaleShort")}
                        </button>
                        <button
                          type="button"
                          className={`chip-btn sm${row.deceased ? " on" : ""}`}
                          aria-pressed={row.deceased}
                          aria-label={`${row.name}: ${t("quick.deceased")}`}
                          onClick={() => editRow(row.key, { deceased: !row.deceased })}
                        >
                          {t("quick.deceasedShort")}
                        </button>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="hint">{t("quick.shorthandHint")}</p>
              )}
            </div>
          ) : (
            <div className="field">
              <label htmlFor={`${uid}-name`}>{t("form.name")}</label>
              <input id={`${uid}-name`} value={names} onChange={(e) => setNames(e.target.value)} autoFocus autoComplete="off" />
            </div>
          )}

          {lookalikes.length > 0 && (
            <div className="lookalikes" role="status">
              {lookalikes.map(({ person }) => (
                <div key={person.id} className="lookalike">
                  <span className="grow">
                    {t("quick.exists")} <strong>{person.name}</strong>
                    {lifespan(person) && <span className="muted"> ({lifespan(person)})</span>}
                  </span>
                  <button type="button" className="sm" disabled={busy} onClick={() => linkExisting(person.id)}>
                    {t("quick.linkThis")}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="chips-row">
            {kind !== "parent" && !manyRows && (
              <>
                {/* For a spouse the choice reads Suami / Istri and starts on the
                    opposite of the person they married (the server does the same). */}
                <button type="button" className={`chip-btn${singleGender === "male" ? " on" : ""}`} onClick={() => setSingle({ gender: singleGender === "male" ? "" : "male" })}>
                  {kind === "spouse" ? t("quick.husband") : t("gender.male")}
                </button>
                <button type="button" className={`chip-btn${singleGender === "female" ? " on" : ""}`} onClick={() => setSingle({ gender: singleGender === "female" ? "" : "female" })}>
                  {kind === "spouse" ? t("quick.wife") : t("gender.female")}
                </button>
              </>
            )}
            {kind !== "parent" && !manyRows && (
              <button type="button" className={`chip-btn${singleDeceased ? " on" : ""}`} onClick={() => setSingle({ deceased: !singleDeceased })}>
                {t("quick.deceased")}
              </button>
            )}
          </div>

          {proposing && (
            <div className="field">
              <label htmlFor={`${uid}-note`}>{t("proposals.noteLabel")}</label>
              <input id={`${uid}-note`} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("proposals.notePlaceholder")} />
            </div>
          )}
          {error && <div className="error">{error}</div>}
          <div className="form-actions">
            {!manyRows && kind !== "parent" && (
              <button type="button" className="ghost" onClick={() => setMode("full")}>{t("quick.details")}</button>
            )}
            <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
            <button className="primary" type="submit" disabled={busy || !typed.length}>
              {busy
                ? t("common.saving")
                : proposing
                  ? t("proposals.sendProposal")
                  : typed.length > 1
                    ? t("quick.addN", { n: typed.length })
                    : t("addrel.addKind", { kind: kindLabel })}
            </button>
          </div>
        </form>
      )}

      {mode === "full" && (
        <PersonForm
          initial={{ name: single?.name ?? "", gender: singleGender, is_living: !singleDeceased }}
          submitLabel={t("addrel.addKind", { kind: kindLabel })}
          proposing={proposing}
          onSubmit={(values, n) =>
            run((changes) => {
              const ref = changes.createPerson({ ...values });
              addLinks(changes, ref);
              return ref;
            }, n)
          }
          onCancel={onCancel}
        />
      )}

      {mode === "existing" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (existingId === "") {
              setError(t("addrel.pickToLink"));
              return;
            }
            linkExisting(Number(existingId));
          }}
        >
          <div className="field">
            <label htmlFor={`${uid}-existing`}>{t("addrel.chooseExisting")}</label>
            <select id={`${uid}-existing`} value={existingId} onChange={(e) => setExistingId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">{t("addrel.selectPerson")}</option>
              {candidates.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {candidates.length === 0 && <p className="hint">{t("addrel.noEligible")}</p>}
          </div>
          {error && <div className="error">{error}</div>}
          <div className="form-actions">
            <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
            <button className="primary" type="submit" disabled={busy || existingId === ""}>
              {busy ? t("addrel.linking") : proposing ? t("proposals.sendProposal") : t("addrel.linkAs", { kind: kindLabel })}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
