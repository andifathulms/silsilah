// lib/errors.ts: every error a person may see, as one calm sentence (CONTRACTS §6.4, spec-editor §6.7, spec-pages
// §0.7). Order: the server's `code`, then the known English messages that carry no code yet, then the HTTP status.
// No static import of lib/api.ts (it pulls in the browser client), so node tests can load this file: an ApiError is
// recognised by its shape.

export type T = (key: string, vars?: Record<string, string | number>) => string;

interface ApiErrorLike {
  status: number;
  data?: unknown;
  code?: string | null;
  params?: Record<string, unknown>;
  fields?: Record<string, string[]>;
  message?: string;
}

/** Server code → i18n key. Variants by parameter or status are chosen in `codeKey`. */
export const ERROR_KEYS: Record<string, string> = {
  self_link: "error.self_link",
  other_tree: "error.other_tree",
  cycle: "error.cycle",
  duplicate_link: "error.duplicate_link",
  direct_line_spouse: "error.direct_line_spouse",
  too_many_parents: "error.too_many_parents",
  field_not_for_type: "error.field_not_for_type",
  immutable_link: "error.immutable_link",
  date_order: "error.date_order.end_date",
  living_with_death_date: "error.living_with_death_date",
  placeholder_claim: "error.placeholder_claim",
  merge_keep_placeholder: "error.merge_keep_placeholder",
  invalid_choice: "error.unknown",
  plan_limit: "error.plan_limit",
  approval_required: "error.approval_required",
  support_closed: "error.support_closed",
  stale: "error.stale",
  too_many_attempts: "error.too_many_attempts",
  revoked: "error.code_revoked",
  expired: "error.code_expired",
  used_up: "error.code_used_up",
  join_closed: "error.join_closed",
  too_many_requests: "error.too_many_requests",
  invalid_credentials: "error.invalid_credentials",
  inactive: "error.inactive",
  email_taken: "error.email_taken",
  link_invalid: "error.link_invalid",
  password_too_short: "error.password_too_short",
  password_too_common: "error.password_too_common",
  password_entirely_numeric: "error.password_entirely_numeric",
  file_too_large: "error.tooLarge",
  not_gedcom: "error.not_gedcom",
};

/** DRF field codes and their English messages → i18n key. */
const FIELD_RULES: [RegExp, string][] = [
  [/^(required|blank|null)$|^This field (is required|may not be (blank|null))/, "error.field.required"],
  [/^max_length$|no more than \d+ characters/, "error.field.max_length"],
  [/^unique$|already exists|must be unique|must make a unique set/, "error.field.unique"],
];

/** Known English messages without a code (DRF details of today's backend) → i18n key. */
const MESSAGES: [RegExp, string][] = [
  [/relationship not found/i, "error.msg.relationship_gone"],
  [/person not found/i, "error.msg.person_gone"],
  [/Too many changes in one proposal/i, "error.msg.too_many_ops"],
  [/Viewers can suggest corrections/i, "error.msg.viewer_structural"],
  [/You (aren't|are not) a member of this tree/i, "error.msg.not_member"],
  [/Someone has already claimed this profile/i, "error.msg.claim_taken"],
  [/This is already your profile/i, "error.msg.claim_own"],
  [/You've already claimed a profile/i, "error.msg.claim_one"],
  [/profile claim is already waiting/i, "error.msg.claim_waiting"],
  [/This proposal is already/i, "error.msg.proposal_decided"],
  [/Someone else has to review your own proposal/i, "error.msg.review_own"],
  [/Tell the contributor why/i, "error.msg.reject_reason"],
  [/Only applied changes can be reverted/i, "error.msg.revert_unapplied"],
  [/cannot relate to themselves/i, "error.self_link"],
  [/already connected this way/i, "error.duplicate_link"],
  [/Invalid credentials/i, "error.invalid_credentials"],
];

const PLAN_NAMES: Record<string, string> = {
  gratis: "Gratis",
  keluarga: "Keluarga",
  paguyuban_500: "Paguyuban 500",
  paguyuban_2000: "Paguyuban 2000",
  paguyuban_plus: "Paguyuban Plus",
};
/** Upload limit named by 413 responses (backend `DATA_UPLOAD_MAX`-style limits are per photo). */
const MAX_UPLOAD_MB = 5;

/** "Change 2: This person…" → "This person…" (change-requests number their ops). */
export function stripChangePrefix(detail: string): string {
  return detail.replace(/^\s*Change \d+:\s*/, "");
}

function isApiError(err: unknown): err is ApiErrorLike {
  return !!err && typeof err === "object" && typeof (err as ApiErrorLike).status === "number";
}

/** A request that never got an answer: fetch throws a TypeError; a timeout or abort a DOMException. */
function isNetwork(err: unknown): boolean {
  const name = (err as { name?: string } | null)?.name;
  const message = String((err as { message?: string } | null)?.message ?? "");
  if (name === "AbortError" || name === "TimeoutError") return true;
  return name === "TypeError" && /fetch|load failed|network/i.test(message);
}

function codeKey(code: string, err: ApiErrorLike): string | undefined {
  const p = err.params ?? {};
  if (code === "too_many_parents" && p.kind === "raised") return "error.too_many_parents.raised";
  if (code === "date_order" && p.field === "death_date") return "error.date_order.death_date";
  if (code === "email_taken" && err.status === 409) return "error.email_taken.google";
  return ERROR_KEYS[code];
}

/** Parameters ready for the sentence: names as sent, the rule words in the reader's language. */
function vars(code: string | null, err: ApiErrorLike, t: T): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(err.params ?? {})) {
    if (typeof v === "string" || typeof v === "number") out[k] = v;
  }
  if (code === "too_many_parents") out.kind_word = t(`error.word.${out.kind === "adopted" ? "adopted" : "bio"}`);
  if (code === "field_not_for_type") {
    out.field_word = t(`error.word.${out.field}`);
    out.type_word = t(`error.word.${out.type}`);
  }
  if (code === "plan_limit") {
    const plan = String((err.data as { plan?: string } | null)?.plan ?? "");
    out.plan = PLAN_NAMES[plan] ?? plan;
  }
  return out;
}

function firstText(v: unknown): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return firstText(v[0]);
  if (v && typeof v === "object") return firstText(Object.values(v)[0]);
  return "";
}

function report(err: unknown): void {
  if (typeof window === "undefined") return;
  const error = err instanceof Error ? err : new Error(firstText(err) || "Unknown error");
  import("./report-error").then((m) => m.reportError(error)).catch(() => {});
}

/** The sentence to show for any caught value. Never raw JSON, never a server's English. */
export function humanizeError(err: unknown, t: T): string {
  if (!isApiError(err)) {
    if (isNetwork(err) || (typeof navigator !== "undefined" && navigator.onLine === false)) return t("error.network");
    report(err);
    return t("error.unknown");
  }
  const code = err.code ?? null;
  const key = code ? codeKey(code, err) : undefined;
  if (code && key && key !== "error.unknown") return t(key, vars(code, err, t));

  if (err.status < 500) {
    const detail = stripChangePrefix(firstText(err.data) || err.message || "");
    for (const [re, k] of MESSAGES) if (re.test(detail)) return t(k);
  }
  switch (err.status) {
    case 0: return t("error.network");
    case 400: return t("error.form");
    case 401: return t("session.ended");
    case 402: return t("error.plan_limit", vars("plan_limit", err, t));
    case 403: return t("error.forbidden");
    case 404: return t("error.notFound");
    case 409: return t("error.stale");
    case 413: return t("error.tooLarge", { n: MAX_UPLOAD_MB });
    case 429: return t("error.rateLimited");
  }
  report(err);
  return t("error.unknown");
}

/** Field name → the sentence under that field. Reads `fields` (name → codes or DRF messages). */
export function fieldErrors(err: unknown, t: T): Record<string, string> {
  if (!isApiError(err)) return {};
  const out: Record<string, string> = {};
  for (const [field, list] of Object.entries(err.fields ?? {})) {
    const first = list[0] ?? "";
    const known = codeKey(first, err);
    const rule = FIELD_RULES.find(([re]) => re.test(first));
    if (known && known !== "error.unknown") out[field] = t(known, vars(first, err, t));
    else if (rule) out[field] = t(rule[1], { n: /no more than (\d+)/.exec(first)?.[1] ?? "" });
    else out[field] = MESSAGES.find(([re]) => re.test(first)) ? t(MESSAGES.find(([re]) => re.test(first))![1]) : t("error.field.invalid");
  }
  return out;
}
