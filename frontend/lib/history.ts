// lib/history.ts: change requests and change-log rows as sentences ("Dewi mengubah tanggal lahir"), for the tree's
// Riwayat (07 Task 15) and the person page (Part E). Pure: `t` and the locale are passed in, so node --test loads it.
import { fieldLabelKey } from "./changes.ts";
import { day, dayLong } from "./format.ts";
import { proposalTitle, refName, touchesPerson } from "./proposals.ts";
import type { Locale } from "./locale.ts";
import type { ChangeLogEntry, ChangeOp, ChangeRequest, DatePrecision, Person, UserRef } from "./types.ts";

export type T = (key: string, vars?: Record<string, string | number>) => string;

export interface Change {
  field: string;
  from: unknown;
  to: unknown;
  fromPrecision?: DatePrecision;
  toPrecision?: DatePrecision;
  /** `is_living` to false: the death date that came with it. */
  date?: string | null;
  /** Only a date's precision changed and the date itself is not known here. */
  precisionOnly?: boolean;
}
export interface FeedLine {
  label: string;
  from: string | null;
  to: string | null;
}
export type FeedStatus = "pending" | "approved" | "auto" | "rejected" | "withdrawn" | "stale" | "reverted" | "alternative" | "log";
export interface FeedItem {
  key: string;
  at: string;
  actor: UserRef | null;
  sentence: string;
  meta: string | null;
  lines: FeedLine[];
  reason: string | null;
  status: FeedStatus;
  request: ChangeRequest | null;
}

const DATES = ["birth_date", "death_date", "start_date", "end_date"];
const MAX_TEXT = 120;

const isEmpty = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const upperFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const asPrecision = (v: unknown): DatePrecision | undefined =>
  v === "exact" || v === "year" || v === "about" || v === "before" || v === "after" ? v : undefined;

/** A diff `{field: [old, new]}` as changes: a date with its precision, the grave's two coordinates, and a death date
 *  that came with "sudah wafat" are one change each. */
export function changesOf(diff: Record<string, [unknown, unknown]>): Change[] {
  const d = { ...diff };
  const out: Change[] = [];
  const living = d.is_living;
  if (living && living[0] !== false && living[1] === false) {
    const death = d.death_date;
    const prec = d.death_date_precision;
    out.push({ field: "is_living", from: true, to: false, date: (death?.[1] as string | null) ?? null, toPrecision: asPrecision(prec?.[1]) });
    delete d.is_living;
    delete d.death_date;
    delete d.death_date_precision;
  }
  for (const f of DATES) {
    const date = d[f];
    const prec = d[`${f}_precision`];
    if (!date && !prec) continue;
    if (date) {
      out.push({ field: f, from: date[0], to: date[1], fromPrecision: asPrecision(prec?.[0]), toPrecision: asPrecision(prec?.[1]) });
    } else {
      out.push({ field: f, from: null, to: null, fromPrecision: asPrecision(prec![0]), toPrecision: asPrecision(prec![1]), precisionOnly: true });
    }
    delete d[f];
    delete d[`${f}_precision`];
  }
  if (d.burial_lat || d.burial_lng) {
    out.push({
      field: "burial_lat",
      from: [d.burial_lat?.[0] ?? null, d.burial_lng?.[0] ?? null],
      to: [d.burial_lat?.[1] ?? null, d.burial_lng?.[1] ?? null],
    });
    delete d.burial_lat;
    delete d.burial_lng;
  }
  for (const [field, [from, to]] of Object.entries(d)) out.push({ field, from, to });
  return out;
}

/** What an `update_person` or `update_relationship` op changes: its base against its payload. */
export function opChanges(op: ChangeOp): Change[] {
  if (op.action !== "update_person" && op.action !== "update_relationship") return [];
  const diff: Record<string, [unknown, unknown]> = {};
  for (const [k, v] of Object.entries(op.payload)) {
    if (op.action === "update_relationship" && k === "relationship") continue;
    diff[k] = [op.base[k] ?? null, v];
  }
  const changes = changesOf(diff);
  // A date whose precision alone changed keeps its date on both sides when the op knows it.
  for (const c of changes) {
    if (!c.precisionOnly) continue;
    const date = op.base[c.field] ?? op.payload[c.field];
    if (typeof date === "string" && date) {
      c.from = date;
      c.to = date;
      c.precisionOnly = false;
    }
    c.fromPrecision ??= asPrecision(op.base[`${c.field}_precision`]) ?? "exact";
  }
  for (const c of changes) {
    if (DATES.includes(c.field) && !c.precisionOnly) {
      c.fromPrecision ??= asPrecision(op.base[`${c.field}_precision`]) ?? "exact";
      c.toPrecision ??= asPrecision(op.payload[`${c.field}_precision`]) ?? c.fromPrecision;
    }
  }
  return changes;
}

/** One value in words: "12 Maret 1940", "sekitar 1943", "Perempuan", "masih hidup", "(kosong)". */
export function formatValue(field: string, value: unknown, precision: DatePrecision | undefined, t: T, locale: Locale): string {
  if (field === "gender") return value === "male" || value === "female" ? t(`gender.${value}`) : t("pf.empty");
  if (field === "is_living") return value === false ? t("hist.valueDead") : t("hist.valueAlive");
  if (field === "is_biological") return value === false ? t("cr.adopted") : t("cr.biological");
  // The twin number is never shown: only whether the person is a twin.
  if (field === "twin_group") return isEmpty(value) ? t("cr.no") : t("cr.yes");
  if (field === "is_placeholder") return value === true ? t("cr.yes") : t("cr.no");
  if (isEmpty(value)) return t("cr.empty");
  if (DATES.includes(field)) {
    const p = precision ?? "exact";
    return p === "exact" ? dayLong(String(value), locale) : day(String(value), p, locale);
  }
  if (field.endsWith("_precision")) return t(`pf.precision.${value}`);
  if (field === "end_reason") return t(`marriage.reason.${value}`);
  if (field === "nonbio_kind") return value === "raised" ? t("cr.raised") : t("cr.adopted");
  if (field === "contact_visibility") return t(`contact.vis.${value}`);
  if (field === "is_archived") return value ? t("hist.valueArchived") : t("hist.valueActive");
  if (Array.isArray(value)) return value.map(String).join(", ");
  const text = String(value);
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}

const label = (field: string, t: T) => t(fieldLabelKey(field));

/** A changed date's two sides; a precision change without its date reads as the precision words. */
function sides(c: Change, t: T, locale: Locale): [string, string] {
  if (c.precisionOnly) return [t(`pf.precision.${c.fromPrecision ?? "exact"}`), t(`pf.precision.${c.toPrecision ?? "exact"}`)];
  return [formatValue(c.field, c.from, c.fromPrecision, t, locale), formatValue(c.field, c.to, c.toPrecision, t, locale)];
}

const noLine = (f: string) => f === "photo" || f === "burial_lat";
const emptySide = (c: Change, side: "from" | "to") =>
  c.precisionOnly ? false : c.field === "burial_lat" ? (c[side] as unknown[]).every(isEmpty) : isEmpty(c[side]);

/** The line of one change, as the feed and the queue show it; null for the photo and the grave point. */
export function changeLine(c: Change, t: T, locale: Locale): FeedLine {
  if (noLine(c.field) || c.field === "is_archived") return { label: label(c.field, t), from: null, to: null };
  const [from, to] = sides(c, t, locale);
  if (c.field === "is_living") return { label: label(c.field, t), from, to: c.to === false && c.date ? `${to} · ${formatValue("death_date", c.date, c.toPrecision, t, locale)}` : to };
  return { label: label(c.field, t), from: emptySide(c, "from") ? null : from, to: emptySide(c, "to") ? null : to };
}

/** One sentence for a set of changes by one actor, with its lines. `name` is the person, for archive sentences. */
export function changeSentence(changes: Change[], actor: string, name: string, t: T, locale: Locale): { sentence: string; lines: FeedLine[] } {
  if (changes.length !== 1) {
    return { sentence: t("hist.many", { a: actor, n: changes.length }), lines: changes.map((c) => changeLine(c, t, locale)) };
  }
  const c = changes[0];
  const f = lowerFirst(label(c.field, t));
  if (c.field === "is_living") {
    if (c.to !== false) return { sentence: t("hist.alive", { a: actor }), lines: [] };
    const date = c.date ? ` · ${formatValue("death_date", c.date, c.toPrecision, t, locale)}` : "";
    return { sentence: t("hist.died", { a: actor }) + date, lines: [] };
  }
  if (c.field === "photo") return { sentence: t(isEmpty(c.to) ? "hist.photoGone" : "hist.photo", { a: actor }), lines: [] };
  if (c.field === "burial_lat") return { sentence: t("hist.grave", { a: actor }), lines: [] };
  if (c.field === "is_archived") return { sentence: t(c.to ? "hist.archived" : "hist.restored", { a: actor, name }), lines: [] };
  const line = changeLine(c, t, locale);
  if (!emptySide(c, "to") && emptySide(c, "from") && !c.precisionOnly)
    return { sentence: t("hist.add", { a: actor, f, v: line.to ?? "" }), lines: [] };
  if (emptySide(c, "to")) return { sentence: t("hist.clear", { a: actor, f }), lines: [{ ...line, to: null }] };
  return { sentence: t("hist.change", { a: actor, f }), lines: [line] };
}

const someone = (t: T) => t("hist.someone");
const refOf = (ref: UserRef | null | undefined, fallback: string | null | undefined): UserRef | null =>
  ref ?? (fallback ? { name: fallback, gender: "" } : null);
const authorOf = (cr: ChangeRequest) => refOf(cr.author_ref, cr.author_name ?? cr.author_username);
const reviewerOf = (cr: ChangeRequest) => refOf(cr.reviewed_by_ref, cr.reviewed_by_username);
const reverterOf = (cr: ChangeRequest) => refOf(cr.reverted_by_ref, cr.reverted_by_username);

/** When a request was last decided: reverted, else reviewed, else sent. */
const atOf = (cr: ChangeRequest) => cr.reverted_at ?? cr.reviewed_at ?? cr.created_at;

const statusOf = (cr: ChangeRequest): FeedStatus => (cr.status === "approved" && cr.auto_applied ? "auto" : cr.status);

/** The title a sentence quotes: `proposalTitle`; a waiting proposal of a single field change reads "ubah {f}". */
function titleOf(cr: ChangeRequest, t: T, people?: Person[], only?: ChangeOp[]): string {
  const ops = only ?? cr.ops;
  if (cr.status === "pending" && ops.length === 1 && ops[0].action === "update_person") {
    const changes = opChanges(ops[0]);
    if (changes.length === 1) return t("hist.changeTitle", { f: lowerFirst(label(changes[0].field, t)) });
  }
  return proposalTitle(cr, t, people);
}

/** A decided or waiting request as "{who} {verb}: {title}". */
function decisionSentence(cr: ChangeRequest, t: T, title: string): { sentence: string; actor: UserRef | null } {
  const a = authorOf(cr);
  const name = (r: UserRef | null) => r?.name ?? someone(t);
  switch (cr.status) {
    case "pending":
      return { sentence: t("hist.proposes", { a: name(a), title: lowerFirst(title) }), actor: a };
    case "rejected":
      return { sentence: t("hist.rejected", { reviewer: name(reviewerOf(cr)), title }), actor: reviewerOf(cr) };
    case "withdrawn":
      return { sentence: t("hist.withdrawn", { a: name(a), title }), actor: a };
    case "reverted":
      return { sentence: t("hist.reverted", { reverter: name(reverterOf(cr)), title }), actor: reverterOf(cr) };
    case "alternative":
      return { sentence: t("hist.alternative", { reviewer: name(reviewerOf(cr)), title }), actor: reviewerOf(cr) };
    case "stale":
      return { sentence: t("hist.stale", { title }), actor: null };
    default:
      return { sentence: t("hist.approved", { reviewer: name(reviewerOf(cr)), title }), actor: reviewerOf(cr) };
  }
}

/** What a set of ops did, told as one sentence by `actor` (the author of an applied request). */
export function opsSentence(
  cr: ChangeRequest,
  ops: ChangeOp[],
  actor: string,
  t: T,
  locale: Locale,
  people?: Person[],
  personName?: string
): { sentence: string; lines: FeedLine[] } {
  const name = (ref: unknown) => refName(cr, ref, people);
  const created = ops.filter((o) => o.action === "create_person");
  if (created.length === 1) return { sentence: t("hist.created", { a: actor, name: String(created[0].payload.name ?? "?") }), lines: [] };
  if (created.length > 1) return { sentence: t("hist.createdMany", { a: actor, n: created.length }), lines: [] };
  const updates = ops.filter((o) => o.action === "update_person");
  const others = ops.filter((o) => o.action !== "update_person");
  const changes = updates.flatMap(opChanges);
  if (changes.length && !others.length) {
    const target = updates[0];
    return changeSentence(changes, actor, personName ?? target.target_name ?? name(target.target_person), t, locale);
  }
  const op = others[0];
  if (!op) return { sentence: t("hist.many", { a: actor, n: 0 }), lines: [] };
  if (others.length > 1 || changes.length)
    return { sentence: t("hist.many", { a: actor, n: changes.length + others.length }), lines: changes.map((c) => changeLine(c, t, locale)) };
  const target = op.target_name ?? name(op.target_person);
  switch (op.action) {
    case "archive_person":
      return { sentence: t("hist.archived", { a: actor, name: target }), lines: [] };
    case "restore_person":
      return { sentence: t("hist.restored", { a: actor, name: target }), lines: [] };
    case "create_relationship":
      return { sentence: t("hist.linked", { a: actor, x: name(op.payload.person_a), y: name(op.payload.person_b) }), lines: [] };
    case "delete_relationship":
      return { sentence: t("hist.unlinked", { a: actor, x: name(op.base.person_a), y: name(op.base.person_b) }), lines: [] };
    case "update_relationship": {
      const key = op.base.type === "spouse" ? "hist.marriage" : "hist.parentLink";
      return { sentence: t(key, { a: actor, x: name(op.base.person_a), y: name(op.base.person_b) }), lines: opChanges(op).map((c) => changeLine(c, t, locale)) };
    }
    case "merge_person":
      return { sentence: t("hist.merged", { a: actor, name: target, into: name(op.payload.into) }), lines: [] };
    case "claim_person":
      return { sentence: t("hist.claimed", { a: actor, name: target }), lines: [] };
    default:
      return { sentence: t("hist.many", { a: actor, n: 1 }), lines: [] };
  }
}

/** The same sentence without its actor, for a card that already names the author ("Memutuskan hubungan …"). */
export function opSentenceBare(cr: ChangeRequest, op: ChangeOp, t: T, locale: Locale, people?: Person[]): string {
  return upperFirst(opsSentence(cr, [op], "", t, locale, people).sentence.trim());
}

const byNewest = (a: FeedItem, b: FeedItem) =>
  b.at.localeCompare(a.at) || (b.request?.id ?? 0) - (a.request?.id ?? 0) || b.key.localeCompare(a.key);

/** Does an op concern this person (its target, the person it made, or one end of its link)? */
function concerns(op: ChangeOp, personId: number): boolean {
  return (
    op.target_person === personId ||
    op.result_id === personId ||
    op.payload.into === personId ||
    op.payload.person_a === personId ||
    op.payload.person_b === personId ||
    op.base.person_a === personId ||
    op.base.person_b === personId
  );
}

const within5s = (a: string | null | undefined, b: string) =>
  !!a && Math.abs(new Date(a).getTime() - new Date(b).getTime()) <= 5000;

/** One person's history: every request that touches them (in its words), then the log rows no request tells. */
export function personFeed(
  requests: ChangeRequest[],
  log: ChangeLogEntry[],
  personId: number,
  t: T,
  locale: Locale,
  personName?: string
): FeedItem[] {
  const mine = requests.filter((cr) => touchesPerson(cr, personId));
  const name = personName ?? mine.map((cr) => cr.names[String(personId)]).find(Boolean) ?? "";
  const items: FeedItem[] = mine.map((cr) => {
    const ops = cr.ops.filter((op) => concerns(op, personId));
    const status = statusOf(cr);
    if (cr.status === "approved") {
      const a = authorOf(cr);
      const told = opsSentence(cr, ops.length ? ops : cr.ops, a?.name ?? someone(t), t, locale, undefined, name || undefined);
      return { key: `cr-${cr.id}`, at: atOf(cr), actor: a, ...told, meta: null, reason: null, status, request: cr };
    }
    const { sentence, actor } = decisionSentence(cr, t, titleOf(cr, t, undefined, ops.length ? ops : undefined));
    return {
      key: `cr-${cr.id}`,
      at: atOf(cr),
      actor,
      sentence,
      meta: null,
      lines: [],
      reason: cr.status === "rejected" && cr.review_note ? cr.review_note : null,
      status,
      request: cr,
    };
  });
  const decided = mine.filter((cr) => cr.status === "approved" || cr.status === "reverted");
  for (const row of log) {
    if (row.person !== personId && row.person != null) continue;
    if (decided.some((cr) => within5s(cr.created_at, row.changed_at) || within5s(cr.reviewed_at, row.changed_at) || within5s(cr.reverted_at, row.changed_at)))
      continue;
    const actor = refOf(row.changed_by_ref, row.changed_by_username);
    const a = actor?.name ?? someone(t);
    const created = row.diff.name && isEmpty(row.diff.name[0]);
    const told = created
      ? { sentence: t("hist.created", { a, name: String(row.diff.name[1]) }), lines: [] }
      : changeSentence(changesOf(row.diff), a, name, t, locale);
    items.push({ key: `log-${row.id}`, at: row.changed_at, actor, ...told, meta: null, reason: null, status: "log", request: null });
  }
  return items.sort(byNewest);
}

/** The tree's Riwayat: every decided request, newest first. `meta` ends before the relative time (the component adds
 *  it, it needs "now"). */
export function treeFeed(requests: ChangeRequest[], t: T, locale: Locale, people?: Person[]): FeedItem[] {
  return requests
    .map((cr): FeedItem => {
      const status = statusOf(cr);
      const a = authorOf(cr);
      const author = a?.name ?? someone(t);
      const count = cr.ops.length === 1 ? t("cr.change") : t("cr.changes", { n: cr.ops.length });
      if (status === "auto") {
        const told = opsSentence(cr, cr.ops, author, t, locale, people);
        const creates = cr.ops.some((o) => o.action === "create_person");
        const meta = `${t(creates ? "hist.addedBy" : "hist.appliedBy", { name: author })} · ${count}`;
        return { key: `cr-${cr.id}`, at: atOf(cr), actor: a, ...told, meta, reason: null, status, request: cr };
      }
      const { sentence, actor } = decisionSentence(cr, t, titleOf(cr, t, people));
      return {
        key: `cr-${cr.id}`,
        at: atOf(cr),
        actor,
        sentence,
        meta: `${t("hist.proposedBy", { name: author })} · ${count}`,
        lines: [],
        reason: cr.status === "rejected" && cr.review_note ? cr.review_note : null,
        status,
        request: cr,
      };
    })
    .sort(byNewest);
}

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Groups by the device's day: "Hari ini", "Kemarin", else "12 Maret 2026". */
export function groupByDay(items: FeedItem[], now: Date, t: T, locale: Locale): { label: string; items: FeedItem[] }[] {
  const today = localDay(now);
  const yesterday = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const groups: { label: string; items: FeedItem[] }[] = [];
  let last = "";
  for (const item of items) {
    const d = localDay(new Date(item.at));
    if (d !== last || !groups.length) {
      groups.push({ label: d === today ? t("hist.today") : d === yesterday ? t("hist.yesterday") : dayLong(d, locale), items: [] });
      last = d;
    }
    groups[groups.length - 1].items.push(item);
  }
  return groups;
}
