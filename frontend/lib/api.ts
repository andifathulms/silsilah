"use client";

import { clearToken, getToken } from "./auth";
import { stripChangePrefix } from "./errors";
import { keepDraft } from "./form-draft";
import type {
  ChangeLogEntry,
  ChangeOpInput,
  ChangeRequest,
  PersonFact,
  JoinRequest,
  JoinResult,
  JoinMatch,
  JoinSummary,
  HeritageItem,
  Comment,
  Invitation,
  InvitePreview,
  LifeEvent,
  MediaItem,
  Membership,
  Occasion,
  Catalog,
  Patungan,
  PaymentStatus,
  Person,
  PersonFamily,
  PlaceGroup,
  PlanLimitDetail,
  PrintOrder,
  Reunion,
  RsvpStatus,
  TreeBilling,
  PublicShare,
  Relationship,
  ShareLink,
  ShareJoinResult,
  NewPersonInput,
  Tree,
  TreeGraph,
  User,
} from "./types";

import { API_BASE } from "./api-base";

export { API_BASE, mediaUrl } from "./api-base";

/** Fetch the tree's GEDCOM export with auth and trigger a browser download. */
export async function downloadGedcom(treeId: number, treeName: string): Promise<void> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/trees/${treeId}/gedcom/`, {
    headers: token ? { Authorization: `Token ${token}` } : {},
  });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${treeName.replace(/[^a-z0-9 _-]/gi, "") || "tree"}.ged`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Public share endpoint lives at the API origin but outside /trees. */
export function fetchPublicShare(token: string): Promise<PublicShare> {
  return fetch(`${API_BASE}/share/${token}/`).then(async (res) => {
    if (!res.ok) throw new ApiError(`Share not found (${res.status})`, res.status, null);
    return res.json();
  });
}

/** An API error: HTTP status, the server's `code` and `params`, and per-field problems (CONTRACTS §4.1, §6.2). Show it
 * with humanizeError(err, t) or fieldErrors(err, t) from lib/errors.ts; `message` is for logs. */
export class ApiError extends Error {
  status: number;
  data: unknown;
  code: string | null;
  params: Record<string, unknown>;
  /** Field name → codes or messages, from DRF validation errors. */
  fields: Record<string, string[]>;
  /** Index of the refused op in a change request. */
  op: number | null;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    const body = data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
    this.code = typeof body.code === "string" ? body.code : null;
    this.params = body.params && typeof body.params === "object" ? (body.params as Record<string, unknown>) : {};
    this.op = typeof body.op === "number" ? body.op : null;
    this.fields = {};
    // Field errors: DRF's own bodies (no code), and the auth endpoints' {"detail", "code": "invalid", "<field>": [codes]}.
    if (!this.code || this.code === "invalid") {
      for (const [k, v] of Object.entries(body)) {
        if (["detail", "code", "params", "op", "ops", "non_field_errors"].includes(k)) continue;
        if (typeof v === "string") this.fields[k] = [v];
        else if (Array.isArray(v) && v.every((x) => typeof x === "string")) this.fields[k] = v as string[];
      }
    }
  }
}

/** The first text of an error body ("Change 2: " removed), for logs and the staff pages. */
function errorText(v: unknown): string {
  if (typeof v === "string") return stripChangePrefix(v);
  if (Array.isArray(v)) return errorText(v[0]);
  if (v && typeof v === "object") return errorText((v as Record<string, unknown>).detail ?? Object.values(v)[0]);
  return "";
}

/** The session is over: back to the login page, then back here (the banner text is `session.ended`). */
function endSession(hadToken: boolean) {
  if (typeof window === "undefined" || window.location.pathname.startsWith("/login")) return;
  keepDraft(window.location.pathname); // what the open form held comes back after signing in
  clearToken();
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.assign(`/login?next=${next}${hadToken ? "&sesi=berakhir" : ""}`);
}

/** What a GEDCOM import did, or would do (`dry_run`). */
export interface GedcomResult {
  people_imported: number;
  relationships_imported: number;
  skipped: number;
  warnings: { code: string; params: Record<string, unknown>; people: string[] }[];
  warnings_truncated?: true;
  dry_run: boolean;
}

/** Fired on window whenever the server rejects a write for plan reasons, so
 * one listener can offer an upgrade anywhere in the app. */
export const PLAN_LIMIT_EVENT = "silsilah:plan-limit";

export function isPlanLimit(err: unknown): err is ApiError & { data: PlanLimitDetail } {
  return (
    err instanceof ApiError &&
    err.status === 402 &&
    (err.data as PlanLimitDetail | null)?.code === "plan_limit"
  );
}

interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** One API call with the signed-in account's token. */
function send(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.body && !(options.body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : {}),
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Token ${token}`;

  return fetch(`${API_BASE}${path}`, { ...options, headers });
}

/** `redirect: false`: a 401 is only an error, the visitor stays on the page (the share page asks who is signed in). */
export interface RequestOptions {
  redirect?: boolean;
  /** A 402 still throws, but fires no PLAN_LIMIT_EVENT: the caller shows the limit itself (the GEDCOM preview). */
  quietPlanLimit?: boolean;
}

/** The JSON body of a response, or an ApiError. */
async function read<T>(res: Response, opts: RequestOptions = {}): Promise<T> {
  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    if (res.ok) throw new ApiError("Unreadable response", 502, null); // a proxy's HTML page
  }

  if (!res.ok) {
    const err = new ApiError(errorText(data) || `Request failed: ${res.status}`, res.status, data);
    if (res.status === 401 && opts.redirect !== false) endSession(!!getToken());
    if (isPlanLimit(err) && !opts.quietPlanLimit && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(PLAN_LIMIT_EVENT, { detail: data }));
    }
    throw err;
  }
  return data as T;
}

async function request<T>(path: string, options: RequestInit = {}, opts?: RequestOptions): Promise<T> {
  return read<T>(await send(path, options), opts);
}

/** A POST of form data that reports how much of the body went up (fetch cannot): the same headers as `send`, the same
 *  ApiError as `request`. */
function sendWithProgress<T>(path: string, form: FormData, onProgress: (fraction: number) => void): Promise<T> {
  return new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}${path}`);
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Token ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      const body = xhr.status === 204 || xhr.status === 304 ? null : xhr.responseText;
      resolve(new Response(body, { status: xhr.status, statusText: xhr.statusText }));
    };
    xhr.onerror = () => reject(new TypeError("Failed to fetch"));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    xhr.send(form);
  }).then((res) => read<T>(res));
}

/** Every item of a list endpoint: follows `next` to the last page. */
async function listAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = path;
  for (let page = 0; next && page < 50; page++) {
    const data: Paginated<T> | T[] = await request<Paginated<T> | T[]>(next);
    if (Array.isArray(data)) return data;
    items.push(...data.results);
    // `next` is absolute and may name an internal host: keep path and query.
    const url: URL | null = data.next ? new URL(data.next, "http://localhost") : null;
    next = url && url.pathname.replace(/^\/api(?=\/)/, "") + url.search;
  }
  return items;
}

/** The last graph of each tree, reused when the server answers 304. */
const graphs = new Map<number, { etag: string; data: TreeGraph }>();

async function getGraph(treeId: number): Promise<TreeGraph> {
  const known = graphs.get(treeId);
  const res = await send(`/trees/${treeId}/graph/`, {
    cache: "no-store",
    headers: known ? { "If-None-Match": known.etag } : {},
  });
  if (res.status === 304 && known) return known.data;
  const data = await read<TreeGraph>(res);
  const etag = res.headers.get("ETag");
  if (etag) graphs.set(treeId, { etag, data });
  return data;
}

// --- Auth -----------------------------------------------------------------
export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/register/", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { identifier: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/login/", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  requestPasswordReset: (email: string) => request<void>("/auth/password-reset/", { method: "POST", body: JSON.stringify({ email }) }),
  checkPasswordReset: (uid: string, token: string) =>
    request<{ ok: true }>(`/auth/password-reset/check/?${new URLSearchParams({ uid, token })}`),
  confirmPasswordReset: (uid: string, token: string, password: string) =>
    request<{ token: string; user: User }>("/auth/password-reset/confirm/", { method: "POST", body: JSON.stringify({ uid, token, password }) }),

  googleConfig: () => request<{ client_id: string | null }>("/auth/google/"),

  googleLogin: (credential: string) =>
    request<{ token: string; user: User; created: boolean }>("/auth/google/", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),

  me: (opts?: RequestOptions) => request<User>("/auth/me/", {}, opts),

  /** The account's own name; nothing else can be changed there. */
  updateMe: (body: { first_name: string; last_name: string }) =>
    request<User>("/auth/me/", { method: "PATCH", body: JSON.stringify(body) }),

  logout: () => request<void>("/auth/logout/", { method: "POST" }),

  // --- Trees --------------------------------------------------------------
  listTrees: () =>
    listAll<Tree>("/trees/"),

  getTree: (treeId: number, opts?: RequestOptions) => request<Tree>(`/trees/${treeId}/`, {}, opts),

  onThisDay: (treeId: number) =>
    request<{ today: string; occasions: Occasion[] }>(
      `/trees/${treeId}/on-this-day/`
    ),

  places: (treeId: number) =>
    request<{ places: PlaceGroup[] }>(`/trees/${treeId}/places/`),

  createTree: (name: string) =>
    request<Tree>("/trees/", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  updateTree: (treeId: number, body: Partial<Tree>) =>
    request<Tree>(`/trees/${treeId}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteTree: (treeId: number) =>
    request<void>(`/trees/${treeId}/`, { method: "DELETE" }),

  listMembers: (treeId: number) =>
    request<Membership[]>(`/trees/${treeId}/members/`),

  updateMember: (treeId: number, memberId: number, body: { role?: "editor" | "viewer"; is_trusted?: boolean }) =>
    request<Membership>(`/trees/${treeId}/members/${memberId}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  /** Someone with an account is added ("added"); anyone else is emailed a
   * single-use invite code ("code_sent"). */
  invite: (treeId: number, email: string, role: "editor" | "viewer") =>
    request<
      | (Membership & { result: "added"; emailed: boolean })
      | (Invitation & { result: "code_sent"; emailed: boolean })
    >(`/trees/${treeId}/invite/`, {
      method: "POST",
      body: JSON.stringify({ email, role }),
    }),

  // --- Invite links -------------------------------------------------------
  listInvitations: (treeId: number) =>
    listAll<Invitation>(`/trees/${treeId}/invitations/`),

  createInvitation: (
    treeId: number,
    body: {
      role: "editor" | "viewer";
      max_uses?: number | null;
      expires_in_days?: number | null;
      needs_approval?: boolean;
      person?: number | null;
      label?: string;
    }
  ) =>
    request<Invitation>(`/trees/${treeId}/invitations/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  revokeInvitation: (treeId: number, id: number) =>
    request<Invitation>(`/trees/${treeId}/invitations/${id}/revoke/`, { method: "POST" }),

  // --- Joining with a code --------------------------------------------------
  previewJoin: (code: string) => request<InvitePreview>(`/join/${encodeURIComponent(code)}/`),

  joinSummary: (code: string) => request<JoinSummary>(`/join/${encodeURIComponent(code)}/summary/`),

  joinWithCode: (
    code: string,
    person?: number | null,
    newPerson?: { name: string; gender: string; parents: number[] } | null
  ) =>
    request<JoinResult>(`/join/${encodeURIComponent(code)}/accept/`, {
      method: "POST",
      body: JSON.stringify(person ? { person } : newPerson ? { new_person: newPerson } : {}),
    }),

  joinPeople: (code: string, q: string) =>
    request<JoinMatch[]>(`/join/${encodeURIComponent(code)}/people/?q=${encodeURIComponent(q)}`),

  listJoinRequests: (treeId: number, status = "pending") =>
    request<JoinRequest[]>(`/trees/${treeId}/join-requests/?status=${status}`),

  approveJoinRequest: (treeId: number, id: number, role?: "editor" | "viewer") =>
    request<JoinRequest & { downgraded?: boolean; warning?: string | null }>(
      `/trees/${treeId}/join-requests/${id}/approve/`,
      { method: "POST", body: JSON.stringify(role ? { role } : {}) }
    ),

  declineJoinRequest: (treeId: number, id: number, note = "") =>
    request<JoinRequest>(`/trees/${treeId}/join-requests/${id}/decline/`, {
      method: "POST",
      body: JSON.stringify({ note }),
    }),

  myJoinRequests: () => request<JoinRequest[]>(`/me/join-requests/`),

  withdrawJoinRequest: (id: number) =>
    request<JoinRequest>(`/me/join-requests/${id}/withdraw/`, { method: "POST" }),

  removeMember: (treeId: number, memberId: number) =>
    request<void>(`/trees/${treeId}/members/${memberId}/`, { method: "DELETE" }),

  deleteInvitation: (treeId: number, id: number) =>
    request<void>(`/trees/${treeId}/invitations/${id}/`, { method: "DELETE" }),

  previewInvitation: (token: string) =>
    request<InvitePreview>(`/invitations/${token}/`),

  acceptInvitation: (token: string) =>
    request<{ tree: number; role: string }>(`/invitations/${token}/accept/`, {
      method: "POST",
    }),

  // --- People -------------------------------------------------------------
  /** Everyone, every link and the ranks, in one unpaginated response. */
  getGraph,

  listPeople: (treeId: number, includeArchived = false) =>
    listAll<Person>(
      `/trees/${treeId}/people/${includeArchived ? "?include_archived=1" : ""}`
    ),

  getPerson: (treeId: number, personId: number) =>
    request<Person>(`/trees/${treeId}/people/${personId}/`),

  createPerson: (treeId: number, body: Partial<Person>) =>
    request<Person>(`/trees/${treeId}/people/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updatePerson: (treeId: number, personId: number, body: Partial<Person>) =>
    request<Person>(`/trees/${treeId}/people/${personId}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  archivePerson: (treeId: number, personId: number) =>
    request<Person>(`/trees/${treeId}/people/${personId}/archive/`, {
      method: "POST",
    }),

  deletePerson: (treeId: number, personId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/`, { method: "DELETE" }),

  getFamily: (treeId: number, personId: number) =>
    request<PersonFamily>(`/trees/${treeId}/people/${personId}/family/`),

  getChangelog: (treeId: number, personId: number) =>
    request<ChangeLogEntry[]>(
      `/trees/${treeId}/people/${personId}/changelog/`
    ),

  // --- Relationships ------------------------------------------------------
  listRelationships: (treeId: number) =>
    listAll<Relationship>(
      `/trees/${treeId}/relationships/`
    ),

  createRelationship: (treeId: number, body: Partial<Relationship>) =>
    request<Relationship>(`/trees/${treeId}/relationships/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteRelationship: (treeId: number, relId: number) =>
    request<void>(`/trees/${treeId}/relationships/${relId}/`, {
      method: "DELETE",
    }),

  // --- Proposals (Usulan) -------------------------------------------------
  /** Every structural change goes here; the server applies it at once or
   * keeps it pending for the owner, depending on the author's role. */
  /** `idempotencyKey` (BE-6): one key per user action, so a retried save
   * returns the first request instead of making a second one. */
  submitChanges: (treeId: number, ops: ChangeOpInput[], note = "", idempotencyKey?: string) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/`, {
      method: "POST",
      body: JSON.stringify({ ops, note, idempotency_key: idempotencyKey }), // undefined: no key sent
    }),

  listChangeRequests: (
    treeId: number,
    params: { status?: string; person?: number; mine?: boolean; limit?: number } = {}
  ) => {
    const q = new URLSearchParams();
    if (params.status) q.set("status", params.status);
    if (params.person != null) q.set("person", String(params.person));
    if (params.mine) q.set("mine", "1");
    if (params.limit) q.set("limit", String(params.limit));
    const qs = q.toString();
    return request<ChangeRequest[]>(`/trees/${treeId}/change-requests/${qs ? `?${qs}` : ""}`);
  },

  approveChangeRequest: (treeId: number, id: number, edits?: Record<number, Record<string, unknown>>) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/approve/`, {
      method: "POST",
      body: JSON.stringify(edits ? { edits } : {}),
    }),

  rejectChangeRequest: (treeId: number, id: number, reason: string) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/reject/`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  withdrawChangeRequest: (treeId: number, id: number) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/withdraw/`, { method: "POST" }),

  revertChangeRequest: (treeId: number, id: number) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/revert/`, { method: "POST" }),

  /** The author edits their own pending proposal (`services.replace_ops`). */
  updateChangeRequest: (treeId: number, id: number, ops: ChangeOpInput[], note?: string) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(note === undefined ? { ops } : { ops, note }),
    }),

  keepAsAlternative: (treeId: number, id: number) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/keep-alternative/`, { method: "POST" }),

  // --- Sources and alternative versions of facts ----------------------------
  listFacts: (treeId: number, personId: number) =>
    listAll<PersonFact>(`/trees/${treeId}/people/${personId}/facts/`),

  createFact: (
    treeId: number,
    personId: number,
    body: { field: string; kind: string; value?: string; source?: string; confidence: string },
    attachment?: File | null
  ) => {
    const form = new FormData();
    Object.entries(body).forEach(([k, v]) => v != null && form.append(k, String(v)));
    if (attachment) form.append("attachment", attachment);
    return request<PersonFact>(`/trees/${treeId}/people/${personId}/facts/`, { method: "POST", body: form });
  },

  // --- Heritage (recordings, stories, recipes, heirlooms) ------------------
  listHeritage: (treeId: number, personId: number) =>
    listAll<HeritageItem>(`/trees/${treeId}/people/${personId}/heritage/`),

  createHeritage: (
    treeId: number,
    personId: number,
    body: { kind: string; title: string; body?: string; date?: string },
    file?: File | null
  ) => {
    const form = new FormData();
    Object.entries(body).forEach(([k, v]) => v && form.append(k, v));
    if (file) form.append("file", file);
    return request<HeritageItem>(`/trees/${treeId}/people/${personId}/heritage/`, { method: "POST", body: form });
  },

  deleteHeritage: (treeId: number, personId: number, id: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/heritage/${id}/`, { method: "DELETE" }),

  deleteFact: (treeId: number, personId: number, factId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/facts/${factId}/`, { method: "DELETE" }),

  /** The one profile photo per person (free on every plan). */
  setProfilePhoto: (treeId: number, personId: number, file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return request<Person>(`/trees/${treeId}/people/${personId}/photo/`, { method: "POST", body: form });
  },

  removeProfilePhoto: (treeId: number, personId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/photo/`, { method: "DELETE" }),

  /** The claimant's own WhatsApp/email and who may see them. */
  updateContact: (
    treeId: number,
    personId: number,
    body: { phone?: string; contact_email?: string; contact_visibility?: "admin" | "members" | "nobody" }
  ) =>
    request<Pick<Person, "phone" | "contact_email" | "contact_visibility">>(
      `/trees/${treeId}/people/${personId}/contact/`,
      { method: "PATCH", body: JSON.stringify(body) }
    ),

  claimPerson: (treeId: number, personId: number) =>
    request<ChangeRequest>(`/trees/${treeId}/people/${personId}/claim/`, { method: "POST" }),

  unclaimPerson: (treeId: number, personId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/claim/`, { method: "DELETE" }),

  /** Backup admin: ask to take over, or complete it after the notice period. */
  takeover: (treeId: number) => request<Tree>(`/trees/${treeId}/takeover/`, { method: "POST" }),

  commentOnChangeRequest: (treeId: number, id: number, body: string) =>
    request<ChangeRequest>(`/trees/${treeId}/change-requests/${id}/comments/`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),

  // --- Media (per-person / life-event photos) -----------------------------
  listMedia: (treeId: number, personId: number) =>
    listAll<MediaItem>(
      `/trees/${treeId}/people/${personId}/media/`
    ),

  uploadMedia: (
    treeId: number,
    personId: number,
    file: File,
    caption: string,
    eventDate: string,
    onProgress?: (fraction: number) => void
  ) => {
    const form = new FormData();
    form.append("image", file);
    if (caption) form.append("caption", caption);
    if (eventDate) form.append("event_date", eventDate);
    const path = `/trees/${treeId}/people/${personId}/media/`;
    if (onProgress) return sendWithProgress<MediaItem>(path, form, onProgress);
    return request<MediaItem>(path, { method: "POST", body: form });
  },

  /** A photo's caption and date, after the upload; the file itself never changes. */
  updateMedia: (
    treeId: number,
    personId: number,
    mediaId: number,
    body: { caption: string; event_date: string | null }
  ) =>
    request<MediaItem>(`/trees/${treeId}/people/${personId}/media/${mediaId}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteMedia: (treeId: number, personId: number, mediaId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/media/${mediaId}/`, {
      method: "DELETE",
    }),

  // --- Life events (timeline) ---------------------------------------------
  listEvents: (treeId: number, personId: number) =>
    listAll<LifeEvent>(
      `/trees/${treeId}/people/${personId}/events/`
    ),

  createEvent: (treeId: number, personId: number, body: Partial<LifeEvent>) =>
    request<LifeEvent>(`/trees/${treeId}/people/${personId}/events/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteEvent: (treeId: number, personId: number, eventId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/events/${eventId}/`, {
      method: "DELETE",
    }),

  // --- Comments / stories -------------------------------------------------
  listComments: (treeId: number, personId: number) =>
    listAll<Comment>(
      `/trees/${treeId}/people/${personId}/comments/`
    ),

  createComment: (treeId: number, personId: number, body: string) =>
    request<Comment>(`/trees/${treeId}/people/${personId}/comments/`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),

  deleteComment: (treeId: number, personId: number, commentId: number) =>
    request<void>(`/trees/${treeId}/people/${personId}/comments/${commentId}/`, {
      method: "DELETE",
    }),

  // --- GEDCOM import ------------------------------------------------------
  /** The whole import, counted and taken back (`dry_run=1`); `new` tries it in a new Gratis tree instead. A plan limit
   *  is the preview's to show, so it fires no upgrade sheet. */
  previewGedcom: (treeId: number, file: File, target: "this" | "new") => {
    const form = new FormData();
    form.append("file", file);
    return request<GedcomResult>(
      `/trees/${treeId}/gedcom/?dry_run=1${target === "new" ? "&target=new" : ""}`,
      { method: "POST", body: form },
      { quietPlanLimit: true }
    );
  },
  importGedcom: (treeId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<GedcomResult>(`/trees/${treeId}/gedcom/`, { method: "POST", body: form });
  },

  // --- Share links --------------------------------------------------------
  listShareLinks: (treeId: number) =>
    listAll<ShareLink>(
      `/trees/${treeId}/share-links/`
    ),

  createShareLink: (
    treeId: number,
    body: { root_person?: number | null; include_ancestors?: boolean }
  ) =>
    request<ShareLink>(`/trees/${treeId}/share-links/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteShareLink: (treeId: number, id: number) =>
    request<void>(`/trees/${treeId}/share-links/${id}/`, {
      method: "DELETE",
    }),

  updateShareLink: (treeId: number, id: number, body: { allow_join_requests: boolean }) =>
    request<ShareLink>(`/trees/${treeId}/share-links/${id}/`, { method: "PATCH", body: JSON.stringify(body) }),

  shareJoinRequest: (token: string, body: { person?: number; new_person?: NewPersonInput; message?: string }) =>
    request<ShareJoinResult>(`/share/${token}/join-request/`, { method: "POST", body: JSON.stringify(body) }, { redirect: false }),

  // --- Billing ------------------------------------------------------------
  catalog: () => request<Catalog>("/billing/catalog/"),

  treeBilling: (treeId: number) => request<TreeBilling>(`/trees/${treeId}/billing/`),

  checkout: (treeId: number, product: string) =>
    request<{ order_id: string; redirect_url: string }>(`/trees/${treeId}/billing/checkout/`, {
      method: "POST",
      body: JSON.stringify({ product }),
    }),

  createPatungan: (treeId: number, product: string, message: string) =>
    request<Patungan>(`/trees/${treeId}/billing/patungan/`, {
      method: "POST",
      body: JSON.stringify({ product, message }),
    }),

  getPatungan: (token: string) => request<Patungan>(`/patungan/${token}/`),

  cancelPatungan: (token: string) =>
    request<Patungan>(`/patungan/${token}/cancel/`, { method: "POST" }),

  contribute: (token: string, body: { name?: string; email?: string; amount: number; anonymous?: boolean }) =>
    request<{ order_id: string; redirect_url: string }>(`/patungan/${token}/contribute/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  paymentStatus: (orderId: string) => request<PaymentStatus>(`/payments/${orderId}/`),

  simulatePayment: (orderId: string, result: "paid" | "failed") =>
    request<PaymentStatus>(`/payments/${orderId}/simulate/`, {
      method: "POST",
      body: JSON.stringify({ result }),
    }),

  // --- Print orders -------------------------------------------------------
  printQuote: (treeId: number, product: string, quantity: number) =>
    request<{ unit_price: number; discount_pct: number; amount: number }>(
      `/trees/${treeId}/print-orders/?quote=${encodeURIComponent(product)}&quantity=${quantity}`
    ),

  listPrintOrders: (treeId: number) => request<PrintOrder[]>(`/trees/${treeId}/print-orders/`),

  createPrintOrder: (treeId: number, body: Partial<PrintOrder>) =>
    request<PrintOrder & { redirect_url: string }>(`/trees/${treeId}/print-orders/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // --- Reunions -----------------------------------------------------------
  listReunions: (treeId: number) =>
    request<{ upcoming: Reunion[]; past: Reunion[] }>(`/trees/${treeId}/reunions/`),

  createReunion: (treeId: number, body: Partial<Reunion>) =>
    request<Reunion>(`/trees/${treeId}/reunions/`, { method: "POST", body: JSON.stringify(body) }),

  updateReunion: (treeId: number, id: number, body: Partial<Reunion>) =>
    request<Reunion>(`/trees/${treeId}/reunions/${id}/`, { method: "PATCH", body: JSON.stringify(body) }),

  deleteReunion: (treeId: number, id: number) =>
    request<void>(`/trees/${treeId}/reunions/${id}/`, { method: "DELETE" }),

  rsvp: (treeId: number, id: number, body: { status: RsvpStatus; guests?: number; note?: string }) =>
    request<Reunion>(`/trees/${treeId}/reunions/${id}/rsvp/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

// --- Blog (staff) ------------------------------------------------------------
export interface StaffArticleRow {
  id: number;
  title: string;
  slug: string;
  category: string;
  category_label: string;
  status: "draft" | "published";
  state: "draft" | "scheduled" | "live";
  published_at: string | null;
  updated_at: string | null;
  author_name: string;
  excerpt: string;
  description: string;
  cover: string | null;
  reading_minutes: number;
  words: number;
  views: number;
  shares: number;
}

export interface CountRow { key: string; label: string; views?: number; shares?: number }

export interface StaffArticle extends StaffArticleRow {
  body: string;
  cover_alt: string;
  seo_title: string;
  created_by: string | null;
  stats: {
    views: number;
    views_period: number;
    days: number;
    daily: { day: string; views: number }[];
    by_source: CountRow[];
    shares: number;
    shares_by_channel: CountRow[];
  };
  options: { categories: { key: string; label: string }[]; can_delete: boolean };
}

export interface BlogAnalytics {
  days: number;
  total_period: number;
  total_all_time: number;
  daily: { day: string; views: number }[];
  by_source: CountRow[];
  top: { id: number; title: string; slug: string; views_period: number; views_total: number }[];
  shares_period: number;
  shares_by_channel: CountRow[];
  public_views_threshold: number;
  can_change_settings: boolean;
}

export type ArticleFields = Partial<
  Pick<StaffArticle, "title" | "slug" | "excerpt" | "body" | "category" | "cover_alt" | "author_name" | "seo_title" | "status">
> & { published_at?: string | null };

export const staffBlog = {
  list: (params: { state?: string; q?: string } = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    return request<{ results: StaffArticleRow[]; state_counts: Record<"draft" | "scheduled" | "live", number> }>(
      `/staff/blog/articles/${q.size ? `?${q}` : ""}`
    );
  },
  create: (fields: ArticleFields) =>
    request<StaffArticle>("/staff/blog/articles/", { method: "POST", body: JSON.stringify(fields) }),
  get: (id: number) => request<StaffArticle>(`/staff/blog/articles/${id}/`),
  save: (id: number, fields: ArticleFields) =>
    request<StaffArticle>(`/staff/blog/articles/${id}/`, { method: "PATCH", body: JSON.stringify(fields) }),
  remove: (id: number) => request<void>(`/staff/blog/articles/${id}/`, { method: "DELETE" }),
  setCover: (id: number, file: File) => {
    const body = new FormData();
    body.append("image", file);
    return request<StaffArticle>(`/staff/blog/articles/${id}/cover/`, { method: "POST", body });
  },
  removeCover: (id: number) => request<StaffArticle>(`/staff/blog/articles/${id}/cover/`, { method: "DELETE" }),
  uploadImage: (file: File, article: number, alt = "") => {
    const body = new FormData();
    body.append("image", file);
    body.append("article", String(article));
    body.append("alt", alt);
    return request<{ url: string; markdown: string }>("/staff/blog/images/", { method: "POST", body });
  },
  preview: (body: string) =>
    request<{ html: string; toc: { id: string; text: string; level: number }[]; reading_minutes: number; words: number }>(
      "/staff/blog/preview/",
      { method: "POST", body: JSON.stringify({ body }) }
    ),
  analytics: (days: number) => request<BlogAnalytics>(`/staff/blog/analytics/?days=${days}`),
  setThreshold: (value: number) =>
    request<{ public_views_threshold: number }>("/staff/blog/settings/", {
      method: "PATCH",
      body: JSON.stringify({ public_views_threshold: value }),
    }),
};

// --- Backoffice (staff) --------------------------------------------------------
export interface Kpi { value: number; before: number; change_pct: number | null }
export interface StaffTreeRow {
  id: number;
  name: string;
  owner: { id: number; username: string; name: string };
  people: number | null;
  members: number | null;
  last_changed: string | null;
  plan: string;
  plan_name: string;
  plan_expires_at: string | null;
  max_people: number | null;
  approval_mode: string;
  created_at: string;
  owner_last_seen_at: string;
}
export interface StaffUserRow {
  id: number;
  username: string;
  name: string;
  email: string;
  login: "google" | "password";
  trees_owned: number;
  trees_joined: number;
  last_seen_at: string | null;
  date_joined: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  plan: { code: string; name: string };
}
export interface StaffPayment {
  id: number;
  order_id: string;
  tree: { id: number; name: string };
  kind: string;
  product: string;
  description: string;
  amount: number;
  status: "pending" | "paid" | "failed" | "expired";
  provider: string;
  payer_name: string;
  payer_email: string;
  created_at: string;
  paid_at: string | null;
  confirmed_by?: string | null;
  reference?: string | null;
  patungan?: { raised: number; target: number; status: string };
}
export interface StaffPrint {
  id: number;
  tree: { id: number; name: string };
  product: string;
  product_name: string;
  quantity: number;
  amount: number;
  status: "awaiting_payment" | "paid" | "in_production" | "shipped" | "cancelled";
  recipient_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  province: string;
  district: string;
  village: string;
  /** The poster studio's choices (lib/poster.ts query keys). */
  options: Record<string, string>;
  notes: string;
  tracking_number: string;
  created_at: string;
  shipped_at: string | null;
}
export interface StaffAction {
  id: number;
  actor: string | null;
  action: string;
  summary: string;
  target_type: string;
  target_id: string;
  reason: string;
  at: string;
}
export interface Paged<T> { count: number; page: number; pages: number; results: T[] }
export interface Needs {
  payments_pending: number;
  payments_oldest: string | null;
  prints_to_produce: number;
  prints_in_production: number;
  plans_expiring: number;
  owners_away: number;
}
export interface ServerInfo { mem_total_mb: number; mem_available_mb: number; swap_used_mb: number; load: number[] }
export interface StaffOverview {
  days: number;
  kpis: Record<"new_users" | "active_trees" | "people_added" | "revenue", Kpi>;
  totals: { users: number; trees: number; people: number };
  daily_signups: { day: string; count: number }[];
  funnel: { key: string; label: string; count: number; pct: number }[];
  plans: { code: string; name: string; trees: number }[];
  warisan: { sold: number; cap: number };
  needs: Needs;
  health: { ok: boolean; server: ServerInfo | null; backup_at: string | null };
}
export interface StaffUserDetail extends StaffUserRow {
  owned: StaffTreeRow[];
  memberships: { tree: { id: number; name: string; owner: string }; role: string; joined_at: string | null }[];
  payments: StaffPayment[];
  join_requests: { tree: string; status: string; created_at: string }[];
  actions: StaffAction[];
}
export interface StaffTreeDetail extends StaffTreeRow {
  owner_email: string;
  backup_owner: string | null;
  kinship_style: string;
  relationships: number;
  generations: number;
  storage_bytes: number;
  roles: { owner: number; editor: number; viewer: number };
  proposals: { pending: number; approved: number; total: number };
  share_links: number;
  invitations_open: number;
  payments: StaffPayment[];
  print_orders: StaffPrint[];
  /** Superadmin: may open the whole tree, unredacted, without a session. */
  can_view_full: boolean;
  support: { active_until: string | null; recent: { staff: string; reason: string; at: string }[] };
}
export interface StaffPlans {
  paid_trees: number;
  ending_30: number;
  lapsed_30: number;
  plans: { code: string; name: string; trees: number }[];
  warisan: { sold: number; cap: number };
  ending: (StaffTreeRow & { owner_email: string; reminded_at: string | null })[];
  lapsed: (StaffTreeRow & { expired_at: string })[];
  gifts: { tree: { id: number; name: string }; description: string; by: string | null; at: string }[];
  products: { code: string; name: string }[];
  can_grant: boolean;
}
export interface StaffSystem {
  release: string;
  server: ServerInfo | null;
  backup: { at: string; file: string; bytes: number } | null;
  db_bytes: number | null;
  media_bytes: number;
  storage: string;
  email: string;
  counts: { users: number; trees: number; people: number; payments: number };
  /** Latest errors browsers hit ("couldn't load"), newest first. */
  client_errors: { at: string; message: string; stack: string; path: string; release: string; agent: string }[];
}

/** A tree as a support session sees it: the share payload, the session's reason and two counts. */
export type StaffSupportView = PublicShare & {
  expires_at: string | null;
  full?: boolean;
  reason: string;
  counts: { people: number; generations: number };
};

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  return q.size ? `?${q}` : "";
};
const post = <T,>(path: string, body: unknown) => request<T>(path, { method: "POST", body: JSON.stringify(body) });

export const staff = {
  overview: (days: number) => request<StaffOverview>(`/staff/overview/?days=${days}`),
  badges: () => request<Needs>("/staff/badges/"),
  users: (p: { q?: string; filter?: string; page?: number }) =>
    request<Paged<StaffUserRow> & { counts: Record<string, number> }>(`/staff/users/${qs(p)}`),
  user: (id: number) => request<StaffUserDetail>(`/staff/users/${id}/`),
  updateUser: (id: number, body: { is_active?: boolean; is_staff?: boolean; reason: string }) =>
    request<StaffUserDetail>(`/staff/users/${id}/`, { method: "PATCH", body: JSON.stringify(body) }),
  trees: (p: { q?: string; filter?: string; sort?: string; page?: number }) =>
    request<Paged<StaffTreeRow> & { counts: Record<string, number> }>(`/staff/trees/${qs(p)}`),
  tree: (id: number) => request<StaffTreeDetail>(`/staff/trees/${id}/`),
  openSupport: (id: number, reason: string) => post<{ expires_at: string }>(`/staff/trees/${id}/support/`, { reason }),
  supportView: (id: number) => request<StaffSupportView>(`/staff/trees/${id}/support/view/`),
  /** Close your own running support session on this tree now (logged). */
  endSupport: (id: number) => request<void>(`/staff/trees/${id}/support/end/`, { method: "POST" }),
  payments: (p: { status?: string; q?: string; page?: number; days?: number }) =>
    request<Paged<StaffPayment> & { counts: Record<string, number>; revenue: { days: number; total: number; by_product: [string, number][] } }>(
      `/staff/payments/${qs(p)}`
    ),
  paymentAction: (id: number, body: { action: "mark_paid" | "mark_failed"; reference?: string; reason?: string }) =>
    post<StaffPayment>(`/staff/payments/${id}/`, body),
  prints: (p: { status?: string; page?: number }) =>
    request<Paged<StaffPrint> & { counts: Record<string, number> }>(`/staff/prints/${qs(p)}`),
  printAction: (id: number, body: { action: "start_production" | "ship" | "cancel"; tracking_number?: string; reason?: string }) =>
    post<StaffPrint>(`/staff/prints/${id}/`, body),
  plans: () => request<StaffPlans>("/staff/plans/"),
  remind: (tree: number) => post<{ reminded_at: string }>("/staff/plans/remind/", { tree }),
  grant: (tree: number, product: string, reason: string) => post<StaffTreeRow>("/staff/plans/grant/", { tree, product, reason }),
  system: () => request<StaffSystem>("/staff/system/"),
  log: (p: { action?: string; page?: number }) =>
    request<Paged<StaffAction> & { all_staff: boolean }>(`/staff/log/${qs(p)}`),
};
