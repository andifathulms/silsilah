"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Plus, Users } from "lucide-react";
import { lifespan } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { disambiguator, lookalikes, normalizeName, type PersonIndex } from "@/lib/person-search";
import { parseQuickName } from "@/lib/quick-names";
import { NO_DATE, type DateValue, type GenderValue, type PersonSlot } from "@/lib/composer";
import type { Person } from "@/lib/types";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import DateInput, { type DateInputProps } from "@/components/ui/DateInput";
import Field, { Textarea } from "@/components/ui/Field";
import GenderChoice from "@/components/ui/GenderChoice";
import IconButton from "@/components/ui/IconButton";
import Tag from "@/components/ui/Tag";

/** What the reader changed on one line, kept by line index while the other lines change. */
interface Edit {
  gender?: GenderValue;
  deceased?: boolean;
  birth?: DateValue;
  death?: DateValue;
  personId?: number;
  /** "Tanggal lahir" was opened. */
  birthOpen?: boolean;
  /** "Kembar dengan atas". */
  twin?: boolean;
}

export interface NamesFieldProps {
  kind: "child" | "sibling";
  rows: PersonSlot[];
  onRows: (rows: PersonSlot[]) => void;
  index: PersonIndex;
  anchorId: number;
  anchorName: string;
  exclude: Map<number, string>;
  /** "ke-{n}" of the first name (orderPlan().plan.first). */
  first: number;
  /** The year an empty birth date starts from. */
  hintYear: number;
  /** "Kembar dengan atas" on rows from the second on (GATES.kembar, a birth link only). */
  twinChip?: boolean;
  onChangeParents: (personId: number) => void;
  onValidity: (key: string, ok: boolean) => void;
  autoFocus?: boolean;
}

const LOOK_MS = 300;

/** A DateInput that reports its validity under one key, and takes the key back when it leaves the form. */
export function DateField({ vkey, onValidity, ...props }: Omit<DateInputProps, "onValidity"> & { vkey: string; onValidity: (key: string, ok: boolean) => void }) {
  const report = useRef(onValidity);
  report.current = onValidity;
  useEffect(() => () => report.current(vkey, true), [vkey]);
  return <DateInput {...props} onValidity={(ok) => onValidity(vkey, ok)} />;
}

function linesOf(rows: PersonSlot[]): string[] {
  const out = rows.map((r) => r.name);
  return out.length ? out : [""];
}

function editsOf(rows: PersonSlot[]): Edit[] {
  return rows.map((r) => {
    const p = parseQuickName(r.name);
    const e: Edit = {};
    if (r.gender !== p.gender) e.gender = r.gender;
    if (r.deceased !== p.deceased) e.deceased = r.deceased;
    if (r.birth.date) e.birth = r.birth;
    if (r.death.date) e.death = r.death;
    if (r.personId != null) e.personId = r.personId;
    if (r.twin) e.twin = true;
    return e;
  });
}

function slotOf(line: string, e: Edit): PersonSlot {
  const p = parseQuickName(line);
  return {
    name: p.name,
    personId: e.personId ?? null,
    gender: e.gender ?? p.gender,
    deceased: e.deceased ?? p.deceased,
    birth: e.birth ?? NO_DATE,
    death: e.death ?? NO_DATE,
    ...(e.twin ? { twin: true } : {}),
  };
}

/**
 * "Nama anak" / "Nama saudara" (spec-editor §4.2 items 3-5, §4.4 item 2): one name per line. One name gets gender,
 * "Sudah wafat" and "Tanggal lahir"; several get a block each in birth order. A typed "Alm." turns "wafat" on and
 * offers to leave the name; a name already in the tree offers "Pakai orang ini".
 */
export default function NamesField({
  kind, rows, onRows, index, anchorId, anchorName, exclude, first, hintYear, twinChip = false, onChangeParents, onValidity, autoFocus,
}: NamesFieldProps) {
  const { t, locale } = useI18n();
  const uid = useId();
  const [lines, setLines] = useState<string[]>(() => linesOf(rows));
  const [edits, setEdits] = useState<Edit[]>(() => editsOf(rows));
  const [dismissed, setDismissed] = useState<string[]>([]);

  function commit(nextLines: string[], nextEdits: Edit[]) {
    setLines(nextLines);
    setEdits(nextEdits);
    onRows(nextLines.map((l, i) => slotOf(l, nextEdits[i] ?? {})));
  }

  function onText(text: string) {
    const next = text.split("\n");
    // A line whose own text changed lets go of "Pakai orang ini"; the others keep their edits.
    const nextEdits = next.map((l, i) => {
      const e = edits[i] ?? {};
      return l === lines[i] || e.personId == null ? e : { ...e, personId: undefined };
    });
    commit(next, nextEdits);
  }

  function edit(i: number, patch: Edit) {
    const next = [...edits];
    while (next.length < lines.length) next.push({});
    next[i] = { ...next[i], ...patch };
    commit(lines, next);
  }

  function setLine(i: number, line: string) {
    const next = [...lines];
    next[i] = line;
    commit(next, edits);
  }

  function remove(i: number) {
    const next = lines.filter((_, j) => j !== i);
    commit(next.length ? next : [""], edits.filter((_, j) => j !== i));
  }

  // Filled lines, with their line index, in the order they were typed.
  const filled = lines.map((line, i) => ({ line, i, slot: slotOf(line, edits[i] ?? {}) })).filter((x) => x.slot.name.trim() !== "");
  const many = filled.length > 1;
  // "ke-{n}": a twin takes the number of the first of them, the next child keeps its own place ("2 · 2 · 4").
  const nths: number[] = [];
  filled.forEach((x, k) => nths.push(k > 0 && twinChip && x.slot.twin ? nths[k - 1] : first + k));

  /** "Kembar dengan atas": joins this row to the one above, and takes its birth date when this row has none. */
  function toggleTwin(k: number) {
    const { i, slot } = filled[k];
    const above = filled[k - 1].slot;
    if (slot.twin) return edit(i, { twin: false });
    edit(i, { twin: true, ...(!slot.birth.date && above.birth.date ? { birth: above.birth } : {}) });
  }

  // Lookalikes, 300 ms after typing stops.
  const [settled, setSettled] = useState(lines);
  useEffect(() => {
    const id = setTimeout(() => setSettled(lines), LOOK_MS);
    return () => clearTimeout(id);
  }, [lines]);
  const looks = useMemo(() => {
    const out = new Map<number, Person>();
    settled.forEach((line, i) => {
      if ((edits[i]?.personId ?? null) != null) return;
      const name = parseQuickName(line).bare;
      if (!name || dismissed.includes(normalizeName(name))) return;
      const hit = lookalikes(index, name, anchorId).find((m) => !exclude.has(m.person.id));
      if (hit) out.set(i, hit.person);
    });
    return out;
  }, [settled, edits, dismissed, index, anchorId, exclude]);

  const who = (p: Person) => {
    const d = disambiguator(index, p.id);
    if (!d) return "";
    const g = p.gender === "male" || p.gender === "female" ? p.gender : "none";
    return ` · ${d.kind === "child" ? t("picker.childOf", { names: d.names.join(" & ") }) : t(`picker.spouseOf.${g}`, { names: d.names.join(" & ") })}`;
  };

  function lookalike(i: number) {
    const p = looks.get(i);
    if (!p) return null;
    const parents = index.parents.get(p.id) ?? [];
    if (kind === "sibling" && parents.length) {
      return (
        <div className="rc-info">
          <Users size={20} aria-hidden />
          <div>
            <p>{t("composer.sib.hasParents", { name: fullName(p), names: parents.map((id) => fullName(index.byId.get(id)!)).join(" & "), anchor: anchorName })}</p>
            <div className="rc-info-actions">
              <Button size={40} onClick={() => onChangeParents(p.id)}>{t("composer.changeParents")}</Button>
            </div>
          </div>
        </div>
      );
    }
    const years = p.is_living && p._private_redacted ? "" : lifespan(p, locale);
    return (
      <div className="rc-info">
        <Users size={20} aria-hidden />
        <div>
          <p>{t("composer.lookalike", { name: fullName(p), years: years ? ` (${years})` : "", who: who(p) })}</p>
          <div className="rc-info-actions">
            <Button size={40} onClick={() => edit(i, { personId: p.id })}>{t("composer.lookalike.use")}</Button>
            <Button size={40} variant="text" onClick={() => setDismissed((d) => [...d, normalizeName(parseQuickName(lines[i]).bare)])}>
              {t("composer.lookalike.no")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  function almButton(i: number) {
    const p = parseQuickName(lines[i]);
    if (!p.prefix) return null;
    return (
      <Button size={40} onClick={() => setLine(i, p.bare)}>{t("composer.alm.remove", { prefix: p.prefix })}</Button>
    );
  }

  const inTree = (i: number) => {
    const id = edits[i]?.personId;
    return id != null ? index.byId.get(id) ?? null : null;
  };

  const single = !many && filled[0];
  const singleTree = single ? inTree(single.i) : null;

  return (
    <div className="rc-names">
      <Field label={t(`composer.names.${kind}`)} help={t("composer.names.help")} id={`${uid}-names`}>
        <Textarea
          value={lines.join("\n")}
          rows={Math.min(8, Math.max(1, lines.length))}
          placeholder={t("composer.names.placeholder")}
          data-names=""
          data-autofocus={autoFocus ? "" : undefined}
          onChange={(e) => onText(e.target.value)}
        />
      </Field>

      {single && (
        <div className="rc-row-block is-single">
          {almButton(single.i)}
          {lookalike(single.i)}
          {singleTree ? (
            <Tag variant="info">{t("composer.names.inTree")}</Tag>
          ) : (
            <>
              <GenderChoice value={single.slot.gender} onChange={(g) => edit(single.i, { gender: g })} />
              <div className="rc-toggles">
                <Chip selected={single.slot.deceased} onClick={() => edit(single.i, { deceased: !single.slot.deceased })}>
                  {t("composer.deceased")}
                </Chip>
                {!edits[single.i]?.birthOpen && !single.slot.birth.date && (
                  <Button variant="text" icon={Plus} onClick={() => edit(single.i, { birthOpen: true })}>{t("composer.birthDate")}</Button>
                )}
              </div>
              {single.slot.deceased && (
                <DateField
                  vkey={`${uid}-death`}
                  label={t("composer.deathDate")}
                  value={single.slot.death}
                  onChange={(v) => edit(single.i, { death: v })}
                  onValidity={onValidity}
                />
              )}
              {(edits[single.i]?.birthOpen || !!single.slot.birth.date) && (
                <DateField
                  vkey={`${uid}-birth`}
                  label={t("composer.birthDate")}
                  value={single.slot.birth}
                  hintYear={hintYear}
                  onChange={(v) => edit(single.i, { birth: v })}
                  onValidity={onValidity}
                />
              )}
            </>
          )}
        </div>
      )}

      {many && (
        <>
          <p className="rc-muted">{t(`composer.names.count.${kind}`, { n: filled.length })}</p>
          {filled.map(({ i, slot }, k) => {
            const known = inTree(i);
            return (
              <div key={i} className="rc-row-block">
                <div className="rc-row-head">
                  <span className="rc-nth num">{t("composer.names.nth", { n: nths[k] })}</span>
                  <span className="rc-row-name">{known ? fullName(known) : slot.name}</span>
                  {!known && (
                    <Chip selected={slot.deceased} onClick={() => edit(i, { deceased: !slot.deceased })}>{t("composer.deceasedShort")}</Chip>
                  )}
                  <IconButton kind="close" label={t("composer.names.remove", { name: slot.name })} onClick={() => remove(i)} />
                </div>
                {twinChip && k > 0 ? (
                  <div className="rc-toggles">
                    {known ? (
                      <Tag variant="info">{t("composer.names.inTree")}</Tag>
                    ) : (
                      <GenderChoice hideLabel label={t("composer.gender")} value={slot.gender} onChange={(g) => edit(i, { gender: g })} />
                    )}
                    <Chip selected={!!slot.twin} onClick={() => toggleTwin(k)}>{t("composer.names.twin")}</Chip>
                  </div>
                ) : known ? (
                  <Tag variant="info">{t("composer.names.inTree")}</Tag>
                ) : (
                  <GenderChoice hideLabel label={t("composer.gender")} value={slot.gender} onChange={(g) => edit(i, { gender: g })} />
                )}
                {almButton(i)}
                {lookalike(i)}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
