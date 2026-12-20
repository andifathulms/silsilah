// qa/enforce.mjs: when each check stops warning and starts failing (CONTRACTS §9.6). Frozen: never change a
// number, a path or a name here to make the gate pass (CONTRACTS §9.3 rule 2).

export const ENFORCE_FROM = {
  // static checks, inside `npm test`
  palette: 0, tokens: 0, "ui-rules": 0, register: 0, format: 0, errors: 0,
  "tree-layout": 2, lineage: 2, "card-fit": 2, "tree-lines": 2, "kin-path": 5,
  // browser checks, inside `npm run qa` (tree-lines is both: lib/tree-lines.test.mjs and the browser check)
  boot: 0, "text-size": 0, targets: 0, "one-filled": 0, axe: 0, "one-h1": 0, theme: 0, "reduced-motion": 0,
  fonts: 0, copy: 0, noindex: 0, "tree-names": 2, "tree-commits": 2,
  "budget-share": 5, "budget-landing": 6, og: 5, perf: Infinity, "shots-size": Infinity,
};
/** Site checks run (as WARN) from this phase even before they are enforced. */
export const RUNS_FROM = { "budget-share": 2, "budget-landing": 0, perf: 0, "shots-size": 0 };
/** og: share, join and pay cards fail from 05; every other card from 06. */
export const OG_FROM = { share: 5, join: 5, pay: 5, other: 6 };

/** Legacy files (path suffix; route-group segments such as "(id)/" are ignored) → the first phase in which their
 *  ui-rules and tokens violations fail. An object limits the entry to the checks it names. */
export const LEGACY_FILES = {
  "app/globals.css": 10,
  "components/landing/landing.css": 6,
  "components/blog/blog.css": 9,
  "components/staff/staff.css": 9,
  "lib/og-image.tsx": 5,
  "app/share/[token]/opengraph-image.tsx": 5,
  "app/opengraph-image.tsx": 6,
  "app/twitter-image.tsx": 6,
  "app/en/opengraph-image.tsx": 6,
  "app/en/twitter-image.tsx": 6,
  "app/blog/[slug]/opengraph-image.tsx": 9,
  "lib/landing-copy.ts": { register: 6 },
};
/** Component-local custom properties of legacy CSS: accepted before the phase given, failing from it. */
export const LEGACY_LOCAL = {
  "--lp-deep": 6, "--lp-deep-2": 6, "--lp-on-deep": 6, "--lp-on-deep-soft": 6, "--lp-on-deep-line": 6,
  "--bo-side": 9, "--c": 10,
};
/** Permanent exemptions from ui-rules and tokens (CONTRACTS §9.6). */
export const EXEMPT = [
  "app/tokens.css", "lib/og-tokens.ts", "app/global-error.tsx", "components/brand/**",
  "**/*.test.mjs", "lib/test-fixtures/**", "qa/**",
];

/** QA_PHASE as an integer 0-10, or null when unset (CI, plain `npm test`). */
export function phaseFromEnv(env = process.env) {
  if (env.QA_PHASE === undefined || env.QA_PHASE === "") return null;
  const n = Number(env.QA_PHASE);
  if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error(`QA_PHASE must be an integer 0-10, got "${env.QA_PHASE}"`);
  return n;
}
export const norm = (p) =>
  p.replace(/\\/g, "/").replace(/^\.?\//, "").replace(/^frontend\//, "").replace(/\/\([^/]+\)(?=\/)/g, "").replace(/^app\/\([^/]+\)\//, "app/");
/** The phase from which `check` fails in a legacy `file`, or null when the file is not legacy for that check. */
export function legacyPhase(file, check) {
  const f = norm(file);
  for (const [suffix, v] of Object.entries(LEGACY_FILES)) {
    if (f !== suffix && !f.endsWith("/" + suffix)) continue;
    if (typeof v === "number") return check === "register" ? null : v;
    return v[check] ?? null;
  }
  return null;
}
export function isExempt(file) {
  const f = norm(file);
  return EXEMPT.some((g) =>
    g.startsWith("**/") ? f.endsWith(g.slice(4)) : g.endsWith("/**") ? f.startsWith(g.slice(0, -2)) : f === g);
}
/** WARN or FAIL for one static violation. Without QA_PHASE (CI) legacy files warn and everything else fails. */
export function staticLevel(check, file, phase = phaseFromEnv()) {
  const lp = legacyPhase(file, check);
  if (lp !== null) return phase !== null && phase >= lp ? "FAIL" : "WARN";
  if (phase === null) return "FAIL";
  return phase >= (ENFORCE_FROM[check] ?? 0) ? "FAIL" : "WARN";
}
/** WARN or FAIL for one browser problem in `phase`. */
export function browserLevel(check, phase, ogKind = "other") {
  const from = check === "og" ? (OG_FROM[ogKind] ?? OG_FROM.other) : (ENFORCE_FROM[check] ?? 0);
  return phase >= from ? "FAIL" : "WARN";
}
/** Report one static violation: a WARN prints a `QA-WARN` line (collected by qa/run.mjs), a FAIL is returned. */
export function report(check, file, line, detail, phase = phaseFromEnv()) {
  const level = staticLevel(check, file, phase);
  const text = `${norm(file)}:${line} ${detail}`;
  if (level === "WARN") console.log(`QA-WARN ${check} ${text}`);
  return level === "FAIL" ? text : null;
}
