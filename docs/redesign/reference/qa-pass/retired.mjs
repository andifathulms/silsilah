// node retired.mjs : run in frontend/. Names and files the redesign retired (CONTRACTS §2.4, §4.1, §5.1 row 14, §11.1, §11.2).
// Phase 10 only (docs/redesign/10-qa.md). Scans app/, components/ and lib/ without tests and fixtures.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ALIASES = `accent-fill accent-fill-hover forest-900 forest-800 forest-700 forest-600 forest-500 forest-400 forest-tint
  gold-600 gold-500 gold-400 gold-100 gold-border cream parchment sand danger-soft danger-border pending-border
  surface-raised topbar-bg input-bg input-glass border-strong overlay canvas-dot person-male person-female person-neutral
  link-parent link-couple link-hi grad-hero grad-gold grad-forest shadow-sm shadow shadow-md shadow-lg ring
  r-xs r r-xl r-full t-2xs t-xs t-sm t-md t-base t-lg t-xl t-2xl t-3xl t-4xl ease ease-out gutter content-max appbar-h
  font-mono font-display font-body lp-deep lp-deep-2 lp-on-deep lp-on-deep-soft lp-on-deep-line bo-side c
  dur-reveal dur-arrive dur-tap ease-calm ease-settle`.trim().split(/\s+/);
const NAMES = [
  ["token alias (CONTRACTS §2.4)", new RegExp(`--(${ALIASES.join("|")})(?![\\w-])`)],
  ["legacy stylesheet", /tokens-legacy|globals\.css/],
  ["format wrapper of lib/people.ts", /import\s+(?:type\s+)?\{[^}]*\b(?:formatDate|formatPersonDate|lifespan|year|preciseYear|ageFrom)\b[^}]*\}\s+from\s+"[^"]*\/people(?:\.ts)?"/],
  ["legacy BottomSheet prop", /\b(?:onExpandedChange|expandLabel|collapseLabel)\b/],
  ["legacy component", /\b(?:ThemeToggle|LangToggle|PersonDetailPanel|GenderSwitch|AddRelativeForm|KinDemo|RevealOnce|FamilyOutline|PersonCombobox)\b|components\/(?:TopBar|Modal|Logo)\b|from "\.\/(?:TopBar|Modal|Logo)"/],
  ["legacy module or export", /lib\/(?:kinship|dates)"|\.\/(?:kinship|dates)(?:\.ts)?"|\b(?:kinStruct|fetchShareSummary|KIN_TERMS_V2|PHONE_QUERY)\b/],
  ["legacy storage key", /jejak:lastTrees|js-hero-v1|bl-viewed|silsilah_share_seen_|silsilah_share_hint_zoom/],
  ["legacy font", /fraunces|["'\s]Inter["',\s;]/i],
  ["never built", /family-chart|minimap|Putar ulang|data-reveal|danger-primary|["'`]\/(?:syarat|harga)["'`]/i],
  ["legacy class or key", /legacy-note|gender\.(?:other|unspecified)/],
];
const FILES = `app/globals.css app/tokens-legacy.css components/TopBar.tsx components/Modal.tsx components/Logo.tsx
  components/ThemeToggle.tsx components/LangToggle.tsx components/person-detail/PersonDetailPanel.tsx
  components/person-form/GenderSwitch.tsx components/relationship-form/AddRelativeForm.tsx components/landing/KinDemo.tsx
  components/landing/Pricing.tsx lib/kinship.ts lib/dates.ts components/ui/Sheet.tsx`.trim().split(/\s+/);

let hits = 0;
const hit = (text) => { hits++; console.log(text); };
for (const f of FILES) if (existsSync(f)) hit(`FILE ${f}`);
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== "test-fixtures") walk(p); continue; }
    if (!/\.(css|tsx?)$/.test(e.name)) continue;
    const src = readFileSync(p, "utf8");
    if (p === join("lib", "people.ts"))
      for (const m of src.matchAll(/export function (formatDate|formatPersonDate|lifespan|year|preciseYear|ageFrom)\b/g)) hit(`${p} wrapper still exported: ${m[1]}`);
    for (const [what, re] of NAMES)
      for (const m of src.matchAll(new RegExp(re.source, re.flags + "g")))
        hit(`${p}:${src.slice(0, m.index).split("\n").length} ${what}: ${m[0].trim().replace(/\s+/g, " ").slice(0, 80)}`);
  }
};
["app", "components", "lib"].forEach(walk);
console.log(hits ? `${hits} retired names left.` : "No retired names.");
process.exit(hits ? 1 : 0);
