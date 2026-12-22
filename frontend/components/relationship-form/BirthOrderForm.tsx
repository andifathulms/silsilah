"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { displayOrder } from "@/lib/birth-order";
import { ChangeSet } from "@/lib/changes";
import { bornTogether, numberWithTwins, twinTokens } from "@/lib/family-rules";
import { GATES } from "@/lib/gates";
import { pushLayer } from "@/lib/layers";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { day } from "@/lib/format";
import type { Person } from "@/lib/types";
import Chip from "@/components/ui/Chip";
import Dialog from "@/components/ui/Dialog";
import GenderGlyph from "@/components/ui/GenderGlyph";
import type { WorkspaceState } from "@/components/workspace/Workspace";
import { DialogAlert, DialogFoot, useDialogSave } from "./dialog-save";

const EDGE = 48; // the list scrolls while the pointer is this close to its edge

/** Two neighbours born on the same exact day: twins by their dates, whatever the toggle says. */
const sameDay = (a: Person, b: Person) => bornTogether({ ...a, twin_group: null }, { ...b, twin_group: null });

/** Each child's number, as numberWithTwins() gives it: twins standing together share the first one's ("2 · 2 · 4"). */
function numbers(order: Person[], tokens: Map<number, number>): number[] {
  const saved = new Map(numberWithTwins(order, tokens).map((x) => [x.id, x.birth_order]));
  return order.map((p) => saved.get(p.id) ?? p.birth_order ?? 0);
}

/** Toggle "Kembar" between rows i - 1 and i: join the two rows' sets (every member takes the smaller token), or take row
 *  i and those of its set below it out into a set of their own. A set of one has no token. */
function toggleTwins(order: Person[], tokens: Map<number, number>, i: number): Map<number, number> {
  const next = new Map(tokens);
  const a = order[i - 1];
  const b = order[i];
  const ta = tokens.get(a.id);
  const tb = tokens.get(b.id);
  const setOf = (id: number, t: number | undefined) => (t == null ? [id] : order.filter((p) => tokens.get(p.id) === t).map((p) => p.id));
  if (ta != null && ta === tb) {
    const below = order.slice(i).filter((p) => tokens.get(p.id) === ta).map((p) => p.id);
    const above = order.slice(0, i).filter((p) => tokens.get(p.id) === ta).map((p) => p.id);
    for (const part of [above, below]) {
      const token = Math.min(...part);
      for (const id of part) if (part.length > 1) next.set(id, token); else next.delete(id);
    }
  } else {
    const members = [...setOf(a.id, ta), ...setOf(b.id, tb)];
    const token = Math.min(...members);
    for (const id of members) next.set(id, token);
  }
  return next;
}

/**
 * "Urutan lahir" (spec-editor §4.9): children of one parent or a couple, put in birth order by dragging the grip
 * (mouse or finger), by keyboard on the grip (Space, arrows, Space; Escape restores), or with the arrows. Saved as
 * "anak ke-N" on every child whose number changes.
 */
export default function BirthOrderForm({ ws, parents, open, onClose }: { ws: WorkspaceState; parents: Person[]; open: boolean; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { people, relationships } = ws;
  const from = useMemo(() => new Set(parents.map((p) => p.id)), [parents]);
  const children = useMemo(() => {
    const ids = new Set(relationships.filter((r) => r.type === "parent_child" && !r._pending && from.has(r.person_a)).map((r) => r.person_b));
    return displayOrder(people.filter((p) => ids.has(p.id) && p.id > 0));
  }, [people, relationships, from]);
  // "dari Rina": the other parent, when the children do not all share one.
  const otherOf = useMemo(() => {
    const m = new Map<number, string>();
    for (const c of children) {
      const others = relationships
        .filter((r) => r.type === "parent_child" && !r._pending && r.person_b === c.id && !from.has(r.person_a))
        .map((r) => people.find((p) => p.id === r.person_a)?.name)
        .filter(Boolean);
      m.set(c.id, others.join(" & "));
    }
    return new Set(m.values()).size > 1 ? m : new Map<number, string>();
  }, [children, relationships, people, from]);

  const [order, setOrder] = useState<Person[]>(children);
  const startTokens = useMemo(() => twinTokens(children), [children]);
  const [tokens, setTokens] = useState<Map<number, number>>(startTokens);
  const [lifted, setLifted] = useState<{ id: number; before: Person[] } | null>(null);
  const [drag, setDrag] = useState<{ id: number; from: number; to: number; dy: number } | null>(null);
  const [dropping, setDropping] = useState(false);
  const [said, setSaid] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const dragStart = useRef({ y: 0, scroll: 0, rowH: 68 });
  const focusNext = useRef<{ id: number; which: "grip" | "up" | "down" } | null>(null);

  const nums = numbers(order, tokens);
  const saves = numberWithTwins(order, tokens);
  const never = children.every((c) => c.birth_order == null);
  const changed = saves.length > 0;
  const parentsName = parents.map((p) => fullName(p)).join(" & ");
  const save = useDialogSave(ws, onClose);
  const setDirty = save.setDirty;
  const tokenKey = (m: Map<number, number>) => JSON.stringify([...m].sort((x, y) => x[0] - y[0]));
  const dirty = order.some((p, i) => p.id !== children[i]?.id) || tokenKey(tokens) !== tokenKey(startTokens);
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  // Moving a row keeps the focus where the reader is: on its grip or on the same arrow.
  useLayoutEffect(() => {
    const f = focusNext.current;
    if (!f) return;
    focusNext.current = null;
    listRef.current?.querySelector<HTMLElement>(`[data-id="${f.id}"] [data-k="${f.which}"]`)?.focus();
  });
  useEffect(() => {
    if (!dropping) return;
    const id = requestAnimationFrame(() => setDropping(false));
    return () => cancelAnimationFrame(id);
  }, [dropping]);

  function move(i: number, j: number, which?: "grip" | "up" | "down") {
    if (j < 0 || j >= order.length || i === j) return;
    const next = [...order];
    const [p] = next.splice(i, 1);
    next.splice(j, 0, p);
    if (which) focusNext.current = { id: p.id, which };
    setOrder(next);
    return next;
  }

  function onGripKey(e: React.KeyboardEvent, i: number, p: Person) {
    const m = order.length;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!lifted) {
        setLifted({ id: p.id, before: order });
        setSaid(t("order.lifted", { name: p.name, n: i + 1, m }));
      } else {
        setLifted(null);
        setSaid(t("order.dropped", { name: p.name, n: i + 1 }));
      }
    } else if (lifted && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const j = e.key === "ArrowUp" ? i - 1 : i + 1;
      if (j < 0 || j >= m) return;
      move(i, j, "grip");
      setSaid(t("order.at", { n: j + 1, m }));
    }
  }

  // A lifted row is a layer of its own: Escape (or Back) puts it back where it was, and the dialog stays open.
  const liftedRef = useRef(lifted);
  liftedRef.current = lifted;
  const liftedId = lifted?.id ?? null;
  useEffect(() => {
    if (liftedId == null) return;
    return pushLayer(() => {
      const l = liftedRef.current;
      if (!l) return;
      const p = l.before.find((x) => x.id === l.id);
      focusNext.current = { id: l.id, which: "grip" };
      setOrder(l.before);
      setLifted(null);
      if (p) setSaid(t("order.dropped", { name: p.name, n: l.before.indexOf(p) + 1 }));
    });
  }, [liftedId, t]);

  function scroller(): HTMLElement | null {
    return listRef.current?.closest(".dialog-body") ?? null;
  }
  function onPointerDown(e: React.PointerEvent, i: number, p: Person) {
    if (save.readOnly || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const row = (e.currentTarget as HTMLElement).closest("li");
    const gap = parseFloat(listRef.current ? getComputedStyle(listRef.current).rowGap : "") || 4;
    dragStart.current = { y: e.clientY, scroll: scroller()?.scrollTop ?? 0, rowH: (row?.getBoundingClientRect().height ?? 64) + gap };
    setDrag({ id: p.id, from: i, to: i, dy: 0 });
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag) return;
    const box = scroller();
    if (box) {
      const r = box.getBoundingClientRect();
      if (e.clientY < r.top + EDGE) box.scrollTop -= 8;
      else if (e.clientY > r.bottom - EDGE) box.scrollTop += 8;
    }
    const { y, scroll, rowH } = dragStart.current;
    const dy = e.clientY - y + ((box?.scrollTop ?? 0) - scroll);
    const to = Math.min(Math.max(drag.from + Math.round(dy / rowH), 0), order.length - 1);
    setDrag({ ...drag, dy, to });
  }
  function onPointerUp() {
    if (!drag) return;
    const { from: i, to: j, id } = drag;
    setDrag(null);
    setDropping(true);
    if (i !== j) {
      move(i, j);
      const p = order[i];
      setSaid(t("order.dropped", { name: p.name, n: j + 1 }));
    }
    focusNext.current = { id, which: "grip" };
  }

  /** Where each row stands while a finger drags one: the others step aside by one row. */
  function shift(i: number): number {
    if (!drag) return 0;
    if (i === drag.from) return drag.dy;
    const h = dragStart.current.rowH;
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return -h;
    if (drag.to < drag.from && i >= drag.to && i < drag.from) return h;
    return 0;
  }

  function submit() {
    if (save.busy) return;
    const changes = new ChangeSet();
    const byId = new Map(order.map((p) => [p.id, p]));
    for (const x of saves) changes.updatePerson(byId.get(x.id)!, { birth_order: x.birth_order, twin_group: x.twin_group });
    if (changes.empty) {
      onClose();
      return;
    }
    const summary = t("order.doneFor", { name: parentsName });
    void save.run(changes, { summary, pending: t("undo.pending", { summary: t("order.title") }) });
  }

  /** "Kembar" between rows i - 1 and i, on the gap between them (spec-editor §4.9). Named by its word; the pair comes
   *  from its group. Neighbours born on the same day are twins by their dates: pressed, with that reason. */
  function twinToggle(i: number) {
    const a = order[i - 1];
    const b = order[i];
    const byDate = sameDay(a, b);
    const on = byDate || (tokens.get(a.id) != null && tokens.get(a.id) === tokens.get(b.id));
    return (
      <div className="order-twin" role="group" aria-label={t("order.twinPair", { a: a.name, b: b.name })}>
        <Chip
          selected={on}
          disabled={byDate || save.readOnly}
          reason={byDate ? t("order.twinByDate") : undefined}
          onClick={() => setTokens((m) => toggleTwins(order, m, i))}
        >
          {t("order.twin")}
        </Chip>
      </div>
    );
  }

  const dense = !ws.isPhone;
  return (
    <Dialog
      open={open}
      onClose={save.discard}
      title={t("order.title")}
      isDirty={save.isDirty}
      footer={<DialogFoot save={save} submitLabel={ws.proposing ? t("composer.submit.propose") : t("order.save")} disabled={!changed && !never} onSubmit={submit} />}
    >
      <p className="dlg-sub">{t("order.sub", { name: parentsName })}</p>
      <p>{t("order.intro", { name: parentsName })}</p>
      <ol
        ref={listRef}
        className={`order-list${GATES.kembar ? " has-twins" : ""}${drag ? " is-dragging" : ""}${dropping ? " is-dropping" : ""}`}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {order.map((p, i) => {
          const y = shift(i);
          return (
            <li
              key={p.id}
              data-id={p.id}
              className={`order-row${drag?.id === p.id || lifted?.id === p.id ? " is-lifted" : ""}`}
              style={y ? { transform: `translateY(${y}px)` } : undefined}
            >
              {GATES.kembar && i > 0 && twinToggle(i)}
              <button
                type="button"
                className="order-grip"
                data-k="grip"
                data-autofocus={i === 0 ? "" : undefined}
                aria-label={t("order.grip", { name: p.name })}
                aria-pressed={lifted?.id === p.id}
                disabled={save.readOnly}
                onKeyDown={(e) => onGripKey(e, i, p)}
                onBlur={() => lifted?.id === p.id && !focusNext.current && setLifted(null)}
                onPointerDown={(e) => onPointerDown(e, i, p)}
              >
                <GripVertical size={20} aria-hidden />
              </button>
              <span className="order-n num">{nums[i]}</span>
              <GenderGlyph gender={p.gender} />
              <span className="order-words">
                <span className="order-name">
                  {fullName(p)}
                  {p.birth_date && <span className="order-year num"> · {day(p.birth_date, "year", locale)}</span>}
                </span>
                {otherOf.get(p.id) && <span className="order-from">{t("order.from", { name: otherOf.get(p.id)! })}</span>}
              </span>
              <button type="button" className={`icon-btn${dense ? "" : " is-48"}`} data-k="up" aria-label={t("order.up", { name: p.name })}
                disabled={i === 0 || save.readOnly} onClick={() => move(i, i - 1, i - 1 === 0 ? "down" : "up")}>
                <ChevronUp className="icon" aria-hidden />
              </button>
              <button type="button" className={`icon-btn${dense ? "" : " is-48"}`} data-k="down" aria-label={t("order.down", { name: p.name })}
                disabled={i === order.length - 1 || save.readOnly} onClick={() => move(i, i + 1, i + 1 === order.length - 1 ? "up" : "down")}>
                <ChevronDown className="icon" aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
      {never && <p className="rc-muted">{t("order.never")}</p>}
      <span className="sr-only" aria-live="assertive">{said}</span>
      <DialogAlert save={save} phone={ws.isPhone} />
    </Dialog>
  );
}
