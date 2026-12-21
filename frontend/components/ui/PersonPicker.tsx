"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";
import { MQ } from "@/lib/breakpoints";
import { lifespan } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { pushLayer } from "@/lib/layers";
import { fullName } from "@/lib/people";
import { buildPersonIndex, disambiguator, normalizeName, searchPeople, type PersonIndex } from "@/lib/person-search";
import type { Person, Relationship } from "@/lib/types";
import { useMediaQuery } from "@/lib/useMediaQuery";
import BottomSheet from "./BottomSheet";
import GenderGlyph from "./GenderGlyph";
import IconButton from "./IconButton";

/** Two people chosen together ("Ganti orang tua"): label "{a} & {b}", meta "3 anak". */
export type Couple = { ids: [number, number]; label: string; meta: string };

type Group = "you" | "recent" | "family" | "results" | "couples" | "singles" | "barred";

/** One row of the list: a person (with the reason they can't be chosen), a couple, or the row that opens the people
 *  who can't be chosen (`impossible`). */
export type PersonOption =
  | { kind: "person"; id: string; group: Group; person: Person; reason?: string }
  | { kind: "couple"; id: string; group: Group; couple: Couple }
  | { kind: "more"; id: string; group: Group; n: number };

export interface PersonPickerProps {
  people: Person[];
  relationships: Relationship[];
  /** Ties go to people closer to this person; the empty list shows their close family. */
  anchorId?: number | null;
  label: string;
  value: number | null;
  onChange: (id: number | null) => void;
  /** People who can't be chosen, with the reason shown in their row. */
  exclude?: Map<number, string>;
  /** Newest first; at most 5 are shown. */
  recent?: number[];
  youId?: number | null;
  /** The list is always open under the field ("untuk siapa?"). */
  inline?: boolean;
  placeholder?: string;
  hideLabel?: boolean;
  autoFocus?: boolean;
  /** Pass one index when a form has several pickers (`usePersonIndex`). */
  index?: PersonIndex;
  couples?: Couple[];
  onCouple?: (c: Couple) => void;
  /** What "nothing found" says. */
  emptyText?: (q: string) => React.ReactNode;
  /** With it, one typed letter shows this line instead of rows. */
  minText?: string;
  /** People in `exclude` leave the groups and wait at the end of the list behind one closed row with this label
   *  ("Tidak bisa dipilih ({n})"); opening it lists them with their reasons. */
  impossible?: (n: number) => string;
}

/** One index for a form with several pickers. */
export function usePersonIndex(people: Person[], relationships: Relationship[]): PersonIndex {
  return useMemo(() => buildPersonIndex(people, relationships), [people, relationships]);
}

const MAX_RECENT = 5;
const ROOM_BELOW = 200;

/** The only person combobox (spec-editor §6.1, CONTRACTS §5.1): type a name, see who matches and why someone can't
 *  be chosen. A WAI-ARIA combobox over `lib/person-search.ts`; below 760 px it opens as a full sheet. */
export default function PersonPicker({
  people, relationships, anchorId = null, label, value, onChange, exclude, recent, youId = null, inline = false,
  placeholder, hideLabel = false, autoFocus = false, index: given, couples, onCouple, emptyText, minText, impossible,
}: PersonPickerProps) {
  const { t, locale } = useI18n();
  const uid = useId();
  const wide = useMediaQuery(MQ.tablet);
  const own = useMemo(() => given ?? buildPersonIndex(people, relationships), [given, people, relationships]);
  const index = given ?? own;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [active, setActive] = useState(-1);
  const [up, setUp] = useState(false);
  const [said, setSaid] = useState("");
  const [barredOpen, setBarredOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const justClosed = useRef(0);
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const inputId = `${uid}-input`;

  const chosen = value != null ? index.byId.get(value) ?? people.find((p) => p.id === value) ?? null : null;
  const q = normalizeName(query);
  const tooShort = !!minText && q.length === 1;

  const options: PersonOption[] = useMemo(() => {
    const out: PersonOption[] = [];
    const seen = new Set<string>();
    const gather = !!impossible && !!exclude?.size;
    const add = (group: Group, person: Person | undefined) => {
      if (!person) return;
      if (gather && group !== "barred" && exclude!.has(person.id)) return;
      const id = `${uid}-${person.id}`;
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ kind: "person", id, group, person, reason: exclude?.get(person.id) });
    };
    const addCouple = (c: Couple) => {
      const id = `${uid}-c${c.ids[0]}-${c.ids[1]}`;
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ kind: "couple", id, group: "couples", couple: c });
    };
    if (tooShort) return out;
    if (!q) {
      for (const c of couples ?? []) addCouple(c);
      if (youId != null) add("you", index.byId.get(youId));
      for (const id of (recent ?? []).filter((id) => id !== youId).slice(0, MAX_RECENT)) add("recent", index.byId.get(id));
      if (anchorId != null) {
        const near = [...(index.parents.get(anchorId) ?? []), ...(index.spouses.get(anchorId) ?? []), ...(index.children.get(anchorId) ?? [])];
        for (const id of near) add("family", index.byId.get(id));
      }
      if (couples?.length && !out.some((o) => o.kind === "person")) for (const e of index.entries) add("singles", e.person);
    } else {
      const hits = searchPeople(index, query, { anchorId, limit: couples?.length ? 50 : 8 });
      if (couples?.length) {
        const rank = new Map(hits.map((h, i) => [h.person.id, i]));
        const best = (c: Couple) => Math.min(rank.get(c.ids[0]) ?? Infinity, rank.get(c.ids[1]) ?? Infinity);
        couples.filter((c) => best(c) < Infinity).sort((a, b) => best(a) - best(b)).slice(0, 8).forEach(addCouple);
      }
      for (const h of hits.filter((x) => !gather || !exclude!.has(x.person.id)).slice(0, 8))
        add(couples?.length ? "singles" : "results", h.person);
    }
    // The people who can't be chosen: all of them before typing, the matches after; behind one closed row.
    if (gather) {
      const barred = q
        ? searchPeople(index, query, { anchorId, limit: 50 }).map((h) => h.person).filter((p) => exclude!.has(p.id) && p.id !== anchorId)
        : [...exclude!.keys()].map((id) => index.byId.get(id)).filter((p): p is Person => !!p && p.id !== anchorId);
      if (barred.length) {
        out.push({ kind: "more", id: `${uid}-more`, group: "barred", n: barred.length });
        if (barredOpen) for (const p of barred) add("barred", p);
      }
    }
    // People who can't be chosen go after the others of their group; the list order is the keyboard order.
    const groups: Group[] = [];
    for (const o of out) if (!groups.includes(o.group)) groups.push(o.group);
    const barred = (o: PersonOption) => (o.kind === "person" && o.reason ? 1 : 0);
    return out
      .map((o, i) => [o, i] as const)
      .sort(([a, i], [b, j]) => groups.indexOf(a.group) - groups.indexOf(b.group) || barred(a) - barred(b) || i - j)
      .map(([o]) => o);
  }, [uid, tooShort, q, query, couples, youId, recent, anchorId, index, exclude, impossible, barredOpen]);

  const shown = inline || open;
  useEffect(() => {
    setActive((a) => Math.min(a, options.length - 1));
  }, [options.length]);

  // "3 hasil", 300 ms after typing stops.
  useEffect(() => {
    if (!q) return setSaid("");
    const id = setTimeout(() => setSaid(t("picker.count", { n: options.length })), 300);
    return () => clearTimeout(id);
  }, [q, options.length, t]);

  // Escape closes the list first, the layer behind it only on the next press.
  useEffect(() => {
    if (!open || inline || sheet) return;
    return pushLayer(() => setOpen(false));
  }, [open, inline, sheet]);

  // The sheet focuses its first control; the search field is the one that matters.
  useEffect(() => {
    if (!sheet) return;
    const id = requestAnimationFrame(() => sheetInputRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [sheet]);

  // The list opens upward when there is little room below the field.
  useLayoutEffect(() => {
    if (!open || inline || !wide) return;
    const r = inputRef.current?.getBoundingClientRect();
    if (r) setUp(window.innerHeight - r.bottom < ROOM_BELOW);
  }, [open, inline, wide]);

  function choose(o: PersonOption | undefined) {
    if (!o) return;
    if (o.kind === "more") {
      setBarredOpen((v) => !v);
      return;
    }
    if (o.kind === "couple") {
      onCouple?.(o.couple);
    } else {
      if (o.reason) return;
      onChange(o.person.id);
    }
    setQuery("");
    setOpen(false);
    if (sheet) closeSheet();
    if (!inline) requestAnimationFrame(() => chipRef.current?.focus({ preventScroll: true }));
  }

  function closeSheet() {
    justClosed.current = Date.now();
    setSheet(false);
  }

  function clear() {
    onChange(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const n = options.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!shown) return setOpen(true);
      if (!n) return;
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % n : a <= 0 ? n - 1 : a - 1));
    } else if ((e.key === "Home" || e.key === "End") && shown && n) {
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : n - 1);
    } else if (e.key === "Enter") {
      if (!shown || !n || active < 0) return;
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  const groupLabel = (g: Group) =>
    g === "you" ? t("picker.you") : g === "recent" ? t("picker.recent") : g === "family" ? t("picker.family")
      : g === "couples" ? t("picker.couples") : g === "singles" ? t("picker.singles") : t("picker.results");

  function second(p: Person, reason?: string): string {
    if (reason) return reason;
    const parts: string[] = [];
    if (p.nickname) parts.push(`“${p.nickname}”`);
    if (youId != null && p.id === youId) parts.push(t("picker.you"));
    else {
      const d = disambiguator(index, p.id);
      if (d?.kind === "child") parts.push(t("picker.childOf", { names: d.names.join(" & ") }));
      else if (d?.kind === "spouse")
        parts.push(t(`picker.spouseOf.${p.gender === "male" || p.gender === "female" ? p.gender : "none"}`, { names: d.names.join(" & ") }));
    }
    return parts.join(" · ");
  }

  const years = (p: Person) => (p.is_living && p._private_redacted ? "" : lifespan(p, locale));

  function row(o: PersonOption, i: number) {
    const on = i === active;
    const hover = () => setActive(i);
    const down = (e: React.MouseEvent) => e.preventDefault(); // the input keeps focus
    if (o.kind === "more")
      return (
        <div key={o.id} id={o.id} role="option" aria-selected={on} className={`picker-row picker-more${on ? " is-active" : ""}`}
          data-open={barredOpen || undefined} onMouseDown={down} onMouseEnter={hover} onClick={() => choose(o)}>
          <span className="picker-name">{impossible?.(o.n)}</span>
          <ChevronDown size={20} aria-hidden />
        </div>
      );
    if (o.kind === "couple")
      return (
        <div key={o.id} id={o.id} role="option" aria-selected={on} className={`picker-row${on ? " is-active" : ""}`}
          onMouseDown={down} onMouseEnter={hover} onClick={() => choose(o)}>
          <span className="picker-glyphs" aria-hidden>
            {o.couple.ids.map((id) => <GenderGlyph key={id} gender={index.byId.get(id)?.gender ?? ""} size={16} />)}
          </span>
          <span className="picker-words">
            <span className="picker-name">{o.couple.label}</span>
            <span className="picker-meta">{o.couple.meta}</span>
          </span>
        </div>
      );
    const p = o.person;
    return (
      <PersonOption key={o.id} id={o.id} person={p} active={on} reason={o.reason} years={years(p)} meta={second(p, o.reason)}
        onHover={hover} onChoose={() => choose(o)} />
    );
  }

  function list(floating: boolean) {
    const more = options.find((o) => o.kind === "more");
    const moreN = more?.kind === "more" ? more.n : 0;
    const groups: Group[] = [];
    for (const o of options) if (!groups.includes(o.group)) groups.push(o.group);
    const cls = `picker-list${floating ? " float is-floating" : ""}${floating && up ? " is-up" : ""}`;
    if (tooShort) return <p className="picker-empty">{minText}</p>;
    if (q && !options.length)
      return <div className="picker-empty">{emptyText ? emptyText(query.trim()) : t("picker.none", { q: query.trim() })}</div>;
    if (!options.length) return null;
    return (
      <div id={listId} role="listbox" aria-label={label} className={cls}>
        {groups.map((g) => {
          const head = `${uid}-g-${g}`;
          if (g === "barred")
            return (
              <div key={g} role="group" aria-label={impossible?.(moreN)}>
                {options.map((o, i) => (o.group === g ? row(o, i) : null))}
              </div>
            );
          return (
            <div key={g} role="group" aria-labelledby={head}>
              <div id={head} className="picker-group" role="presentation">{groupLabel(g)}</div>
              {options.map((o, i) => (o.group === g ? row(o, i) : null))}
            </div>
          );
        })}
      </div>
    );
  }

  function field(ref: React.RefObject<HTMLInputElement | null>, opts: { trigger?: boolean; focus?: boolean; sheet?: boolean }) {
    const expanded = opts.trigger ? sheet : shown && options.length > 0;
    return (
      <div className="picker-field">
        <Search className="icon" aria-hidden />
        <input
          ref={ref}
          id={opts.trigger || !sheet ? inputId : `${inputId}-sheet`}
          className="input"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={expanded && !opts.trigger ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={!opts.trigger && shown && options[active] ? options[active].id : undefined}
          aria-labelledby={labelId}
          autoComplete="off"
          autoFocus={opts.focus}
          data-autofocus={opts.sheet ? "" : undefined}
          placeholder={placeholder ?? t("picker.placeholder")}
          value={opts.trigger ? "" : query}
          readOnly={opts.trigger}
          onFocus={() => {
            if (opts.trigger) {
              if (Date.now() - justClosed.current > 400) setSheet(true);
            } else setOpen(true);
          }}
          onClick={() => (opts.trigger ? setSheet(true) : setOpen(true))}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onKeyDown={opts.trigger ? undefined : onKeyDown}
          onBlur={(e) => {
            if (opts.trigger || inline) return;
            if (wrapRef.current?.contains(e.relatedTarget as Node)) return;
            setOpen(false);
          }}
        />
      </div>
    );
  }

  const phoneSheet = !wide && !inline;
  return (
    <div className={`picker${inline ? " is-inline" : ""}`} ref={wrapRef}>
      <label id={labelId} htmlFor={inputId} className={hideLabel ? "sr-only" : "picker-label"}>{label}</label>
      {chosen && !inline ? (
        <div className="picker-chip" ref={chipRef} tabIndex={-1} role="group" aria-labelledby={labelId}>
          <GenderGlyph gender={chosen.gender} />
          <span className="picker-name" title={fullName(chosen)}>{fullName(chosen)}</span>
          {years(chosen) && <span className="picker-years num">{years(chosen)}</span>}
          <IconButton kind="close" size={wide ? 40 : 48} label={t("picker.clear", { name: fullName(chosen) })} onClick={clear} />
        </div>
      ) : (
        <div className="picker-box">
          {field(inputRef, { trigger: phoneSheet, focus: autoFocus })}
          {!phoneSheet && shown && list(!inline)}
        </div>
      )}
      <span className="sr-only" aria-live="polite">{said}</span>
      {phoneSheet && sheet &&
        createPortal(
          <BottomSheet detent="full" onDetentChange={(d) => d !== "full" && closeSheet()} label={label} modal onClose={closeSheet}>
            <div className="picker-sheet">
              <h2 className="picker-sheet-title">{label}</h2>
              {field(sheetInputRef, { focus: true, sheet: true })}
              {list(false)}
            </div>
          </BottomSheet>,
          document.body
        )}
    </div>
  );
}

export interface PersonOptionProps {
  /** The option's DOM id (aria-activedescendant). */
  id: string;
  person: Person;
  active: boolean;
  /** Why this person can't be chosen: shown as the second line, named by aria-describedby. */
  reason?: string;
  years?: string;
  /** The second line when there is no reason. */
  meta?: string;
  onHover: () => void;
  onChoose: () => void;
}

/** One person row of a person list (`role="option"`): PersonPicker's list and the composer's name fields. */
export function PersonOption({ id, person, active, reason, years, meta, onHover, onChoose }: PersonOptionProps) {
  const why = `${id}-why`;
  const line = reason ?? meta;
  return (
    <div id={id} role="option" aria-selected={active} aria-disabled={reason ? true : undefined}
      aria-describedby={reason ? why : undefined} className={`picker-row${active ? " is-active" : ""}`}
      onMouseDown={(e) => e.preventDefault() /* the input keeps focus */} onMouseEnter={onHover} onClick={onChoose}>
      <GenderGlyph gender={person.gender} />
      <span className="picker-words">
        <span className="picker-line">
          <span className="picker-name" title={fullName(person)}>{fullName(person)}</span>
          {years && <span className="picker-years num"> · {years}</span>}
        </span>
        {line && (
          <span className="picker-meta" id={reason ? why : undefined} aria-hidden={reason ? true : undefined}>{line}</span>
        )}
      </span>
    </div>
  );
}
