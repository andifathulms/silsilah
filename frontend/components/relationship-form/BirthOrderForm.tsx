"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { ChangeSet, commit, type CommitResult } from "@/lib/changes";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials, year } from "@/lib/people";
import type { Person, Relationship } from "@/lib/types";

/** The order the tree already uses: anak ke-, then birth date, then added. */
function currentOrder(children: Person[]): Person[] {
  const numbered = children.filter((p) => p.birth_order != null).sort((a, b) => a.birth_order! - b.birth_order!);
  const rest = children
    .filter((p) => p.birth_order == null)
    .sort((a, b) => (a.birth_date ?? "~").localeCompare(b.birth_date ?? "~") || a.id - b.id);
  const out = [...rest];
  for (const p of numbered) out.splice(Math.min(Math.max(p.birth_order! - 1, 0), out.length), 0, p);
  return out;
}

/**
 * "Urutan lahir": put the children of one parent (or a couple) in birth order by dragging
 * (mouse or finger, on the handle) or with the arrows, then save. Each
 * child gets "anak ke-1, 2, 3…", which the tree follows. Children of every
 * marriage are counted together, as families count them.
 */
export default function BirthOrderForm({
  treeId,
  parents,
  people,
  relationships,
  proposing,
  onDone,
  onCancel,
}: {
  treeId: number;
  /** One parent, or both: children of either are listed. */
  parents: Person[];
  people: Person[];
  relationships: Relationship[];
  proposing?: boolean;
  onDone: (result: CommitResult | null) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const children = useMemo(() => {
    const from = new Set(parents.map((p) => p.id));
    const ids = new Set(
      relationships.filter((r) => r.type === "parent_child" && from.has(r.person_a) && !r._pending).map((r) => r.person_b)
    );
    return people.filter((p) => ids.has(p.id) && p.id > 0);
  }, [parents, people, relationships]);
  const [order, setOrder] = useState<Person[]>(() => currentOrder(children));
  const [dragId, setDragId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  function move(from: number, to: number) {
    if (to < 0 || to >= order.length || from === to) return;
    setOrder((prev) => {
      const next = [...prev];
      const [p] = next.splice(from, 1);
      next.splice(to, 0, p);
      return next;
    });
  }

  /** Pointer drag on the handle: the row follows the finger, swapping with a
   * neighbour once it passes the neighbour's middle. */
  function startDrag(e: React.PointerEvent, id: number) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setDragId(id);
  }
  function onDrag(e: React.PointerEvent) {
    if (dragId == null || !listRef.current) return;
    const rows = [...listRef.current.querySelectorAll<HTMLElement>("[data-row]")];
    const from = order.findIndex((p) => p.id === dragId);
    let to = from;
    rows.forEach((row, i) => {
      const r = row.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && e.clientY < mid) to = Math.min(to, i);
      if (i > from && e.clientY > mid) to = Math.max(to, i);
    });
    if (to !== from) move(from, to);
  }

  const changed = order.some((p, i) => p.birth_order !== i + 1);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const changes = new ChangeSet();
      order.forEach((p, i) => changes.updatePerson(p, { birth_order: i + 1 }));
      onDone(await commit(treeId, changes));
    } catch (err) {
      setError(humanizeError(err, t));
      setBusy(false);
    }
  }

  return (
    <div className="birth-order">
      <p className="muted text-sm mt-0">{t("order.intro", { name: parents.map((p) => p.name).join(" & ") })}</p>
      <ol
        ref={listRef}
        className={`birth-order-list${dragId != null ? " dragging" : ""}`}
        onPointerMove={onDrag}
        onPointerUp={() => setDragId(null)}
        onPointerCancel={() => setDragId(null)}
      >
        {order.map((p, i) => (
          <li key={p.id} data-row className={dragId === p.id ? "lifted" : ""}>
            <span
              className="birth-order-handle"
              onPointerDown={(e) => startDrag(e, p.id)}
              aria-hidden
              title={t("order.drag")}
            >
              <GripVertical size={18} />
            </span>
            <span className="birth-order-n num">{i + 1}</span>
            <span className={`avatar xs ${genderClass(p.gender)}`}>{initials(p.name)}</span>
            <span className="grow truncate">
              {p.name}
              {p.birth_date && <span className="muted num"> · {year(p.birth_date)}</span>}
            </span>
            <button type="button" className="icon-btn sm ghost" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={t("order.up", { name: p.name })}>
              <ChevronUp size={16} />
            </button>
            <button type="button" className="icon-btn sm ghost" disabled={i === order.length - 1} onClick={() => move(i, i + 1)} aria-label={t("order.down", { name: p.name })}>
              <ChevronDown size={16} />
            </button>
          </li>
        ))}
      </ol>
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button type="button" className="primary" onClick={save} disabled={busy || !changed}>
          {busy ? t("common.saving") : proposing ? t("proposals.sendProposal") : t("order.save")}
        </button>
      </div>
    </div>
  );
}
