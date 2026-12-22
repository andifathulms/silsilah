import { RELATIONSHIP_DATA_DEFAULTS, RELATIONSHIP_DATA_FIELDS } from "./types.ts";
import { fullName } from "./people.ts";
import type { ChangeOp, ChangeRequest, Person, Relationship, RelationshipDataField } from "./types.ts";

/**
 * Pending proposals drawn on the tree: people they would add become "ghost"
 * nodes and links with negative ids (never confused with real rows), and
 * people they would change get a pending-edit count.
 */
export interface Ghosts {
  people: Person[];
  relationships: Relationship[];
  /** person id → number of pending proposals that change them */
  editCounts: Map<number, number>;
  /** ghost person id → proposal id */
  ghostRequest: Map<number, number>;
}

const STRIDE = 1000;

export function ghostId(requestId: number, opIndex: number) {
  return -(requestId * STRIDE + opIndex + 1);
}

export function buildGhosts(requests: ChangeRequest[], treeId: number): Ghosts {
  const people: Person[] = [];
  const relationships: Relationship[] = [];
  const editCounts = new Map<number, number>();
  const ghostRequest = new Map<number, number>();
  const bump = (id: unknown) => {
    if (typeof id === "number") editCounts.set(id, (editCounts.get(id) ?? 0) + 1);
  };

  for (const cr of requests) {
    if (cr.status !== "pending") continue;
    const refs = new Map<string, number>();
    const touched = new Set<number>();
    cr.ops.forEach((op, i) => {
      if (op.action === "create_person") {
        const id = ghostId(cr.id, i);
        refs.set(op.temp_ref, id);
        ghostRequest.set(id, cr.id);
        const p = op.payload as Partial<Person>;
        people.push({
          id,
          tree: treeId,
          name: String(p.name ?? "?"),
          gender: String(p.gender ?? ""),
          birth_date: (p.birth_date as string) ?? null,
          death_date: (p.death_date as string) ?? null,
          is_living: p.is_living ?? true,
          photo: null,
          notes: (p.notes as string) ?? "",
          twin_group: (p.twin_group as number | null | undefined) ?? null,
          is_placeholder: p.is_placeholder === true,
          is_archived: false,
          created_at: cr.created_at,
          _pending: cr.id,
        });
      }
    });
    cr.ops.forEach((op, i) => {
      const resolve = (ref: unknown) =>
        typeof ref === "string" ? refs.get(ref) : typeof ref === "number" ? ref : undefined;
      if (op.action === "create_relationship") {
        const a = resolve(op.payload.person_a);
        const b = resolve(op.payload.person_b);
        if (a == null || b == null) return;
        relationships.push({
          id: ghostId(cr.id, i),
          tree: treeId,
          type: op.payload.type as Relationship["type"],
          person_a: a,
          person_b: b,
          ...(Object.fromEntries(
            RELATIONSHIP_DATA_FIELDS.map((f) => [f, op.payload[f] ?? RELATIONSHIP_DATA_DEFAULTS[f]])
          ) as Pick<Relationship, RelationshipDataField>),
          _pending: cr.id,
        });
        // Linking two existing people is a pending change to both; a link to a new (ghost) person is drawn by the
        // ghost and its dashed line, not as a pending edit of the existing one (BOARDS §5.1 S0: Citra keeps her
        // claimed icon while Kirana waits).
        if (a > 0 && b > 0) {
          touched.add(a);
          touched.add(b);
        }
      } else if (op.target_person) {
        touched.add(op.target_person);
        if (typeof op.payload.into === "number") touched.add(op.payload.into);
      } else if (op.action === "delete_relationship" || op.action === "update_relationship") {
        if (typeof op.base.person_a === "number") touched.add(op.base.person_a);
        if (typeof op.base.person_b === "number") touched.add(op.base.person_b);
      }
    });
    touched.forEach(bump);
  }
  return { people, relationships, editCounts, ghostRequest };
}

/** Does this proposal change (or add a link to) this person? */
export function touchesPerson(cr: ChangeRequest, personId: number): boolean {
  return cr.ops.some(
    (op) =>
      op.target_person === personId ||
      op.result_id === personId ||
      op.payload.person_a === personId ||
      op.payload.into === personId ||
      op.payload.person_b === personId ||
      op.base.person_a === personId ||
      op.base.person_b === personId
  );
}

/** Display name for a person reference inside a proposal. */
export function refName(cr: ChangeRequest, ref: unknown, people?: Person[]): string {
  if (typeof ref === "string") {
    const op = cr.ops.find((o) => o.temp_ref === ref);
    return String(op?.payload.name ?? "?");
  }
  if (typeof ref === "number") {
    const person = people?.find((p) => p.id === ref);
    if (person) return fullName(person);
    return cr.names[String(ref)] ?? `#${ref}`;
  }
  return "?";
}

type T = (key: string, vars?: Record<string, string | number>) => string;

/** One-line headline for a proposal ("Add Kirana as Rina's child"). */
export function proposalTitle(cr: ChangeRequest, t: T, people?: Person[]): string {
  const ops = cr.ops;
  const created = ops.filter((o) => o.action === "create_person");
  if (created.length === 1) {
    const ref = created[0].temp_ref;
    const name = String(created[0].payload.name ?? "?");
    const rel = ops.find(
      (o) => o.action === "create_relationship" && (o.payload.person_a === ref || o.payload.person_b === ref)
    );
    if (rel) {
      const other = rel.payload.person_a === ref ? rel.payload.person_b : rel.payload.person_a;
      const otherName = refName(cr, other, people);
      if (rel.payload.type === "spouse") return t("cr.titleAddSpouse", { name, other: otherName });
      if (rel.payload.person_b === ref) return t("cr.titleAddChild", { name, other: otherName });
      return t("cr.titleAddParent", { name, other: otherName });
    }
    return t("cr.titleAdd", { name });
  }
  if (created.length > 1) return t("cr.titleAddMany", { n: created.length });
  // A merge carries an edit of the kept person first; the merge names it.
  const merge = ops.find((o) => o.action === "merge_person");
  if (merge)
    return t("cr.titleMerge", {
      name: (typeof merge.target_person === "number" && people?.some((p) => p.id === merge.target_person) ? refName(cr, merge.target_person, people) : merge.target_name ?? refName(cr, merge.target_person, people)),
      into: refName(cr, merge.payload.into, people),
    });
  const first = ops[0];
  if (!first) return t("cr.titleEmpty");
  const target = (typeof first.target_person === "number" && people?.some((p) => p.id === first.target_person) ? refName(cr, first.target_person, people) : first.target_name ?? refName(cr, first.target_person, people));
  switch (first.action) {
    case "update_person":
      return t("cr.titleEdit", { name: target });
    case "archive_person":
      return t("cr.titleArchive", { name: target });
    case "restore_person":
      return t("cr.titleRestore", { name: target });
    case "create_relationship":
      return t("cr.titleLink", {
        a: refName(cr, first.payload.person_a, people),
        b: refName(cr, first.payload.person_b, people),
      });
    case "update_relationship":
      return t("cr.titleMarriage", {
        a: refName(cr, first.base.person_a, people),
        b: refName(cr, first.base.person_b, people),
      });
    case "claim_person":
      return t("cr.titleClaim", { user: cr.author_username ?? "?", name: target });
    case "delete_relationship":
      return t("cr.titleUnlink", {
        a: refName(cr, first.base.person_a, people),
        b: refName(cr, first.base.person_b, people),
      });
    default:
      return t("cr.titleEmpty");
  }
}

export function editableOp(op: ChangeOp) {
  return op.action === "create_person" || op.action === "update_person";
}

/** "3 hours ago" / "3 jam lalu". */
export function relativeTime(iso: string, locale: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, secs] of steps) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return rtf.format(0, "minute");
}
