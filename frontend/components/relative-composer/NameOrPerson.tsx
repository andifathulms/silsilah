"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { lifespan } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { fullName } from "@/lib/people";
import { normalizeName, searchPeople, type PersonIndex } from "@/lib/person-search";
import { parseQuickName } from "@/lib/quick-names";
import type { PersonSlot } from "@/lib/composer";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Field, { Input } from "@/components/ui/Field";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";
import { PersonOption } from "@/components/ui/PersonPicker";

export interface NameOrPersonProps {
  label: string;
  slot: PersonSlot;
  onChange: (slot: PersonSlot) => void;
  index: PersonIndex;
  anchorId: number;
  /** People who show in the list but can't be chosen, with the reason. */
  exclude: Map<number, string>;
  inputRef?: React.Ref<HTMLInputElement>;
  enterKeyHint?: "next" | "done";
  /** Where Enter goes before the form submits (the id of the next field). */
  next?: string;
  id?: string;
  autoFocus?: boolean;
  /** "Belum diketahui" beside the label: pressed while `slot.unknown` and the field is empty (spec-editor §4.4). */
  unknownToggle?: boolean;
}

const ROWS = 5;

/**
 * A name field that is also a combobox over the people already in the tree (spec-editor §5.4): from two letters a
 * list "Sudah ada di pohon?" opens with at most five people and, last and highlighted, "Tambah ‘…’ sebagai orang
 * baru", so Enter never links somebody by accident. Choosing a person turns the field into their chip.
 */
export default function NameOrPerson({ label, slot, onChange, index, anchorId, exclude, inputRef, enterKeyHint, next, id, autoFocus, unknownToggle = false }: NameOrPersonProps) {
  const { t, locale } = useI18n();
  const uid = useId();
  const fieldId = id ?? `${uid}-name`;
  const listId = `${uid}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const chosen = slot.personId != null ? index.byId.get(slot.personId) ?? null : null;
  const q = normalizeName(slot.name);

  const hits = useMemo(() => {
    if (q.length < 2) return [];
    const found = searchPeople(index, slot.name, { anchorId, limit: 12 });
    const ok = found.filter((h) => !exclude.has(h.person.id));
    const barred = found.filter((h) => exclude.has(h.person.id));
    return [...ok, ...barred].slice(0, ROWS).map((h) => h.person);
  }, [q, slot.name, index, anchorId, exclude]);
  const shown = open && hits.length > 0;
  const addIndex = hits.length;
  const current = active < 0 ? addIndex : active;

  useEffect(() => setActive(-1), [q]);
  useEffect(() => {
    if (!shown) return;
    return pushLayer(() => setOpen(false));
  }, [shown]);

  const prefix = parseQuickName(slot.name).prefix;

  function type(name: string) {
    const had = !!parseQuickName(slot.name).prefix;
    const has = !!parseQuickName(name).prefix;
    // Typing a name turns "Belum diketahui" off; clearing the field leaves it off.
    onChange({ ...slot, name, deceased: has && !had ? true : slot.deceased, ...(slot.unknown ? { unknown: false } : {}) });
    setOpen(true);
  }

  function pick(i: number) {
    const p = hits[i];
    if (!p || exclude.has(p.id)) return;
    onChange({ ...slot, personId: p.id, name: p.name, gender: (p.gender === "male" || p.gender === "female" ? p.gender : "") as PersonSlot["gender"], ...(slot.unknown ? { unknown: false } : {}) });
    setOpen(false);
    requestAnimationFrame(() => document.getElementById(`${uid}-chip`)?.focus({ preventScroll: true }));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const n = hits.length + 1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!hits.length) return;
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((a) => {
        const at = a < 0 ? addIndex : a;
        return e.key === "ArrowDown" ? (at + 1) % n : (at - 1 + n) % n;
      });
    } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && shown && current < addIndex) {
      e.preventDefault();
      e.stopPropagation();
      pick(current);
    } else if (e.key === "Enter" || e.key === "Tab") {
      setOpen(false); // the new person: Enter goes on to the next field or the submit
    }
  }

  if (chosen) {
    const years = chosen.is_living && chosen._private_redacted ? "" : lifespan(chosen, locale);
    return (
      <div className="picker rc-person">
        <span className="picker-label" id={`${uid}-label`}>{label}</span>
        <div className="picker-chip" id={`${uid}-chip`} tabIndex={-1} role="group" aria-labelledby={`${uid}-label`}>
          <GenderGlyph gender={chosen.gender} />
          <span className="picker-name" title={fullName(chosen)}>{fullName(chosen)}</span>
          {years && <span className="picker-years num">{years}</span>}
          <IconButton
            kind="close"
            label={t("picker.clear", { name: fullName(chosen) })}
            onClick={() => {
              onChange({ ...slot, personId: null, name: "" });
              requestAnimationFrame(() => document.getElementById(fieldId)?.focus());
            }}
          />
        </div>
      </div>
    );
  }

  const unknown = !!slot.unknown && !slot.name.trim();
  const aside = unknownToggle ? (
    <Chip
      selected={unknown}
      onClick={() => onChange(unknown ? { ...slot, unknown: false } : { ...slot, name: "", personId: null, unknown: true })}
    >
      {t("composer.sib.unknown")}
    </Chip>
  ) : undefined;

  return (
    <div className="rc-nop">
      <Field label={label} id={fieldId} aside={aside}>
        <div className="picker-box">
          <Input
            ref={inputRef}
            role="combobox"
            aria-expanded={shown}
            aria-controls={shown ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={shown ? `${uid}-o${current}` : undefined}
            autoComplete="off"
            enterKeyHint={enterKeyHint}
            data-next={next}
            data-autofocus={autoFocus ? "" : undefined}
            value={slot.name}
            onChange={(e) => type(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
          />
          {shown && (
            <div id={listId} role="listbox" aria-label={t("picker.inTree")} className="picker-list float is-floating rc-list">
              <div className="picker-group" role="presentation">{t("picker.inTree")}</div>
              {hits.map((p, i) => (
                <PersonOption
                  key={p.id}
                  id={`${uid}-o${i}`}
                  person={p}
                  active={current === i}
                  reason={exclude.get(p.id)}
                  years={p.is_living && p._private_redacted ? "" : lifespan(p, locale)}
                  onHover={() => setActive(i)}
                  onChoose={() => pick(i)}
                />
              ))}
              <div
                id={`${uid}-o${addIndex}`}
                role="option"
                aria-selected={current === addIndex}
                className={`picker-row rc-new${current === addIndex ? " is-active" : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(addIndex)}
                onClick={() => setOpen(false)}
              >
                <Plus size={20} aria-hidden />
                <span className="picker-words"><span className="picker-name">{t("picker.addNew", { name: slot.name.trim() })}</span></span>
              </div>
            </div>
          )}
        </div>
      </Field>
      {prefix && (
        <Button size={40} onClick={() => onChange({ ...slot, name: parseQuickName(slot.name).bare })}>
          {t("composer.alm.remove", { prefix })}
        </Button>
      )}
    </div>
  );
}
