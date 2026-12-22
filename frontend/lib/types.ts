export type Role = "owner" | "editor" | "viewer" | null;

/** An account as a tree shows it: its own name, else the person it claimed there, else the username; the gender of
 *  that person gives its initial the round or square shape (DECISIONS §3.6). Members only, never public. */
export interface UserRef {
  name: string;
  gender: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  /** The name other people see: first and last name, else a tidy form of the email (never the username). */
  display_name: string;
  /** The gender of the first person this account claimed in any tree; "" when none. */
  gender?: string;
  /** Signs in with Google too. */
  google_linked?: boolean;
  /** Silsilah staff: writes the blog at /staf/blog. */
  is_staff?: boolean;
  is_superuser?: boolean;
}

export interface Tree {
  id: number;
  name: string;
  owner: number;
  is_public_link_enabled: boolean;
  created_at: string;
  my_role: Role;
  member_count: number;
  /** Dashboard stats, computed server-side on read. */
  people_count?: number;
  generation_count?: number;
  preview_people?: { id: number; name: string; gender: string }[];
  plan?: PlanRef;
  plan_expires_at?: string | null;
  entitlements?: Entitlements;
  /** Regional kinship terms shown beside the formal label. */
  kinship_style?: KinshipStyleCode;
  /** Founder of the main family line the tree opens on (null = automatic). */
  main_root?: number | null;
  /** "contributors" = editors' changes wait for the owner's approval. */
  approval_mode?: ApprovalMode;
  /** How the requester's writes land in this tree. */
  my_write_mode?: WriteMode;
  /** Pending proposals the requester can see. */
  pending_count?: number;
  /** Backup admin (Admin cadangan). */
  backup_owner?: number | null;
  backup_owner_username?: string | null;
  backup_owner_ref?: UserRef | null;
  /** Can the requester approve proposals (owner, or backup while owner is away)? */
  my_can_review?: boolean;
  /** Days since the owner opened the tree (owner and backup only). */
  owner_inactive_days?: number | null;
  /** Backup admin handover: null | "request" | "waiting" | "confirm". */
  takeover_state?: "request" | "waiting" | "confirm" | null;
  takeover_requested_at?: string | null;
  /** Pending join requests (reviewers only). */
  join_request_count?: number;
  /** The requester's own (claimed) person in this tree. */
  my_person?: number | null;
  /** Person the requester's pending claim is for. */
  my_claim_pending?: number | null;
  /** That person's name with titles ("Dewi Rahman, S.Pd."). */
  my_person_name?: string | null;
  /** The newest of the tree's creation and its latest change request. */
  last_activity_at?: string;
}

export type ApprovalMode = "off" | "contributors";
export type WriteMode = "direct" | "trusted" | "propose" | null;

export interface Person {
  id: number;
  tree: number;
  name: string;
  gender: string;
  birth_date: string | null;
  death_date: string | null;
  is_living: boolean;
  photo: string | null;
  notes: string | null;
  is_archived: boolean;
  created_at: string;
  _private_redacted?: boolean;
  /** "Ini saya": the member who claimed this person as their profile. */
  claimed_by?: number | null;
  claimed_by_username?: string | null;
  claimed_by_name?: string | null;
  claimed_by_ref?: UserRef | null;
  nickname?: string;
  title_prefix?: string;
  title_suffix?: string;
  marga?: string;
  other_names?: string[];
  birth_date_precision?: DatePrecision;
  death_date_precision?: DatePrecision;
  birth_order?: number | null;
  twin_group?: number | null;
  is_placeholder?: boolean;
  birth_place?: string | null;
  death_place?: string;
  origin_place?: string;
  domicile?: string | null;
  burial_place?: string;
  burial_plot?: string;
  burial_lat?: string | number | null;
  burial_lng?: string | number | null;
  /** Contact details: only present when the claimant lets the requester see them. */
  phone?: string;
  contact_email?: string;
  /** Only sent to the claimant themselves. */
  contact_visibility?: "admin" | "members" | "nobody";
  /** Private: only editors and the person themselves get these. */
  religion?: string | null;
  ethnicity?: string | null;
  /** Client-only: id of the pending proposal that would create this person. */
  _pending?: number;
  /** Client-only: number of pending proposals that change this person. */
  _pending_edits?: number;
  /** Place among the children of the same parents (1 = eldest); null without
   * parents. Only in the graph, share and support payloads. */
  sibling_rank?: number | null;
}

export type DatePrecision = "exact" | "year" | "about" | "before" | "after";

export type RelationshipType = "parent_child" | "spouse";

/** What a link records besides its type and its two people: the same list as
 * Relationship.DATA_FIELDS in backend/people/models.py. Everything that
 * creates, copies or edits a link iterates RELATIONSHIP_DATA_FIELDS. */
export type RelationshipDataField =
  | "start_date"
  | "start_date_precision"
  | "end_date"
  | "end_date_precision"
  | "end_reason"
  | "is_biological"
  | "nonbio_kind";

export interface Relationship {
  id: number;
  tree: number;
  type: RelationshipType;
  person_a: number;
  person_b: number;
  start_date: string | null;
  /** How sure the start date is ("sekitar 1985"); null when hidden from this viewer. */
  start_date_precision?: DatePrecision | null;
  end_date: string | null;
  /** How sure the end date is; null when hidden from this viewer. */
  end_date_precision?: DatePrecision | null;
  /** spouse only: why the marriage ended; null when hidden from this viewer. */
  end_reason?: "" | "divorce" | "death" | null;
  /** parent_child only; null when hidden from this viewer. */
  is_biological: boolean | null;
  /** parent_child only: what a non-biological parent is ("angkat" or "asuh");
   * "" for a birth parent or a marriage; null when hidden from this viewer. */
  nonbio_kind?: "" | "adopted" | "raised" | null;
  /** Some details were hidden from this viewer (people/privacy.py). */
  _redacted?: true;
  /** spouse only: person id → which of that person's marriages this is (1 = first). */
  marriage_rank?: Record<number, number>;
  /** Client-only: id of the pending proposal that would create this link. */
  _pending?: number;
}

/** The value of a link that says nothing about a field. A field missing here
 * is a type error, so this list can't fall behind RelationshipDataField. */
export const RELATIONSHIP_DATA_DEFAULTS: { [K in RelationshipDataField]: Relationship[K] } = {
  start_date: null,
  start_date_precision: "exact",
  end_date: null,
  end_date_precision: "exact",
  end_reason: "",
  is_biological: true,
  nonbio_kind: "",
};
export const RELATIONSHIP_DATA_FIELDS = Object.keys(RELATIONSHIP_DATA_DEFAULTS) as RelationshipDataField[];

/** A couple whose ended marriage this viewer may not see: only its place in
 * each partner's order, so their children stay under both of them. */
export interface Coparent {
  person_a: number;
  person_b: number;
  marriage_rank: Record<number, number>;
}

/** GET /trees/{id}/graph/: the whole tree as this requester may see it. */
export interface TreeGraph {
  tree: number;
  audience: "full" | "viewer" | "public";
  /** By id, without the archived ones. */
  people: Person[];
  /** By name; empty unless audience is "full". */
  archived: Person[];
  relationships: Relationship[];
  coparents: Coparent[];
  counts: { people: number; relationships: number; archived: number };
}

export interface Relatives {
  parents: Person[];
  children: Person[];
  spouses: Person[];
  siblings_full: Person[];
  siblings_half: Person[];
  grandparents: Person[];
}

export interface ChangeLogEntry {
  id: number;
  person: number;
  changed_by: number | null;
  changed_by_username: string | null;
  changed_by_ref?: UserRef | null;
  changed_at: string;
  diff: Record<string, [unknown, unknown]>;
}

export interface Membership {
  id: number;
  user: number;
  username: string;
  email: string;
  role: Role;
  is_trusted?: boolean;
  /** The invite code they joined with, e.g. "DARMO-7K4PQ9". */
  joined_via_code?: string | null;
  joined_at?: string | null;
  user_ref?: UserRef | null;
  /** The person this member claimed in the tree, and its name with titles. */
  person: number | null;
  person_name: string | null;
}

export interface JoinRequest {
  id: number;
  tree: number;
  tree_name: string;
  user: number;
  username: string;
  role: "editor" | "viewer";
  /** Their role now, when asking for a higher one. */
  current_role: Role;
  person: number | null;
  person_name: string | null;
  person_claimed_by_other: boolean;
  /** "I'm not in the tree yet": who to add, under which parents. */
  new_person: { name: string; gender: string; parents: number[] } | null;
  new_person_label: { name: string; parents: string[] } | null;
  code: string | null;
  status: "pending" | "approved" | "declined" | "withdrawn";
  created_at: string;
  decided_at: string | null;
  note: string;
  /** The asker's display name. */
  user_name: string;
  /** What they wrote when asking from a share link ("" otherwise). */
  message: string;
  /** Who made the share link this came through; null for requests made with a code. */
  via_share_link_by: string | null;
  user_ref?: UserRef | null;
  /** Who the chosen person is: "anak Ahmad & Siti", "istri Budi", or "". */
  person_hint: string;
}

export interface JoinResult {
  status: "member" | "joined" | "pending";
  tree: number;
  role: Role;
  request?: number;
  downgraded?: boolean;
  claim_pending?: boolean;
  warning?: "already_claimed" | "has_profile" | "claim_failed" | null;
}

export interface JoinMatch {
  id: number;
  name: string;
  years: string | null;
  claimed: boolean;
  gender: string;
  /** "anak Ahmad Rahman & Nadia", else "istri Budi"; "" when nothing a visitor may know tells them apart. */
  hint: string;
}

export interface Invitation {
  id: number;
  tree: number;
  tree_name: string;
  email: string;
  role: "editor" | "viewer";
  token: string;
  invited_by_username: string | null;
  invited_by_ref?: UserRef | null;
  accepted_by: number | null;
  accepted_at: string | null;
  created_at: string;
  code: string;
  display_code: string;
  max_uses: number | null;
  uses: number;
  expires_at: string | null;
  needs_approval: boolean;
  person: number | null;
  person_name: string | null;
  label: string;
  revoked_at: string | null;
  problem: "revoked" | "expired" | "used_up" | null;
}

export interface InvitePreview {
  tree: { id: number; name: string };
  role: "editor" | "viewer";
  /** The role it gives today: viewer while the plan has no editor slot. */
  effective_role: "editor" | "viewer";
  approval_mode: ApprovalMode;
  code: string;
  /** The inviter's public name; "" without one. Never a username. */
  inviter_name: string;
  already_accepted: boolean;
  already_member: boolean;
  my_role: Role;
  /** The signed-in visitor's waiting request on this tree. */
  my_request: { id: number; created_at: string; person_name: string | null } | null;
  problem: "revoked" | "expired" | "used_up" | null;
  needs_approval: boolean;
  for_person: { id: number; name: string; gender: string; hint: string } | null;
  family: FamilySummary;
}

export interface MediaItem {
  id: number;
  person: number;
  image: string;
  caption: string;
  event_date: string | null;
  created_at: string;
}

export interface Comment {
  id: number;
  person: number;
  author: number | null;
  author_username: string | null;
  author_ref?: UserRef | null;
  body: string;
  created_at: string;
}

export type LifeEventType =
  | "birth"
  | "marriage"
  | "death"
  | "education"
  | "career"
  | "residence"
  | "immigration"
  | "military"
  | "religious"
  | "other";

export interface LifeEvent {
  id: number;
  person: number;
  type: LifeEventType;
  type_display: string;
  title: string;
  date: string | null;
  place: string;
  description: string;
  created_at: string;
}

export interface ShareLink {
  id: number;
  token: string;
  root_person: number | null;
  root_person_name: string | null;
  include_ancestors: boolean;
  /** Visitors with an account may ask to join through this link. */
  allow_join_requests: boolean;
  scope: "branch" | "whole_tree";
  can_revoke: boolean;
  created_by_ref?: UserRef | null;
  created_at: string;
}

export interface PublicPerson extends Person {
  media: MediaItem[];
}

export interface Occasion {
  kind: "birthday" | "anniversary" | "memorial";
  person: number;
  name: string;
  date: string;
  days_until: number;
  turning?: number;
  years?: number;
  years_ago?: number;
}

export interface PlaceGroup {
  place: string;
  count: number;
  entries: { person: number; name: string; kind: string; date: string | null }[];
}

export interface PublicShare {
  tree: { id: number; name: string; kinship_style?: KinshipStyleCode };
  scope: "branch" | "whole_tree";
  root_person: number | null;
  /** The owner's pinned main line, when it is inside this link. */
  main_root: number | null;
  /** First name of whoever made the link ("" when unknown). */
  shared_by: string;
  shared_at: string;
  /** The link takes join requests. */
  allow_join: boolean;
  people: PublicPerson[];
  relationships: Relationship[];
  coparents: Coparent[];
}

// --- Billing ---------------------------------------------------------------
export interface PlanRef {
  code: string;
  name: string;
  family: "gratis" | "keluarga" | "paguyuban";
}

export interface Entitlements {
  max_people: number | null;
  /** Longest parent → child chain the plan allows (null = unlimited). */
  max_generations: number | null;
  /** Photo gallery, document scans and recordings. */
  gallery: boolean;
  max_editors: number | null;
  storage_mb: number;
  hd_export: boolean;
  full_history: boolean;
  reunions: boolean;
  branding: boolean;
  print_discount_pct: number;
}

export interface CatalogPlan extends Entitlements, PlanRef {}

export interface Product {
  code: string;
  name: string;
  kind: "plan" | "print";
  price: number;
  plan: string | null;
  days: number | null;
  bulk_min: number | null;
  bulk_discount_pct: number;
  available: boolean;
  note: string;
}

export interface Catalog {
  currency: "IDR";
  plans: CatalogPlan[];
  products: Product[];
  warisan_cap: number;
  warisan_left: number;
  min_contribution: number;
  /** Digits only, 62…: where to ask about a manual payment. */
  contact_whatsapp?: string;
}

export interface PaymentRecord {
  order_id: string;
  kind: "plan" | "contribution" | "print";
  product: string;
  description: string;
  amount: number;
  status: "pending" | "paid" | "failed" | "expired";
  provider: string;
  payer_name: string;
  created_at: string;
  paid_at: string | null;
}

export interface PaymentStatus extends PaymentRecord {
  tree_name: string;
  return_path: string;
  can_simulate: boolean;
  bank_transfer: string;
  /** Where to send a manual transfer; empty strings when unset or for other providers. */
  manual: { bank: string; account_number: string; holder: string; qris_url: string; whatsapp: string };
}

export interface Patungan {
  token: string;
  tree: number;
  tree_name: string;
  product: string;
  product_name: string;
  target_amount: number;
  raised: number;
  status: "open" | "funded" | "cancelled";
  message: string;
  contributors: { name: string; amount: number; paid_at: string | null }[];
  created_at: string;
  funded_at: string | null;
  /** The owner's first name; "" without one. */
  created_by_name: string;
}

export interface TreeBilling {
  plan: PlanRef;
  plan_expires_at: string | null;
  entitlements: Entitlements;
  usage: { people: number; editors: number; storage_bytes: number };
  is_owner: boolean;
  payments?: PaymentRecord[];
  patungan?: Patungan[];
  /** The token of the newest open patungan, for every member; null when none. */
  open_patungan: string | null;
}

export interface PrintOrder {
  id: number;
  product: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount_pct: number;
  amount: number;
  recipient_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  province: string;
  /** Kecamatan. */
  district: string;
  /** Kelurahan / desa. */
  village: string;
  /** The poster studio's choices (PosterQuery keys). */
  options: Record<string, string>;
  notes: string;
  status: "awaiting_payment" | "paid" | "in_production" | "shipped" | "cancelled";
  tracking_number: string;
  payment_status: string | null;
  order_id: string | null;
  created_at: string;
  shipped_at: string | null;
}

export interface PlanLimitDetail {
  code: "plan_limit";
  limit: "people" | "editors" | "storage" | "reunions" | string;
  allowed: number | null;
  plan: string;
  detail: string;
}

// --- Reunions --------------------------------------------------------------
export type RsvpStatus = "yes" | "maybe" | "no";

export interface Reunion {
  id: number;
  title: string;
  starts_at: string;
  location: string;
  description: string;
  created_by_username: string | null;
  created_at: string;
  counts: { yes: number; maybe: number; no: number; headcount: number };
  my_rsvp: { status: RsvpStatus; guests: number; note: string } | null;
  attendees: { name: string; status: RsvpStatus; guests: number }[];
}

// --- Proposals (Usulan) ----------------------------------------------------
export type ChangeAction =
  | "create_person"
  | "update_person"
  | "archive_person"
  | "restore_person"
  | "create_relationship"
  | "delete_relationship"
  | "update_relationship"
  | "claim_person"
  | "merge_person";

/** A person reference inside a proposal: an existing id or "new:1". */
export type PersonRef = number | string;

export interface ChangeOpInput {
  action: ChangeAction;
  target_person?: number;
  temp_ref?: string;
  payload?: Record<string, unknown>;
}

export interface ChangeOp {
  id: number;
  order: number;
  action: ChangeAction;
  target_person: number | null;
  target_name: string | null;
  temp_ref: string;
  payload: Record<string, unknown>;
  base: Record<string, unknown>;
  original_payload: Record<string, unknown> | null;
  result_id: number | null;
  conflicts: string[];
}

export type ChangeStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "withdrawn"
  | "stale"
  | "reverted"
  | "alternative";

export type FactField =
  | "name"
  | "birth_date"
  | "death_date"
  | "birth_place"
  | "death_place"
  | "burial_place"
  | "parents"
  | "other";

/** Evidence ("source") or a disputed version ("alternative") of a fact. */
export interface PersonFact {
  id: number;
  person: number;
  field: FactField;
  kind: "source" | "alternative";
  value: string;
  source: string;
  confidence: "sure" | "likely" | "unsure";
  attachment: string | null;
  created_by: number | null;
  created_by_username: string | null;
  created_by_ref?: UserRef | null;
  created_at: string;
}

export interface ChangeRequestComment {
  id: number;
  author: number | null;
  author_username: string | null;
  author_ref?: UserRef | null;
  body: string;
  created_at: string;
}

export interface ChangeRequest {
  id: number;
  tree: number;
  author: number | null;
  author_username: string | null;
  /** First name, else the username (phase 03). */
  author_name: string | null;
  author_ref?: UserRef | null;
  author_role: Role;
  kind: "proposal" | "suggestion";
  status: ChangeStatus;
  note: string;
  auto_applied: boolean;
  created_at: string;
  updated_at: string;
  reviewed_by_username: string | null;
  reviewed_by_ref?: UserRef | null;
  reviewed_at: string | null;
  review_note: string;
  reverted_by_username: string | null;
  reverted_by_ref?: UserRef | null;
  reverted_at: string | null;
  ops: ChangeOp[];
  comments: ChangeRequestComment[];
  names: Record<string, string>;
  is_mine: boolean;
  /** On submit: temp_ref → new person id, for applied requests. */
  refs?: Record<string, number>;
  /** On revert: ops that couldn't be fully undone. */
  skipped_ops?: number[];
}

/** Warisan: a voice recording, story, recipe or heirloom tied to a person. */
export interface HeritageItem {
  id: number;
  person: number;
  kind: "recording" | "story" | "recipe" | "heirloom";
  title: string;
  body: string;
  file: string | null;
  file_kind: "audio" | "image" | null;
  date: string | null;
  created_by: number | null;
  created_by_username: string | null;
  created_by_ref?: UserRef | null;
  created_at: string;
}

/** A founder on a share cover: dates only when they have died (lifespan() and fullName() format it). */
export type Founder = Pick<Person, "id" | "name" | "title_prefix" | "title_suffix" | "gender" | "is_living" | "birth_date" | "birth_date_precision" | "death_date" | "death_date_precision" | "_private_redacted">;
export interface FamilySummary {
  people: number; generations: number; since: number | null;
  /** Anonymous outline of the main line: x in 0..1, generation row. */
  shape: { nodes: [number, number][]; edges: [number, number][] };
  founders: Founder[]; more_founders: number;
}
/** What a link preview and the cover need, from /share/<token>/summary/. */
export interface PublicShareSummary extends FamilySummary {
  tree_id: number; tree_name: string; kinship_style: KinshipStyleCode; scope: "branch" | "whole_tree";
  shared_by: string; shared_at: string; allow_join: boolean; root_id: number | null;
}
/** What an invitation's page shell and its WhatsApp preview show, from /join/<code>/summary/. A known code that no
 *  longer works answers too, with its `problem`. */
export interface JoinSummary extends Pick<FamilySummary, "people" | "generations" | "since" | "shape"> {
  tree_name: string; inviter_name: string; usable: boolean; problem: InvitePreview["problem"]; expires_at: string | null;
}
export interface NewPersonInput { name: string; gender: string; parents: number[] }
export type ShareJoinResult = { status: "pending"; request: number; created_at: string } | { status: "member"; tree: number; role: Role };

export type KinshipStyleCode = "umum" | "jawa" | "sunda" | "batak" | "minang" | "bugis";


export type ParentKind = "bio" | "adopted" | "raised" | null; // null: hidden from this audience
export type SiblingClass =
  | "full" | "one_parent_known" | "half_paternal" | "half_maternal" | "half" | "adoptive" | "raised" | "step";
export type MarriageStatus = "ongoing" | "divorced" | "death" | "ended";
export type Age = "older" | "younger" | null; // the relative, compared with the person
export type ParentSide = "father" | "mother" | "parent" | "both";

/** GET /trees/{id}/people/{pid}/family/: ids only, the people come from /graph/. */
export interface PersonFamily {
  person: number;
  primary_parents: number[];
  parents: { id: number; rel: number; kind: ParentKind; role: "father" | "mother" | "parent" }[];
  step_parents: { id: number; via: number[]; marriage: number; status: MarriageStatus }[];
  spouses: {
    id: number; rel: number; order: number; order_basis: "start_date" | "children" | "assumed";
    status: MarriageStatus; death_of: number | null; concurrent: boolean | null;
  }[];
  children: {
    other_parent: number | null; marriage: number | null; kind: ParentKind;
    items: { id: number; rel: number; kind: ParentKind; twin: boolean }[];
  }[];
  step_children: { id: number; via: number[]; marriage: number }[];
  siblings: { id: number; class: SiblingClass; shared: number[]; order: Age; twin: boolean }[];
  grandparents: { id: number; via: number[]; side: ParentSide; kind: ParentKind }[];
  grandchildren: { id: number; via: number[] }[];
  piblings: { id: number; via: number[]; side: ParentSide; order: Age; by_marriage: boolean; through: number | null }[];
  niblings: { id: number; via: number[]; by_marriage: boolean }[];
  cousins: { id: number; via: number[]; side: ParentSide; double: boolean }[];
  in_laws: {
    parents: { id: number; via: number[] }[];
    children: { id: number; via: number[] }[];
    siblings: { id: number; via: number[]; path: "spouse_sibling" | "sibling_spouse"; order: Age }[];
    co_parents: { id: number; via: number[] }[];
    co_siblings: { id: number; via: number[] }[];
  };
  position: { n: number | null; of: number; scope: number; basis: "birth_order" | "birth_date" } | null;
  twins: number[];
  suggestions: { co_parents: { parent: number; suggested: number; marriage: number }[] };
  also: Record<string, string[]>;
}
