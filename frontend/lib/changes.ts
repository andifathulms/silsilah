"use client";

import { RELATIONSHIP_DATA_DEFAULTS, RELATIONSHIP_DATA_FIELDS } from "./types.ts";
import type {
  ChangeOpInput,
  ChangeRequest,
  Person,
  PersonRef,
  Relationship,
  RelationshipDataField,
  RelationshipType,
  WriteMode,
} from "./types.ts";

/** Person fields a change may set (mirrors proposals.services.PERSON_FIELDS). */
export const PERSON_FIELDS = [
  "name",
  "gender",
  "birth_date",
  "death_date",
  "is_living",
  "notes",
  "nickname",
  "title_prefix",
  "title_suffix",
  "marga",
  "other_names",
  "birth_date_precision",
  "death_date_precision",
  "birth_order",
  "twin_group",
  "is_placeholder",
  "birth_place",
  "death_place",
  "origin_place",
  "domicile",
  "burial_place",
  "burial_plot",
  "burial_lat",
  "burial_lng",
  "religion",
  "ethnicity",
] as const;
export type PersonField = (typeof PERSON_FIELDS)[number];

/** The words of every field a change or a change-log row can name (07 Task 13): `PERSON_FIELDS`, the server's
 *  `TRACKED_FIELDS` (`is_archived`, `photo`), the contact fields and `Relationship.DATA_FIELDS`. */
export const FIELD_LABELS: Record<string, string> = Object.fromEntries(
  [
    ...PERSON_FIELDS,
    "is_archived",
    "photo",
    "phone",
    "contact_email",
    "contact_visibility",
    ...RELATIONSHIP_DATA_FIELDS,
  ].map((f) => [f, `cr.field.${f}`])
);

/** The label key of a field; "Data lain" for one this list does not know. */
export function fieldLabelKey(name: string): string {
  return FIELD_LABELS[name] ?? "cr.field.other";
}
export type PersonValues = Partial<Record<PersonField, unknown>>;

function clean(values: PersonValues): PersonValues {
  const out: PersonValues = {};
  for (const f of PERSON_FIELDS) {
    if (!(f in values)) continue;
    let v = values[f];
    if (
      (f === "birth_date" || f === "death_date" || f === "birth_order" || f === "twin_group" || f === "burial_lat" || f === "burial_lng") &&
      (v === "" || v === undefined)
    )
      v = null;
    out[f] = v;
  }
  return out;
}

/** Link fields stored as text: "" is empty. */
const TEXT_FIELDS = new Set(["end_reason", "nonbio_kind"]);

/**
 * One user action's worth of tree changes, sent as a single bundle. The
 * server decides whether it applies now (owner, trusted editor, approval
 * off) or waits for the owner — the UI builds it the same way either way.
 */
export class ChangeSet {
  ops: ChangeOpInput[] = [];
  private n = 0;

  /** Returns a reference ("new:1") later ops in this set can link to. */
  createPerson(values: PersonValues): string {
    const ref = `new:${++this.n}`;
    this.ops.push({ action: "create_person", temp_ref: ref, payload: clean(values) });
    return ref;
  }

  /** Only fields that actually differ from `person` are sent. */
  updatePerson(person: Person, values: PersonValues): this {
    const next = clean(values);
    const changed: PersonValues = {};
    for (const [k, v] of Object.entries(next)) {
      const cur = (person as unknown as Record<string, unknown>)[k];
      const same =
        Array.isArray(v) || Array.isArray(cur)
          ? JSON.stringify(cur ?? []) === JSON.stringify(v ?? [])
          : k === "burial_lat" || k === "burial_lng"
            ? (cur == null ? null : Number(cur)) === (v == null ? null : Number(v))
            : (cur ?? null) === (v ?? null) || (cur == null && v === "");
      if (!same) changed[k as PersonField] = v;
    }
    if (Object.keys(changed).length)
      this.ops.push({ action: "update_person", target_person: person.id, payload: changed });
    return this;
  }

  archive(personId: number): this {
    this.ops.push({ action: "archive_person", target_person: personId });
    return this;
  }

  /** "Gabungkan duplikat": fold `dropId` into `keepId` (links, photos,
   * stories, claim); the duplicate is archived. Send the details to keep as
   * an updatePerson on `keepId` first. */
  merge(dropId: number, keepId: number, takePhoto = false): this {
    this.ops.push({ action: "merge_person", target_person: dropId, payload: { into: keepId, photo: takePhoto } });
    return this;
  }

  restore(personId: number): this {
    this.ops.push({ action: "restore_person", target_person: personId });
    return this;
  }

  link(
    type: RelationshipType,
    a: PersonRef,
    b: PersonRef,
    extra: Partial<Pick<Relationship, RelationshipDataField>> = {}
  ): this {
    this.ops.push({ action: "create_relationship", payload: { type, person_a: a, person_b: b, ...extra } });
    return this;
  }

  /** Re-create a relationship exactly (used by Undo). */
  relink(rel: Relationship): this {
    return this.link(
      rel.type,
      rel.person_a,
      rel.person_b,
      Object.fromEntries(RELATIONSHIP_DATA_FIELDS.map((f) => [f, rel[f] ?? RELATIONSHIP_DATA_DEFAULTS[f]]))
    );
  }

  /** Marriage dates and status, or adoption, of an existing link. Only
   * changed fields are sent. */
  updateRelationship(
    rel: Relationship,
    values: Partial<Pick<Relationship, RelationshipDataField>>
  ): this {
    const changed: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(values)) {
      const cur = (rel as unknown as Record<string, unknown>)[k];
      const text = TEXT_FIELDS.has(k); // "" is their empty value, never null
      const next = v === "" && !text ? null : v;
      if ((cur ?? null) !== (next ?? null) && !(text && !cur && !next)) changed[k] = text ? next ?? "" : next;
    }
    if (Object.keys(changed).length)
      this.ops.push({ action: "update_relationship", payload: { relationship: rel.id, ...changed } });
    return this;
  }

  unlink(relationshipId: number): this {
    this.ops.push({ action: "delete_relationship", payload: { relationship: relationshipId } });
    return this;
  }

  get empty() {
    return this.ops.length === 0;
  }
}

export interface CommitResult {
  /** True when the change is already in the tree. */
  applied: boolean;
  request: ChangeRequest;
  /** temp ref → created person id (applied changes only). */
  refs: Record<string, number>;
}

/** Every write of the tree announces itself; the top bar listens (spec-editor §6.6). */
export const SAVE_EVENT = "silsilah:save";
/** "retrying": a save met no answer or a server error and waits to be sent again (spec-editor §6.6). */
export type SaveEventDetail = { phase: "start" | "done" | "error" | "retrying" };
export function announceSave(phase: SaveEventDetail["phase"]): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<SaveEventDetail>(SAVE_EVENT, { detail: { phase } }));
}
const announce = announceSave;

/** A v4 UUID. crypto.randomUUID() needs a secure context; getRandomValues does not. */
export function newIdempotencyKey(): string {
  const c = globalThis.crypto;
  if (typeof c.randomUUID === "function") return c.randomUUID();
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** How long an author may take back their own applied change (BE-5). */
export const UNDO_WINDOW_MS = 15 * 60 * 1000;

export async function commit(
  treeId: number, changes: ChangeSet, note = "", idempotencyKey?: string
): Promise<CommitResult | null> {
  if (changes.empty) return null;
  announce("start");
  try {
    const { api } = await import("./api"); // dynamic: keeps ChangeSet loadable by node --test
    const request = await api.submitChanges(treeId, changes.ops, note, idempotencyKey);
    announce("done");
    return { applied: request.status === "approved", request, refs: request.refs ?? {} };
  } catch (err) {
    announce("error");
    throw err;
  }
}

/** "Urungkan": revert an applied request (BE-5), withdraw a pending one. */
export async function undoCommit(treeId: number, request: ChangeRequest): Promise<ChangeRequest> {
  const { api } = await import("./api");
  return request.status === "pending"
    ? api.withdrawChangeRequest(treeId, request.id)
    : api.revertChangeRequest(treeId, request.id);
}

/** Whether this user's ordinary edits will wait for approval. */
export function proposes(mode: WriteMode | undefined): boolean {
  return mode === "propose";
}
