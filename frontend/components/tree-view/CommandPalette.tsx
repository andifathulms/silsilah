"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import type { Person } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials, lifespan } from "@/lib/people";

export interface PaletteAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  run: () => void;
  /** Extra words that should match (e.g. "child son daughter"). */
  keywords?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  people: Person[];
  actions: PaletteAction[];
  onPickPerson: (id: number) => void;
  /** Overrides the default "people or actions" placeholder. */
  placeholder?: string;
}

/**
 * ⌘K / Ctrl+K command bar for the tree workspace: find a person (500+ trees)
 * or run an action ("Add child to Ahmad"). Filters client-side.
 */
export default function CommandPalette({ open, onClose, people, actions, onPickPerson, placeholder }: Props) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const q = query.trim().toLowerCase();
  const personHits = useMemo(() => {
    if (!q) return [];
    // Prefix matches on any name part rank above substring matches.
    const scored = people
      .map((p) => {
        const name = p.name.toLowerCase();
        const words = name.split(/\s+/);
        const score = name.startsWith(q) ? 0 : words.some((w) => w.startsWith(q)) ? 1 : name.includes(q) ? 2 : -1;
        return { p, score };
      })
      .filter((x) => x.score >= 0)
      .sort((a, b) => a.score - b.score || a.p.name.localeCompare(b.p.name));
    return scored.slice(0, 8).map((x) => x.p);
  }, [q, people]);

  const actionHits = useMemo(
    () =>
      actions.filter(
        (a) => !q || a.label.toLowerCase().includes(q) || (a.keywords ?? "").toLowerCase().includes(q)
      ),
    [q, actions]
  );

  type Row = { kind: "person"; person: Person } | { kind: "action"; action: PaletteAction };
  const rows: Row[] = [
    ...personHits.map((person) => ({ kind: "person" as const, person })),
    ...actionHits.map((action) => ({ kind: "action" as const, action })),
  ];

  useEffect(() => {
    setActive((a) => Math.min(a, Math.max(rows.length - 1, 0)));
  }, [rows.length]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function run(row: Row | undefined) {
    if (!row) return;
    onClose();
    if (row.kind === "person") onPickPerson(row.person.id);
    else row.action.run();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (rows.length ? (a + 1) % rows.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (rows.length ? (a - 1 + rows.length) % rows.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(rows[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  }

  if (!open) return null;

  let idx = -1;
  return (
    <div className="modal-overlay palette-overlay" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label={t("palette.label")}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="palette-input">
          <Search size={18} className="muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder={placeholder ?? t("palette.placeholder")}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={rows.length ? `palette-row-${active}` : undefined}
            aria-autocomplete="list"
          />
          <kbd>Esc</kbd>
        </div>
        <div className="palette-list" id="palette-list" role="listbox" ref={listRef}>
          {personHits.length > 0 && <div className="menu-label">{t("palette.people")}</div>}
          {personHits.map((p) => {
            idx++;
            const i = idx;
            return (
              <div
                key={`p${p.id}`}
                id={`palette-row-${i}`}
                data-idx={i}
                role="option"
                aria-selected={i === active}
                className={`palette-row ${i === active ? "active" : ""}`}
                onMouseMove={() => setActive(i)}
                onClick={() => run({ kind: "person", person: p })}
              >
                <span className={`avatar sm ${genderClass(p.gender)}`}>{initials(p.name)}</span>
                <span className="grow truncate">{p.name}</span>
                <span className="muted text-xs num">{lifespan(p)}</span>
                {i === active && <CornerDownLeft size={14} className="muted" />}
              </div>
            );
          })}
          {actionHits.length > 0 && <div className="menu-label">{t("palette.actions")}</div>}
          {actionHits.map((a) => {
            idx++;
            const i = idx;
            return (
              <div
                key={a.id}
                id={`palette-row-${i}`}
                data-idx={i}
                role="option"
                aria-selected={i === active}
                className={`palette-row ${i === active ? "active" : ""}`}
                onMouseMove={() => setActive(i)}
                onClick={() => run({ kind: "action", action: a })}
              >
                <span className="palette-icon">{a.icon}</span>
                <span className="grow truncate">{a.label}</span>
                {i === active && <CornerDownLeft size={14} className="muted" />}
              </div>
            );
          })}
          {rows.length === 0 && <p className="palette-empty muted">{t("palette.none", { q: query })}</p>}
        </div>
      </div>
    </div>
  );
}
