import type { ChangeRequest, Tree } from "./types";

/** The one notice row under the top bar (DECISIONS §9 row 11, §9.2;
 * priority: spec-editor §2.6), and what the Kotak masuk counts. */
type T = (key: string, vars?: Record<string, string | number>) => string;

export type NoticeKind = "takeover" | "review" | "join" | "decision" | "mine" | "suggestOnly" | "claim" | "bigTree";
export interface Notice {
  kind: NoticeKind;
  /** Dismissal is per tree and kind, and ends when this number changes. */
  count: number;
  tone: "pending" | "info";
  head: string;
  detail?: string;
  action?: string;
}
export interface NoticeInput {
  tree: Pick<Tree, "my_role" | "my_write_mode" | "my_can_review" | "owner_inactive_days" | "takeover_state" | "join_request_count" | "my_person" | "my_claim_pending">;
  people: number;
  pending: ChangeRequest[];
  /** The author's own approved or rejected proposals, unseen first. */
  decisions: ChangeRequest[];
  view: "lineage" | "all" | "ancestors" | "descendants";
  nameOf: (id: number) => string | null;
  titleOf: (cr: ChangeRequest) => string;
  t: T;
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** "Kirana, anak Citra" · "tanggal lahir H. Bapak Rahman". */
export function proposalPhrase(cr: ChangeRequest, nameOf: (id: number) => string | null, titleOf: (cr: ChangeRequest) => string, t: T): string {
  const name = (ref: unknown): string => {
    if (typeof ref === "string") return String(cr.ops.find((o) => o.temp_ref === ref)?.payload.name ?? "?");
    if (typeof ref === "number") return nameOf(ref) ?? cr.names[String(ref)] ?? "?";
    return "?";
  };
  const created = cr.ops.filter((o) => o.action === "create_person");
  if (created.length === 1) {
    const ref = created[0].temp_ref;
    const link = cr.ops.find((o) => o.action === "create_relationship" && (o.payload.person_a === ref || o.payload.person_b === ref));
    if (!link) return name(ref);
    const kind = link.payload.type === "spouse" ? "spouse" : link.payload.person_b === ref ? "child" : "parent";
    const other = link.payload.person_a === ref ? link.payload.person_b : link.payload.person_a;
    return t(`notice.item.${kind}`, { name: name(ref), other: name(other) });
  }
  const only = cr.ops.length === 1 ? cr.ops[0] : null;
  if (only?.action === "update_person" && only.target_person) {
    const fields = Object.keys(only.payload).filter((f) => !f.endsWith("_precision"));
    const target = name(only.target_person);
    return fields.length === 1
      ? t("notice.item.field", { field: lower(t(`cr.field.${fields[0]}`)), name: target })
      : t("notice.item.data", { name: target });
  }
  return lower(titleOf(cr));
}

/** "Kirana, anak Citra, dan tanggal lahir H. Bapak Rahman, diusulkan oleh Budi". */
export function proposalsDetail(list: ChangeRequest[], nameOf: (id: number) => string | null, titleOf: (cr: ChangeRequest) => string, t: T): string {
  const phrases = list.slice(0, 2).map((cr) => proposalPhrase(cr, nameOf, titleOf, t));
  const rest = list.length - phrases.length;
  const body =
    rest > 0
      ? t("notice.join.more", { a: phrases[0], b: phrases[1], n: rest })
      : phrases.length === 2
        ? t("notice.join.two", { a: phrases[0], b: phrases[1] })
        : phrases[0] ?? "";
  const authors = new Set(list.map((cr) => cr.author_name ?? cr.author_username ?? ""));
  const one = authors.size === 1 ? [...authors][0] : "";
  return one ? t("notice.by", { what: body, name: one }) : body;
}

/** Every notice that applies, most important first. */
export function notices(i: NoticeInput): Notice[] {
  const { tree, pending, decisions, t } = i;
  const out: Notice[] = [];
  const review = tree.my_can_review ? pending : [];
  const mine = tree.my_can_review ? [] : pending.filter((cr) => cr.is_mine);
  if (tree.takeover_state) {
    const s = tree.takeover_state;
    const n = tree.owner_inactive_days ?? 0;
    out.push({
      kind: "takeover",
      count: s === "request" ? 1 : s === "waiting" ? 2 : 3,
      tone: "info",
      head: t(s === "request" ? "backup.canRequest" : s === "waiting" ? "backup.waiting" : "backup.canConfirm", { n }),
      action: s === "waiting" ? undefined : t(s === "request" ? "backup.request" : "backup.confirm"),
    });
  }
  if (review.length)
    out.push({
      kind: "review",
      count: review.length,
      tone: "pending",
      head: t(review.length === 1 ? "proposals.bannerOwnerOne" : "proposals.bannerOwner", { n: review.length }),
      detail: proposalsDetail(review, i.nameOf, i.titleOf, t),
      action: t("common.review"),
    });
  const joins = tree.my_role === "owner" ? (tree.join_request_count ?? 0) : 0;
  if (joins) out.push({ kind: "join", count: joins, tone: "pending", head: t("notice.join", { n: joins }), action: t("common.review") });
  if (decisions.length) {
    const bad = decisions.filter((d) => d.status === "rejected").length;
    const good = decisions.length - bad;
    const heads = [
      good ? t(good === 1 ? "notice.approvedOne" : "notice.approved", { n: good }) : "",
      bad ? t(bad === 1 ? "notice.rejectedOne" : "notice.rejected", { n: bad }) : "",
    ].filter(Boolean);
    out.push({ kind: "decision", count: decisions.length, tone: "info", head: heads.join(" · "), action: t("proposals.view") });
  }
  if (mine.length)
    out.push({
      kind: "mine",
      count: mine.length,
      tone: "pending",
      head: t(mine.length === 1 ? "notice.mineOne" : "notice.mine", { n: mine.length }),
      action: t("proposals.view"),
    });
  if (tree.my_role === "editor" && tree.my_write_mode == null)
    out.push({ kind: "suggestOnly", count: 1, tone: "info", head: t("notice.suggestOnly"), action: t("notice.why") });
  if (!tree.my_person && !tree.my_claim_pending && i.people >= 5)
    out.push({ kind: "claim", count: 1, tone: "info", head: t("notice.claim"), action: t("notice.pick") });
  if (i.view === "all" && i.people > 300)
    out.push({ kind: "bigTree", count: 1, tone: "info", head: t("notice.bigTree", { n: i.people }) });
  return out;
}

/** The first notice the viewer has not dismissed. */
export function pickNotice(list: Notice[], dismissed: (kind: NoticeKind) => string | null): Notice | null {
  return list.find((n) => dismissed(n.kind) !== String(n.count)) ?? null;
}

/** The badge on "Usulan": what the Kotak masuk lists and still wants a look. */
export function inboxCount(tree: NoticeInput["tree"], pending: ChangeRequest[], decisions: ChangeRequest[]): number {
  const shown = tree.my_can_review ? pending : pending.filter((cr) => cr.is_mine);
  return shown.length + decisions.length;
}
