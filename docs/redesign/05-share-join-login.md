# Phase 05: Share, join, login: the share link as the showcase, joining a tree, signing in

**Goal.** A relative who taps a link in the family's WhatsApp group sees a calm preview card, a cover with the
family's name, and then the tree, all readable without an account and without JavaScript. They can say "Saya yang
mana?", see how they are related to anyone, ask to join, or report a mistake. Invite codes lead through three short
steps into the tree, and signing in works with an email, with Google and after a forgotten password. One bundled-font
renderer draws the share, join and patungan preview cards. Source of truth: DECISIONS §9.1, §11.12, §11.13 and
§12.9-§12.18 over spec-share (DECISIONS §11.1 lists what in spec-share is void).

The phase is too big for one session, so it ships in five parts. Each part is one session, one branch and one PR
against `main`; a part starts only when the part before it is merged. Every part leaves `main` working.

| Part | Name | Branch | Tasks | Size | Commits |
|---|---|---|---|---|---|
| A | Preview cards, accounts and login | `redesign/05-share-join-login` | 1-6 | L, 1.5 days | 7 |
| B | Kinship engine and share backend | `redesign/05-kin-share-api` | 7-11 | M, 1 day | 5 |
| C | Share page: cover, tree and list | `redesign/05-share-page` | 12-16 | L, 1.5 days | 6 |
| D | Share page: person, kinship and asks | `redesign/05-share-person` | 17-21 | L, 1.5 days | 6 |
| E | Join and patungan previews | `redesign/05-join-pay` | 22-25 | M, 1 day | 5 |

- **Depends on:** phases 00-04 merged (CONTRACTS §1 row 05): primitives, `app/ui.css`, `lib/{breakpoints, motion,
  format, locale, errors, layers}.ts` and the QA kit (00); `people/privacy.py`, the redacted share payload with ranks
  and `coparents`, `Relationship.marriage_rank` (01); `TreeView`, `ZoomBar`, `Legend`, `lib/{tree-words, tree-lines,
  lineage, gates}.ts` (02); `LanguageChoice`, `SearchField` (03); `PersonPicker`, `GenderChoice`,
  `lib/person-search.ts` (04). Parts B-E each depend on the part before.
- **Branch:** the table above. Part A keeps CONTRACTS' name; the other four are new (Appendix 2).
- **Files touched (whole phase):**
  - New, backend: `backend/accounts/{display, usernames, emails}.py`, `backend/accounts/migrations/0003_accountprofile.py`,
    `backend/accounts/{throttle, test_identity, test_password_reset}.py`, `backend/silsilah/emails.py`,
    `backend/people/share_summary.py`, `backend/people/migrations/0021_sharelink_allow_join_requests.py`,
    `backend/people/tests/test_share_join.py`, `backend/trees/migrations/0012_joinrequest_from_share_link.py`,
    `backend/trees/tests/test_join_preview.py`.
  - New, frontend `lib/`: `og-tokens.ts`, `og-fonts/*.ttf`, `i18n-auth.ts`, `i18n-join.ts`, `family-title.ts`,
    `share-seen.ts`, `kin-path.ts`, `kin-words.ts`, `share-list.ts`, `join-server.ts`, `pay-server.ts`, `pay-words.ts`; tests
    `og-tokens`, `i18n-parity`, `login-next`, `family-title`, `share-seen`, `kin-path`, `kin-words`, `share-list`,
    `pay-words` (`.test.mjs`); `test-fixtures/{kin-structures, kin-build}.mjs`.
  - New, frontend components and routes: `components/chrome/SiteHeader.tsx`; `components/ui/Lightbox.tsx`;
    `components/share/{share.css, ShareShell.tsx, ShareState.tsx, ShareHeader.tsx, CoverActions.tsx,
    ShareTreeData.tsx, ShareList.tsx, FoundersLine.tsx, TreeFrameSkeleton.tsx, DeadLink.tsx, PickerSheet.tsx, PrivacySheet.tsx,
    SearchSheet.tsx, JoinSheet.tsx, FixSheet.tsx, SupportView.tsx}`; `app/login/{LoginForm.tsx, PasswordField.tsx, next.ts, lupa/page.tsx, lupa/ForgotForm.tsx,
    atur-ulang/page.tsx, atur-ulang/ResetForm.tsx}`; `app/join/CodeForm.tsx`;
    `app/join/[token]/{JoinFlow.tsx, opengraph-image.tsx}`; `app/pay/[token]/{PayView.tsx, opengraph-image.tsx}`;
    `docs/redesign/shots/05/**`.
  - Changed, backend: `accounts/{models, serializers, urls, views, tests}.py`, `silsilah/settings.py`,
    `people/{models, serializers, urls, views}.py`, `trees/{joining, models, serializers, urls, views}.py`.
  - Changed, frontend: `lib/{og-image.tsx, share-server.ts, share-family.ts, api.ts, types.ts, gates.ts, i18n.tsx,
    i18n-collab.ts, i18n-share.ts, format.ts}`, `components/members/JoinRequests.tsx`, `app/layout.tsx` (imports `share.css`), `next.config.js`, `app/qa/Gallery.tsx`,
    `app/{opengraph-image, twitter-image}.tsx`, `app/en/{opengraph-image, twitter-image}.tsx`,
    `app/blog/[slug]/opengraph-image.tsx`, `app/share/[token]/{page, opengraph-image}.tsx`, `app/login/page.tsx`,
    `app/join/page.tsx`, `app/join/[token]/page.tsx`, `app/pay/[token]/page.tsx`,
    `app/staf/bantuan/[id]/page.tsx`, `components/GoogleButton.tsx`,
    `components/share/{ShareView, ShareCover, PublicProfile, KinshipCard, ShareButton, ShareLinksPanel}.tsx`
    (rewritten), `docker-compose.yml` (one variable), `qa/routes.mjs` (rows).
  - Removed: nothing as a file. The `login.*` and `join.*` keys
    (Parts A, E); the Google Fonts fetch `loadFont`, `ogFonts` (Part A).
- **Size:** L, about 6.5 working days in five sessions, 29 commits.

**What does not change here:** the tree renderer (phase 02 owns `components/tree-view/**`; this phase only passes
props); the redaction rules (phase 01, `people/privacy.py`); the member workspace, its panel and search (03), the
composer (04); the landing page, its copy and its cards' wording (06: this phase only moves their image to the new
renderer); `/trees`, `/pay`, `/checkout` and their layouts (07: `/pay/[token]` is split into server and client files
and keeps its look); `lib/kinship.ts` and the member kinship sentence (08); `proposals/notify.py` (07). Expected to
look unfinished at the end of the phase: in-law, step and asuh relations answer "belum terhubung" until phase 08 sets
`GATES.kinAffinal` (§10 #10); the blog card keeps its old layout with the new fonts until 09; `/pay` keeps its old
body; the "Lihat pohon keluarga contoh" line on `/login` shows only where `NEXT_PUBLIC_DEMO_SHARE_URL` is set
(OWNER-INPUTS Part B).

## Before you start (every part)

1. Read, in this order: `CLAUDE.md`; `frontend/AGENTS.md`; `docs/redesign/README.md`; `docs/redesign/CONTRACTS.md`
   (it wins on every shared name; Appendix 2 of this file lists the names this phase adds and wins where CONTRACTS
   does not carry one yet); this header, this section and "Rules that bite"; then your part's block, its tasks and
   the sources its **Read** line names. Every part also reads DECISIONS §9.1, §11.1 (the spec-share rows), §11.12,
   §11.13, §12.7, §12.9, §12.12 and §12.16-§12.18. Where spec-share and DECISIONS differ, DECISIONS wins; where this
   file copies a value, use it as written here.
2. Next.js 16 changed APIs. Before using one, read its file in `frontend/node_modules/next/dist/docs/`:
   `01-app/03-api-reference/03-file-conventions/page.md` (`params` and `searchParams` are Promises),
   `01-app/03-api-reference/03-file-conventions/01-metadata/opengraph-image.md` ("Using Node.js runtime with local
   assets"), `01-app/03-api-reference/04-functions/{image-response, generate-metadata, cookies, headers, use-router,
   use-search-params}.md`, `01-app/03-api-reference/05-config/01-next-config-js/output.md` ("Caveats"),
   `01-app/01-getting-started/05-server-and-client-components.md`, `01-app/02-guides/{streaming, lazy-loading,
   preventing-flash-before-hydration}.md`.
3. Branch from an up-to-date `main`: `git switch main && git pull --ff-only && git switch -c <your part's branch>`.
4. Baseline on the new branch, before any edit (every line must pass):
   ```sh
   cd frontend
   npm test && npm run typecheck
   QA_PHASE=04 npm run qa        # last line must be "Gate passed."; from Part B on use QA_PHASE=05
   ```
   If the baseline fails on `main`, stop and describe it in the PR description; do not repair another phase's failure.
   Part A starts at `QA_PHASE=04` because at 05 the static rules fail on the two OG files that its Task 1 rewrites.
5. Before-shots (Parts A, C, D, E; the fictional QA seed only). Append the part's rows (the list in its block, exactly
   as CONTRACTS §9.5 gives them) to `frontend/qa/routes.mjs`, then:
   ```sh
   cd frontend
   QA_PHASE=05 npm run qa -- --before --only <rows>
   QA_PHASE=05 npm run qa -- --copy-shots --before --only <rows>   # → docs/redesign/shots/05/before/
   git restore qa/routes.mjs
   ```
   The JPEGs go into the part's last commit. The rows are added for good in the task that says so, with the page they
   test. A row that today's page cannot open is left out of `--only`; say so in the PR.
6. End of every part: `QA_PHASE=05 npm run qa` ends with `Gate passed.`; then (Parts A, C, D, E)
   `QA_PHASE=05 npm run qa -- --copy-shots --only <rows>` and the last commit
   `docs(redesign): phase 05 screenshots (Part X)` with `docs/redesign/shots/05/`. Paste `qa/out/report.md` into the PR.
   A run with `--only` skips the node tests and every site check (`budget-share`, `theme`, `og`, …): they run only in the full gate.
7. Data: only the QA seed (CONTRACTS §9.4) on the QA stack (`cd frontend && npm run qa:stack`, then
   `http://127.0.0.1:3200`). The dev database holds real families: never open, query, seed or screenshot it.

**Rules that bite in this phase:**

- **Redaction is the server's.** The share payload arrives redacted (§11.13). Never add a field that tells a visitor
  something was hidden ("cerai", "angkat", "tanggal disembunyikan" on one person). Public words: living people show
  "Masih hidup"; a living child keeps one set of parents; an omitted ended marriage shows as two co-parents without any
  marriage word. The founders line carries years of deceased people only.
- **The anonymous endpoints stay anonymous.** `PublicShareView` and the summary keep `authentication_classes = []`.
  Only the new join-request endpoint requires sign-in. Never return a username or an email to a visitor: people are
  named by `display_name` or first name.
- **Count every wrong code once.** A `/join/[token]` page render asks the API from the Next server, so the caller's
  address must be forwarded (`X-Forwarded-For`) or one visitor's mistakes lock out everyone. Look a code up once per
  render (React `cache()`).
- **One `h1` per state.** On the share page the `h1` is the cover title while the cover shows and the top bar's family
  name afterwards. The cover title uses `--t-cover` (§12.12); every other page `h1` is 28/34 under 760 px, 32/38 above.
- **One filled button per screen** (`one-filled`): cover "Lihat pohon keluarga"; person sheet "Minta bergabung"; each
  join step its one action. A modal sheet or dialog counts on its own.
- **Always light:** `/login/**`, `/join/**`, `/pay/**` and the share cover. The share tree follows the device with no
  toggle: no theme item in `⋯`, and `silsilah_theme` is never read there.
- **No arrival animation but one.** The cover is static and opaque on its first frame. The tree reveals itself once
  per session (`TreeView variant="share"` does it when it mounts), so mount `TreeView` only when the cover is leaving
  or gone. Motion values come from tokens (CONTRACTS §2.6); reduced motion shows the final state at once.
- **Never on the share page:** a minimap, hint chips, `FamilyOutline`, "Putar ulang", a theme switch, "Hanya-baca",
  uppercase kickers, brass, count-ups (CONTRACTS §11.2).
- **Errors have two looks (BOARDS §12 G19).** Field validation (required, email taken, short password) uses
  `Field error` (danger colour, `circle-alert`). Outcomes (wrong password, wrong or expired code, too many tries) use
  the info block of `share.css` (`.outcome`). Never print a raw API message: `humanizeError`/`fieldErrors`.
- **No hex in `.ts`/`.tsx`** except `lib/og-tokens.ts`; no `toLocale*`; no `@/` import in a tested module.
- **Every string in both dictionaries.** Indonesian exactly as given; English from spec-share §5.1 and its "EN
  sentences" list, else a literal translation.

---

## Part A: Preview cards, accounts and login

- **Depends on:** phases 00-04 merged.
- **Branch:** `redesign/05-share-join-login`.
- **Files touched:** new `frontend/lib/{og-tokens.ts, og-tokens.test.mjs, i18n-auth.ts}`, `frontend/lib/og-fonts/*.ttf`,
  `frontend/components/chrome/SiteHeader.tsx`, `frontend/components/share/share.css`, `frontend/app/login/LoginForm.tsx`,
  `frontend/app/login/lupa/{page, ForgotForm}.tsx`, `frontend/app/login/atur-ulang/{page, ResetForm}.tsx`,
  `backend/accounts/{display, usernames, emails, test_identity, test_password_reset}.py`,
  `backend/accounts/migrations/0003_accountprofile.py`, `backend/silsilah/emails.py`; changed
  `frontend/lib/{og-image.tsx, api.ts, types.ts, i18n.tsx}`, the six OG image routes, `frontend/next.config.js`,
  `frontend/app/{layout.tsx, login/page.tsx, qa/Gallery.tsx}`, `frontend/components/GoogleButton.tsx`,
  `frontend/qa/routes.mjs`, `docker-compose.yml`, `backend/accounts/{models, serializers, urls, views, tests}.py`,
  `backend/silsilah/settings.py`.
- **Size:** L (1.5 days), 7 commits.
- **What does not change here:** `/share`, `/join` and `/pay` pages (Parts C-E). `/join` keeps its old look and still
  stores a plain string in `silsilah_pending_invite`; the new login reads both forms.

**Read (Part A):** spec-share §1.1 (the OG paragraph), §4 (all), §5.1 (last paragraph, the English sentences), §5.5;
DECISIONS §4.5, §9 rows 1, 3, 6, 11, 30, §11.8, §11.19, §11.21, §11.22, §12.9 (Masuk), §12.12 (disabled with a
reason), §12.18 (Masuk); CONTRACTS §4.2, §5.1, §6.3, §6.4, §7, §8; BOARDS §4.3 and §8.4; today's
`frontend/app/login/page.tsx`, `frontend/components/GoogleButton.tsx`, `backend/accounts/*.py`.

**Rows of this part** (CONTRACTS §9.5): `login` `/login`, `login-register` `/login?mode=register`, `login-forgot`
`/login/lupa`; account none, theme L, `from` 05. Before-shots: `login,login-register` (`/login/lupa` does not exist
yet).

## Task 1: One OG renderer with bundled fonts (Part A, commit 1)

### 1.1 What
One server-side renderer, `ogCard`, for every 1200 x 630 card: flat `--deep`, sentence case, digits in Literata, every
word inside the square WhatsApp crops to. Fonts come from the repo. The share and landing cards move to it now
(join and pay in Task 25); the blog card keeps its layout and only swaps fonts.

### 1.2 Where
New `frontend/lib/og-tokens.ts`, `frontend/lib/og-tokens.test.mjs`, `frontend/lib/og-fonts/` (six files). Rewritten
`frontend/lib/og-image.tsx`, `frontend/app/share/[token]/opengraph-image.tsx`. Changed
`frontend/app/blog/[slug]/opengraph-image.tsx`, `frontend/next.config.js`. Unchanged callers: `app/opengraph-image.tsx`,
`app/twitter-image.tsx`, `app/en/opengraph-image.tsx`, `app/en/twitter-image.tsx` (they call `renderOgImage`).

### 1.3 How
1. `mkdir -p frontend/lib/og-fonts && cp docs/redesign/reference/fonts/og/*.ttf frontend/lib/og-fonts/` (Literata 600,
   Atkinson Hyperlegible Next 500 and 600; latin and latin-ext; both OFL). Never download fonts in code.
2. `frontend/lib/og-tokens.ts`:
   ```ts
   // Hex values for the share images, which Satori draws without CSS variables. Each equals a token of app/tokens.css
   // (light :root block); lib/og-tokens.test.mjs fails when one drifts.
   export const DEEP = "#123F2C"; // --deep
   export const ON_DEEP = "#F1F5EF"; // --on-deep
   export const ON_DEEP_SOFT = "#C6D8CB"; // --on-deep-soft
   export const LEAF_ON_DEEP = "#62C281"; // the mark's diamond on deep (dark --leaf)
   export const MOTIF_ON_DEEP = { stroke: ON_DEEP_SOFT, opacity: 0.22 } as const; // Garis Keluarga on deep (§6.3)
   export const TRACK_OPACITY = 0.25; // progress track: ON_DEEP_SOFT at 25 %
   ```
3. `frontend/lib/og-tokens.test.mjs`: read `app/tokens.css`; take the theme-free/light values of `--deep`,
   `--on-deep`, `--on-deep-soft` (the first declaration of each name) and the dark value of `--leaf` (the declaration
   inside the `[data-theme="dark"]` block); assert, ignoring case, that they equal `DEEP`, `ON_DEEP`, `ON_DEEP_SOFT`
   and `LEAF_ON_DEEP`. One test: `og-tokens: the card colours equal app/tokens.css`.
4. `frontend/lib/og-image.tsx`, the whole file:
   ```tsx
   import { readFile } from "node:fs/promises";
   import { join } from "node:path";
   import { ImageResponse } from "next/og";
   import { DEEP, LEAF_ON_DEEP, MOTIF_ON_DEEP, ON_DEEP, ON_DEEP_SOFT, TRACK_OPACITY } from "./og-tokens";
   import { LANDING, type LandingLocale } from "./landing-copy";
   import { SITE_URL } from "./site";

   /** The one renderer of every 1200 x 630 preview card (DECISIONS §9.1, §11.21): flat --deep, everything that matters
    * inside the centre 630 square WhatsApp crops to, every line with a digit set in Literata. Fonts ship in the repo;
    * nothing is fetched. */
   export const OG_SIZE = { width: 1200, height: 630 };
   export const OG_CONTENT_TYPE = "image/png";
   export const OG_HOST = SITE_URL.replace(/^https?:\/\//, "");

   export interface OgCardInput {
     label?: string; // "Pohon keluarga"
     title: string; // at most two lines (three with titleLines)
     titleLines?: 2 | 3;
     note?: string; // one line under the title: "Dewi mengundang Anda"
     stats?: string; // "12 orang · 4 generasi · sejak 1940"
     founders?: { label: string; names: string[]; more?: string }; // first name, the drawn "=", the others with " · "
     progress?: { pct: number; words: string }; // patungan
     foot?: string; // "Paket Keluarga · 1 tahun untuk seluruh keluarga"
   }

   // Two files per face: "… Ext" answers for letters the latin file lacks (Satori walks the family list per glyph).
   export const SERIF = "Literata, Literata Ext";
   export const SANS = "Atkinson, Atkinson Ext";
   const COLUMN = 570; // x 315-885

   type FontSpec = { name: string; file: string; weight: 500 | 600 };
   // Whole paths: the QA check `og` reads the first one from this file.
   const FONTS: FontSpec[] = [
     { name: "Literata", file: "lib/og-fonts/literata-600-latin.ttf", weight: 600 },
     { name: "Atkinson", file: "lib/og-fonts/atkinson-500-latin.ttf", weight: 500 },
     { name: "Atkinson", file: "lib/og-fonts/atkinson-600-latin.ttf", weight: 600 },
     { name: "Literata Ext", file: "lib/og-fonts/literata-600-latin-ext.ttf", weight: 600 },
     { name: "Atkinson Ext", file: "lib/og-fonts/atkinson-500-latin-ext.ttf", weight: 500 },
     { name: "Atkinson Ext", file: "lib/og-fonts/atkinson-600-latin-ext.ttf", weight: 600 },
   ];

   /** A TrueType or OpenType file; anything else must fail the build, not the share. */
   function isFont(data: Buffer): boolean {
     const tag = data.length < 12 ? 0 : data.readUInt32BE(0);
     return tag === 0x00010000 || tag === 0x4f54544f || tag === 0x74727565;
   }

   /** For the legacy blog card (phase 09 moves it to ogCard). */
   export const OG_FONTS = Promise.all(
     FONTS.map(async ({ name, file, weight }) => {
       const data = await readFile(join(process.cwd(), file));
       if (!isFont(data)) throw new Error(`${file} is not a font`);
       return { name, data, weight, style: "normal" as const };
     })
   );

   const family = (text: string) => (/\d/.test(text) ? SERIF : SANS);
   /** "a…" at most n characters. */
   const cut = (text: string, n: number) => (text.length > n ? `${text.slice(0, n - 1).trimEnd()}…` : text);
   const titleSize = (n: number): [number, number] => (n <= 22 ? [60, 64] : n <= 40 ? [52, 58] : [44, 50]);

   function Mark({ size }: { size: 16 | 32 | 48 }) {
     if (size === 16)
       return (
         <svg width="16" height="16" viewBox="0 0 16 16">
           <rect x="1" y="2" width="5" height="5" rx="0.75" fill={ON_DEEP} />
           <circle cx="12.5" cy="4.5" r="2.5" fill={ON_DEEP} />
           <path d="M6 4.5H10M8 4.5V9.5" stroke={ON_DEEP} strokeWidth="1.5" strokeLinecap="round" />
           <path d="M8 9.5 11 12.5 8 15.5 5 12.5Z" fill={LEAF_ON_DEEP} />
         </svg>
       );
     return (
       <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={ON_DEEP} strokeLinecap="round" strokeLinejoin="round">
         <rect x="2" y="4" width="10" height="10" rx="1.5" strokeWidth="2" />
         <circle cx="25" cy="9" r="5" strokeWidth="2" />
         <path d="M13 7.5H19M13 10.5H19" strokeWidth="1.5" />
         <path d="M16 10.5V19" strokeWidth="2" />
         <path d="M16 19.5 21.5 25 16 30.5 10.5 25Z" fill={LEAF_ON_DEEP} stroke="none" />
       </svg>
     );
   }

   function Fragment() {
     return (
       <svg
         width="360"
         height="240"
         viewBox="0 0 180 120"
         fill="none"
         stroke={MOTIF_ON_DEEP.stroke}
         strokeWidth="0.75"
         strokeLinecap="round"
         strokeLinejoin="round"
         style={{ position: "absolute", top: 24, right: 24, opacity: MOTIF_ON_DEEP.opacity }}
       >
         <path d="M24 8.25H156M24 11.75H156M90 12V52M24 52H156M24 52V82M90 52V82M156 52V80" />
         <rect x="13" y="82" width="22" height="22" rx="2" />
         <circle cx="90" cy="93" r="11" />
         <path d="M156 80L169 93L156 106L143 93Z" />
       </svg>
     );
   }

   const Equals = () => (
     <svg width="28" height="10" viewBox="0 0 28 10" style={{ margin: "0 10px" }}>
       <path d="M0 2H28M0 8H28" stroke={ON_DEEP_SOFT} strokeWidth="2" />
     </svg>
   );

   function Line({ text, size, weight = 600, color = ON_DEEP_SOFT, top }: { text: string; size: number; weight?: 500 | 600; color?: string; top: number }) {
     const serif = family(text) === SERIF;
     return (
       <div style={{ display: "flex", marginTop: top, maxWidth: COLUMN, fontFamily: family(text), fontWeight: serif ? 600 : weight, fontSize: size, lineHeight: `${Math.round(size * 1.3)}px`, color, textAlign: "center" }}>
         {text}
       </div>
     );
   }

   export async function ogCard(input: OgCardInput): Promise<ImageResponse> {
     const lines = input.titleLines ?? 2;
     const title = cut(input.title, lines === 3 ? 90 : 60);
     const [fs, lh] = lines === 3 ? [46, 52] : titleSize(title.length);
     const f = input.founders;
     return new ImageResponse(
       (
         <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative", background: DEEP, color: ON_DEEP, fontFamily: SANS }}>
           <Fragment />
           <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 40 }}>
             <Mark size={32} />
             <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 26, lineHeight: "28px", color: ON_DEEP }}>Jejak Silsilah</div>
           </div>
           {input.label && <Line text={input.label} size={22} top={0} />}
           <div style={{ display: "block", marginTop: input.label ? 12 : 0, maxWidth: COLUMN, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: fs, lineHeight: `${lh}px`, color: ON_DEEP, lineClamp: lines }}>
             {title}
           </div>
           {input.note && <Line text={input.note} size={24} weight={500} color={ON_DEEP} top={16} />}
           {input.stats && <Line text={input.stats} size={28} top={24} />}
           {f && f.names.length > 0 && (
             <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 24 }}>
               <Line text={f.label} size={22} weight={500} top={0} />
               <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", marginTop: 8, maxWidth: COLUMN, fontFamily: SERIF, fontWeight: 600, fontSize: 28, lineHeight: "36px", color: ON_DEEP }}>
                 <div style={{ display: "flex" }}>{f.names[0]}</div>
                 {f.names.length > 1 && <Equals />}
                 {f.names.length > 1 && <div style={{ display: "flex" }}>{[...f.names.slice(1), ...(f.more ? [f.more] : [])].join(" · ")}</div>}
               </div>
             </div>
           )}
           {input.progress && (
             <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 32 }}>
               <svg width="520" height="8" viewBox="0 0 520 8">
                 <rect width="520" height="8" rx="4" fill={ON_DEEP_SOFT} opacity={TRACK_OPACITY} />
                 <rect width={Math.round((520 * Math.min(100, Math.max(0, input.progress.pct))) / 100)} height="8" rx="4" fill={ON_DEEP} />
               </svg>
               <Line text={input.progress.words} size={24} color={ON_DEEP} top={16} />
             </div>
           )}
           {input.foot && <Line text={input.foot} size={22} weight={500} top={12} />}
           <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 40 }}>
             <Mark size={16} />
             <div style={{ fontFamily: family(OG_HOST), fontWeight: family(OG_HOST) === SERIF ? 600 : 500, fontSize: 22, lineHeight: "28px", color: ON_DEEP_SOFT }}>{OG_HOST}</div>
           </div>
         </div>
       ),
       { ...OG_SIZE, fonts: await OG_FONTS }
     );
   }

   /** The landing card in one language, and the card of a dead invitation or patungan; phase 06 gives it its own layout. */
   export function renderOgImage(locale: LandingLocale) {
     return ogCard({ title: LANDING[locale].meta.ogTitle, titleLines: 3 });
   }
   ```
   This code was rendered with the repo's `next/og`: every card is 42-64 KB, and all text stays inside x 338-870,
   y 81-547.
5. `frontend/app/share/[token]/opengraph-image.tsx` (founders come with Task 16, when the API has them):
   ```tsx
   import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og-image";
   import { fetchShareSummary } from "@/lib/share-server";

   export const size = OG_SIZE;
   export const contentType = OG_CONTENT_TYPE;
   export const alt = "Pohon keluarga di Jejak Silsilah";

   export default async function Image({ params }: { params: Promise<{ token: string }> }) {
     const { token } = await params;
     const s = await fetchShareSummary(token);
     if (!s) return ogCard({ title: "Pohon keluarga" });
     return ogCard({
       label: s.scope === "branch" ? "Satu cabang pohon keluarga" : "Pohon keluarga",
       title: s.tree_name,
       stats: s.people
         ? [`${s.people} orang`, s.generations ? `${s.generations} generasi` : "", s.since ? `sejak ${s.since}` : ""].filter(Boolean).join(" · ")
         : "Pohon keluarga yang baru dimulai",
     });
   }
   ```
6. Blog card: replace the import of `loadFont, ogFonts` by `OG_FONTS, SANS, SERIF`; delete the `Promise.all` of
   `loadFont`; `fontFamily: SANS` on the root, `fontFamily: SERIF` with `fontWeight: 600` on the title; `fonts: await
   OG_FONTS` in the options. Nothing else (phase 09 rebuilds it; `LEGACY_FILES` covers its old rules until then).
7. `frontend/next.config.js`: the standalone build must ship the font files for every image route (`output.md`,
   "Caveats"). Add to `nextConfig`: `outputFileTracingIncludes: { "/**": ["./lib/og-fonts/*.ttf"] },` with the comment
   `// The preview cards read these at run time (lib/og-image.tsx).`

### 1.4 Acceptance
- `grep -rn "fonts.googleapis\|Fraunces\|radial-gradient\|textTransform" frontend/lib/og-image.tsx frontend/app/share`
  prints nothing; `grep -rn "loadFont\|ogFonts" frontend/app frontend/lib` prints nothing.
- After `npm run build`, `ls frontend/.next/standalone/lib/og-fonts | wc -l` prints 6 (if the standalone folder nests
  the project in a subfolder, the same six files are beside its `server.js`).
- On the QA stack `curl -so qa/out/og.png -w '%{http_code} %{size_download}\n' http://127.0.0.1:3200/share/contoh-rahman/opengraph-image`
  answers `200` and under 150000 bytes; the same for `/opengraph-image` and `/en/opengraph-image`. (Next may add a
  hash to the path: take the URL from the page's `og:image` meta tag.)
- The share card shows "Keluarga Besar Rahman" on two lines and "12 orang · 4 generasi · sejak 1940" with a
  plain zero (board OG, card 2).
- `QA_PHASE=05 npm test` passes: the two `LEGACY_FILES` entries of phase 05 hold no violation any more.

### 1.5 Verify
```sh
cd frontend && QA_PHASE=05 npm test && npm run typecheck && npm run build
```

## Task 2: Who you are: display names, email login, Google linking (Part A, commit 2)

### 2.1 What
People sign in with an email or a username, sign up with a name, an email and a password, and are shown by name,
never by username. Every refusal carries a code. Google links to a password account once that account has proved
its address (spec-share §4.1).

### 2.2 Where
New `backend/accounts/{display, usernames, test_identity}.py`, `backend/accounts/migrations/0003_accountprofile.py`.
Changed `backend/accounts/{models, serializers, views}.py`; `frontend/lib/types.ts`, `frontend/lib/api.ts`.

### 2.3 How
The backend of Tasks 2 and 3 was written and tested for this plan; the files are in
`docs/redesign/reference/backend/accounts/`. Copy them, do not retype them.
1. Copy `display.py`, `usernames.py`, `serializers.py` and `test_identity.py` to `backend/accounts/`, and
   `0003_accountprofile.py` to `backend/accounts/migrations/`. Nothing in phases 00-04 edits these files; if
   `git log --oneline -- backend/accounts` shows a commit of this redesign, merge by hand instead and say so in the PR.
   - `display_name(user)`: first + last name, else the email's local part tidied ("Dinda Raka"), else "Pengguna". For
     signed-in members. `public_name(user)`: first + last name, else `""`. For visitors without an account (share,
     invitations): it never derives anything from an email.
   - `register_errors(data)` returns `{field: [code]}` with the codes of CONTRACTS §6.3; `password_too_similar` is
     reported as `password_too_common`.
   - `find_by_credentials(identifier, password)`: `@` means email (any case), otherwise username.
2. `backend/accounts/models.py`: add `from django.utils import timezone` and append
   ```python
   class AccountProfile(models.Model):
       """Facts about an account that Django's User has no field for. `email_verified_at` is set when the user proved
       they receive mail at `user.email` (a used reset link, or a Google sign-in); only then may Google be linked to a
       password account."""

       user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="account_profile")
       email_verified_at = models.DateTimeField(null=True, blank=True)

       @classmethod
       def mark_verified(cls, user):
           profile, _ = cls.objects.get_or_create(user=user)
           if not profile.email_verified_at:
               profile.email_verified_at = timezone.now()
               profile.save(update_fields=["email_verified_at"])
   ```
3. `backend/accounts/views.py`: take the reference `views.py` without its password-reset half in this commit: leave out
   the `emails`, `throttle`, token-generator and base64 imports, `password_codes`, `_user_for_link`, `LINK_INVALID` and
   the three `PasswordReset*` views (Task 3 adds them). It gives: `invalid(fields)` → 400 `{"detail", "code":
   "invalid", "<field>": ["<code>"]}`; `signed_in(user, http, **extra)`; login 400 `invalid_credentials`, 403 `inactive`
   (only with the right password); Google 409 `email_taken` unless the account is verified and has no Google identity yet.
   The old client's `{"username", "password"}` body keeps working.
4. Frontend types and client, so the old login page keeps compiling until Task 5:
   - `lib/types.ts` `User`: add `display_name: string`.
   - `lib/api.ts`: `login: (body: { identifier: string; password: string })`, `register: (body: { name: string; email:
     string; password: string })`; in today's `app/login/page.tsx` change the two calls to `{ identifier: username,
     password }` and `{ name: username, email, password }` (Task 5 replaces the page).

### 2.4 Acceptance
- `python manage.py test accounts` passes; `test_identity.py` covers: email in any case, username, old `username` body,
  one answer for wrong and unknown, inactive only with the right password, register codes, Google link / refuse.
  Today's `GoogleLoginTests` pass unchanged (`created` is still in the Google response).
- `python manage.py makemigrations --check --dry-run` prints "No changes detected".
- `grep -rn "_username_from\|LoginSerializer\|RegisterSerializer" backend --include='*.py'` prints nothing.

### 2.5 Verify
```sh
cd backend && .venv/bin/python manage.py test accounts && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
cd ../frontend && npm run typecheck
```

## Task 3: Password reset and the one email template (Part A, commit 3)

### 3.1 What
"Lupa kata sandi?" by email: a link that works once and for two hours, one answer whether or not the address exists,
and the one email template every later email uses (DECISIONS §11.22; spec-share §4.4).

### 3.2 Where
New `backend/silsilah/emails.py`, `backend/accounts/{emails, throttle, test_password_reset}.py`. Changed
`backend/accounts/{views, urls}.py`, `backend/silsilah/settings.py`; `frontend/lib/api.ts`, `frontend/next.config.js`.

### 3.3 How
1. Copy `docs/redesign/reference/backend/silsilah/emails.py` to `backend/silsilah/emails.py`: `send_email(to, subject,
   paragraphs, button=None) -> bool`. Text part plus HTML: wordmark `{FRONTEND_URL}/email/wordmark.png` (phase 00), 16/24
   system sans, one `#175A3E` button, digits in Georgia, sign-off "Salam,\nJejak Silsilah". It logs and returns `False`
   on failure. Leave `proposals/notify.py` alone (phase 07).
2. Copy `emails.py`, `throttle.py`, `test_password_reset.py` and `urls.py` from
   `docs/redesign/reference/backend/accounts/`, and complete `views.py` to the reference file (now byte for byte: check
   with `cmp`).
   - Request: always 204. At most 3 emails per address and 10 requests per visitor per hour (cache keys
     `pwreset:email:{sha1}`, `pwreset:ip:{ip}`); above that 204 and nothing sent.
   - Emails: subject "Atur ulang kata sandi Jejak Silsilah" with the button "Atur ulang kata sandi"; an account without a
     password gets "Akun Anda memakai Masuk dengan Google" instead.
   - Confirm: new password, `email_verified_at` set, every old token deleted, a new one returned.
3. `backend/silsilah/settings.py`, above `LANGUAGE_CODE`: `PASSWORD_RESET_TIMEOUT = 2 * 60 * 60  # reset links last two hours`.
4. `frontend/lib/api.ts` (names from CONTRACTS §4.2; use the file's `request` helper and its way to send no token):
   ```ts
   requestPasswordReset: (email: string) => request<void>("/auth/password-reset/", { method: "POST", body: JSON.stringify({ email }) }),
   checkPasswordReset: (uid: string, token: string) =>
     request<{ ok: true }>(`/auth/password-reset/check/?${new URLSearchParams({ uid, token })}`),
   confirmPasswordReset: (uid: string, token: string, password: string) =>
     request<{ token: string; user: User }>("/auth/password-reset/confirm/", { method: "POST", body: JSON.stringify({ uid, token, password }) }),
   ```
5. `frontend/next.config.js`: add `"/login/:path*"` after `"/login"` in `NOINDEX_PATHS`.

### 3.4 Acceptance
- `python manage.py test accounts` passes (31 tests in the app: 12 of today, 11 identity, 8 reset).
- `cmp docs/redesign/reference/backend/accounts/views.py backend/accounts/views.py` prints nothing.
- On the QA stack a request for `citra@example.com` prints one email in the backend console; its link opens
  `/login/atur-ulang?uid=…&token=…`.

### 3.5 Verify
```sh
cd backend && .venv/bin/python manage.py test accounts
cd ../frontend && npm run typecheck
```

## Task 4: SiteHeader focused, `share.css` and the auth strings (Part A, commit 4)

### 4.1 What
The header of every focused page (Masuk, Gabung, and from phase 07 Bayar), the stylesheet this phase owns, and the
`auth.*` strings.

### 4.2 Where
New `frontend/components/chrome/SiteHeader.tsx`, `frontend/components/share/share.css`, `frontend/lib/i18n-auth.ts`.
Changed `frontend/app/layout.tsx` (the CSS import), `frontend/lib/i18n.tsx` (merge), `frontend/app/qa/Gallery.tsx`.

### 4.3 How
1. `components/chrome/SiteHeader.tsx`:
   ```tsx
   import LanguageChoice from "@/components/chrome/LanguageChoice";
   import Wordmark from "@/components/brand/Wordmark";

   /** The top bar of pages that are not the workspace. Phase 06 adds "public", phase 07 "app". */
   export default function SiteHeader({ variant }: { variant: "focused" }) {
     return (
       <header className={`site-header is-${variant}`} data-testid="site-header">
         <Wordmark href="/" />
         <LanguageChoice variant="button" />
       </header>
     );
   }
   ```
   `LanguageChoice variant="button"` (phase 03) is the 48 x 48 text button "EN" / "ID". Its `aria-label` becomes
   `t("lang.toEn")` / `t("lang.toId")`, keys this task adds (CONTRACTS §7.2).
2. `components/share/share.css`, imported in `app/layout.tsx` directly after `components/tree-view/tree.css` and the
   workspace stylesheet (surface files load last, CONTRACTS §2.1). Its first content:
   ```css
   /* Share, join and login (phase 05). Tokens only. */
   .site-header { box-sizing: border-box; height: 56px; display: flex; align-items: center; justify-content: space-between;
     gap: var(--s-2); padding: 0 12px 0 20px; background: var(--surface); border-bottom: 1px solid var(--border); }
   @media (min-width: 1024px) { .site-header { height: 64px; padding: 0 24px 0 32px; } }

   .flow { box-sizing: border-box; width: 100%; max-width: 480px; margin: 0 auto; padding: 20px 20px 24px;
     display: flex; flex-direction: column; gap: 16px; }
   .flow p { margin: 0; }
   .flow-head { display: flex; flex-direction: column; gap: 8px; }
   .flow-head h1, .flow-head h2 { margin: 0; text-wrap: balance; }
   .flow-head p { color: var(--ink-soft); }
   @media (min-width: 1024px) { .flow { padding-top: 10vh; } }

   /* An outcome, not a field mistake: wrong password, expired code, invitation waiting (BOARDS §12 G19). */
   .outcome { box-sizing: border-box; display: flex; align-items: flex-start; gap: 12px; padding: 12px 16px;
     border: 1px solid var(--info-edge); border-radius: var(--r-md); background: var(--info-tint); color: var(--info);
     font-size: var(--t-body); line-height: 24px; }
   .outcome > svg { flex: none; margin-top: 2px; }
   .outcome > div { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
   .outcome p { margin: 0; }

   .state-dot { width: 48px; height: 48px; border-radius: var(--r-pill); display: grid; place-items: center; }
   .state-dot.is-success { background: var(--success-tint); color: var(--success); }
   .state-dot.is-pending { background: var(--pending-tint); color: var(--pending); }

   .auth { min-height: 100dvh; display: flex; flex-direction: column; background: var(--bg); }
   .auth-story { display: none; }
   .auth-or { display: flex; align-items: center; gap: 12px; font-size: 14px; line-height: 20px; color: var(--muted); }
   .auth-or::before, .auth-or::after { content: ""; flex: 1 1 auto; height: 1px; background: var(--border); }
   .auth-google:not([data-shown]) { display: none; }
   .auth-google { display: flex; justify-content: center; min-height: 44px; }
   .auth-fields { display: flex; flex-direction: column; gap: 16px; }
   .auth-fields.is-switch { animation: auth-in var(--dur-state) var(--ease-enter) both; }
   @keyframes auth-in { from { opacity: 0; transform: translateY(4px); } }
   .label-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 20px; }
   .label-row label { font: 600 var(--t-label)/var(--lh-label) var(--font-sans); color: var(--ink-soft); }
   .label-row .btn { margin: -14px -8px -14px 0; }
   .pw { position: relative; display: block; }
   .pw .input { width: 100%; padding-right: 136px; }
   .pw .btn { position: absolute; top: 0; right: 4px; }
   .auth-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 8px; color: var(--ink-soft); }

   @media (min-width: 1024px) {
     .auth.has-story { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
     .auth.has-story .auth-story { box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between;
       gap: 48px; padding: 64px; background: var(--surface-2); }
     .auth.has-story .auth-form { position: relative; display: flex; flex-direction: column; justify-content: center; }
     .auth.has-story .site-header { position: absolute; top: 16px; right: 24px; height: 48px; padding: 0; border: 0; background: transparent; }
     .auth.has-story .site-header > :first-child { display: none; }
     .auth.has-story .flow { width: 440px; padding: 0; gap: 20px; }
     .auth .btn-lg { min-height: var(--h-control); }
   }
   .story-body { display: flex; flex-direction: column; gap: 32px; max-width: 520px; }
   .story-body h2 { margin: 0; font: 600 32px/38px var(--font-serif); }
   .story-body .story-line { margin: 8px 0 12px; font: 400 20px/30px var(--font-serif); color: var(--ink-soft); }
   .story-body p, .story-body ul { margin: 0; }
   .story-body ul { padding: 0; list-style: none; display: flex; flex-direction: column; gap: 24px; }
   .story-body li { display: flex; align-items: flex-start; gap: 16px; color: var(--ink-soft); }
   .story-body li strong { display: block; margin-bottom: 4px; font-weight: 600; color: var(--ink); }
   .story-body li svg { flex: none; margin-top: 2px; }
   ```
   The reduced-motion rule of `ui.css` covers `auth-in`; if it does not name it, wrap that one declaration in
   `@media (prefers-reduced-motion: no-preference)`.
3. `lib/i18n-auth.ts`, exporting `authId` and `authEn` (`Record<string, string>`), spread into `DICTS.id` and `DICTS.en`
   in `lib/i18n.tsx` after the collab dictionaries:

   | Key | id | en |
   |---|---|---|
   | `auth.titleLogin` / `auth.titleRegister` | Masuk ke Jejak Silsilah / Buat akun | Sign in to Jejak Silsilah / Create an account |
   | `auth.subLogin` / `auth.subRegister` | Lanjutkan menyusun pohon keluarga Anda. / Gratis, kurang dari satu menit. | Keep building your family tree. / Free, in under a minute. |
   | `auth.tabs` | Masuk atau daftar | Sign in or sign up |
   | `auth.tabLogin` / `auth.tabRegister` | Masuk / Daftar | Sign in / Sign up |
   | `auth.or` | atau dengan email | or with email |
   | `auth.identifier` / `auth.name` / `auth.email` / `auth.password` | Email atau nama pengguna / Nama Anda / Email / Kata sandi | Email or username / Your name / Email / Password |
   | `auth.pwHint` | Minimal 8 karakter. | At least 8 characters. |
   | `auth.show` / `auth.hide` | Tampilkan / Sembunyikan | Show / Hide |
   | `auth.showLabel` / `auth.hideLabel` | Tampilkan kata sandi / Sembunyikan kata sandi | Show password / Hide password |
   | `auth.forgot` | Lupa kata sandi? | Forgot your password? |
   | `auth.submitLogin` / `auth.submitRegister` | Masuk / Buat akun | Sign in / Create account |
   | `auth.busy` | Memproses… | Working… |
   | `auth.haveCode` / `auth.enterCode` | Punya kode undangan? / Masukkan kode | Have an invite code? / Enter it |
   | `auth.sample` / `auth.sampleLink` | Ingin melihat contohnya? / Lihat pohon keluarga contoh | Want to see an example? / View a sample family tree |
   | `auth.demo` | Pakai akun demo | Use the demo account |
   | `auth.invited` | Anda diundang ke {tree}. Daftar atau masuk, lalu Anda kembali ke undangan. | You're invited to {tree}. Sign up or sign in, and you'll come back to the invitation. |
   | `auth.invitedNoName` | Anda punya undangan. Daftar atau masuk, lalu Anda kembali ke undangan. | You have an invitation. Sign up or sign in, and you'll come back to it. |
   | `auth.resetLink` | Atur ulang kata sandi | Reset your password |
   | `auth.googleFailed` | Masuk dengan Google gagal. Coba lagi, atau masuk dengan email. | Google sign-in failed. Try again, or use your email. |
   | `auth.inApp` | Masuk dengan Google tidak bisa dibuka dari dalam WhatsApp. Buka halaman ini di Chrome atau Safari, atau masuk dengan email di bawah. | Google sign-in can't open inside WhatsApp. Open this page in Chrome or Safari, or use your email below. |
   | `auth.openChrome` / `auth.copyPage` | Buka di Chrome / Salin tautan halaman | Open in Chrome / Copy the page link |
   | `auth.pageCopied` | Tautan tersalin. Tempel di Safari atau Chrome. | Link copied. Paste it in Safari or Chrome. |
   | `auth.storyTitle` | Setiap keluarga punya cerita. | Every family has a story. |
   | `auth.storyLine` | Mulailah menuliskan kisah keluarga Anda. | Start writing yours. |
   | `auth.storyText` | Pohon keluarga yang hidup, disusun bersama kerabat: petakan generasi, simpan foto dan kenangan, dan temukan kembali hubungan keluarga. | A living family tree, built with your relatives: map the generations, keep photos and memories, and find how everyone is connected. |
   | `auth.f1t` / `auth.f1x` | Setiap bentuk keluarga / Menikah lagi, poligami, anak angkat, saudara seayah atau seibu: tercatat apa adanya. | Every kind of family / Remarriage, polygamy, adoption, half-siblings: recorded as they are. |
   | `auth.f2t` / `auth.f2x` | Disusun bersama / Undang kerabat untuk melihat atau ikut mengisi. Admin memeriksa setiap perubahan. | Built together / Invite relatives to view or contribute. The admin checks every change. |
   | `auth.f3t` / `auth.f3x` | Privat sejak awal / Detail kerabat yang masih hidup tetap tersembunyi, kecuali untuk anggota yang Anda undang. | Private from the start / Details of living relatives stay hidden, except from members you invite. |
   | `auth.storyFoot` | Untuk keluarga kecil hingga ratusan orang. | For families of a few to several hundred. |
   | `auth.forgotText` | Masukkan email akun Anda. Kami kirimkan tautan untuk membuat kata sandi baru. | Enter your account's email. We'll send a link to make a new password. |
   | `auth.sendLink` / `auth.backToLogin` | Kirim tautan / Kembali ke Masuk | Send link / Back to sign in |
   | `auth.sentTitle` | Periksa email Anda | Check your email |
   | `auth.sentBefore` / `auth.sentAfter` | Jika / terdaftar, tautan untuk mengatur ulang kata sandi sudah kami kirim. Tautan berlaku 2 jam. Periksa juga folder Spam. | If / has an account, we've sent a reset link. It works for 2 hours. Check your Spam folder too. |
   | `auth.resend` / `auth.wait` | Kirim ulang / Tunggu {s} detik. | Resend / Wait {s} seconds. |
   | `auth.newTitle` | Buat kata sandi baru | Make a new password |
   | `auth.newPassword` / `auth.repeatPassword` | Kata sandi baru / Ulangi kata sandi baru | New password / Repeat the new password |
   | `auth.saveNew` | Simpan dan masuk | Save and sign in |
   | `auth.differ` | Kedua kata sandi belum sama. | The passwords don't match. |
   | `auth.saved` | Kata sandi baru tersimpan. Anda sudah masuk. | New password saved. You're signed in. |
   | `auth.deadTitle` / `auth.deadText` | Tautan sudah tidak berlaku / Tautan atur ulang hanya berlaku 2 jam dan sekali pakai. Minta tautan baru. | This link no longer works / Reset links work once and for 2 hours. Ask for a new one. |
   | `auth.askNew` | Minta tautan baru | Ask for a new link |

   Add to `lib/i18n.tsx` beside `lang.label`: `lang.toEn` "Ganti bahasa ke English" and `lang.toId` "Switch language to
   Bahasa Indonesia", the same text in both dictionaries (each is read in the language it leaves).
4. `/qa`: a section "SiteHeader" with the focused header, and one `.outcome` block.

### 4.4 Acceptance
- `npm test` passes (`tokens`, `ui-rules`, `register`: no "kamu", no "editor", no literal duration in `share.css`).
- `lib/i18n-parity.test.mjs` (one test, importing `./i18n-auth.ts`; Task 23 adds the join file) asserts that `authId` and
  `authEn` have the same keys.
- `/qa` shows the header 56 px tall at 390 and 64 px at 1440, with "EN" 48 x 48.

### 4.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task 5: Masuk and Daftar (Part A, commit 5)

### 5.1 What
`/login`: one column on a phone, two halves from 1024 px; tabs, Google, email form, calm errors, and the way back to an
invitation (board Masuk, frames 1-6; spec-share §4.2, §4.3, §4.5).

### 5.2 Where
New `frontend/app/login/LoginForm.tsx`. Rewritten `frontend/app/login/page.tsx`, `frontend/components/GoogleButton.tsx`.
Changed `frontend/lib/i18n.tsx` (`login.*` deleted), `frontend/app/globals.css` (dead auth rules), `docker-compose.yml`,
`frontend/qa/routes.mjs`.

### 5.3 How
1. `app/login/page.tsx` is a server component: `metadata = { title: "Masuk" }` (today's template adds the site name);
   `const sp = await searchParams` (a Promise); it renders `<div className="auth has-story" data-theme="light">` with the
   story `<aside className="auth-story">` and `<div className="auth-form"><SiteHeader variant="focused" /><LoginForm
   initialMode={sp.mode === "register" ? "register" : "login"} next={safeNext(sp.next)} ended={sp.sesi === "berakhir"} />
   </div>`. The story's words come from a small client component `LoginStory` in `LoginForm.tsx` (they follow the
   language): `<Wordmark href="/" />`; `.story-body` with `h2` `auth.storyTitle`, `p.story-line` `auth.storyLine`, `p`
   `auth.storyText`, a list of three (`GitFork`, `Users`, `Lock`, 24 px); the foot `p.small.muted` `auth.storyFoot`. No
   motif, no glow.
   ```ts
   /** A path on this site, or null: "/trees/3", never "//evil.example" or "https:…". */
   export function safeNext(v: string | string[] | undefined): string | null {
     return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : null;
   }
   ```
   Put `safeNext` in `app/login/next.ts`, with `pendingPath()` (item 5), so both can be reused by Task 6.
2. `LoginForm.tsx` (`"use client"`), in this order inside `<main className="flow">`:
   - the session banner when `ended` (`.outcome`, `Info` 20, `session.ended`), else the invite banner when an invitation
     or a share join is waiting (`.outcome` with `Mail` 20 and `role="status"`: `auth.invited` with the tree name, or
     `auth.invitedNoName` for the old plain-string form). Read storage in an effect; nothing is reserved for it.
   - `.flow-head`: the `h1` (class `.h1`) and its sub line, by tab.
   - `Tabs` (row 6) `label={t("auth.tabs")}`, ids `login` and `register`. Changing tab keeps the email, clears errors,
     replaces the URL with `?mode=register` or without it (`window.history.replaceState`, other parameters kept), and adds
     `is-switch` to `.auth-fields` by re-keying it.
   - `<GoogleButton>` (item 3), then the form.
   - `<form className="auth-fields" noValidate onSubmit>`: Masuk: identifier (`autoComplete="username"`,
     `autoCapitalize="none"`, `spellCheck={false}`), password. Daftar: name (`autoComplete="name"`), email (`type="email"`,
     `autoComplete="email"`), password with help `auth.pwHint`. Identifier and email share one state value.
   - the password field: `.label-row` with the label and, on Masuk, `<Button variant="text" href="/login/lupa">`;
     `<span className="pw">` with the input (`current-password` / `new-password`) and the text button `auth.show` /
     `auth.hide` (`aria-pressed`, `aria-controls`, `aria-label` `auth.showLabel` / `auth.hideLabel`). Build this as
     `PasswordField` in `app/login/PasswordField.tsx`; Task 6 uses it twice.
   - form outcome (`.outcome`, `Info`) above the button, then `<Button variant="filled" size={56} fullWidth type="submit"
     loading={busy}>` (48 px from 1024 px through `share.css`); while busy the label is `auth.busy`.
   - `.auth-foot`: `auth.haveCode` + `<Button variant="text" href="/join" iconEnd={ArrowRight}>`; a second one for
     `auth.sample` when `process.env.NEXT_PUBLIC_DEMO_SHARE_URL`; `<Button variant="outline">` `auth.demo` only when
     `process.env.NEXT_PUBLIC_DEMO_LOGIN === "1"` (fills `demo` / `demopass123` on the Masuk tab). Both variables are
     inlined at build time (`environment-variables.md`), so production bundles contain neither the button nor the password.
   - Autofocus the first input in an effect only when `window.matchMedia(MQ.fine).matches` and the width is at least 1024.
3. `GoogleButton.tsx`: keep today's loader and the one-per-page client-id request. `renderButton` options become `{ type:
   "standard", theme: "outline", size: "large", shape: "rectangular", text, logo_alignment: "left", locale, width }`
   with `text` `"continue_with"` on Masuk and `"signup_with"` on Daftar, `width` the column in px, at most 400. Inside an
   in-app browser Google refuses to sign in:
   ```ts
   const IN_APP = /; wv\)|FBAN|FBAV|Instagram|Line\/|WhatsApp/i;
   ```
   When it matches `navigator.userAgent` and a client id exists, render `.outcome` (`Info`) with `auth.inApp` and, on
   Android, `<Button icon={ExternalLink} href={intent}>` `auth.openChrome` with `` `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end` ``
   (a plain `<a className="btn">`: `next/link` must not handle it), elsewhere an outline button `auth.copyPage`
   (`navigator.clipboard`, toast `auth.pageCopied`). Below it, as below the button, `<div className="auth-or">{t("auth.or")}</div>`.
   With no client id the component renders nothing, divider included.
4. Errors. Field codes come from `err.fields` (phase 00's `ApiError`):
   ```ts
   const FIELD_KEY: Record<string, string> = { email_taken: "error.email_taken", invalid: "error.auth.email_invalid",
     password_too_short: "error.password_too_short", password_too_common: "error.password_too_common",
     password_entirely_numeric: "error.password_entirely_numeric" };
   const fieldText = (code: string, label: string) => (FIELD_KEY[code] ? t(FIELD_KEY[code]) : t("error.auth.required", { field: label }));
   ```
   `required` is also checked before sending (empty field → its message, no request). Under the email error
   `email_taken` render two text buttons: `auth.tabLogin` (switches the tab, keeps the email) and `auth.resetLink`
   (`/login/lupa?email=…`). Focus goes to the first field in error. Form outcomes: `invalid_credentials` with the text
   button `auth.resetLink`; `inactive`; Google 409 → `error.email_taken.google` and the Masuk tab; any other Google error →
   `auth.googleFailed`; the rest `humanizeError(err, t)`.
5. After success: `setToken(token)`, then `router.replace(next ?? pendingPath() ?? "/trees")`.
   ```ts
   /** Where a visitor who was sent to sign in wanted to go. The share join wins: it was started last. */
   export function pendingPath(): string | null {
     const share = readJson(window.localStorage.getItem("silsilah_pending_share_join"));
     if (share && typeof share.token === "string") return `/share/${share.token}?gabung=1`;
     const raw = window.localStorage.getItem("silsilah_pending_invite");
     const invite = readJson(raw);
     const code = invite ? invite.code : raw; // before phase 05 the key held the bare code
     return typeof code === "string" && code ? `/join/${encodeURIComponent(code)}` : null;
   }
   ```
   `readJson` returns the parsed object or `null`. The keys are cleared by the pages that use them (Tasks 20, 24), not here;
   until Part E today's `/join/[token]` does not clear it, so this task removes `silsilah_pending_invite` after reading it and Task 24 moves
   that removal.
6. Delete the `login.*` keys from both dictionaries and the rules of `globals.css` that only the old page used
   (`.auth-shell`, `.auth-hero*`, `.auth-panel`, `.auth-card`, `.auth-lang`, `.auth-heading`, `.auth-sub`, `.hero-*`,
   `.demo-hint`, `.tree-art`, old `.auth-or`, `.auth-google`): for each, `grep -rn` the class in `frontend/app` and
   `frontend/components` first and keep any that another page still uses.
7. `docker-compose.yml`, service `frontend`, `environment`: `NEXT_PUBLIC_DEMO_LOGIN: "1"` with the comment `# Dev only:
   the "Pakai akun demo" button on /login.` Never in `docker-compose.prod.yml`.
8. `qa/routes.mjs`: add the rows `login` and `login-register`.

### 5.4 Acceptance
- `grep -rn "login\.\(gloss\|hero\|tab\)\|TreeArt\|auth-hero" frontend/app frontend/components frontend/lib` prints nothing.
- `lib/login-next.test.mjs` (imports `../app/login/next.ts`): `safeNext` accepts `/trees/3?p=4`, rejects `//x`, `/\x`,
  `https://x`, `undefined`, arrays.
- QA build (neither variable set): `grep -rl "demopass123" frontend/.next/static` prints nothing.
- Rows `login` and `login-register` pass, light even with `silsilah_theme=dark`.
- By hand on the QA stack: `citra@example.com` / `demopass123` signs in; a wrong password shows the info block, not
  red; signing up with `citra@example.com` shows the two links under Email; `/login?next=//example.com` ends on `/trees`;
  with `localStorage.silsilah_pending_invite = '{"code":"RAHMA7K4PQ9","tree_name":"Keluarga Besar Rahman"}'` the banner
  shows and signing in opens `/join/RAHMA7K4PQ9`.

### 5.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only login,login-register
```

## Task 6: `/login/lupa` and `/login/atur-ulang` (Part A, commit 6)

### 6.1 What
Ask for a reset link, and make a new password from it (board Masuk, frames 7-8; DECISIONS §12.9, §12.12).

### 6.2 Where
New `frontend/app/login/lupa/{page.tsx, ForgotForm.tsx}`, `frontend/app/login/atur-ulang/{page.tsx, ResetForm.tsx}`.
Changed `frontend/qa/routes.mjs`.

### 6.3 How
1. Both `page.tsx` are server components: `<div className="auth" data-theme="light"><SiteHeader variant="focused" /><Form
   /></div>` with `metadata.title` "Lupa kata sandi" and "Kata sandi baru"; no story panel. `ResetPage` passes `uid` and
   `token` from `await searchParams`; `ForgotPage` passes `email`. Both follow Task 5's field and error rules.
2. `ForgotForm`: `h1` `auth.forgot`, `auth.forgotText`, the Email field, filled `auth.sendLink` (size 56), and
   `<Button variant="text" icon={ArrowLeft} href="/login">` `auth.backToLogin`. An empty or badly formed address shows the
   field error without a request. After any 204 the same `main` shows: `.state-dot.is-success` with `Check` 24, `h1`
   `auth.sentTitle`, the sentence `auth.sentBefore` **email** `auth.sentAfter` (the address in `<strong>`, broken with
   `overflow-wrap: anywhere`), `auth.resend` and `auth.backToLogin`. Focus moves to the `h1` (`tabIndex={-1}`).
   - `auth.resend` is an outline `Button fullWidth`. For 60 seconds it has `disabled` with `reason={t("auth.wait", { s })}`
     ("Tunggu 42 detik."): row 1 renders it as `aria-disabled`, with the reason as its second line. One
     `setInterval` of 1000 ms counts down; screen readers hear the reason only on focus. Pressing it sends again and
     restarts the 60 seconds.
3. `ResetForm`: calls `api.checkPasswordReset(uid, token)` once on load, with two `Skeleton` fields meanwhile.
   - Invalid (400, or no parameters): `h1` `auth.deadTitle`, `auth.deadText`, filled `auth.askNew` → `/login/lupa`. Any
     other failure: `ErrorState level="section"` with retry.
   - Valid: `h1` `auth.newTitle`; `PasswordField` twice (`auth.newPassword` with help `auth.pwHint`, `auth.repeatPassword`,
     both `new-password`); filled `auth.saveNew`. Different values → `auth.differ` under the second field. Password codes
     go under the first.
   - Success: `setToken`, toast `auth.saved` (tone success), `router.replace(pendingPath() ?? "/trees")`. `link_invalid`
     on save shows the invalid state.
   - Remove `uid` and `token` from the address bar once the check has answered (`history.replaceState(null, "",
     "/login/atur-ulang")`): the token must not stay in history or in a referrer.
4. `qa/routes.mjs`: add the row `login-forgot`.

### 6.4 Acceptance
- Row `login-forgot` passes; `curl -sI http://127.0.0.1:3200/login/lupa` and `/login/atur-ulang` send
  `X-Robots-Tag: noindex, nofollow, noarchive`.
- By hand: request a link for `citra@example.com`, open it from the backend console, save a new password → `/trees`
  with the toast; the same link again shows "Tautan sudah tidak berlaku". After sending, "Kirim ulang" keeps focus and
  does nothing for 60 seconds.

### 6.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa
```
Then the end-of-part steps of "Before you start" item 6 (rows `login,login-register,login-forgot`) and commit 7.

---

## Part B: Kinship engine and share backend

- **Depends on:** Part A merged.
- **Branch:** `redesign/05-kin-share-api`.
- **Files touched:** new `frontend/lib/{family-title, share-seen, kin-path, kin-words}.ts` with their `.test.mjs`,
  `frontend/lib/test-fixtures/{kin-structures, kin-build}.mjs`, `backend/people/share_summary.py`,
  `backend/people/migrations/0021_sharelink_allow_join_requests.py`,
  `backend/trees/migrations/0012_joinrequest_from_share_link.py`, `backend/people/tests/test_share_join.py`; changed
  `frontend/lib/{gates.ts, i18n.tsx, i18n-collab.ts, types.ts, api.ts, share-server.ts}`,
  `backend/people/{models, serializers, views, urls}.py`, `backend/trees/{models, serializers, views, joining}.py`.
- **Size:** M (1 day), 5 commits. No screen changes, so no before-shots, no new rows and no screenshots commit.
- **What does not change here:** `lib/kinship.ts`, the relationship calculator and `kinStruct` in `lib/share-family.ts`
  (phase 03's `lib/panel-family.ts` still uses it; phase 08 removes them), the share page (Parts C and D), the join
  endpoints (Part E).

**Read (Part B):** DECISIONS §10 rows 10, 16, 17, §11.13, §11.15, §11.16, §11.18; spec-kinship §3.1, §3.2, §3.4, §6.4;
spec-share §1.1, §1.2, §1.8.2-§1.8.5, §1.9 A; CONTRACTS §4.2, §6.2 ("Ranks"), §6.3, §6.5; BOARDS §1.5 and §7.3;
`docs/redesign/reference/backend/privacy.py` (`ranked_view`, `primary`).

**Rules that bite in Part B**
- The code of this part was written and tested for the plan and lies in `docs/redesign/reference/share/lib/` and
  `docs/redesign/reference/backend/`. Copy it; `cmp` proves it. A word or a relation you think is wrong is a finding for
  the PR, not an edit: phase 08 compares `kin-path.ts` case by case with the backend.
- Phases 01 and 04 changed the files the backend patch touches. `git apply --check` may refuse a hunk: apply with
  `git apply --reject`, merge each `.rej` by hand keeping the other phase's lines, delete the `.rej` files.
- Privacy before convenience: the founders line is built from the redacted links, so a hidden marriage cannot leak
  through it. Never build it from `Relationship` rows directly.

## Task 7: `familyTitle` and the seen cookie (Part B, commit 1)

### 7.1 What
Two small pure modules: a tree's name as a title, and the cookie that remembers which covers were left.

### 7.2 Where
New `frontend/lib/family-title.ts`, `frontend/lib/share-seen.ts` and their tests.

### 7.3 How
Copy `family-title.ts`, `family-title.test.mjs`, `share-seen.ts`, `share-seen.test.mjs` from
`docs/redesign/reference/share/lib/` to `frontend/lib/`.
- `familyTitle(name, locale)`: "Keluarga Besar Rahman" → "Pohon Keluarga Besar Rahman" / "Keluarga Besar Rahman family
  tree"; "Bani Darmo" → "Pohon Keluarga Bani Darmo" / "Bani Darmo · Family tree"; a name that starts with "Pohon" or
  "Silsilah" stays as it is.
- `SEEN_COOKIE` (`silsilah_seen`, `Path=/share`, one year, `SameSite=Lax`), `tokenKey(token)` (first 10 hex characters
  of its SHA-256, the same in Node and the browser; `null` without `crypto.subtle`), `readSeen`, `addSeen`, `dropSeen`
  (up to 20 keys, newest first), `cookieValue`, `markSeen(token, seen = true)` (browser only).

### 7.4 Acceptance
- `family-title.test.mjs` and `share-seen.test.mjs` pass (3 tests).

### 7.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task 8: `lib/kin-path.ts`: who is this person to me (Part B, commit 2)

### 8.1 What
The kinship engine in TypeScript: from a graph and two people, the relation between them as plain data (type, path,
hops, half, step, order, second relation). It replaces `kinStruct` for the share page and feeds the landing.

### 8.2 Where
New `frontend/lib/kin-path.ts`, `frontend/lib/kin-path.test.mjs`, `frontend/lib/test-fixtures/kin-structures.mjs`,
`frontend/lib/test-fixtures/kin-build.mjs`.

### 8.3 How
Copy the four files from `docs/redesign/reference/share/lib/`. Exports: `kinGraph(people, relationships): KinGraph`,
`kinPath(g, me, other): Kin`, types `Kin`, `KinHop`, `KinType`, `KinStatus`, `KinGraph`. What it does, so that a reviewer
can check it against spec-kinship §3.4:
- Order: self; a marriage (blood becomes `also`); blood over birth and adoptive edges; asuh; by marriage (at most 6
  hops, 2 marriages); none (`path: []`).
- A redacted edge (`is_biological: null`) reads as an ordinary child: on a public link Fajar is Citra's "saudara
  laki-laki seayah", never "angkat".
- Four points where spec-kinship §3.4 leaves room, fixed here and to be mirrored by phase 08's `relate.py`:
  1. when `me` is an ancestor of `other`, a second blood relation counts only if it does not pass through `me`;
  2. for siblings, `adoptive` means "no shared birth parent";
  3. `overlap_known` needs both start dates and no end date or reason on either marriage; that the husband has died
     since does not matter (Siti Aminah and Fatimah are "madu");
  4. `path` is empty for type `none`.
  One addition outside spec-kinship: when dates and birth orders do not tell, two children of exactly the same parents
  are ordered by the payload's `sibling_rank`, the order the tree already draws (phase 03's panel does the same). The
  backend's cases carry no `sibling_rank`, so phase 08's comparison is unaffected.
- One search by marriage is kept per `me`, so the relation words of a whole tree cost one search (600 people: about
  15 ms on a laptop; the test prints the time and asserts nothing about it).

### 8.4 Acceptance
- `lib/kin-path.test.mjs` passes: 66 tests (the rows of spec-kinship §6.4, Keluarga Besar Rahman as members and as the
  public link, self / strangers / unknown ids, every pair of seven families read both ways).
- `cmp` of the four files with the reference prints nothing.

### 8.5 Verify
```sh
cd frontend && for f in kin-path.ts kin-path.test.mjs test-fixtures/kin-structures.mjs test-fixtures/kin-build.mjs; do cmp ../docs/redesign/reference/share/lib/$f lib/$f; done
npm test && npm run typecheck
```

## Task 9: `lib/kin-words.ts` and `GATES.kinAffinal` (Part B, commit 3)

### 9.1 What
Every kinship word the browser says, in one pure module, behind the gate of DECISIONS §10 #10.

### 9.2 Where
New `frontend/lib/kin-words.ts`, `frontend/lib/kin-words.test.mjs`. Changed `frontend/lib/gates.ts`,
`frontend/lib/i18n.tsx`, `frontend/lib/i18n-collab.ts`.

### 9.3 How
1. `lib/gates.ts`: add `kinAffinal: false` with the comment `// in-law, step and asuh words on share and landing (phase
   08, K16)`.
2. Copy `kin-words.ts` and `kin-words.test.mjs` from `docs/redesign/reference/share/lib/`. Then move the strings: delete
   the 44 `rel.*` keys from each half of `lib/i18n.tsx` and `kin.calledAs` from each half of `lib/i18n-collab.ts`, and
   spread `...KIN_WORDS.id` / `...KIN_WORDS.en` into `DICTS.id` / `DICTS.en`. If phase 00 changed one of those texts,
   keep phase 00's text in `KIN_WORDS` (and say so in the PR).
3. What each export is for:

   | Export | Example (Citra asks, public link) |
   |---|---|
   | `kinShown(kin, opts?)` | `false` for in-laws, step and asuh while the gate is off, and for `none` |
   | `kinTerm(kin, other, locale, opts?)` | "bibi"; `""` when there is nothing to say |
   | `kinAnswer(kin, otherName, locale, opts?)` | "Dewi Rahman, S.Pd. adalah bibi Anda."; gated or none: "Gita belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat." |
   | `kinDetailLine(kin, people, locale, opts?)` | "Adik perempuan dari ayah Anda, Ahmad Rahman." or `null` |
   | `kinCallTerms(kin, other, style, locale, opts?)` | `["Tante", "Bibi"]`, joined with ", "; `[]` for a regional style (§10 #17) and when the label already says it |
   | `kinCardWord(kin, other, locale, opts?)` | "Bibi Anda", "Adik Anda" (a card leaves out "laki-laki", "perempuan" and "seayah") |
   | `kinPathSteps(kin, people, locale)` | "ayah Anda, Ahmad Rahman" · "ayahnya, H. Bapak Rahman" · "putrinya, Dewi Rahman, S.Pd." |

   `people` is `Map<id, { name, gender }>` with `fullName(p)` as the name. `opts = { affinal?, people? }`: tests and phase
   08 pass `affinal`; pass `people` whenever it is at hand (a few words need the gender of someone on the way).
4. No automatic "almarhum/almarhumah" (§11.18): spec-kinship §6.4's "almarhum suami ibu Anda" reads "suami ibu Anda".

### 9.4 Acceptance
- `lib/kin-words.test.mjs` passes and both dictionaries of `KIN_WORDS` have the same keys.
- `grep -n '"rel\.' frontend/lib/i18n.tsx` prints nothing; the member's relationship calculator still shows its sentence
  (`rel.sentence`), by hand on the QA stack.
- `grep -rn "kinAffinal" frontend --include=*.ts --include=*.tsx | grep -v test` shows only `lib/gates.ts` and
  `lib/kin-words.ts`.

### 9.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task 10: Share summary, join permission and requests from a share link (Part B, commit 4)

### 10.1 What
The share summary gains what the cover needs (founders, root, kinship style, when it was shared), a share link can take
join requests, and a signed-in visitor can ask to join from it.

### 10.2 Where
New `backend/people/share_summary.py`, `backend/people/tests/test_share_join.py`,
`backend/people/migrations/0021_sharelink_allow_join_requests.py`,
`backend/trees/migrations/0012_joinrequest_from_share_link.py`. Changed `backend/people/{models, serializers, views,
urls}.py`, `backend/trees/{models, serializers, views, joining}.py`.

### 10.3 How
1. Copy `people/share_summary.py` and `people/tests/test_share_join.py` from `docs/redesign/reference/backend/`, then apply
   `docs/redesign/reference/backend/share-backend.patch` from the repo root (`git apply --check` first; see "Rules that
   bite in Part B" for conflicts). Then:
   ```sh
   cd backend
   env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations people -n sharelink_allow_join_requests     # must be 0021
   env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations trees -n joinrequest_from_share_link        # must be 0012
   ```
2. What the patch does:
   - `ShareLink.allow_join_requests` (default `True`, §10 #16) and, on the serializer, the field;
     `PATCH /api/trees/{id}/share-links/{sid}/` changes only that switch (owner or the link's creator, the same rule as
     revoking; anything but a boolean → 400).
   - `GET /api/share/{token}/summary/`: `tree_id`, `tree_name`, `kinship_style`, `scope`, `shared_by` (first name only, as
     today), `shared_at`, `allow_join`, `people`, `generations`, `since`, `shape` (v1), `root_id`, `founders`,
     `more_founders`. `GET /api/share/{token}/` adds `allow_join`.
   - `founders` = the root and up to four spouses in marriage order, from `ranked_view(…, PUBLIC)`; `more_founders` = how
     many were left out. Each: `id, name, title_prefix, title_suffix, gender, is_living, birth_date,
     birth_date_precision, death_date, death_date_precision`, with dates only for the dead and `_private_redacted: true` for
     the living, so `fullName` and `lifespan` of the frontend format them. The root: the link's branch person, else the
     tree's main line, else the top person with the most descendants.
   - `POST /api/share/{token}/join-request/` → `trees/joining.py` `request_from_share`: `join_closed` 403; a member gets
     `{"status": "member", tree, role}`; a request already waiting from an invite code is kept as it is; people and
     parents must be inside the link; always the viewer role; one pending request per person and tree (asking again updates
     it); 5 an hour per account, then 429 `too_many_requests`.
   - `JoinRequest.share_link`, `JoinRequest.message` (300). The admin's list gains `message`, `via_share_link_by` (who made
     the link; `null` for a code) and `user_name` (`display_name`).
3. If phase 01's `PublicShareView` already builds its response from `ranked_view`, keep it and only add `"allow_join"`.

### 10.4 Acceptance
- `python manage.py test people trees` passes; `test_share_join.py` covers the summary, a hidden marriage that
  must not make founders, the four-spouse cut, an empty tree, the request with a person and with "add me", the branch
  limit, the update instead of a second row, member / closed / five an hour, and who may flip the switch.
- `python manage.py makemigrations --check --dry-run` prints "No changes detected".
- `curl -s http://127.0.0.1:8200/api/share/contoh-rahman/summary/` on the QA stack contains `"founders"` with two people
  and none of `username`, `@example.com`, `1965`.

### 10.5 Verify
```sh
cd backend && .venv/bin/python manage.py test people trees --parallel 4
```

## Task 11: Types and API client (Part B, commit 5)

### 11.1 What
The frontend knows the new fields and endpoints. No screen changes.

### 11.2 Where
`frontend/lib/{types.ts, api.ts, share-server.ts}`, `frontend/app/share/[token]/{page, opengraph-image}.tsx` (the rename).

### 11.3 How
1. `lib/types.ts`:
   ```ts
   /** A founder on a share cover: dates only when they have died (lifespan() and fullName() format it). */
   export type Founder = Pick<Person, "id" | "name" | "title_prefix" | "title_suffix" | "gender" | "is_living" | "birth_date" | "birth_date_precision" | "death_date" | "death_date_precision" | "_private_redacted">;
   export interface FamilySummary {
     people: number; generations: number; since: number | null;
     shape: { nodes: [number, number][]; edges: [number, number][] };
     founders: Founder[]; more_founders: number;
   }
   export interface PublicShareSummary extends FamilySummary {
     tree_id: number; tree_name: string; kinship_style: KinshipStyleCode; scope: "branch" | "whole_tree";
     shared_by: string; shared_at: string; allow_join: boolean; root_id: number | null;
   }
   export interface NewPersonInput { name: string; gender: string; parents: number[] }
   export type ShareJoinResult = { status: "pending"; request: number; created_at: string } | { status: "member"; tree: number; role: Role };
   ```
   `PublicShare` gains `allow_join: boolean`; `ShareLink` gains `allow_join_requests: boolean`; `JoinRequest` gains
   `user_name: string`, `message: string`, `via_share_link_by: string | null`.
2. `lib/api.ts`:
   ```ts
   shareJoinRequest: (token: string, body: { person?: number; new_person?: NewPersonInput; message?: string }) =>
     request<ShareJoinResult>(`/share/${token}/join-request/`, { method: "POST", body: JSON.stringify(body) }),
   updateShareLink: (treeId: number, id: number, body: { allow_join_requests: boolean }) =>
     request<ShareLink>(`/trees/${treeId}/share-links/${id}/`, { method: "PATCH", body: JSON.stringify(body) }),
   ```
3. `lib/share-server.ts`: rename `fetchShareSummary` to `getShareSummary` and wrap it in React's `cache()` (`import { cache }
   from "react"`), so metadata, page and image share one request. `null` hides why, so add
   `getShareProblem(token): Promise<"gone" | "failed" | null>` over the same cached request: `"gone"` for a token that fails
   the pattern or a 404, `"failed"` for a timeout, a network error or a 5xx. Also add
   ```ts
   /** The whole shared tree for the first render, or null when it can't be loaded in time (the client offers a retry). */
   export const getSharePayload = cache(async (token: string): Promise<PublicShare | null> => { … });
   ```
   with the same token check, base URL, `cache: "no-store"` and 4 s timeout. Update the two importers.

### 11.4 Acceptance
- `grep -rn "fetchShareSummary" frontend --include=*.ts --include=*.tsx` prints nothing.
- `npm run typecheck` and `npm test` pass; `QA_PHASE=05 npm run qa` ends with `Gate passed.`

### 11.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa
```

---

## Part C: Share page: cover, tree and list

- **Depends on:** Parts A and B merged.
- **Branch:** `redesign/05-share-page`.
- **Files touched:** new `frontend/lib/share-list.ts`, `frontend/lib/share-list.test.mjs`,
  `frontend/components/share/{ShareShell, ShareState, ShareHeader, CoverActions, ShareTreeData, ShareList,
  TreeFrameSkeleton, DeadLink, SupportView}.tsx`; rewritten `frontend/components/share/{ShareCover, ShareView}.tsx`,
  `frontend/app/share/[token]/{page, opengraph-image}.tsx`; changed `frontend/components/share/share.css`,
  `frontend/lib/{i18n-share.ts, share-server.ts}`, `frontend/app/staf/bantuan/[id]/page.tsx`, `frontend/app/globals.css`
  (dead share rules), `frontend/qa/routes.mjs`.
- **Size:** L (1.5 days), 6 commits.
- **What does not change here:** `PublicProfile`, `KinshipCard` and their look (Part D). Until Part D the person shows in
  the new sheet, panel and drawer with today's profile inside, "Saya yang mana?" opens today's picker inside the kinship
  card, and the `⋯` items that need Part D are left out.

**Read (Part C):** DECISIONS §3.1, §7.2, §7.3, §8.6, §9 rows 5, 14, 15, 24, 26, 28, 29, §9.1, §11.11, §11.12, §12.10,
§12.12, §12.16, §12.17, §12.18; spec-share §1.1-§1.5, §1.10, §1.12, §1.13, §2, §5.2, §5.4, §5.5 with the voids of
DECISIONS §11.1; CONTRACTS §5.3, §5.4, §8; BOARDS §8.1 and §8.2; `docs/redesign/reference/kit/recipes.mjs` functions
`shareCover`, `garisKeluarga`, `wordmark`; 02-tree.md "Hand-off notes"; `03-workspace.md` Task B4 (how phase 03 places
the same controls).

**Rows of this part:** `share-cover`, `share-tree` (themes L, D), `share-list`. Before-shots: `share-cover,share-tree`
(today's page has no list; it ignores the cookie, so `share-tree` shows the cover: say so in the PR).

**Rules that bite in Part C**
- **Streaming needs JavaScript.** Content that arrives inside a `<Suspense>` boundary is put in place by an inline
  script. A browser without JavaScript keeps the fallback. So the cover is outside every boundary, and for `?v=daftar`
  the page awaits the payload before it renders anything (`streaming.md`).
- **`i18n.tsx` is a client module.** A server component cannot call `useI18n` or read `DICTS`. Server-rendered parts use
  `shareT(locale)` (Task 12).
- **Nothing reads `localStorage` during render.** The person picked as "Anda" and the last view are read in an effect; the
  first client render must equal the server's HTML.
- **The payload comes once.** The server streams it as props; the client never fetches it again on mount.

## Task 12: Server data, metadata and dead links (Part C, commit 1)

### 12.1 What
The share page renders on the server: what the link is, who shared it, its metadata, and a calm page when it is dead.

### 12.2 Where
New `components/share/{ShareShell, ShareState, ShareTreeData, TreeFrameSkeleton, DeadLink, SupportView}.tsx`. Rewritten
`app/share/[token]/page.tsx`. Changed `lib/i18n-share.ts`, `lib/share-server.ts`, `app/staf/bantuan/[id]/page.tsx`,
`components/share/share.css`.

### 12.3 How
1. `lib/i18n-share.ts`: bring the whole share table of spec-share §5.1 into `shareId` / `shareEn`, with these changes:
   - not created, because another name owns the text: `common.more` (use `common.learnMore`), `spub.private` (use
     `privacy.lockNote`), `search.close` (use `common.close`), `search.none` (phase 03 owns it with
     another sentence; the spec's text is `spub.none` here), `kin.answer`, `kin.self`, `kin.none`, `kin.byMarriage`,
     `kin.sameAncestor`, `rel.*` (all in `lib/kin-words.ts`), `sjoin.closed`, `sjoin.tooMany` (`error.join_closed`,
     `error.too_many_requests`), `tree.zoomIn`, `tree.zoomOut`, `tree.home` (`lib/tree-words.ts`), `dead.retry`
     (`common.retry`), `panel.*` (phase 03 owns that namespace);
   - never created (void): `cover.with`, `cover.findMe`, `tree.zoomHint`, `menu.showAll`, `menu.showLine`,
     `menu.myAncestors`, `menu.dark`, `menu.light`, `menu.minimap`;
   - changed text: `cover.private` "Tanggal lahir, foto, dan kontak kerabat yang masih hidup tidak ditampilkan." / "Birth
     dates, photos and contact details of living relatives aren't shown."; `list.gen` "Generasi {roman} · {decade} · {n}
     orang" and new `list.genPlain` "Generasi {roman} · {n} orang"; `kin.cta`, `ask.inline`, `pub.footer`: without the
     trailing arrow (an icon draws it), `pub.footer` split into `pub.madeWith` "Dibuat dengan Jejak Silsilah" and
     `pub.makeYours` "Buat pohon keluarga Anda, gratis";
   - kept as they are today: `cover.people` "orang", `cover.generations` "generasi", `cover.since` "sejak";
   - new: `spub.none` "Tidak ada “{q}” di pohon ini. Coba nama panggilan atau ejaan lain." / "No “{q}” in this tree. Try a nickname or
     another spelling."; `cover.whoAmI` "Saya yang mana?" / "Which one am I?", `tree.opened` (live region) "Pohon dibuka." / "The tree is
     open.".
   Delete today's `kin.*` and `cover.*` keys only when their last user goes (Part D removes the rest). Add at the end:
   ```ts
   /** The share dictionary for server components, which cannot use the i18n context. */
   export const shareT = (locale: Locale) => (key: string, vars: Record<string, string | number> = {}) =>
     Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), (locale === "en" ? shareEn : shareId)[key] ?? key);
   ```
   `shareT` sees only this file: the shared words it needs on the server (`common.learnMore`, `common.retry`,
   `privacy.lockNote`) are passed by the client parts, or rendered in client components.
2. `lib/share-server.ts`: `export async function requestLocale(): Promise<Locale>` = the `LOCALE_HEADER` value from `await
   headers()` when `isLocale`, else `DEFAULT_LOCALE`.
3. `app/share/[token]/page.tsx`:
   ```tsx
   type Props = { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

   export default async function SharePage({ params, searchParams }: Props) {
     const [{ token }, sp, locale] = await Promise.all([params, searchParams, requestLocale()]);
     const summary = await getShareSummary(token);
     if (!summary) return <DeadLink kind={(await getShareProblem(token)) === "failed" ? "failed" : "gone"} locale={locale} href={`/share/${token}`} />;
     const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
     const person = Number(one("p")) || null;
     const list = one("v") === "daftar";
     const key = await tokenKey(token);
     const seen = !!key && readSeen((await cookies()).get(SEEN_COOKIE)?.value).includes(key);
     const cover = !seen && !person && !list && one("gabung") !== "1" && summary.people > 0;
     const data = <ShareTreeData token={token} />;
     if (list) await getSharePayload(token); // without JavaScript nothing streamed would ever show
     return (
       <ShareShell token={token} summary={summary} locale={locale} cover={cover} person={person} list={list} join={one("gabung") === "1"}>
         {list ? data : <Suspense fallback={<TreeFrameSkeleton />}>{data}</Suspense>}
       </ShareShell>
     );
   }
   ```
   `generateMetadata` (always Indonesian, spec-share §1.1; `name` = the tree name cut to 38 characters with "…"):
   title absolute and `og:title` `familyTitle(name, "id")`, for a branch "Cabang {founder 1 name} · {familyTitle}"; description
   "{n} orang · {g} generasi · sejak {y}. Lihat silsilahnya dan temukan bagaimana Anda bersaudara." (parts with 0 or
   `null` left out); `og:url` `${SITE_URL}/share/${token}`, `og:locale` `id_ID`, `og:site_name` `SITE_NAME`, `twitter:card`
   `summary_large_image`, `robots` noindex, nofollow. Dead link: title "Tautan pohon keluarga tidak aktif · Jejak Silsilah",
   description "Minta tautan terbaru di grup keluarga Anda.".
4. `ShareShell` (server): the wrapper, the theme script, the provider, the cover and the frame.
   ```tsx
   const THEME = `(function(s){var d=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";s.dataset.theme=d;document.documentElement.setAttribute("data-theme",d)})(document.currentScript.parentElement)`;
   …
   <div className="share" data-theme="light" suppressHydrationWarning>
     <script dangerouslySetInnerHTML={{ __html: THEME }} />
     <ShareState token summary person list join cover>
       {cover && <ShareCover summary={summary} locale={locale} />}
       <ShareFrame>{children}</ShareFrame>
     </ShareState>
   </div>
   ```
   `ShareFrame` (client, exported from `ShareState.tsx`) is `<div className="share-frame" inert={coverShown || undefined}>` with
   `ShareHeader` (Task 14) above the children. The theme follows the device (§3.1): `ShareState` also listens to
   `matchMedia("(prefers-color-scheme: dark)")` `change`, sets both attributes, and on unmount restores the app's theme with
   `setThemeChoice(readThemeChoice())`. It never reads `silsilah_theme` itself.
5. `ShareState.tsx` (`"use client"`), the page's one state, as a React context with `useShare()`:

   | Field | Meaning |
   |---|---|
   | `token`, `summary`, `support` | props (`support?: { backHref: string; full?: boolean; expiresAt?: string \| null }`) |
   | `cover: "open" \| "leaving" \| "gone"`, `leaveCover()` | Task 13 |
   | `ready`, `setPayload(p)`, `payload` | set by `ShareView` in its first effect |
   | `selectedId`, `select(id \| null, opts?: { centre?: boolean })` | also writes `?p=` (`null` removes it) with `history.replaceState({ silsilahDepth: history.state?.silsilahDepth ?? 0 }, "", url)`; never a `null` state: `lib/layers.ts` counts the open layers there, and a lost count leaves a Back press that does nothing. From Task 14 a person outside the open line opens theirs (`show`) |
   | `view: "pohon" \| "daftar"`, `setView(v)` | starts from the `list` prop; after mount, without `?v=`, from `localStorage.silsilah_share_view`; `setView` stores it and sets or removes `?v=daftar`, with the same `replaceState` call |
   | `mode: TreeViewMode`, `setMode` | starts `"lineage"` |
   | `viewRoot`, `line`, `show(id)`, `onTreeLayout(layout)` | which part of the tree is open, and bringing a person into it: Task 14 item 4 |
   | `me`, `setMe(id \| null)` | `localStorage["silsilah_share_me_" + token]`, read after mount and kept only while that person is in the payload |
   | `sheet: null \| "picker" \| "search" \| "privacy" \| "join" \| "fix" \| "menu"`, `open(name)`, `close()` | one at a time |
   | `camera: RefObject<TreeCameraHandle>` | the tree's handle |
   | `say(text)` | puts a sentence in the page's one polite live region |

   All storage access sits in `try`/`catch` (private mode).
6. `ShareTreeData` (async server component): `const payload = await getSharePayload(token)`; `null` → `<ShareFailed />`
   (client, in `DeadLink.tsx`: `EmptyState`-like block in the canvas with `dead.failedTitle`, `dead.failedBody` and an outline
   "Coba lagi" → `router.refresh()`), else `<ShareView payload={payload} />`.
7. `TreeFrameSkeleton`: the final layout with `Skeleton` blocks: a 64 px chip row with three pills (180, 150, 130 x 48), and in
   the canvas two boxes of `var(--node-w)` x `var(--node-h)` side by side 40 px apart at `top: 96px`, three 34 px apart 80 px
   below them, two below those; from 1024 the 400 px panel column is there, empty. `aria-busy="true"`, no word.
8. `DeadLink` (server, props `kind`, `locale`, `href`): `<div className="share-dead" data-theme="light">` with
   `SiteHeader variant="focused"` and `StateScreen` (motif on): "gone": `dead.title`, `dead.body`, actions outline
   `dead.start` → "/" and text `dead.login` → "/login"; "failed": `dead.failedTitle`, `dead.failedBody`, outline
   `common.retry` as a plain link to `href`. Board Share-desktop frame 4. The HTTP status stays 200.
9. `SupportView.tsx` (client; props `id`, `full`): what `app/staf/bantuan/[id]/page.tsx` renders instead of `ShareView`. It
   calls `staff.supportView(id)` once, shows `TreeFrameSkeleton` meanwhile and today's "Sesi bantuan belum dibuka atau sudah
   berakhir" block on failure, then `<div className="share">` with `ShareState support={{ backHref: "/staf/pohon/" + id, full,
   expiresAt }}` (its `summary` built from the payload with `treeStats`), a header of its own and `ShareView`. The header: text
   button `ArrowLeft` "Kembali ke pohon", the tree's name as `h1`, and the flag `StatusPill status="pending"` with `Lock`
   instead of the clock: "Mode bantuan · hanya lihat · data orang hidup disamarkan" or, for `full`, "Superadmin · pohon lengkap ·
   hanya lihat · tercatat di log", and " · sampai {stamp(expiresAt, "id", { wib: true })}". With `support` set there is no cover,
   picker, kinship block, ask, "Ada yang salah?", share button or `?p=` writing. `full` passes `privateMarks` and the member
   legend. Phase 09 restyles the page around it.

### 12.4 Acceptance
- `curl -s http://127.0.0.1:3200/share/contoh-rahman` contains "Keluarga Besar Rahman", "12", "1940" and "Lihat pohon
  keluarga", and neither "Memuat" nor "Loading".
- `curl -s … | grep -o '<title>[^<]*'` prints `<title>Pohon Keluarga Besar Rahman`; the description is
  "12 orang · 4 generasi · sejak 1940. Lihat silsilahnya dan temukan bagaimana Anda bersaudara."; `/share/tidak-ada-sama-sekali`
  shows "Tautan ini sudah tidak aktif".
- With the QA backend stopped, the page shows "Pohon belum bisa dimuat" and "Coba lagi" within 5 seconds.
- `/staf/bantuan/{tree}` as `staf` (after "Buka untuk bantuan") still shows the redacted tree.

### 12.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 13: The cover (Part C, commit 2)

### 13.1 What
The cover (board Share-phone frame 2, Share-desktop frame 1; DECISIONS §9.1): the family's name on deep green, three
numbers, the couple it starts from, one filled button. It works before JavaScript.

### 13.2 Where
Rewritten `components/share/ShareCover.tsx` (server component). New `components/share/CoverActions.tsx`. Changed
`components/share/share.css`.

### 13.3 How
1. Markup, all text from `shareT(locale)`:
   ```tsx
   <section className="cover" data-theme="light" data-testid="share-cover" aria-labelledby="cover-title">
     <CoverLeave>
       <div className="cover-top">
         <GarisKeluarga on="deep" size="cover-phone" /> <GarisKeluarga on="deep" size="cover-desktop" />
         <Wordmark tone="deep" href="/" />
         <div className="cover-id">
           <p className="cover-label">{scope === "branch" ? t("cover.branch") : t("cover.kicker")}</p>
           <h1 id="cover-title" className="cover-title">{summary.tree_name}</h1>
           <p className="cover-by">{byline}</p>
         </div>
       </div>
       <div className="cover-body"> stats · founders · <CoverActions /> · lock line </div>
     </CoverLeave>
   </section>
   ```
   - `byline`: `cover.sharedBy` ("Dibagikan oleh Dewi · Desember 2026") or, without a name, `cover.sharedOn`. The month and year
     from `shared_at` with `event(iso, locale)`'s month table in `lib/format.ts`; if that module has no "month year" form, add
     `monthYear(iso, locale): string` there with two rows in `lib/format.test.mjs` ("Desember 2026", "December 2026"; WIB).
   - Stats: `<p className="cover-stats">` with three `<span>`, each `<b className="num">12</b><span>orang</span>`; "sejak" left out when
     `since` is null, "generasi" when 0. No `dl`, no count-up.
   - Founders, only when there are any: `<p className="cover-label-ink">` `cover.from`; `<p className="cover-founders">`: each name
     `fullName(f)` in Literata with `lifespan(f, locale)` under it in 14 px ("1940–2015", "± 1943–2020", "Masih hidup"); between the first
     and the second the tree's own "=" (`<svg width="20" height="7" viewBox="0 0 20 7" aria-hidden><path d="M0 1.25H20M0
     5.75H20"/></svg>`, stroke `var(--line)` 1.5) with a visually hidden "menikah dengan"; between further spouses " · "; after the last
     `cover.more` when `more_founders > 0`. With three or more spouses the years lines are left out.
   - Lock line: `Lock` 16 + `cover.private`, and the text button "Selengkapnya" (rendered by `CoverActions`, which has the i18n
     context) → `open("privacy")`. Until Task 19 it opens a plain `Dialog` 440 with the five `privacy.*` texts; Task 19 replaces it.
2. `CoverLeave` and `CoverActions` (client, in `CoverActions.tsx`):
   - "Lihat pohon keluarga": `<a className="btn btn-filled btn-lg" href="?v=daftar">` + `ArrowRight`. With JavaScript the click is
     intercepted and calls `leaveCover()`. "Saya yang mana?": `<a className="btn btn-text" href="?v=daftar#cari">`, intercepted to
     `open("picker")` (until Task 18: `leaveCover()`).
   - `leaveCover()`: `markSeen(token)`; if the payload is not here yet, the button shows its 16 px spinner and `cover.opening`
     ("Menyiapkan pohon…") with `aria-busy`, and the cover leaves when `ready` turns true; then `cover = "leaving"` (class
     `is-leaving`), after `DUR.exit` ms `"gone"`: the section is removed, focus goes to the canvas region
     (`[data-testid="tree-canvas"]`, `tabIndex={-1}`), and `say(t("tree.opened"))`. Under reduced motion it goes at once.
   - On mount, `import("@/components/tree-view/TreeView")` so that the tree's code is there by the first tap.
   - No autofocus. The first Tab stop is the wordmark link.
3. `share.css`:
   ```css
   .cover { position: fixed; inset: 0; z-index: var(--z-overlay); overflow-y: auto; background: var(--bg); color: var(--ink); }
   .cover.is-leaving { animation: cover-out var(--dur-exit) var(--ease-exit) forwards; }
   @keyframes cover-out { to { opacity: 0; transform: translateY(-24px); } }
   .cover-top { position: relative; box-sizing: border-box; min-height: 360px; display: flex; flex-direction: column;
     justify-content: space-between; gap: 32px; padding: 12px 20px 32px; background: var(--deep); }
   .cover-top .garis { position: absolute; top: 16px; right: 16px; }
   .cover-id { display: flex; flex-direction: column; gap: 8px; }
   .cover p, .cover h1 { margin: 0; }
   .cover-label { font: 600 14px/20px var(--font-sans); color: var(--on-deep-soft); }
   .cover-label-ink { font: 600 14px/20px var(--font-sans); color: var(--muted); }
   .cover-title { font: 600 var(--t-cover)/var(--lh-cover) var(--font-serif); letter-spacing: -0.01em; color: var(--on-deep);
     text-wrap: balance; overflow-wrap: anywhere; }
   .cover-by { font-size: 16px; line-height: 24px; color: var(--on-deep-soft); }
   .cover-body { box-sizing: border-box; display: flex; flex-direction: column; gap: 24px; padding: 24px 20px 20px; }
   .cover-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
   .cover-stats > span { display: flex; flex-direction: column; gap: 2px; font-size: 14px; line-height: 20px; color: var(--muted); }
   .cover-stats b { font-size: 32px; line-height: 36px; font-weight: 700; letter-spacing: -0.01em; color: var(--ink); }
   .cover-founders { display: flex; flex-wrap: wrap; align-items: flex-start; row-gap: 4px; margin-top: 8px; }
   .cover-founders b { display: block; font: 600 18px/24px var(--font-serif); }
   .cover-founders small { display: block; font-size: 14px; line-height: 20px; color: var(--ink-soft); }
   .cover-founders .eq { height: 24px; display: inline-flex; align-items: center; margin: 0 6px; }
   .cover-actions { display: flex; flex-direction: column; align-items: center; gap: 4px; }
   .cover-actions .btn-lg { width: 100%; }
   .cover-lock { display: flex; gap: 8px; font-size: 14px; line-height: 20px; color: var(--muted); }
   .cover-lock svg { flex: none; margin-top: 2px; }
   .cover-top .garis.is-cover-desktop { display: none; }
   @media (min-width: 1024px) {
     .cover-top { min-height: 420px; padding: 32px 48px 48px; }
     .cover-top .garis { top: 24px; right: 24px; }
     .cover-top .garis.is-cover-desktop { display: block; }
     .cover-top .garis.is-cover-phone { display: none; }
     .cover-id, .cover-body { width: 100%; max-width: 680px; margin-inline: auto; }
     .cover-body { padding: 32px 0 48px; gap: 32px; }
     .cover-by { font-size: 18px; line-height: 28px; }
     .cover-stats { display: flex; gap: 48px; }
     .cover-actions { flex-direction: row; gap: 16px; }
     .cover-actions .btn-lg { width: auto; min-width: 320px; }
   }
   ```
   `.garis`, `.is-cover-phone` and `.is-cover-desktop` stand for the class names phase 00's `GarisKeluarga` renders; use the real
   ones, or wrap each in a `<span>` with these names.
4. While the cover shows, `document.documentElement.style.overflow = "hidden"`; restore it when it goes.
5. Delete `ShareView`'s old cover state and the `.share-cover*` rules of `globals.css`. Delete `localStorage`
   `silsilah_share_seen_{token}` once, on mount (CONTRACTS §8: the cookie replaces it).
6. `qa/routes.mjs`: add the row `share-cover`.

### 13.4 Acceptance
- Row `share-cover` passes: one filled button, one `h1`, axe clean, light with `silsilah_theme=dark` and with
  `colorScheme: dark`.
- 390 x 844: the deep block is 360 px tall, the title 40/44, the button 56 px tall and fully visible without scrolling.
  1440 x 900: the block 420 px, the title 56/60, text column 680 px centred.
- JavaScript off (Playwright `javaScriptEnabled: false`): the cover is complete, and "Lihat pohon keluarga" opens `?v=daftar`
  (complete from Task 15 on).
- A second visit (cookie set) shows the tree at once; `document.cookie` holds `silsilah_seen` with a 10-character key, never the
  token.
- With `prefers-reduced-motion`, the cover disappears without moving.

### 13.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only share-cover
```

## Task 14: Top bar, chip row, tree and theme (Part C, commit 3)

### 14.1 What
The frame around the share tree: top bar, chip row, the tree on phase 02's renderer, zoom bar and legend in their places,
and the device's colour scheme (boards Share-phone frames 3-6, Share-desktop frames 2-3).

### 14.2 Where
New `components/share/ShareHeader.tsx`. Rewritten `components/share/ShareView.tsx`. Changed `components/share/{ShareState.tsx, share.css}`,
`app/globals.css`, `qa/routes.mjs`.

### 14.3 How
1. `ShareHeader` (client; `bp = useBreakpoint()`), `<header className="share-bar" data-testid="site-header">`:

   | | Below 760 | 760-1023 | From 1024 |
   |---|---|---|---|
   | Height, padding | 56; 0 4 0 12 | 56; 0 8 0 16 | 64; 0 16 0 24 |
   | Left | `Mark` 28 in a 48 x 48 link "/" (`aria-label` `brand.home`), then the names | same | `Wordmark href="/"`, a 1 x 24 divider, then the names |
   | Family name | Literata 600 18/24, one line, ellipsis | same | 20/26 |
   | Line under it, 14/18 `--muted` | "12 orang · 4 generasi" | same | "12 orang · 4 generasi · sejak 1940" (`cover.stats`, `cover.statsNoSince`) |
   | Right | `IconButton kind="search"`, `IconButton kind="more"` | search, `LanguageChoice variant="button"`, more | `SearchField placeholder={t("search.placeholder")} kbd` 240 wide, `LanguageChoice variant="segmented"`, more, text link `spub.cta` + `ArrowRight` → "/" (or "/en") |

   The family name is the page's `<h1>` when `cover === "gone"`, else a `<p>` with the same class. Under 760 the language lives in
   `⋯` (DECISIONS §12.17). Changing the language writes the cookie (`lib/locale.ts`) and calls `router.refresh()`, so the
   server-rendered parts follow; if `LanguageChoice` does not refresh, do it in an `onChange` wrapper here.
2. `⋯` menu (`Menu`, its own sheet under 760; trigger `aria-label` `menu.label`), rows 48 with icon 20 and words:
   - `MenuLabel` "Tampilan", then the four views of `treeWords(locale).views` as `role="menuitemradio"` ("Garis keturunan", "Semua",
     "Leluhur", "Keturunan"; `Check` 16 on the current one), only while `view === "pohon"`;
   - `UserRound` `menu.whoAmI` → `open("picker")`, or with a person picked `UserRoundX` `menu.notMe` with the name → `setMe(null)`;
   - with a person picked: `Eye` / `EyeOff` `menu.showCaptions` / `menu.hideCaptions` (state only, not stored);
   - `Link` `menu.copyTree` → copies `${origin}/share/${token}`, toast `spub.copied`;
   - `UserPlus` `ask.button` (Task 20), `MessageCircle` `fix.menu` "Ada yang salah?" (Task 20);
   - `Info` `menu.aboutTree` → `markSeen(token, false)`, then `window.location.assign("/share/" + token)`: the cover comes back;
   - under 760 `Languages` "English" or "Bahasa Indonesia" (`aria-label` `lang.toEn` / `lang.toId`);
   - `Sprout` `menu.about` → "/" (or "/en").
   No theme item, no "Hanya-baca". In this part leave out the two rows of Task 20 and, until Task 18, "Saya yang mana?".
3. Chip row `<div className="share-chips" data-testid="share-chip-row">`, on `--bg` with 1 px `--border` below; it wraps under 760
   (two lines at 390 are right, BOARDS §12 G8): `SegmentedControl label={t("view.label")}` "Pohon · Daftar"; then outline 48
   "Saya yang mana?" → picker, or with a person picked outline `LocateFixed` "Ke Anda" (`treeWords(locale).zoom.toMe`) →
   `show(me)` (item 4) and, in Daftar, scroll to their row; then, only in "Pohon", `<Legend audience={support?.full ? "member" :
   "redacted"} leluhur={mode === "ancestors"} presentation={bp === "phone" ? "sheet" : "popover"} />`.
4. `ShareView({ payload })` (client): `setPayload(payload)` in an effect; canvas column + panel column. `TreeView` comes from
   `next/dynamic` with `ssr: false` and the skeleton's canvas as `loading` (`lazy-loading.md`), and is rendered only when `view ===
   "pohon" && cover !== "open"`: its first reveal (`silsilah_reveal_/share/{token}`, phase 02) then plays as the cover leaves.
   ```tsx
   <TreeView
     people={payload.people} relationships={payload.relationships} coparents={payload.coparents ?? []}
     variant="share" privateMarks={!!support?.full} view={mode}
     lineRootId={mode === "all" ? null : viewRoot} mainRootId={summary.root_id}
     centredId={anchor} selectedId={selectedId} youId={me} onLayout={onTreeLayout}
     onSelect={(id) => select(id)} onOpen={(id) => select(id)}
     relationWords={captions ? relationWords : undefined}
     insets={INSETS[bp]} cameraRef={camera} onCamera={(k) => setZoom(k)}
     label={familyTitle(summary.tree_name, locale)}
   />
   ```
   - Which line is open, in `ShareState`, by the rules of phase 03's workspace (03 Task A2.3 items 6-7; `familyGraph`, `lineageSet`,
     `rootFor`, `defaultRoot` from `lib/lineage.ts`). `TreeView` alone would not do it: it follows the centred person only, so somebody
     found by search, Daftar or `?p=` outside the open line would be selected and never drawn.
     ```tsx
     const [lineRoot, setLineRoot] = useState<number | null>(null); // null = the line of summary.root_id
     const [start, setStart] = useState<number | null>(null); // Leluhur and Keturunan
     const g = useMemo(() => familyGraph(payload?.people ?? [], payload?.relationships ?? []), [payload]);
     const mainRoot = summary.root_id != null && g.byId.has(summary.root_id) ? summary.root_id : defaultRoot(g);
     const root = lineRoot != null && g.byId.has(lineRoot) ? lineRoot : mainRoot;
     const line = useMemo(() => (root == null ? new Set<number>() : lineageSet(g, root)), [g, root]);
     const viewRoot = mode === "lineage" ? root : mode === "all" ? mainRoot : start;
     ```
     `show(id)`: in `lineage`, when `line` lacks `id`, `setLineRoot(rootFor(g, id))`; in `ancestors` and `descendants`, when the last
     `onTreeLayout` drew no node for `id`, `setMode("lineage")` and the same line rule; then remember `id` in a ref. An effect after every
     commit, and `onTreeLayout` after it stored the drawn ids, call `camera.current?.centerOn(id)` once and clear the ref, as soon as
     `camera.current` exists and the new layout has the person. `select(id)` applies the same rule and centres only with `centre: true`;
     the first selection from `?p=` goes through it too. "Ke Anda" is `show(me)`. The open line is not stored.
   - `setMode("ancestors" | "descendants")` sets `start` to `selectedId ?? me ?? mainRoot`, and it then stays while the visitor taps
     other cards, as in the workspace: a tap never rebuilds the view. Choosing the checked view again in `⋯` starts it from the
     person now selected.
   - `anchor` (`centredId`) = `me` when there is one and the open view holds them (`mode !== "lineage" || line.has(me)`); else
     `selectedId != null ? viewRoot : null`. So the Jalur starts at "Anda", else at the line's root; it is never somebody outside the
     open line, or `TreeView` would change the line back; with nobody selected it is `null`, so the tree opens on the founders' couple
     and not on one of them.
   - `relationWords` (a `useMemo` on `me` and the payload): for every **living** person `kinCardWord(kinPath(g, me, p.id), p,
     locale)` when not empty. The dead keep their years. No `storageKey`: a visitor's folds are not stored.
   - `INSETS` (module constants): phone `{ top: 16, right: 12, bottom: 212, left: 12 }`, tablet `{ top: 16, right: 16, bottom: 80,
     left: 16 }` (right 416 with the drawer open, a second constant), desktop `{ top: 16, right: 16, bottom: 80, left: 16 }`.
   - `?p=` selects that person before the first frame; nobody is selected otherwise.
5. Only the zoom bar floats: `<div className="share-zoom"><ZoomBar camera={camera} k={zoom} showReadout={bp !== "phone"} /></div>`
   (no `toMe`: "Ke Anda" is in the chip row). 16 px from the canvas corner; on phones 12 px above the sheet when there is one.
6. Person column in this part: from 1024 a 400 px `<aside className="share-panel" data-testid="person-panel">`, 760-1023 the same as a
   drawer over the canvas (no scrim, `IconButton kind="close"`, `pushLayer`), below 760 `BottomSheet` with the real `detent` API
   (200 px, 50 %, 92 %; a first tap opens it at `peek`; `data-testid="person-sheet"`, `data-detent`). Inside: today's
   `PublicProfile` with `KinshipCard`, and the footer line. From 1024 with nobody selected: "Pilih seseorang" /
   "Ketuk kartu di pohon untuk melihat keluarganya." (phase 03's keys `panel.pickTitle`, `panel.pickBody`).
7. `share.css`:
   ```css
   .share { min-height: 100dvh; background: var(--bg); color: var(--ink); color-scheme: light; }
   .share[data-theme="dark"] { color-scheme: dark; }
   .share-frame { height: 100dvh; display: grid; grid-template-rows: auto minmax(0, 1fr); }
   .share-bar { box-sizing: border-box; height: 56px; display: flex; align-items: center; gap: 8px; padding: 0 4px 0 12px;
     background: var(--surface); border-bottom: 1px solid var(--border); position: relative; z-index: var(--z-sticky); }
   .share-names { flex: 1 1 auto; min-width: 0; }
   .share-names h1, .share-names p { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .share-name { font: 600 18px/24px var(--font-serif); }
   .share-meta { font-size: 14px; line-height: 18px; color: var(--muted); }
   .share-body { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; }
   .share-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--border); }
   .share-main { position: relative; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); }
   .share-canvas { position: relative; min-width: 0; min-height: 0; overflow: hidden; }
   .share-zoom { position: absolute; z-index: var(--z-canvas-chrome); right: 12px; bottom: max(16px, calc(var(--sheet-top) + 12px)); }
   .share-panel { box-sizing: border-box; width: 400px; overflow-y: auto; background: var(--surface); border-left: 1px solid var(--border); padding: 24px; }
   .share-panel.is-drawer { position: absolute; inset: 0 0 0 auto; z-index: var(--z-panel); box-shadow: var(--shadow-float); }
   @media (min-width: 760px) { .share-bar { padding: 0 8px 0 16px; } .share-chips { padding: 8px 16px; } .share-zoom { right: 16px; bottom: 16px; } }
   @media (min-width: 1024px) {
     .share-bar { height: 64px; gap: 16px; padding: 0 16px 0 24px; }
     .share-name { font-size: 20px; line-height: 26px; }
     .share-main { grid-template-columns: minmax(0, 1fr) 400px; }
     .share-body { grid-template-rows: 64px minmax(0, 1fr); }
   }
   ```
   With the drawer open on a tablet, `.share-zoom` gets `right: 416px`. The panel width is the token `--w-panel`: write `var(--w-panel)` where the
   block says 400px (the ui-rules test accepts both).
8. Keys (one listener, ignored while a `dialog[open]` exists or the focus is in a field): `/` and Ctrl/⌘ + K open the search; Escape
   closes `topLayer()`, else clears the selection. Arrows, Enter and zoom keys belong to `TreeView`.
9. Delete from `globals.css` the rules only the old share page used: `.share-page`, `.share-head`, `.share-title`, `.share-meta`
   (old), `.share-loading`, `.share-cta`, `.share-foot`, `.share-dead*`, `.support-flag`, `.ws-panel`, `.ws-panel.sheet`,
   `.sheet-handle`, `.sheet-body`; grep each class first and keep what another page uses.
10. `qa/routes.mjs`: add `share-tree` (themes L, D).

### 14.4 Acceptance
- Row `share-tree` passes in both themes: `tree-names`, `tree-lines`, `tree-commits`, one `h1`, and `theme` (dark follows
  `colorScheme`, even with `silsilah_theme=light` stored).
- `budget-share` (full gate only): the route's JavaScript is at most 170 KB gzip. If it is over: `TreeView`, the sheets and `CommandPalette` must be
  behind `next/dynamic`, and no share file may import `@/components/workspace/*`.
- A tree with several lines: make a share link for "Uji 9 · 600 orang" on the QA stack (`POST /api/trees/{id}/share-links/` as `demo`), open it, and
  from Task 19 on search a person who is not in the open line (until then open `?p={id}`): their line opens, their card is selected and
  stands in the middle; "Leluhur" starts at them, and tapping a parent there selects the parent without rebuilding the view.
- With the sheet at `half`, tap another card, drag to `full`, then Back three times: half, peek, the page before; no press does nothing.
- 390 x 844: "Keluarga Besar Rahman" is whole in the top bar; chip row two lines; the founders' couple is in view at 100 %; no sheet
  until a tap; the zoom bar is 16 px from the bottom, 12 px above the sheet after it.
- 1440 x 900: bar 64, chips 64, canvas 1040 wide, panel 400; 820 x 1180: drawer 400, chips on one line, "EN" in the bar.
- The network log of a first visit shows no request to `/api/share/` from the browser.
- `grep -rn "silsilah_share_seen_\|ThemeToggle\|LangToggle\|PANEL_GAP" frontend/components/share` prints only the one-time removal.

### 14.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only share-cover,share-tree
QA_PHASE=05 npm run qa     # once, in full: budget-share, theme and the other site checks do not run with --only
```

## Task 15: Daftar (Part C, commit 4)

### 15.1 What
"Daftar": the same tree as text, by generation, complete without JavaScript (board Share-phone frame 7; spec-share §1.5).

### 15.2 Where
New `lib/share-list.ts`, `lib/share-list.test.mjs`, `components/share/ShareList.tsx`. Changed `components/share/{ShareView.tsx,
share.css}`, `qa/routes.mjs`.

### 15.3 How
1. Copy `share-list.ts` and its test from `docs/redesign/reference/share/lib/` to `frontend/lib/`. `shareList(people, relationships,
   coparents, parentsOf, rootId)` returns generations with blocks (`head`, `unions: { partner, children }[]`); `roman(n)`. Call it with
   `parentsOf = (id) => drawnParents(familyGraph(people, relationships), id)` from `lib/lineage.ts` (build the graph once), so the
   list groups children exactly as the tree draws them.
2. `ShareList` (no hooks, no browser APIs; props `payload`, `rootId`, `locale`, `members?: boolean`, `selectedId?`, `meId?`, `onSelect?`,
   `words?: Map<number, string>`), `<div className="sl" data-testid="share-list" id="cari">`:
   - per generation `<section aria-labelledby="gen-{n}">`: sticky `<h2 id="gen-{n}">` "Generasi I · 1940-an · 2 orang" (`list.gen`; `list.genPlain`
     when no birth year may be known, which is every living generation of a public link: never guess a decade);
   - per block a `<div className="sl-card" id="k-{head}">`: the head's row, then per union the partner's row, then the line "Anak:"
     (`list.children`), or "Anak dari Nadia:" (`list.childrenOf`) when the head has two or more unions, or
     `list.childrenOneParent` when no partner is recorded, then the children with a 2 px `--line` rule on their left;
   - a row is `<a className="sl-row" href={"?v=daftar&p=" + id + "#orang"}>` 56 high: `GenderGlyph` 24, the name 16/20 600 on one line with
     ellipsis and `title`, right `lifespan(p)` 14 `--muted` tabular; with `words` the relation word instead of "Masih hidup"; with `meId`
     the `Tag` "Anda". A child's row has "anak ke-1" (`list.childN`) as its second line instead of the years when the parents have more than one, and,
     when `family`, the text link "Lihat keluarga" + `ArrowDown` → `#k-{head of that person's block}`;
   - no marriage tags: a visitor never sees "cerai" or "istri ke-2" here. With `members` (support `full`) the adopted child's second
     line adds " · anak angkat".
   With `onSelect` the rows' clicks are intercepted (`preventDefault`, `onSelect(id)`), "Lihat keluarga" scrolls the block to the top
   (`scrollIntoView({ block: "start" })`) and gives it `is-target` (its background fades from `--surface-2` over
   `calc(var(--dur-camera) * 4)`; none under reduced motion).
3. `ShareView` renders it instead of the canvas when `view === "daftar"`. `#cari` (the cover's "Saya yang mana?" without JavaScript)
   is the `id` of the list's wrapper; there the browser's own find does the searching.
   With `?v=daftar&p={id}` the person's profile is server-rendered at the top as `<section id="orang">` (the panel's content) until
   the client mounts; after that the sheet or panel shows it.
4. `share.css`:
   ```css
   .sl { height: 100%; overflow-y: auto; padding-bottom: 96px; }
   .sl h2 { position: sticky; top: 0; z-index: 1; box-sizing: border-box; height: 44px; margin: 0; padding: 0 20px; display: flex;
     align-items: center; background: var(--surface); border-bottom: 1px solid var(--border); font: 600 14px/20px var(--font-sans); color: var(--ink-soft); }
   .sl section + section { margin-top: 16px; }
   .sl-card { margin: 12px 12px 0; padding: 4px 0; border: 1px solid var(--border); border-radius: var(--r-md); background: var(--surface); scroll-margin-top: 56px; }
   .sl-card.is-target { animation: sl-target calc(var(--dur-camera) * 4) var(--ease-standard); }
   @keyframes sl-target { from { background: var(--surface-2); } }
   .sl-row { box-sizing: border-box; min-height: 56px; padding: 0 12px; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; border-radius: var(--r-md); min-width: 0; flex: 1 1 auto; }
   .sl-row .nm { flex: 1 1 auto; min-width: 0; }
   .sl-row b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; line-height: 20px; }
   .sl-row small { font-size: 14px; line-height: 18px; color: var(--muted); }
   .sl-of { margin: 0; padding: 4px 12px 0; font-size: 14px; line-height: 20px; color: var(--muted); }
   .sl-kids { margin: 0 0 4px 23px; border-left: 2px solid var(--line); }
   .sl-kid { display: flex; align-items: center; }
   @media (hover: hover) and (pointer: fine) { .sl-row:hover { background: var(--surface-2); } }
   @media (min-width: 760px) { .sl > section { max-width: 680px; margin-inline: auto; } }
   ```
5. A visually hidden link is the first thing in the frame: `<a className="share-skip btn" href="?v=daftar">` `tree.skipToList` (the same
   rules as phase 03's `.wk-skip`, under this name); with JavaScript it sets the view and focuses the list's first heading.
6. `qa/routes.mjs`: add `share-list`.

### 15.4 Acceptance
- `lib/share-list.test.mjs` passes (4 tests: the Rahman link, three wives and an earlier husband, one recorded parent, nobody
  missing and no child twice over eight families and both audiences).
- Row `share-list` passes. With JavaScript off, `/share/contoh-rahman?v=daftar` lists all twelve people under four headings, and a
  row opens that person's profile section.
- `curl -s 'http://127.0.0.1:3200/share/contoh-rahman?v=daftar' | grep -ciE 'cerai|angkat|istri ke'` prints 0.
- Switching "Pohon · Daftar" keeps the selected person, and a reload keeps the view.

### 15.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only share-list
```

## Task 16: The share preview card (Part C, commit 5)

### 16.1 What
The preview card names the couple the tree starts from (board OG, card 2), and this part closes.

### 16.2 Where
`app/share/[token]/opengraph-image.tsx`, `docs/redesign/shots/05/`.

### 16.3 How
1. Replace Task 1's card by `getShareSummary` and add
   ```ts
   founders: s.founders.length
     ? { label: "Berawal dari", names: s.founders.slice(0, 3).map(fullName), more: extra > 0 ? `+${extra} lainnya` : undefined }
     : undefined,
   ```
   with `extra = Math.max(0, s.founders.length - 3) + s.more_founders`. `fullName` from `@/lib/people`.
2. The alternative text: rename the file's `alt` export to a `generateImageMetadata` only if `og:image:alt` must carry the family's name: use
   `export async function generateImageMetadata({ params })` returning `[{ id: "kartu", alt: "Bagan Pohon Keluarga Besar Rahman: 12 orang dalam 4
   generasi", size, contentType }]` (`01-app/03-api-reference/04-functions/generate-image-metadata.md`; `params` and `id` are Promises in
   Next 16). Text: `Bagan ${familyTitle(name, "id")}: ${people} orang dalam ${generations} generasi`.
   The image's address then ends in `/kartu`: the Bagikan dialog (Task 21) must read it from this convention.
3. End of the part ("Before you start", item 6), rows `share-cover,share-tree,share-list`.

### 16.4 Acceptance
- The `og` check passes for the share card; the card reads "H. Bapak Rahman = Hj. Ibu Siti" with the drawn rule, as
  `docs/redesign/reference/boards/OG.jpg` card 2.
- `curl -s http://127.0.0.1:3200/share/contoh-rahman | grep -o 'og:image:alt" content="[^"]*'` shows the sentence above.
- `QA_PHASE=05 npm run qa` ends with `Gate passed.`

### 16.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa
```

---

## Part D: Share page: person, kinship and asks

- **Depends on:** Part C merged.
- **Branch:** `redesign/05-share-person`.
- **Files touched:** new `frontend/components/share/{PickerSheet, SearchSheet, PrivacySheet, JoinSheet, FixSheet}.tsx`,
  `frontend/components/ui/Lightbox.tsx`; rewritten `frontend/components/share/{PublicProfile, KinshipCard, ShareButton,
  ShareLinksPanel}.tsx`; changed `frontend/components/share/{ShareView, ShareHeader, CoverActions, ShareState}.tsx`,
  `frontend/components/share/share.css`, `frontend/components/members/JoinRequests.tsx`, `frontend/lib/i18n-share.ts`,
  `frontend/lib/share-family.ts` (dead exports), `frontend/app/{globals.css, qa/Gallery.tsx, ui.css}`, `frontend/qa/routes.mjs`.
- **Size:** L (1.5 days), 6 commits.
- **What does not change here:** the tree, the cover and the list (Part C); the workspace's panel (phase 03); the look of the
  Anggota page (phase 07: this part only adds two lines of data to its join requests).

**Read (Part D):** DECISIONS §9 rows 7, 12-18, 27, 34, 35, §9.1, §10 rows 10, 16, 17, §11.5, §11.12, §11.13, §11.16, §11.17,
§11.18, §12.2, §12.3, §12.7, §12.17, §12.18; spec-share §1.6-§1.9, §1.11, §5.5 with the voids of §11.1; CONTRACTS §5.1, §7.2, §8;
BOARDS §7.3, §8.1 frames 4-6 and 8, §8.2 frames 2-3; `docs/redesign/reference/kit/recipes.mjs` functions `sheet`, `lightbox`,
`personRow`; `04-editor.md` Task 10 (`PersonPicker`); `lib/panel-family.ts` (phase 03).

**Row of this part:** `share-person` `/share/{share}?p={person:Dewi Rahman, S.Pd.}`. Before-shot: the same.

**Rules that bite in Part D**
- **A name in the profile is always the stored name** (`fullName`), also in the kinship sentence: "Dewi Rahman, S.Pd. adalah bibi
  Anda." (BOARDS §7.3), not the nickname of spec-share §1.8.4.
- **A sheet has one "Ada yang salah?"**, never two (§12.18): where the kinship block shows it, the actions below leave it out.
- **Nothing about the visitor leaves the device.** The person picked as "Anda" goes to the server only inside a join request the
  visitor sends.
- **Writing needs an account.** There is no anonymous write: "Ada yang salah?" goes out through WhatsApp.

## Task 17: Person sheet, panel and drawer (Part D, commit 1)

### 17.1 What
What a visitor reads about one person, in the sheet, the docked panel and the drawer (board Share-phone frame 4, Share-desktop
frames 2-3).

### 17.2 Where
Rewritten `components/share/PublicProfile.tsx`. Changed `components/share/{ShareView.tsx, share.css}`, `lib/i18n-share.ts`,
`qa/routes.mjs`.

### 17.3 How
1. Data: `const f = panelFamily({ person, centredId: null, people, relationships, coparents, editor: !!support?.full, canReview: false, nameOf:
   fullName, t, locale })` (phase 03's `lib/panel-family.ts`: the same groups, order and words as the workspace; with `editor: false` it says
   nothing about divorce, adoption or missing parents). `word` = `kinCardWord(...)` when somebody is picked and it is not this person.
2. Order, inside `<article className="pp">`:

   | Part | Content |
   |---|---|
   | Head | `Avatar` 64 (photo only for the dead: the payload has none for the living), `<h2 className="name-lg">` `fullName`, the nickname “Mbah Kakung” 16 `--muted` roman when there is one, then 14/20: living "Masih hidup"; the dead `lifeLine(p, locale)` ("Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75"); " · Anak ke-1 dari 2" from `birthPosition` |
   | Relation | with somebody picked: the chip 32 px (`--accent-tint`, `--link`, `UserRound` 16) `word`, or for the picked person `kin.isYou` "Ini Anda" + text button `kin.notMe` |
   | Kinship | Task 18's `KinshipCard`; while nobody is picked the outline button, full width, at least 48, two lines allowed: `ArrowLeftRight` `kin.ask` "Bagaimana saya bersaudara dengan Ahmad Rahman?" |
   | Lock note | living only: `Lock` 16 + `privacy.lockNote` 14/20 `--muted` + text button `common.learnMore` → `open("privacy")` |
   | Perjalanan hidup | `lifeMoments`, only with two or more dated moments: year 14 tabular, words 16. Marriages name the partner: `spub.moment.marriedTo` "Menikah dengan {name}" / "Married {name}" (extend `lifeMoments` to return one moment per dated marriage with `partner: number`) |
   | Fakta | `<dl>`: Lahir, Wafat (dates with `day()`, then ", {place}"), Dimakamkan, Kampung asal, Marga; empty rows left out; a living person has at most Marga |
   | Keluarga | `<h3>` `spub.family` "Keluarga" / "Family", then per group of `f.groups` with people a 14/600 label ("Orang tua", "Pasangan", "Anak", or "Anak dari Nadia (2)" per section, "Saudara kandung", "Saudara seayah", …) and `PersonRow`s: `meta` = the row's meta, or for living people `word` of that person when picked, else "Masih hidup"; `onSelect={(id) => select(id, { centre: true })}` |
   | Catatan, Foto | the dead only: notes 16/24 `pre-wrap`; photos in a 3-column grid, 1:1, gap 8, radius `--r-sm`, `loading="lazy"`, each a button that opens `Lightbox` (Task 19) |
   | Bagikan profil ini | 14/600 label; outline full width `Link` "Salin tautan" (toast `spub.copied`), outline `MessageCircle` `spub.whatsapp` → `https://wa.me/?text=` + `spub.waText`; no WhatsApp green; then text button `fix.menu` "Ada yang salah?" / "Something wrong?" → `open("fix")`, unless the kinship block already shows it |
   | Ask card | Task 20 |
   | Foot | 14 `--muted`: `pub.madeWith` + " · " + link `pub.makeYours` → "/" (or "/en") |

   Siblings split: the panel's one sibling group carries the word per row ("kakak", "adik seayah"); here the label is "Saudara kandung"
   for rows without "seayah"/"seibu" and "Saudara seayah" / "Saudara seibu" / "Saudara satu orang tua" for the others (`spub.sib.full`,
   `.paternal`, `.maternal`, `.one`).
3. Sheet at `peek` (200 px, content laid out for it): name on one line (Literata 24/30), one line 14 (life line and position), then either
   the outline `kin.ask` button or, with somebody picked, the relation chip + text button `kin.seePath` "Lihat jalurnya" → detent `half`, scrolled to the
   kinship block. An unconnected person: the chip's place says "Belum terhubung" with the text button "Ada yang salah?" (§12.18). `IconButton
   kind="close"` at the top right clears the selection. A card tap keeps the current stop; `pushLayer` steps down as phase 03's sheet does.
4. Panel (1024+) and drawer show the whole profile. Selecting scrolls it to the top; focus stays in the tree. With `?v=daftar&p=` the server renders
   the same component (it is a client component, so it is in the first HTML).
5. Remove the fallback of Task 14 item 6. Delete `.sp*` from `globals.css` when `grep -rn 'className="sp\|sp-' frontend/components frontend/app` finds no user.
6. `qa/routes.mjs`: add the row `share-person`.

### 17.4 Acceptance
- Row `share-person` passes; on `desktop` its panel reads like `docs/redesign/reference/boards/Share-desktop.jpg` frame 2 without a picked person.
- Ahmad Rahman on the public link: "Masih hidup · Anak ke-1 dari 2", "Anak dari Nadia (2)" before "Anak dari Rina (2)", Pasangan: only Rina; nowhere
  "cerai", "angkat", "menikah 1990" or 1965.
- H. Bapak Rahman: "Lahir 12 Maret 1940 · Wafat 1 Juni 2015 · usia 75", a timeline with "Menikah dengan Hj. Ibu Siti", burial place.
- 390 x 844: peek 200 px with everything inside, half 422, full 776 (± 1); at half the zoom bar is 12 px above the sheet.
- At most one `.btn-filled` in the sheet (the ask card's, from Task 20).

### 17.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only share-person,share-tree,share-list
```

## Task 18: "Saya yang mana?" and the kinship block (Part D, commit 2)

### 18.1 What
The visitor says once who they are; then every card, row and profile says how they are related (board Share-phone frames 5-6,
Kekerabatan section 3).

### 18.2 Where
New `components/share/PickerSheet.tsx`. Rewritten `components/share/KinshipCard.tsx`. Changed `components/share/{CoverActions, ShareHeader, ShareView,
ShareState}.tsx`, `share.css`.

### 18.3 How
1. `PickerSheet` (open when `sheet === "picker"`): below 760 a modal `BottomSheet detent="full"`, above a `Dialog` 440. Title `kin.whoAreYou` "Yang mana
   Anda?" with the text button "Batal" (`common.cancel`) at the right; `kin.pickHint`; then phase 04's `PersonPicker` with `inline`, `label={t("kin.nameLabel")}`,
   `placeholder={t("kin.typeName")}`, `autoFocus`, `people`, `relationships`, `value={null}`. Its rows already say "anak Ahmad Rahman & Nadia". Fewer than two
   letters: `minText={t("search.min")}`. Nothing found, through `emptyText={(q) => …}`: `kin.notFound` + outline `kin.askAdd` → `open("join")` at "Nama saya belum ada" with the typed name (only when
   `summary.allow_join`). Above the cover it opens over it.
2. Choosing: `setMe(id)`; from the cover `leaveCover()`; `select(null)`; `show(id)` (Task 14: opens their line, centres them once the tree is ready);
   `say(t("kin.picked", { name }))`. Nobody is selected, so the visitor sees their own card with the "Anda" tab in the middle of the family.
3. One place computes relations: `useKin()` in `ShareState`: `graph = useMemo(() => kinGraph(people, relationships))`, `people` as `Map<id, { name:
   fullName(p), gender }>`, and `kinOf(id)` = `kinPath(graph, me, id)` in a per-`me` cache. `ShareView`'s `relationWords`, the list's `words` and the profile use it.
4. `KinshipCard` (props `person`), on `--surface-2`, radius `--r-md`, padding 16:
   - label 14/600 `kin.blockTitle` "Bagaimana saya bersaudara?";
   - the sentence `kinAnswer(kin, fullName(person), locale, { people })` in Literata 600 20/26, the part equal to `kinTerm(...)` in 700;
   - `kinDetailLine` 16/24 when not null; `kin.called` with `kinCallTerms(...).join(", ")` when there are any (`summary.kinship_style`);
   - the path: `kin.path` "Jalur:" + " Anda" and then each of `kinPathSteps` on its own 48 px line: " → ayah Anda, " + the name as a text button that selects that
     person; 14 px `--muted`. Split each step at its last ", {name}". The "…" step is plain text;
   - with `kin.also` and a non-empty `kinTerm(kin.also, …)`: `kin.also` "Juga: {label} Anda";
   - `kin.asYou` "Anda: Citra" + " · " + text button `kin.notMe` "Bukan saya" → `setMe(null)`.
   - `kinShown(kin)` false: only the sentence ("Gita belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat."), the text button
     `fix.menu`, `kin.asYou`, and last the line `kin.cta` → "/" (or "/en"). No detail, no path, and no path from "Anda" in the tree: `anchor`
     (Task 14) is `null` while the selected person's answer is not `kinShown`; `TreeView` then marks at most that person's own line of ancestors.
   - self: `Ini Anda sendiri.`
5. The gate (§10 #10): in-law, step and asuh answers are hidden by `kinShown` alone. Phase 08 flips `GATES.kinAffinal` and changes no file here.
6. Captions: with "Sembunyikan hubungan di kartu" the cards fall back to "Masih hidup"; the sheet keeps the words.
7. When the person picked is not in the payload any more, forget them silently.

### 18.4 Acceptance
- Board check as Citra, Dewi selected (1440 x 900): "Dewi Rahman, S.Pd. adalah bibi Anda.", "Adik perempuan dari ayah Anda, Ahmad Rahman.", "Biasa dipanggil: Tante,
  Bibi", three path lines, "Anda: Citra · Bukan saya"; the tree's Jalur runs Citra → Ahmad → the founders → Dewi.
- Cards as Citra: "Ayah Anda", "Ibu Anda", "Bibi Anda", "Kakak Anda" (Budi), "Keponakan Anda" (Hana); Gita and Rina "Masih hidup"; the founders keep their
  years. Eka and Fajar read "Adik Anda", as on the board: the seed records the birth order of Ahmad's children, and the link carries it.
- Gita selected: the sentence above, one "Ada yang salah?" on the screen, no green path.
- Reload: "Anda" is still Citra. `localStorage` holds only `silsilah_share_me_contoh-rahman`; the network log shows no request when picking.
- "Anda" on Uji 9 (`/qa/tree` has no picker: seed a share link for it through the API on the QA stack): the tap that picks answers within 100 ms.

### 18.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only share-cover,share-tree,share-person
```

## Task 19: Search, the privacy sheet and Lightbox (Part D, commit 3)

### 19.1 What
Finding a relative by name, saying plainly what the link shows, and looking at photos.

### 19.2 Where
New `components/share/{SearchSheet, PrivacySheet}.tsx`, `components/ui/Lightbox.tsx`. Changed `components/share/{ShareView, CoverActions,
PublicProfile}.tsx`, `app/ui.css`, `app/qa/Gallery.tsx`.

### 19.3 How
1. `SearchSheet`: below 760 a modal full sheet titled `spub.search` "Cari nama" with the text button "Tutup"; above, phase 03's `CommandPalette`
   (`people`, `relationships`, `title={t("spub.search")}`, `placeholder={t("search.placeholder")}`, `meId={me}`, `emptyText={(q) => t("spub.none", { q })}`). The sheet holds `PersonPicker inline hideLabel
   label={t("spub.search")} placeholder={t("spub.searchPlaceholder")} youId={me} autoFocus` with the same
   `emptyText`. A pick closes it and runs `select(id, { centre: true })`; in
   "Daftar" it scrolls to that row. Opened from `IconButton search`, the field, `/` and Ctrl/⌘ + K.
2. `PrivacySheet`: `Dialog` 440 (a full-height sheet under 760 is too much for five lines: below 760 use a modal `BottomSheet` with `detent="half"`), title
   `privacy.title`; a list of `privacy.visible`, `privacy.hidden`, `privacy.never` with everything before the first ":" in 600, then `privacy.revoke`; 16/24;
   outline `privacy.ok` "Mengerti", full width under 760. It replaces Task 13's plain dialog; also opened by the lock note.
3. `Lightbox` (CONTRACTS row 35; default export, props `images`, `index`, `onIndexChange`, `onClose`): a native `<dialog className="lightbox">` with
   `showModal()` and `pushLayer`; background `--toast-bg` at full opacity, no blur (§12.7), `color: var(--toast-ink)` (the toast's text token); `IconButton
   kind="close"` 48 at top 8, right 8; the image `object-fit: contain` in the rest; caption 14 and "2 dari 5" (`lightbox.count`, "{n} dari {of}" / "{n} of {of}")
   under it. More than one image: from 760 `ChevronLeft` / `ChevronRight` 48 buttons (`lightbox.prev` "Foto sebelumnya", `lightbox.next` "Foto berikutnya"),
   arrow keys, and on touch a horizontal swipe over 48 px; the ends do not wrap: the button there is `disabled`. Pinch zoom is the browser's own
   (`touch-action: pinch-zoom pan-x pan-y` on the image). The neighbours are preloaded. Enter with `fade-in` `--dur-enter`; focus goes to the close button and
   returns to the thumbnail. Put its rules in `app/ui.css` and an example with two drawn SVG images (data URLs, no people) on `/qa`.

### 19.4 Acceptance
- "mbah uti" finds Hj. Ibu Siti; "xyz" shows "Tidak ada “xyz” di pohon ini. Coba nama panggilan atau ejaan lain." at 390 and at 1440.
- Escape and the phone's Back close only the top sheet; focus returns to its opener (axe clean with each one open: check by hand and say so in the PR).
- The privacy sheet's text equals board Share-phone frame 8.
- `/qa` shows the Lightbox example; `QA_PHASE=05 npm run qa -- --only qa-gallery` passes.

### 19.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only qa-gallery,share-person
```

## Task 20: "Minta bergabung" and "Ada yang salah?" (Part D, commit 4)

### 20.1 What
The two things a visitor can do: ask to join, and say that something is wrong (spec-share §1.9).

### 20.2 Where
New `components/share/{JoinSheet, FixSheet}.tsx`. Changed `components/share/{ShareState, ShareHeader, PublicProfile, KinshipCard}.tsx`, `share.css`.

### 20.3 How
1. Who is asking: `useMembership()` in `ShareState`. Without `getToken()`: `"guest"`. With one: `api.getTree(summary.tree_id)`: 200 → `"member"`, 403/404 →
   `"visitor"`. A 401 must not throw a visitor out to `/login`: if phase 00's `request` redirects on 401, give it an option `{ redirect: false }` and use it here;
   treat it as `"guest"`. Until it is known, draw the guest state.
2. Ask card at the foot of the profile (a `Card`): `<h3>` `ask.title`, `ask.body`, **filled** 48 `ask.button`, or `ask.buttonAs` with the picked name → `open("join")`.
   A member sees instead "Anda anggota pohon ini." and the outline link `ask.open` → `/trees/{id}?p={selected}`. With `summary.allow_join` false and no
   membership: no card. The `⋯` menu gets `ask.button` under the same condition, and `fix.menu`.
3. `JoinSheet` (below 760 a modal full sheet, above `Dialog` 560 with the filled button in its footer), title `sjoin.sheetTitle` with `familyTitle`:
   - Step 1 `sjoin.who` "Siapa Anda di pohon ini?", skipped when "Anda" is set (then one line "Anda: Citra" + text button "Ganti"): `RadioCardGroup` `inTree`,
     `notInTree`, `justLook`. `inTree` shows `PersonPicker`. `notInTree` shows: "Nama lengkap" (required, max 200), `GenderChoice` "Jenis kelamin (opsional)" with
     "Belum tahu", and "Anak dari (opsional)": a `PersonPicker` up to two times (the second appears after the first choice, the first in its `exclude`), help "Admin akan
     memeriksa sebelum Anda ditambahkan.".
   - Step 2 in the same sheet, below: `Textarea` `sjoin.message`, placeholder `sjoin.messagePh`, 300 characters, counter "0/300" 14 `--muted`.
   - Signed in: filled `sjoin.send` "Kirim permintaan" → `api.shareJoinRequest(token, body)`. A guest: filled `sjoin.signInFirst` "Lanjut: daftar atau masuk" and
     `sjoin.signInNote`; it stores `localStorage.silsilah_pending_share_join = JSON.stringify({ token, tree_name, person, new_person, message })` and goes to
     `/login?mode=register&next=` + `encodeURIComponent("/share/" + token + "?gabung=1")`.
   - Coming back with `?gabung=1` (the `join` prop): the sheet opens with the draft, the cover stays away, and one tap on "Kirim permintaan" sends it. It never sends
     by itself. Change `sjoin.signInNote` to say so: "Setelah masuk, Anda kembali ke sini untuk mengirim permintaan." / "After signing in you come back here to send the
     request." The draft and the parameter are removed after a result or when the sheet is closed.
   - Results replace the form (focus on the heading): `pending` → `.state-dot.is-pending` `Hourglass` 24, `<h2>` `sjoin.sent`, `sjoin.sentBody`, outline `MessageCircle`
     `sjoin.remind` → `https://wa.me/?text=` "Halo, saya {nama} baru minta bergabung ke {familyTitle} di Jejak Silsilah. Mohon diperiksa ya. {SITE_URL}/trees" (`sjoin.remindText`),
     text "Tutup". When the answer's `created_at` is older than a minute the request was there already: `sjoin.already` with `dayLong(date)`, and the text button
     `sjoin.cancel` → `useFeedback().confirm` → `api.withdrawJoinRequest(request)` → toast "Permintaan dibatalkan." (`sjoin.cancelled`). `member` → "Anda sudah anggota
     pohon ini." (`sjoin.member`) + filled `ask.open`. 403 `join_closed`, 429 `too_many_requests` and everything else: `.outcome` above the button with `humanizeError`.
4. `FixSheet`: `Dialog` 560 / modal full sheet, title `fix.title`, sub `fix.sub` with the person and `summary.shared_by`, or `fix.subNoSharer`.
   - Guest and visitor: `ChipGroup multiple` with the seven words of `fix.chips` (split into `fix.chip.name`, `.date`, `.parents`, `.spouse`, `.child`, `.photo`, `.other`),
     `Textarea` `fix.label`, 4 rows, 500 characters, required; filled `MessageCircle` `fix.send` → `https://wa.me/?text=` with `fix.waText` (`{chips}` = " (Tanggal, Foto)" or
     ""); outline `fix.copy` → clipboard, toast `fix.copied`. A visitor with an account also reads `fix.joinFirst` as a text button → `open("join")` when `allow_join`.
   - Member: `fix.member` and filled `fix.memberBtn` → `/trees/{tree_id}?p={person}&usul=1` (phase 04 reads it).
   Opened without a selected person (from `⋯`): `{name}` is the family's title and the link is the tree's.

### 20.4 Acceptance
- As a guest on the QA stack: pick Citra, "Minta bergabung sebagai Citra" → sign in as `gita@example.com` → back on the share page with the sheet open and the
  draft filled; one tap. Because the seed already holds Gita's request with a code, the sheet says "Anda sudah mengirim permintaan pada …".
- A fresh account gets "Permintaan terkirim"; `demo` sees the request with its message at `/trees/{tree}/anggota`.
- `demo` opening the share link sees "Anda anggota pohon ini.", and "Usulkan di aplikasi" opens the workspace's suggestion form.
- With `allow_join_requests` switched off, no "Minta bergabung" appears anywhere on the page.
- An expired token in `localStorage` leaves the visitor on the share page as a guest.
- One filled button per layer, in every step.

### 20.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only share-person,share-tree
```

## Task 21: The Bagikan dialog, share links and join requests (Part D, commit 5)

### 21.1 What
The member's side: the "Bagikan" dialog shows what the family will see in WhatsApp, links can refuse join requests, and the admin reads who asked through
which link. Then this part closes.

### 21.2 Where
Rewritten `components/share/{ShareButton, ShareLinksPanel}.tsx`. Changed `components/members/JoinRequests.tsx`, `lib/i18n-share.ts`, `lib/share-family.ts`,
`app/globals.css`, `docs/redesign/shots/05/`.

### 21.3 How
1. `ShareButton` keeps its props and its trigger as phase 03 left it; `Modal` becomes `Dialog` 560, title `sharebtn.title`, sub `sharebtn.sub`:
   - `sharebtn.preview` "Begini tampilannya di WhatsApp" 14/600, then the real card: `<img src={"/share/" + token + "/opengraph-image/kartu"} width={1200} height={630} alt={the sentence of Task 16}>`,
     100 % wide, radius `--r-md`, 1 px `--border`, a `Skeleton` of the same ratio until `onLoad`; on error the block is left out. Take the path from the page's `og:image`
     convention (Task 16); if Next adds a hash, read the address once with `fetch("/share/" + token)` and the `og:image` meta tag instead.
   - the address in a read-only `Input`; **filled** `MessageCircle` `sharebtn.whatsapp` (text `sharebtn.waText` with `familyTitle(treeName, locale)`), outline `Copy` `sharebtn.copy`
     (toast `spub.copied`); text buttons `QrCode` `sharebtn.qrShow` / `qrHide` and `Settings2` `sharebtn.manage`.
   - Making the link: `Skeleton`s, `aria-busy`; failure: `.outcome` with `sharebtn.error` and outline "Coba lagi".
   `WhatsAppGlyph` goes when its last importer does.
2. `ShareLinksPanel`: one `Card` per link: `Tag` "Seluruh pohon" / "Satu cabang", the root's name or `links.includeAncestors` "{root} beserta leluhurnya", the address
   (14, `overflow-wrap: anywhere`), outline 40 "Salin tautan", outline danger "Cabut" (only `can_revoke`; `ConfirmDialog` as today), and, only with `can_revoke`, `Checkbox`
   `links.allowJoin` bound to `allow_join_requests` → `api.updateShareLink`; it flips at once and goes back with an error toast if the save fails. Creating: `RadioCardGroup`
   whole tree / branch; for a branch `PersonPicker` in place of the `<select>` of every person, and `Checkbox` for the ancestors; filled "Buat tautan". Errors through `humanizeError`.
3. `JoinRequests.tsx`: under the name, `user_name` instead of `username`; `joinreq.viaLink` "Lewat tautan berbagi dari {name}" / "Through {name}'s share link" when
   `via_share_link_by != null` (with an empty name "Lewat tautan berbagi"), else today's code line; `message` as "Pesan: “…”" (`joinreq.message`, "Message: “…”"). Same markup otherwise.
4. `lib/share-family.ts`: delete the exports nothing imports any more (`treeStats` stays for `SupportView`; `kinStruct`, `relativesOf`, `shareGraph` stay for `lib/panel-family.ts` and
   `birthPosition`, `lifeMoments` for the profile). Delete the old `kin.*`, `spub.*`, `pub.*` keys without a user, and the dead rules of `globals.css` (`.kin*`, `.share-sheet*`,
   `.share-link-*`), each after a `grep`.
5. End of the part, row `share-person` (and `share-cover,share-tree,share-list` again: their screens changed).

### 21.4 Acceptance
- `demo`, "Bagikan": the preview card, one filled button, and a message that starts "Ini Pohon Keluarga Besar Rahman kita."
- `budi` cannot flip the switch of Dewi's link (no checkbox); Dewi can, and the share page follows on reload.
- The join request of Task 20's fresh account shows "Lewat tautan berbagi dari Dewi" and its message; Gita's shows her code.
- `grep -rn "components/Modal\|genderClass\|lib/kinship" frontend/components/share` prints nothing.
- `QA_PHASE=05 npm run qa` ends with `Gate passed.`

### 21.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa
```

---

## Part E: Join and patungan previews

- **Depends on:** Part A (login, `SiteHeader`, `share.css`, `ogCard`) and Part B (`people/share_summary.py`, `familyTitle`) merged; Parts C and D by the
  order of the table.
- **Branch:** `redesign/05-join-pay`.
- **Files touched:** new `backend/trees/tests/test_join_preview.py`, `frontend/lib/{i18n-join, join-server, pay-server, pay-words}.ts`, `frontend/lib/pay-words.test.mjs`,
  `frontend/app/join/CodeForm.tsx`, `frontend/app/join/[token]/{JoinFlow, opengraph-image}.tsx`, `frontend/app/pay/[token]/{PayView, opengraph-image}.tsx`; rewritten
  `frontend/app/join/page.tsx`, `frontend/app/join/[token]/page.tsx`, `frontend/app/pay/[token]/page.tsx`; changed `backend/trees/{joining, views, urls}.py`,
  `frontend/lib/{types, api, i18n, i18n-collab}.ts(x)`, `frontend/app/login/next.ts`, `frontend/components/share/share.css`, `frontend/app/globals.css`,
  `frontend/qa/routes.mjs`, `docs/redesign/shots/05/`.
- **Size:** M (1 day), 5 commits.
- **What does not change here:** `components/join/{CodeEntry, MyJoinRequests}.tsx` (on `/trees`, phase 07) and the `joincode.*` keys they use; what happens on accept
  (`trees/joining.py` `join`); the look of `/pay/[token]` (phase 07).

**Read (Part E):** DECISIONS §3.6, §9 rows 3, 4, 30, 33, §11.16, §12.7, §12.9 (Gabung), §12.12, §12.18; spec-share §3 (all); CONTRACTS §6.3, §6.4, §8; BOARDS §8.3,
§4.3 cards 3-4, §1.5 (codes and accounts); today's `app/join/[token]/page.tsx`.

**Rows of this part:** `join` `/join`, `join-code` `/join/RAHMA7K4PQ9`, `join-expired` `/join/RAHMA5MX2TC`, `join-gita` `/join/RAHMAH3NW2D` (as `gita`). Before-shots: the same.

**Rules that bite in Part E**
- **Ten wrong codes lock a visitor out for an hour.** `find_invitation` counts by `X-Forwarded-For`. Every server-side call passes the visitor's own header on, and
  metadata, page and image share one cached lookup. While you test wrong codes by hand, restart the QA backend to clear the counter.
- **A code never opens the family.** The preview holds the tree's name, its counts and its founders; names inside the tree need an account and three letters.
- **The link to a page with a code is secret enough to stay out of search:** `/join/:path*` is in `NOINDEX_PATHS` already; metadata adds `robots` noindex.

## Task 22: Join backend: preview, summary and hints (Part E, commit 1)

### 22.1 What
The invitation tells who invites, what the family looks like and what role it really gives; a light summary serves the page shell and the WhatsApp preview.

### 22.2 Where
`backend/trees/{joining, views, urls}.py`, new `backend/trees/tests/test_join_preview.py`; `frontend/lib/{types, api}.ts`, new `frontend/lib/join-server.ts`.

### 22.3 How
1. From the repo root: `git apply --check docs/redesign/reference/backend/join-backend.patch && git apply docs/redesign/reference/backend/join-backend.patch` (it sits on Task 10's patch;
   conflicts as in Part B). Copy `docs/redesign/reference/backend/trees/tests/test_join_preview.py` to `backend/trees/tests/`.
   - `GET /api/join/{code}/` → `tree {id, name}`, `role`, `effective_role` (viewer while the plan has no editor slot), `approval_mode`, `code`, `inviter_name` (`public_name`, `""` without a
     name), `already_accepted`, `already_member`, `my_role`, `my_request` (`{id, created_at, person_name}` or `null`), `problem`, `needs_approval`, `for_person` (`{id, name, gender, hint}` or
     `null`), `family {people, generations, since, shape, founders, more_founders}`. `invited_by` (a username) is gone.
   - `GET /api/join/{code}/summary/` → `tree_name`, `inviter_name`, `usable`, `problem`, `expires_at` (only when expired), `people`, `generations`, `since`, `shape`. A known but unusable code answers
     200 with its `problem`, so the page can name the family and the reason; an unknown code is 404 and counts as a wrong guess; 429 after ten.
   - `GET /api/join/{code}/people/` items add `gender` and `hint` ("anak Ahmad Rahman & Nadia", else "istri Budi", from the links a visitor may know).
2. `lib/types.ts`: `InvitePreview` as above (`family: FamilySummary`, `approval_mode: ApprovalMode`); `JoinMatch` adds `gender: string; hint: string`; new
   ```ts
   export interface JoinSummary extends Pick<FamilySummary, "people" | "generations" | "since" | "shape"> {
     tree_name: string; inviter_name: string; usable: boolean; problem: InvitePreview["problem"]; expires_at: string | null;
   }
   ```
   `lib/api.ts`: `joinSummary: (code: string) => request<JoinSummary>(`/join/${encodeURIComponent(code)}/summary/`)`.
3. `lib/join-server.ts`:
   ```ts
   import { cache } from "react";
   import { headers } from "next/headers";
   import { serverApiBase } from "./share-server";
   import type { JoinSummary } from "./types";

   export type JoinLookup = { ok: true; summary: JoinSummary } | { ok: false; reason: "unknown" | "tooMany" | "failed" };

   /** One lookup per render for the page, its metadata and its image. The visitor's address travels along: wrong codes are
    * counted per visitor, and without it every visitor would look like this server. */
   export const getJoinSummary = cache(async (code: string): Promise<JoinLookup> => {
     if (!/^[A-Za-z0-9-]{6,40}$/.test(code)) return { ok: false, reason: "unknown" };
     const visitor = (await headers()).get("x-forwarded-for");
     try {
       const res = await fetch(`${serverApiBase()}/join/${encodeURIComponent(code)}/summary/`, {
         cache: "no-store", signal: AbortSignal.timeout(4000), headers: visitor ? { "X-Forwarded-For": visitor } : {},
       });
       if (res.ok) return { ok: true, summary: (await res.json()) as JoinSummary };
       return { ok: false, reason: res.status === 404 ? "unknown" : res.status === 429 ? "tooMany" : "failed" };
     } catch {
       return { ok: false, reason: "failed" };
     }
   });
   ```

### 22.4 Acceptance
- `python manage.py test trees` passes, with `test_join_preview.py` (6 tests: the preview without a username, an invitation for one person, my waiting request, the summary usable and
  expired, ten wrong guesses per visitor, a hint that never shows an adoption).
- `curl -s http://127.0.0.1:8200/api/join/RAHMA7K4PQ9/ | grep -c 'invited_by\|demo'` prints 0.

### 22.5 Verify
```sh
cd backend && .venv/bin/python manage.py test trees --parallel 4
cd ../frontend && npm run typecheck
```

## Task 23: `/join` (Part E, commit 2)

### 23.1 What
Typing a code (board Gabung frames 1, 8, 10).

### 23.2 Where
New `frontend/lib/i18n-join.ts`, `frontend/app/join/CodeForm.tsx`. Rewritten `frontend/app/join/page.tsx`. Changed `frontend/lib/i18n.tsx`, `frontend/components/share/share.css`,
`frontend/qa/routes.mjs`.

### 23.3 How
1. `lib/i18n-join.ts` exports `joinId`, `joinEn`, merged into `DICTS`. Keys for Tasks 23 and 24:

   | Key | id | en |
   |---|---|---|
   | `joinflow.title` / `joinflow.lead` | Gabung ke pohon keluarga / Masukkan kode undangan dari keluarga Anda. | Join a family tree / Enter the invite code from your family. |
   | `joinflow.code` | Kode undangan | Invite code |
   | `joinflow.codeHint` | Biasanya dikirim admin keluarga lewat WhatsApp, bentuknya seperti RAHMA-7K4PQ9. | The family admin usually sends it on WhatsApp. It looks like RAHMA-7K4PQ9. |
   | `joinflow.next` | Lanjut | Continue |
   | `joinflow.incomplete` | Masukkan kode yang lengkap | Enter the whole code |
   | `joinflow.noCode` | Tidak punya kode? Minta tautan undangan di grup keluarga Anda. | No code? Ask for the invite link in your family group. |
   | `joinflow.home` / `joinflow.trees` | Kembali ke beranda / Pohon saya | Back to the home page / My trees |
   | `joinflow.unknown` | Kode ini tidak ditemukan. Periksa ejaannya dengan orang yang mengirimnya. | We can't find this code. Check the spelling with whoever sent it. |
   | `joinflow.expiredOn` | Kode ini sudah kedaluwarsa (berlaku sampai {date}). Minta kode baru ke admin. | This code has expired (valid until {date}). Ask the admin for a new one. |
   | `joinflow.tooMany` / `joinflow.tooManyShort` | Terlalu banyak kode yang salah. Coba lagi dalam satu jam, atau minta admin mengirim tautannya. / Coba lagi dalam satu jam. | Too many wrong codes. Try again in an hour, or ask the admin to send the link. / Try again in an hour. |
   | `joinflow.step` | Langkah {n} dari 3 · {name} | Step {n} of 3 · {name} |
   | `joinflow.step1` / `2` / `3` | Undangan / Akun / Siapa Anda | Invitation / Account / Who you are |
   | `joinflow.invited` | Anda diundang | You're invited |
   | `joinflow.facts` / `joinflow.factsNoSince` | {people} orang · {gens} generasi · sejak {since} / {people} orang · {gens} generasi | {people} people · {gens} generations · since {since} / {people} people · {gens} generations |
   | `joinflow.from` | Berawal dari | It begins with |
   | `joinflow.by` / `joinflow.byNobody` | {name} mengundang Anda bergabung sebagai {role}. / Anda diundang bergabung sebagai {role}. | {name} invited you to join as {role}. / You're invited to join as {role}. |
   | `joinflow.can.viewer` | bisa melihat seluruh pohon dan mengusulkan perbaikan. | can see the whole tree and suggest corrections. |
   | `joinflow.can.editor` | bisa menambah dan memperbaiki data keluarga. | can add and correct family details. |
   | `joinflow.can.checked` | Perubahan Anda diperiksa admin dulu. | Your changes are checked by the admin first. |
   | `joinflow.noSlot` | Pembaca (paket pohon ini belum mencakup kontributor) | Viewer (this tree's plan doesn't include contributors yet) |
   | `joinflow.then` | Yang terjadi berikutnya: | What happens next: |
   | `joinflow.then1` / `then2` / `then3` / `then3now` | Daftar atau masuk (gratis). / Pilih nama Anda di pohon, jika sudah ada. / Admin memeriksa, lalu pohon muncul di Pohon saya. / Anda langsung bisa membuka pohonnya. | Sign up or sign in (free). / Pick your name in the tree, if it's there. / The admin checks, then the tree appears in My trees. / You can open the tree right away. |
   | `joinflow.signIn` | Daftar atau masuk untuk bergabung | Sign up or sign in to join |
   | `joinflow.asUser` / `joinflow.switch` | Masuk sebagai {name}. Bukan Anda? / Ganti akun | Signed in as {name}. Not you? / Switch account |
   | `joinflow.who` / `joinflow.whoText` | Yang mana Anda? / Pilih nama Anda supaya Anda bisa memperbarui data Anda sendiri. Boleh dilewati. | Which one is you? / Pick your name so you can keep your own details up to date. You can skip this. |
   | `joinflow.name` / `joinflow.namePh` | Nama Anda / Ketik nama Anda… | Your name / Type your name… |
   | `joinflow.min` / `joinflow.searching` / `joinflow.found` | Ketik minimal 3 huruf. / Mencari… / {n} nama ditemukan | Type at least 3 letters. / Searching… / {n} names found |
   | `joinflow.none` | Tidak ada nama “{q}” di pohon ini. Coba nama panggilan atau ejaan lain, atau pilih “Nama saya belum ada di pohon”. | No “{q}” in this tree. Try a nickname or another spelling, or choose “My name isn't in the tree”. |
   | `joinflow.taken` | sudah terhubung ke akun lain | already linked to another account |
   | `joinflow.notIn` / `joinflow.skip` | Nama saya belum ada di pohon / Lewati, saya hanya ingin melihat | My name isn't in the tree / Skip, I only want to look |
   | `joinflow.fullName` / `joinflow.gender` | Nama lengkap Anda / Jenis kelamin (opsional) | Your full name / Gender (optional) |
   | `joinflow.parents` / `joinflow.parentsPh` | Nama ayah atau ibu Anda / Ketik nama… | Your father's or mother's name / Type a name… |
   | `joinflow.childOf` / `joinflow.added` | Anda akan ditambahkan sebagai anak dari {parents}. Admin memeriksa dulu. / Admin akan memeriksa sebelum Anda ditambahkan. | You'll be added as the child of {parents}. The admin checks first. / The admin checks before you're added. |
   | `joinflow.backToPick` | Saya sudah ada di pohon | I'm already in the tree |
   | `joinflow.ask` / `joinflow.now` | Minta bergabung / Gabung sekarang | Ask to join / Join now |
   | `joinflow.forYou` / `joinflow.yes` / `joinflow.no` | Undangan ini untuk {name}. Ini Anda? / Ya, ini saya / Bukan saya | This invitation is for {name}. Is that you? / Yes, that's me / Not me |
   | `joinflow.sent` / `joinflow.sentText` | Permintaan terkirim / Admin {tree} akan memeriksanya. Setelah disetujui, pohon ini muncul di Pohon saya. | Request sent / {tree}'s admin will check it. Once approved, the tree appears in My trees. |
   | `joinflow.sentAs` / `joinflow.sentOn` | Dikirim {date}, sebagai {name}. / Dikirim {date}. | Sent {date}, as {name}. / Sent {date}. |
   | `joinflow.remind` / `joinflow.remindText` | Ingatkan admin lewat WhatsApp / Halo, saya sudah minta bergabung ke {title} di Jejak Silsilah. Mohon diperiksa ya. {url} | Remind the admin on WhatsApp / Hi, I've asked to join the {title} on Jejak Silsilah. Could you check it? {url} |
   | `joinflow.toTrees` | Ke Pohon saya | Go to My trees |
   | `joinflow.cancel` / `joinflow.cancelAsk` / `joinflow.cancelYes` / `joinflow.cancelNo` | Batalkan permintaan / Batalkan permintaan ini? / Ya, batalkan / Tidak | Cancel request / Cancel this request? / Yes, cancel / No |
   | `joinflow.welcome` / `joinflow.joinedAs` | Selamat datang di {tree} / Anda bergabung sebagai {role}. | Welcome to {tree} / You joined as {role}. |
   | `joinflow.claimWaits` / `joinflow.downgraded` / `joinflow.claimTaken` | Profil Anda menunggu pemeriksaan admin. / Paket pohon ini belum mencakup kontributor, jadi Anda bergabung sebagai Pembaca. / Profil itu sudah terhubung ke orang lain, jadi Anda bergabung tanpa profil tersebut. | Your profile is waiting for the admin to check it. / This tree's plan doesn't include contributors yet, so you joined as a Viewer. / That profile is already linked to someone else, so you joined without it. |
   | `joinflow.open` | Buka pohon | Open the tree |
   | `joinflow.another` | Masukkan kode lain | Enter another code |

2. `app/join/page.tsx` (server): `metadata` title "Gabung ke pohon keluarga", description "Masukkan kode undangan dari keluarga Anda untuk melihat dan ikut melengkapi pohon keluarga.",
   `robots` noindex; renders `<div className="auth" data-theme="light"><SiteHeader variant="focused" /><CodeForm /></div>`.
3. `CodeForm.tsx` (client; props `initialCode?: string`, `initialProblem?: "unknown" | "tooMany" | "failed" | null`), `<main className="flow">`:
   - `.flow-head` with the `h1` and the lead; `Field label={t("joinflow.code")} help={t("joinflow.codeHint")}` with an `Input className="code code-input"`, `autoCapitalize="characters"`,
     `autoComplete="off"`, `spellCheck={false}`, `enterKeyHint="go"`.
   - As typed: upper case, anything but letters, digits and "-" dropped. The "-" goes in front of the last six characters (`display_code` in `trees/models.py`), but a code is 7 to 11
     characters long, so add it only when the text without it reaches 11 characters or when the field loses focus with 7 or more. Never while the caret is inside the text, and never on
     a deletion.
   - Outcome under the field (`.outcome`, `Info`, `role="status"`), never in the danger style: `joinflow.unknown`, `error.code_revoked`, `joinflow.expiredOn` with `dayLong(expires_at)`,
     `error.code_used_up`, `joinflow.tooMany`, or `humanizeError`. It goes away with the next change of the text.
   - Filled `joinflow.next` (size 56, full width, `type="submit"`): with fewer than 6 letters or digits `reason={t("joinflow.incomplete")}`; after a 429 `reason={t("joinflow.tooManyShort")}`
     (`aria-disabled`, §12.12); otherwise enabled, also under an outcome.
   - Submit: `api.joinSummary(code)`: usable → `router.push("/join/" + code)` with the code without "-"; not usable or 404 or 429 → the outcome, the text stays and is selected.
   - `joinflow.noCode` 14/20 `--muted`; text button "Kembali ke beranda" → "/" (or "/en"), or signed in "Pohon saya" → `/trees`.
4. `share.css`: `.code-input { height: var(--h-primary); padding: 0 16px; }`; `.code` (tokens.css) gives the 20/24 700 face.
5. `qa/routes.mjs`: add the row `join`.

### 23.4 Acceptance
- Row `join` passes. `joinId` and `joinEn` have the same keys (add the assertion to `lib/i18n-parity.test.mjs`).
- "rahma7k4pq9" typed shows "RAHMA-7K4PQ9", Enter opens step 1; "RAHMA-5MX2TC" shows "Kode ini sudah kedaluwarsa (berlaku sampai 30 Juni 2025). Minta kode baru ke admin.";
  deleting back to "RAHMA" works.
- The eleventh wrong code shows the outcome and "Lanjut" with "Coba lagi dalam satu jam.".

### 23.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only join
```

## Task 24: `/join/[token]` (Part E, commit 3)

### 24.1 What
From an invitation to the tree in three calm steps (board Gabung frames 2-9; spec-share §3.2).

### 24.2 Where
Rewritten `frontend/app/join/[token]/page.tsx`. New `frontend/app/join/[token]/JoinFlow.tsx`. Changed `frontend/app/login/next.ts`, `frontend/lib/i18n.tsx`, `frontend/lib/i18n-collab.ts`,
`frontend/components/share/share.css`, `frontend/app/globals.css`, `frontend/qa/routes.mjs`.

### 24.3 How
1. `page.tsx` (server): `const look = await getJoinSummary(token)`. Not `ok` → `<CodeForm initialCode={token} initialProblem={look.reason} />`. Not `usable` with `problem` `"expired"` → `CodeForm` with the
   code and the expiry sentence (frame 8); `"used_up"` or `"revoked"` → the problem state (frame 9): `h1` the tree's name, `.outcome` with `error.code_used_up` / `error.code_revoked`, filled
   `joinflow.another` → `/join`. Usable → `<JoinFlow code={token} summary={look.summary} />`. All inside the shell of Task 23 item 2. Metadata in Task 25.
2. `JoinFlow` (client) loads `api.previewJoin(code)` once (with the token when signed in) and `api.me()` for the name; until then it renders step 1 from `summary` with `Skeleton`s for the founders,
   the sentence and the button. State, in this order of precedence: `already_member` with a role at least the offered one → success state `member`; `my_request` → pending state; signed out →
   step 1; signed in → step 3.
3. The step line: `<p className="steps">` with three 8 px dots (`done` filled `--accent`, `now` a 2 px ring `--accent`, `next` a 1.5 px ring `--border-control`; `aria-hidden`) and `joinflow.step`, 14/20.
   Signed in, step 3 shows two dots done.
4. Step 1: label 14/600 `joinflow.invited`; `h1` the tree's name; `Card`: `joinflow.facts` in Literata 600 16/24, a 1 px rule, `joinflow.from`, the founders' line with the drawn "=" (extract the
   cover's markup of Task 13 into `components/share/FoundersLine.tsx`, props `founders`, `more`, `years: boolean`, `locale`; here without years); `joinflow.by` with `role.{effective_role}`; the role
   in plain words: **Pembaca:** / **Kontributor:** in 600 and `joinflow.can.*`, plus `joinflow.can.checked` when the role is editor and `approval_mode === "contributors"`; with `role` editor and
   `effective_role` viewer the bold part is `joinflow.noSlot`; `joinflow.then` and an `<ol>` of three. Filled 56: signed out `joinflow.signIn` → stores `silsilah_pending_invite = JSON.stringify({ code,
   tree_name })` and goes to `/login?mode=register&next=` + `encodeURIComponent("/join/" + code)`.
5. Step 3: 14/20 `joinflow.asUser` with the name in 600 and the text button `joinflow.switch` → `api.logout()`, clear the token, store the invite as in step 1, `/login?next=…`. The tree's name stays
   the page's `h1` as a 14/600 label line above (`className="label"`), the question is the `h2` (24/30).
   - Invitation for one person: `h2` `joinflow.forYou`; a `Card` with `GenderGlyph` 24, the name 600 and `for_person.hint` ("istri Budi"); the role sentence; filled `joinflow.yes` → accept with
     that person; text button `joinflow.no` → the free choice below.
   - Free choice: `joinflow.who`, `joinflow.whoText`; the name field (`role="combobox"` is not needed: a search `Input` and radio rows); from 3 letters `api.joinPeople(code, q)` after 250 ms, latest
     answer wins. One `role="radiogroup"`: the matches (56 px: radio 24, `GenderGlyph` 24, name 16/600, second line `hint` or `years`; a claimed person `aria-disabled` with `joinflow.taken`), then a 1 px
     rule, `joinflow.notIn`, `joinflow.skip`. The chosen row has the `--accent-tint` ground. Under the field an `aria-live="polite"` line: `joinflow.min`, `joinflow.searching`, `joinflow.none` visible,
     `joinflow.found` for screen readers only.
   - `joinflow.notIn` replaces the search: full name (required; starts with the account's name), `GenderChoice`, the parents' search (same endpoint, up to two, each a `Chip` with `GenderGlyph` 16 and a
     remove button), help `joinflow.childOf` or `joinflow.added`, text button `joinflow.backToPick`.
   - Filled 56: `joinflow.ask` when `needs_approval`, when the visitor is already a member with a lower role, or when adding themselves; else `joinflow.now`. Nothing chosen counts as skipping.
     `api.joinWithCode(code, person, newPerson)`; on `error` `.outcome` above the button with `humanizeError` (410 and 429 codes have their keys). On any answer remove `silsilah_pending_invite`.
6. Pending (frame 6): `.state-dot.is-pending` `Clock` 24; `h1` `joinflow.sent`; `joinflow.sentText`; 14 `--muted` `joinflow.sentAs` with `dayLong(created_at)`; outline `MessageCircle` `joinflow.remind`;
   text buttons `joinflow.toTrees` → `/trees` and `joinflow.cancel`, which turns into the line `joinflow.cancelAsk` with `joinflow.cancelYes` (`api.withdrawJoinRequest(id)` → back to step 3) and
   `joinflow.cancelNo`. The state is centred vertically from its dot on, left-aligned, as the board draws it.
7. Success (frame 7): `.state-dot.is-success` `Check` 24; `h1` `joinflow.welcome`; `joinflow.joinedAs`; then `joinflow.claimWaits` when `claim_pending`, `joinflow.downgraded` when `downgraded`,
   `joinflow.claimTaken` when `warning === "already_claimed"`; filled `joinflow.open` → `/trees/{tree}?p={person}`. After 1200 ms it opens by itself, but not with reduced motion, not when one of the
   three extra lines shows, and not once the visitor has pressed a key or touched the page. Focus goes to the button.
8. Step changes re-key `.flow` with `is-step` (opacity and translateX 8 px, `--dur-state`); focus goes to the new heading; the page title follows ("Siapa Anda · …" is not needed: keep one title).
9. `app/login/next.ts`: `pendingPath()` no longer needs Task 5's early removal of `silsilah_pending_invite`: delete it there.
10. Delete the `join.*` keys and the `joincode.*` keys only the old page used (keep those of `CodeEntry` and `MyJoinRequests`), and the `.join-*` rules without a user.
11. `share.css`:
    ```css
    .steps { display: flex; align-items: center; gap: 12px; font-size: 14px; line-height: 20px; color: var(--ink-soft); font-weight: 600; }
    .steps i { box-sizing: border-box; display: inline-block; width: 8px; height: 8px; border-radius: var(--r-pill); border: 1.5px solid var(--border-control); }
    .steps i + i { margin-left: -4px; }
    .steps i.done { background: var(--accent); border-color: var(--accent); }
    .steps i.now { border: 2px solid var(--accent); }
    .pick { display: flex; align-items: center; gap: 12px; min-height: 56px; margin: 0 -12px; padding: 0 12px; border-radius: var(--r-md); cursor: pointer; }
    .pick:has(input:checked) { background: var(--accent-tint); }
    .pick[aria-disabled="true"] { color: var(--muted); cursor: default; }
    .flow.is-step { animation: step-in var(--dur-state) var(--ease-enter) both; }
    @keyframes step-in { from { opacity: 0; transform: translateX(8px); } }
    ```
    The radios are native `<input type="radio">` in `<label className="pick">`.
12. `qa/routes.mjs`: add `join-code`, `join-expired`, `join-gita`.

### 24.4 Acceptance
- The three rows pass: one `h1`, one filled button, axe clean. `join-gita` shows "Permintaan terkirim" and "Dikirim …, sebagai Gita.".
- Signed out, `/join/RAHMA7K4PQ9` reads, line by line, like `docs/redesign/reference/boards/Gabung.jpg` frame 2 ("Dewi mengundang Anda bergabung sebagai Pembaca.").
- End to end on the QA stack with a new account: step 1 → Daftar (the banner names the tree) → step 3 → "Cit" → Citra is disabled ("sudah terhubung ke akun lain"), choose "Lewati, saya hanya ingin
  melihat" → "Selamat datang di Keluarga Besar Rahman" → the tree.
- With "Nama saya belum ada di pohon", name "Laila", parent "Budi": "Selamat datang …" with "Profil Anda menunggu pemeriksaan admin.", and `demo` finds the proposal.
- `grep -rn '"join\.' frontend/lib frontend/app frontend/components` prints nothing.

### 24.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa -- --only join,join-code,join-expired,join-gita,login
```

## Task 25: Join and patungan previews (Part E, commit 4)

### 25.1 What
Invitations and patungan links look as good in WhatsApp as the tree itself, and the phase closes.

### 25.2 Where
New `frontend/app/join/[token]/opengraph-image.tsx`, `frontend/app/pay/[token]/{PayView, opengraph-image}.tsx`, `frontend/lib/pay-server.ts`, `frontend/lib/pay-words.ts`, `frontend/lib/pay-words.test.mjs`. Rewritten
`frontend/app/pay/[token]/page.tsx`. Changed `frontend/app/join/[token]/page.tsx`, `docs/redesign/shots/05/`.

### 25.3 How
1. `/join/[token]` `generateMetadata` from `getJoinSummary` (always Indonesian; `robots` noindex, nofollow; `og:site_name`, `og:locale` `id_ID`, `og:url`, `twitter:card` `summary_large_image`):
   - usable: title absolute "{inviter} mengundang Anda ke {familyTitle}", without a name "Undangan ke {familyTitle}"; description "12 orang · 4 generasi. Ketuk untuk bergabung di Jejak Silsilah.";
   - anything else: "Undangan pohon keluarga · Jejak Silsilah", "Kode ini tidak bisa dipakai lagi. Minta kode baru ke admin keluarga.".
   `opengraph-image.tsx`: usable → `ogCard({ label: "Undangan", title: tree_name, note: inviter ? `${inviter} mengundang Anda` : undefined, stats })`; else `renderOgImage("id")`. `alt` "Undangan ke pohon
   keluarga".
2. `/pay/[token]`: move today's client page into `PayView.tsx` (`export default function PayView({ token }: { token: string })`, `useParams` gone, nothing else changed); `page.tsx` becomes a server
   component with the metadata and `<PayView token={token} />`.
3. `lib/pay-server.ts`: `getPatungan(token)` (React `cache()`, `GET /patungan/{token}/`, 4 s, `Patungan | null`) and the pure helpers in `lib/pay-words.ts`, tested by `lib/pay-words.test.mjs`
   (the three states and an unknown code):
   ```ts
   const PLAN: Record<string, string> = {
     keluarga_year: "Keluarga · 1 tahun", keluarga_month: "Keluarga · 1 bulan", warisan: "Warisan · seumur hidup",
     paguyuban_500_year: "Paguyuban 500 · 1 tahun", paguyuban_2000_year: "Paguyuban 2000 · 1 tahun", paguyuban_plus_year: "Paguyuban Plus · 1 tahun",
   };
   ```
   Check the six codes against `backend/billing/plans.py`; an unknown code uses `product_name`. Phase 07 replaces the map with `productLabel`. `pct` = `Math.min(100, Math.floor(raised / target * 100))`.
   Amounts through `lib/money.ts` `formatIDR` ("Rp 249.000").
   - open: "Ayo patungan untuk {familyTitle}", "60% terkumpul dari Rp 249.000. Paket {plan} untuk seluruh keluarga."; card `label` "Patungan keluarga", `progress { pct, words: "Rp 150.000 dari Rp 249.000
     terkumpul" }`, `foot` "Paket Keluarga · 1 tahun untuk seluruh keluarga";
   - funded: "Patungan {familyTitle} sudah terkumpul", "Terima kasih. Paket {plan} sekarang aktif untuk seluruh keluarga."; the card with `pct` 100 and "Rp 249.000 terkumpul";
   - cancelled or unknown: "Patungan pohon keluarga · Jejak Silsilah", "Patungan ini sudah ditutup."; `renderOgImage("id")`.
4. End of the phase ("Before you start", item 6): the full gate, rows `join,join-code,join-expired,join-gita`; `du -sh docs/redesign/shots/05` under 2 MB. Walk through "Done when" below.

### 25.4 Acceptance
- The `og` check passes for `/join/RAHMA7K4PQ9` and `/pay/patungan-rahman`; both cards match `docs/redesign/reference/boards/OG.jpg` cards 3 and 4.
- `curl -s http://127.0.0.1:3200/pay/patungan-rahman | grep -o '<title>[^<]*'` prints "Ayo patungan untuk Pohon Keluarga Besar Rahman"; the page itself looks and works as before.
- Ten loads of `/join/SALAH-000000` from one browser do not lock out another one (different `X-Forwarded-For`).
- `QA_PHASE=05 npm run qa` ends with `Gate passed.`

### 25.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=05 npm run qa
```

---

## Compare with the canvas

Open the board renders beside the QA stack (`docs/redesign/reference/boards/`, markup in `docs/redesign/reference/canvas/{Board}.dc.html`). Differences not listed here or in
Appendix 1 are findings for the PR.

| Board · frames (BOARDS) | Size | Compare with |
|---|---|---|
| `Masuk.jpg` §8.4: 1 "Masuk", 2 "Daftar" | 1440 x 900 | rows `login`, `login-register` |
| `Masuk.jpg`: 3 "Masuk dengan undangan", 4 "Daftar dengan galat", 5 "di dalam WhatsApp", 6 "kata sandi salah", 7 "lupa kata sandi", 8 "periksa email" | 390 x 844 | `/login` with a stored invitation; a taken email; a WhatsApp user agent in DevTools; a wrong password; `login-forgot`; after sending |
| `Share-phone.jpg` §8.1: 2 "sampul" | 390 x 844 | `share-cover` |
| `Share-phone.jpg`: 3 "pohon", 4 "lembar orang (setengah)" and "lembar penuh, digulir", 5 "Saya yang mana?", 6 "Anda = Citra", 7 "Daftar", 8 "privasi" | 390 x 844 | `share-tree`; tap Ahmad Rahman; the picker; pick Citra, tap Dewi; `share-list`; "Selengkapnya" |
| `Share-desktop.jpg` §8.2: 1 "sampul", 2 "pohon dan panel", 4 "tautan tidak aktif" | 1440 x 900 | `share-cover`; `share-person` after picking Citra; a wrong token |
| `Share-desktop.jpg`: 3 "tablet · laci 400" | 820 x 1180 | `share-person` at that size |
| `Kekerabatan.jpg` §7.3: 3 "Bagaimana saya bersaudara?", 4 "Biasa dipanggil", 7 "Kata 'Anda' di kartu" | 390 x 600 | the kinship block for Dewi and for Gita; the cards as Citra |
| `Gabung.jpg` §8.3: 1-10 | 390 x 844 | rows `join`, `join-code`, `join-expired`, `join-gita`, and the walks of Tasks 23-24 |
| `OG.jpg` §4.3: cards 2, 3, 4 | 1200 x 630 | the share, join and patungan images |

Where the boards and the built page differ on purpose: under 760 the language of the share page is in `⋯`, not in the bar (DECISIONS §12.17); Daftar names a decade only for a
generation whose birth years a visitor may know (the board writes "1960-an" over living people); Google's button is Google's own.

## Done when

- [ ] Part A: `/login`, `/login/lupa`, `/login/atur-ulang` match Masuk; email, username, Google and reset work; no username or raw API text on screen; no Google Fonts request in code;
      `docs/redesign/shots/05/login*.jpg` exist.
- [ ] Part B: `kin-path` (66 tests), `kin-words` (43), `family-title`, `share-seen` pass; `GATES.kinAffinal` is `false`; `test_share_join.py` passes; migrations `people/0021`, `trees/0012`,
      `accounts/0003` exist and `makemigrations --check` is clean.
- [ ] Part C: the cover and the list are complete without JavaScript; the browser never fetches `/api/share/` on a first visit; the tree follows the device's theme and the cover is
      always light; `budget-share` passes (at most 170 KB gzip).
- [ ] Part D: a visitor can pick "Anda", see the answer, ask to join and write a correction; the admin sees the request, its message and the link it came through.
- [ ] Part E: all ten Gabung states can be reached; `/join` and `/pay` links have their own cards.
- [ ] Privacy, on every part: on the public link of Keluarga Besar Rahman no "cerai", "angkat", "menikah" with a year for a living couple, no birth year of a living person, no email, no
      username, in HTML, JSON and images: `curl -s http://127.0.0.1:8200/api/share/contoh-rahman/ | grep -cE '1965|1968|1992|@example|divorce'` prints 0.
- [ ] `grep -rn "silsilah_theme" frontend/components/share frontend/app/share` prints nothing.
- [ ] `docs/redesign/shots/05/` and `shots/05/before/` are under 2 MB together.
- [ ] Every part: `QA_PHASE=05 npm run qa` ends with `Gate passed.`; `WARN` lines are in the PR.

## Commits

Run `npm test` and `npm run typecheck` before each commit (and `manage.py test` for the apps a commit changes), and the full gate before the last commit of each part. End each message with the
attribution lines your session requires.

Part A (`redesign/05-share-join-login`):
1. `feat(og): one preview-card renderer with fonts in the repo` (Task 1)
2. `feat(auth): sign in with email, display names, safe Google linking` (Task 2)
3. `feat(auth): password reset by email` (Task 3)
4. `feat(ui): focused site header and the sign-in strings` (Task 4)
5. `feat(login): new sign-in and sign-up page` (Task 5)
6. `feat(login): forgotten and new password pages` (Task 6)
7. `docs(redesign): phase 05 screenshots (Part A)`

Part B (`redesign/05-kin-share-api`):
1. `feat(share): tree titles and the seen-cover cookie` (Task 7)
2. `feat(kinship): kin-path, the relation between two people` (Task 8)
3. `feat(kinship): kinship words, in-law words behind a gate` (Task 9)
4. `feat(share): founders in the summary and join requests from share links` (Task 10)
5. `feat(share): types and client for the new share fields` (Task 11)

Part C (`redesign/05-share-page`):
1. `feat(share): server-rendered share page, metadata and dead links` (Task 12)
2. `feat(share): the new cover` (Task 13)
3. `feat(share): top bar, chip row and the new tree` (Task 14)
4. `feat(share): Daftar, the tree as a list` (Task 15)
5. `feat(og): founders on the share card` (Task 16)
6. `docs(redesign): phase 05 screenshots (Part C)`

Part D (`redesign/05-share-person`):
1. `feat(share): the visitor's person sheet and panel` (Task 17)
2. `feat(share): "Saya yang mana?" and how we are related` (Task 18)
3. `feat(share): search, privacy sheet and photo viewer` (Task 19)
4. `feat(share): ask to join and report a mistake` (Task 20)
5. `feat(share): Bagikan shows the WhatsApp preview; links can refuse requests` (Task 21)
6. `docs(redesign): phase 05 screenshots (Part D)`

Part E (`redesign/05-join-pay`):
1. `feat(join): richer invitation preview and a rate-limited summary` (Task 22)
2. `feat(join): the code page` (Task 23)
3. `feat(join): invitation, "Yang mana Anda?" and results` (Task 24)
4. `feat(og): WhatsApp previews for invitations and patungan` (Task 25)
5. `docs(redesign): phase 05 screenshots (Part E)`

## Hand-off notes

What later phases may rely on, by name:
- `ogCard(input: OgCardInput)`, `renderOgImage(locale)`, `OG_SIZE`, `OG_CONTENT_TYPE`, `OG_HOST`, `OG_FONTS`, `SERIF`, `SANS` (`lib/og-image.tsx`); `lib/og-tokens.ts`. Phase 06 gives
  `renderOgImage` its own layout behind the same call (`titleLines` stays: the blog card uses it); phase 09 moves the blog card to `ogCard` and removes `OG_FONTS`, `SERIF`, `SANS` from the exports.
- `SiteHeader variant="focused"` (phase 06 adds `"public"`, phase 07 `"app"`); `share.css` classes `.flow`, `.flow-head`, `.outcome`, `.state-dot`, `.auth` for other focused pages (`/pay`, `/checkout`).
- `lib/kin-path.ts` (`kinGraph`, `kinPath`, `Kin`) and `lib/kin-words.ts` (`KIN_WORDS`, `kinShown`, `kinTerm`, `kinAnswer`, `kinDetailLine`, `kinCallTerms`, `kinCardWord`, `kinPathSteps`). The landing (06) uses them
  with `tableMeasure`-style purity: no React, no i18n runtime. Phase 08 sets `GATES.kinAffinal`, compares `kinPath` with `cases.json` (its `relate.py` must mirror the four points of Task 8), and then removes
  `lib/kinship.ts` and `kinStruct`.
- `familyTitle(name, locale)`; `FoundersLine`; `Lightbox`; `lib/share-list.ts` (`shareList`, `roman`).
- `getShareSummary`, `getShareProblem`, `getSharePayload`, `requestLocale` (`lib/share-server.ts`); `getJoinSummary` (`lib/join-server.ts`); `getPatungan` (`lib/pay-server.ts`); `lib/pay-words.ts` (07 replaces its plan map
  with `productLabel`); `PayView` (07 redesigns it).
- Backend: `accounts.display.display_name` (members) and `public_name` (visitors); `accounts.usernames.username_from`; `accounts.throttle`; `silsilah.emails.send_email` (07 moves `proposals/notify.py` onto it);
  `AccountProfile.mark_verified`; `people.share_summary.family_summary`, `person_hints`; `trees.joining.request_from_share`; `JoinRequest.message`, `share_link`. A change of a user's email (07, `PATCH /auth/me/`
  does not allow one today) must clear `email_verified_at`.
- `/trees/{id}?p=…&usul=1` from "Usulkan di aplikasi"; `/login?next=…`, `?mode=register`, `?sesi=berakhir`, `/login/lupa?email=`.
- `SupportView` for `/staf/bantuan/[id]` (09 restyles the page around it).
- `NEXT_PUBLIC_DEMO_SHARE_URL` (OWNER-INPUTS Part B) turns on "Lihat pohon keluarga contoh" on `/login`.

## Appendix 1: Values this file chose

Where DECISIONS, the specs, BOARDS and CONTRACTS give no value or disagree, this file chose:
1. **Five parts,** one branch each (CONTRACTS §1 rule for split phases). Part A starts from a baseline at `QA_PHASE=04`.
2. **OG layout:** one centred column of 570 px (x 315-885), gaps 40/12/24/24/40, title 60/64 up to 22 characters, 52/58 up to 40, 44/50 above, cut at 60; a line that holds a digit is set in Literata as a whole (§11.21 asks
   for digit runs). At most two spouses on the card, then "+n lainnya".
3. **Cover exit** `--dur-exit` (160 ms) and translateY(-24px): §7.3 writes 200 ms, which no token has. "Lihat keluarga" fade: 4 x `--dur-camera`.
4. **Password show/hide** is a text button ("Tampilkan"), as the board draws it, not an eye icon (§6.4 allows only six icon-only actions).
5. **400 bodies of the auth endpoints** are `{"detail", "code": "invalid", "<field>": ["<code>"]}`, not spec-share's list of objects: `ApiError.fields` is `Record<string, string[]>`.
6. **`password_too_similar`** is reported as `password_too_common`; no separate sentence exists.
7. **`public_name`** beside `display_name`: a visitor never sees a name derived from an email. `shared_by` stays the first name only.
8. **A code request beats a share request:** a pending request made with a code is kept when the same person asks again through a share link.
9. **Founders come from the redacted links,** with dates in the shape `lifespan()` reads, and `more_founders`; spec-share's `born_year`, `died_year`, `photo_url` are not sent (§9.1 shows no photos).
10. **The join summary answers 200 for a known but unusable code,** with `problem` and `expires_at` (the board's expired state names the date); CONTRACTS had 410.
11. **Kinship:** the four points of Task 8; the order of full siblings from `sibling_rank` when dates are hidden, so Budi is "Kakak Anda" on the public link as on the board. Half-siblings have no such rank: their order comes
    from a recorded `birth_order` (the seed has one, so Eka and Fajar are "Adik Anda"), and without it they are "Saudara Anda". No "almarhum" (§11.18).
12. **Card words** leave out "laki-laki", "perempuan" and "seayah"/"seibu"; the sheet says them.
13. **Names** in kinship sentences are `fullName`, as BOARDS §7.3 writes them, not nicknames (spec-share §1.8.4).
14. **Call terms** only when the tree's style is Umum; other styles show nothing until their words are checked.
15. **Daftar** gives a decade only where a birth year may be known; `head` of a block is the person with most families. Number of a child = the order the tree draws.
16. **Nobody is selected at first;** the tree opens on the founders' couple. The Jalur starts at "Anda", else at the line's root. Choosing somebody outside the
    open line opens their line; Leluhur and Keturunan keep their start person (03's rules; the share page has no line pill).
17. **Insets** 16/12/212/12 on phones; the zoom bar stays visible above the half sheet.
18. **"Tentang pohon ini"** reloads the page with the key taken out of the cookie: the cover is server-rendered.
19. **The theme** is set on the wrapper and on `<html>`, so dialogs and toasts follow too.
20. **The join request is sent by one tap after signing in,** never by itself; `sjoin.signInNote` says so (spec-share's text promised the opposite).
21. **The success page** of a join opens the tree by itself only when nothing needs reading.
22. **Reset emails** carry the link as a button and once in the text part; "Buka tautan ini dalam 2 jam" without a raw address in the HTML.
23. Phone login and join buttons are 56 px, desktop 48, as the boards draw them.

## Appendix 2: Names this file adds to CONTRACTS.md

All of these are merged into CONTRACTS.md, which wins; the list is kept as a record.
- **§1** Split phases: 05 | A `redesign/05-share-join-login` · B `redesign/05-kin-share-api` · C `redesign/05-share-page` · D `redesign/05-share-person` · E `redesign/05-join-pay`.
- **§4.2** `lib/kin-path.ts`: also `KinHop`, `KinType`, `KinStatus`; reads `sibling_rank`. `lib/kin-words.ts`: `kinShown(kin, opts?)`, `kinCardWord(kin, other, locale, opts?)`, `kinPathSteps(kin, people, locale)`, types
  `KinOptions { affinal?: boolean; people?: KinPeople }`, `KinPeople = Map<number, { name: string; gender: string }>`; `kinTerm`, `kinAnswer`, `kinDetailLine`, `kinCallTerms` take a last `opts?: KinOptions`; `kinDetailLine` takes
  `people: KinPeople` in place of `names: Map<number, string>`.
- **§4.2** new modules (05): `lib/share-seen.ts` (`SEEN_COOKIE`, `tokenKey`, `readSeen`, `addSeen`, `dropSeen`, `cookieValue`, `markSeen`), `lib/share-list.ts` (`shareList`, `roman`, types `ListGeneration`, `ListBlock`, `ListUnion`,
  `ListChild`), `lib/join-server.ts` (`getJoinSummary`, `JoinLookup`), `lib/pay-server.ts` (`getPatungan`), `lib/pay-words.ts`; `lib/share-server.ts` adds `getShareProblem`, `getSharePayload`, `requestLocale`; `lib/i18n-share.ts`
  adds `shareT(locale)`; `lib/og-image.tsx` exports `OG_SIZE`, `OG_CONTENT_TYPE`, `OG_HOST`, `OG_FONTS`, `SERIF`, `SANS`, `renderOgImage`, `OgCardInput { label?, title, titleLines?, note?, stats?, founders?, progress?, foot? }`;
  `lib/og-tokens.ts` `LEAF_ON_DEEP`, `TRACK_OPACITY`; `lib/format.ts` `monthYear(iso, locale)` if phase 00 has no such form; `lib/api.ts` `updateShareLink(treeId, id, body)`, and a `{ redirect: false }` request option.
- **§4.2** `lib/types.ts` (05): `Founder`, `FamilySummary`, `NewPersonInput`, `ShareJoinResult`, `JoinSummary`, `JoinMatch.gender`, `JoinMatch.hint`, `JoinRequest.user_name`.
- **§4.2, §11.1** `kinStruct` in `lib/share-family.ts` stays until phase 08: phase 03's `lib/panel-family.ts` uses it.
- **§5.4** new components: `share/{ShareState, PickerSheet, PrivacySheet, FoundersLine, SupportView}.tsx`; `app/join/CodeForm.tsx`; `app/login/{LoginForm, PasswordField}.tsx`, `app/login/next.ts` (`safeNext`, `pendingPath`);
  `app/pay/[token]/PayView.tsx`.
- **§6.3** summary: `founders` items `{id, name, title_prefix, title_suffix, gender, is_living, birth_date, birth_date_precision, death_date, death_date_precision, _private_redacted?}` and `more_founders`; `shared_by` is the first name.
  `GET /api/join/{code}/summary/` adds `problem`, `expires_at`; 200 for an unusable code (no 410). `GET /api/join/{code}/` `for_person` adds `gender`, `hint`; `family` adds `more_founders`. `…/people/` adds `gender`. Join requests add
  `user_name`. Field errors of the auth endpoints: `{"detail", "code": "invalid", "<field>": ["<code>", …]}`. `POST /api/auth/google/` keeps `created`.
- **§6** backend modules: `accounts/display.py` `public_name`; `accounts/throttle.py` (`client_ip`, `allow_reset`); `people/share_summary.py` (`family_summary`, `person_hints`); `trees/joining.py` `request_from_share`, `role_in_effect`, `JoinClosed`,
  `TooManyRequests`.
- **§7.2** `fix.menu`, `joinreq.viaLink`, `joinreq.message`, `sjoin.remindText`, `sjoin.cancelled`, `sjoin.member`, `spub.family`, `spub.sib.*`, `lightbox.*`, `list.genPlain`, `pub.madeWith`, `pub.makeYours`, `cover.whoAmI`, `tree.opened`.
- **§8** query `?email=` on `/login/lupa`.
- **§9.6** `budget-share` is a `FAIL` only once `routes.mjs` holds the row `share-cover` (`WARN` before: Parts A and B do not touch the page); `og` grades a card only once its route's `opengraph-image.tsx` exists (join and patungan: Part E).
- **§9.6** new plain tests: `og-tokens`, `i18n-parity`, `login-next`, `family-title`, `share-seen`, `kin-words`, `share-list`, `pay-words`; fixtures `lib/test-fixtures/{kin-structures, kin-build}.mjs`.
- **§11.1** "Deletion": `login.*` and `join.*` keys go in 05.
