"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { Person, Relationship } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { lifespan } from "@/lib/format";
import { fullName } from "@/lib/people";
import { pushLayer } from "@/lib/layers";
import { LAYERS_EVENT } from "@/components/ui/Dialog";
import GenderGlyph from "@/components/ui/GenderGlyph";
import IconButton from "@/components/ui/IconButton";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  people: Person[];
  relationships: Relationship[];
  onPickPerson: (id: number) => void;
  /** Default "Cari nama"; pick mode passes its question ("Tambah keluarga untuk siapa?"). */
  title?: string;
  placeholder?: string;
  meId?: number | null;
  /** Newest first. */
  recent?: number[];
  emptyText?: (q: string) => string;
}

const MAX = 8;
/** Fold case and diacritics: "Śiti" finds "Siti". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

interface Row {
  person: Person;
  group: "you" | "recent" | "results";
}

/** People search (DECISIONS §9 row 27): finds people by name, nickname and other names, never commands. A native
 *  <dialog> on the layer stack, a WAI-ARIA combobox inside. */
export default function CommandPalette({
  open, onClose, people, relationships, onPickPerson, title, placeholder, meId, recent, emptyText,
}: CommandPaletteProps) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const titleId = useId();
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    // While another dialog is open the search does not open.
    if (document.querySelector("dialog[open]") && !el.open) {
      closeRef.current();
      return;
    }
    opener.current = document.activeElement as HTMLElement | null;
    setQuery("");
    setActive(0);
    if (!el.open) el.showModal();
    inputRef.current?.focus();
    window.dispatchEvent(new Event(LAYERS_EVENT));
    const off = pushLayer(() => closeRef.current());
    return () => {
      off();
      if (el.open) el.close();
      window.dispatchEvent(new Event(LAYERS_EVENT));
      opener.current?.focus?.();
    };
  }, [open]);

  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const parentsOf = useMemo(() => {
    const m = new Map<number, number[]>();
    const sp = new Map<number, number[]>();
    for (const r of relationships) {
      if (r.type === "parent_child") m.set(r.person_b, [...(m.get(r.person_b) ?? []), r.person_a]);
      else {
        sp.set(r.person_a, [...(sp.get(r.person_a) ?? []), r.person_b]);
        sp.set(r.person_b, [...(sp.get(r.person_b) ?? []), r.person_a]);
      }
    }
    return { parents: m, spouses: sp };
  }, [relationships]);

  const q = fold(query.trim());
  const rows: Row[] = useMemo(() => {
    if (!q) {
      const out: Row[] = [];
      const me = meId != null ? byId.get(meId) : undefined;
      if (me) out.push({ person: me, group: "you" });
      for (const id of recent ?? []) {
        const p = byId.get(id);
        if (p && id !== meId) out.push({ person: p, group: "recent" });
      }
      return out;
    }
    const scored = people
      .map((p) => {
        const names = [fullName(p), p.nickname ?? "", ...(p.other_names ?? [])].filter(Boolean).map(fold);
        let score = -1;
        for (const n of names) {
          const s = n.startsWith(q) ? 0 : n.split(/[\s,.]+/).some((w) => w.startsWith(q)) ? 1 : n.includes(q) ? 2 : -1;
          if (s >= 0 && (score < 0 || s < score)) score = s;
        }
        return { p, score };
      })
      .filter((x) => x.score >= 0)
      .sort((a, b) => a.score - b.score || fullName(a.p).localeCompare(fullName(b.p)));
    return scored.slice(0, MAX).map((x) => ({ person: x.p, group: "results" as const }));
  }, [q, people, byId, meId, recent]);

  useEffect(() => {
    setActive((a) => Math.min(a, Math.max(rows.length - 1, 0)));
  }, [rows.length]);

  function pick(id: number) {
    onClose();
    onPickPerson(id);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!rows.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % rows.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + rows.length) % rows.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(rows[active].person.id);
    }
  }

  /** Second line: years, then "anak Ahmad Rahman & Nadia", or "pasangan …" without parents. */
  function meta(p: Person, group: Row["group"]): string {
    if (group === "you") return t("search.youRow");
    const parts: string[] = [];
    const years = lifespan(p, locale);
    if (years) parts.push(years);
    const ps = (parentsOf.parents.get(p.id) ?? []).map((id) => byId.get(id)).filter(Boolean) as Person[];
    if (ps.length >= 2) parts.push(t("search.childOf", { a: fullName(ps[0]), b: fullName(ps[1]) }));
    else if (ps.length === 1) parts.push(t("search.childOf1", { a: fullName(ps[0]) }));
    else {
      const s = (parentsOf.spouses.get(p.id) ?? []).map((id) => byId.get(id)).find(Boolean);
      if (s) parts.push(t("search.spouseOf", { a: fullName(s) }));
    }
    return parts.join(" · ");
  }

  /** The matched letters in bold. */
  function marked(name: string) {
    if (!q) return name;
    const f = fold(name);
    const at = f.indexOf(q);
    if (at < 0) return name;
    return (
      <>
        {name.slice(0, at)}
        <b>{name.slice(at, at + q.length)}</b>
        {name.slice(at + q.length)}
      </>
    );
  }

  const heading = (g: Row["group"]) => (g === "you" ? t("search.you") : g === "recent" ? t("search.recent") : null);
  const optionId = (i: number) => `${listId}-o${i}`;
  const option = (r: Row, i: number) => (
    <div
      key={`${r.group}${r.person.id}`}
      id={optionId(i)}
      role="option"
      aria-selected={i === active}
      className="find-row"
      onMouseEnter={() => setActive(i)}
      onClick={() => pick(r.person.id)}
    >
      <GenderGlyph gender={r.person.gender} />
      <span className="who">
        <span>
          {marked(fullName(r.person))}
          {r.person.nickname ? ` “${r.person.nickname}”` : ""}
        </span>
        <small>{meta(r.person, r.group)}</small>
      </span>
    </div>
  );

  return (
    <dialog
      ref={ref}
      className="find-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose(); // the backdrop
      }}
    >
      {open && (
        <div className="find">
          <div className="find-head">
            <h2 id={titleId}>{title ?? t("search.label")}</h2>
            <IconButton kind="close" label={t("common.close")} onClick={onClose} />
          </div>
          <div className="find-input">
            <Search size={20} aria-hidden />
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded={rows.length > 0}
              aria-controls={listId}
              aria-activedescendant={rows.length ? optionId(active) : undefined}
              aria-autocomplete="list"
              aria-label={title ?? t("search.label")}
              autoComplete="off"
              placeholder={placeholder ?? t("search.placeholder")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
            />
          </div>
          <div className="find-list">
            {q && rows.length === 0 ? (
              <p className="pv-sub" role="status">{emptyText ? emptyText(query.trim()) : t("search.none", { q: query.trim() })}</p>
            ) : (
              <div id={listId} role="listbox" aria-label={title ?? t("search.label")}>
                {q
                  ? rows.map((r, i) => option(r, i))
                  : (["you", "recent"] as const).map((g) => {
                      const items = rows.map((r, i) => [r, i] as const).filter(([r]) => r.group === g);
                      if (!items.length) return null;
                      const headId = `${listId}-${g}`;
                      return (
                        <div key={g} role="group" aria-labelledby={headId}>
                          <h3 id={headId} role="presentation">{heading(g)}</h3>
                          {items.map(([r, i]) => option(r, i))}
                        </div>
                      );
                    })}
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
