# The Jejak Silsilah redesign ("Buku Terang"): plan and how to run it

For the owner, and for the session that carries out a part. **Read this first, then the one phase file you are given.**

1. [What the redesign is](#1-what-the-redesign-is)
2. [Step 0 for the owner](#2-step-0-for-the-owner)
3. [The phases](#3-the-phases)
4. [Execution order](#4-execution-order)
5. [Global rules](#5-global-rules)
6. [Resuming after an interruption](#6-resuming-after-an-interruption)
7. [How to verify a part](#7-how-to-verify-a-part)
8. [Owner decisions and values](#8-owner-decisions-and-values)
9. [Prompts](#9-prompts)
10. [File map](#10-file-map)

## 1. What the redesign is

Jejak Silsilah becomes a bright family book that everyone in the family can read: dark forest-green ink on pale leaf
paper, text of 16 px, names in the tree never drawn below 14 px, and one meaning for every line, frame and shape. The tree
gets a new layout engine that draws remarriages, adoptions, half-siblings and unknown parents without confusion, a camera
that never jumps, and an overview for large families. Around it come a calm workspace with one form for adding relatives, a
share page that reads well from WhatsApp, a static landing page that shows the real renderer, and every other page rebuilt
from one set of parts. The server decides what Pembaca and public links may see. [`DECISIONS.md`](DECISIONS.md) is the
binding design.

The visual record is the [proposal canvas](https://claude.ai/artifact/B8ieReWu8CUg6RBEjcVbUi), which the owner approved as
it is on 20 December 2026. A session that executes a part cannot open it and does not need to. Its 29 boards are in the repo:
pictures in [`reference/boards/`](reference/boards/), markup in `reference/canvas/{Board}.dc.html`, and every frame described
in [`reference/canvas/BOARDS.md`](reference/canvas/BOARDS.md).

## 2. Step 0 for the owner

The plan is not in git yet, and neither is `frontend/AGENTS.md`, the file that warns every session about Next.js 16. Commit
both to `main` before the first part, so that every branch contains them:

```sh
git switch main && git pull --ff-only
git add docs/redesign frontend/AGENTS.md
git commit -m "docs(redesign): the Buku Terang plan"
git push
```

This changes no app code. `docs/redesign/` is about 23 MB, most of it reference pictures and code.

Then, for every part in section 3: open a fresh session, paste its prompt from section 9, review the pull request, merge it,
and only then start the next. [`OWNER-INPUTS.md`](OWNER-INPUTS.md) Part D has this as a checklist, with the boards to compare.

## 3. The phases

| Phase | File | Goal | Depends on | Parts | Size |
|---|---|---|---|---|---|
| 00 | [`00-foundations.md`](00-foundations.md) | Tokens, fonts, formats, error messages, Indonesian and "Anda" by default, the shared components, brand and icons; then the QA kit, its fictional seed and the gate | nothing | A, B | L + M |
| 01 | [`01-backend-data.md`](01-backend-data.md) | Safe family data: link rules, what each audience may see, marriage and birth ranks, the whole tree from `/graph/` | 00 | A, B, C | M |
| 02 | [`02-tree.md`](02-tree.md) | The new tree: engine v2, cards and lines, camera, Ikhtisar, legend, folding, motion, 600 people | 00, 01 | A, B, C1, C2, D1, D2 | L |
| 03 | [`03-workspace.md`](03-workspace.md) | The signed-in tree page: top bar, notice row, Kotak masuk, search, person panel, phone sheet, context bar | 00-02 | A, B | L |
| 04 | [`04-editor.md`](04-editor.md) | Adding and editing: the relative composer, edit and review views, undo, retries, the guided start | 00-03 | A-F | L |
| 05 | [`05-share-join-login.md`](05-share-join-login.md) | The share page, joining a tree, signing in, and the WhatsApp preview cards | 00-04 | A-E | L |
| 06 | [`06-landing-seo-og-legal.md`](06-landing-seo-og-legal.md) | The static landing in two languages, prices from one catalog, legal pages, SEO | 00-05 | A-D | L |
| 07 | [`07-app-pages.md`](07-app-pages.md) | Pohon saya, Akun, Anggota, Usulan, Paket and paying, the person page, the poster | 00-06 | A-F | L |
| 08 | [`08-data-gated-cues.md`](08-data-gated-cues.md) | Twins, unknown relatives, the kinship engine, `/family/`, then the cues that waited for that data | 00-07 | A-D | L |
| 09 | [`09-p2-and-docs.md`](09-p2-and-docs.md) | Blog, backoffice, Reuni; `DESIGN.md` and the `CLAUDE.md` design section | 00-08 | A-C (D optional) | L |
| 10 | [`10-qa.md`](10-qa.md) | Old names removed, every check enforced, every screen compared with its board | 00-09 | A, B | M + L |

Each part is one session, one branch and one pull request: 43 in all, plus the optional 09 D. "End check" is the last command
the session runs, in `frontend/`; it must print `Gate passed.` unless the table says otherwise.

| Part | Builds | Branch | Tasks | Size | Commits | End check |
|---|---|---|---|---|---|---|
| 00 A | Foundations | `redesign/00-foundations` | A1-A12 | L | 10 | `npm test`, `npm run typecheck`, `npm run build` (no gate yet) |
| 00 B | QA kit, seed, gate | `redesign/00-qa-kit` | B1-B5 | M | 4 | `QA_PHASE=00 npm run qa`, twice |
| 01 A | Fixtures, error codes, link fields | `redesign/01-backend-data` | 1-3 | S | 3 | `QA_PHASE=01 npm run qa` |
| 01 B | Privacy, ranks, `/graph/`, the audit | `redesign/01-privacy-graph` | 4-7 | M | 4 | `QA_PHASE=01 npm run qa` |
| 01 C | Link rules | `redesign/01-link-rules` | 8-13 | M | 6 | `QA_PHASE=01 npm run qa` |
| 02 A | Engine and family logic | `redesign/02-tree` | 1-4 | M | 4 | `QA_PHASE=02 npm run qa` |
| 02 B | Drawing libraries | `redesign/02-tree-draw` | 5-8 | M | 4 | `QA_PHASE=02 npm run qa` |
| 02 C1 | The scene | `redesign/02-tree-scene` | 9-10 | S | 2 | `QA_PHASE=02 npm run qa` |
| 02 C2 | The new TreeView | `redesign/02-tree-view` | 11-14 | L | 5 | `QA_PHASE=02 npm run qa` |
| 02 D1 | Overview, rail, legend | `redesign/02-tree-overview` | 15-17 | M | 3 | `QA_PHASE=02 npm run qa` |
| 02 D2 | Motion, 600 people, docs | `redesign/02-tree-motion` | 18-21 | M | 4 | `QA_PHASE=02 npm run qa` |
| 03 A | The frame | `redesign/03-workspace` | A1-A7 | L | 7 | `QA_PHASE=02 npm run qa` |
| 03 B | Panel, sheet, canvas controls | `redesign/03-workspace-panel` | B1-B7 | L | 7 | `QA_PHASE=03 npm run qa` |
| 04 A | Data for the editor | `redesign/04-editor` | 1-5 | M | 5 | `QA_PHASE=04 npm run qa` |
| 04 B | Building blocks | `redesign/04-editor-blocks` | 6-11 | M | 6 | `QA_PHASE=04 npm run qa` |
| 04 C | Composer logic | `redesign/04-composer-logic` | 12-14 | S | 3 | `QA_PHASE=04 npm run qa` |
| 04 D | The composer in the workspace | `redesign/04-composer` | 15-17 | L | 3 | `QA_PHASE=04 npm run qa` |
| 04 E | Views, archive, keys | `redesign/04-editor-views` | 18-22 | L | 5 | `QA_PHASE=04 npm run qa` |
| 04 F | Dialogs, retries, guided start | `redesign/04-onboarding` | 23-27 | L | 5 | `QA_PHASE=04 npm run qa` |
| 05 A | Preview cards, accounts, login | `redesign/05-share-join-login` | 1-6 | L | 7 | `QA_PHASE=05 npm run qa` |
| 05 B | Kinship engine, share backend | `redesign/05-kin-share-api` | 7-11 | M | 5 | `QA_PHASE=05 npm run qa` |
| 05 C | Share page: cover, tree, list | `redesign/05-share-page` | 12-16 | L | 6 | `QA_PHASE=05 npm run qa` |
| 05 D | Share page: person, kinship, asks | `redesign/05-share-person` | 17-21 | L | 6 | `QA_PHASE=05 npm run qa` |
| 05 E | Join and patungan previews | `redesign/05-join-pay` | 22-25 | M | 5 | `QA_PHASE=05 npm run qa` |
| 06 A | Route groups, catalog, copy, legal text | `redesign/06-landing-seo-og-legal` | 1-4 | M | 4 | `QA_PHASE=05 npm run qa` |
| 06 B | Public header, footer, the hero | `redesign/06-hero` | 5-6 | M | 2 | `QA_PHASE=05 npm run qa` |
| 06 C | Sections and the switch | `redesign/06-landing-sections` | 7-8 | M | 2 | `QA_PHASE=05 npm run qa` |
| 06 D | Legal pages, SEO, preview cards | `redesign/06-legal-seo` | 9-13 | M | 4-5 | `QA_PHASE=06 npm run qa` |
| 07 A | Data and client types | `redesign/07-app-pages` | 1-7 | M | 7 | `QA_PHASE=06 npm run qa` |
| 07 B | Header, Pohon saya, Akun, errors | `redesign/07-home` | 8-12 | M | 5 | at 06 in full, then 07 on the finished rows |
| 07 C | Anggota and Usulan | `redesign/07-members` | 13-16 | L | 4 | at 06 in full, then 07 on the finished rows |
| 07 D | Paket, patungan, checkout | `redesign/07-billing` | 17-21 | L | 5 | at 06 in full, then 07 on the finished rows |
| 07 E | The person page | `redesign/07-person` | 22-28 | L | 7 | at 06 in full, then 07 on the finished rows |
| 07 F | Poster studio | `redesign/07-print` | 29, 30, 32, 33 | L | 4 | `QA_PHASE=07 npm run qa` |
| 08 A | Backend fields and GEDCOM | `redesign/08-data-gated-cues` | 1-6 | M | 6 | `QA_PHASE=08 npm run qa` |
| 08 B | The kinship engine | `redesign/08-kinship-engine` | 7-9 | L | 3 | `QA_PHASE=08 npm run qa` |
| 08 C | The family views | `redesign/08-family-views` | 10-12 | L | 3 | `QA_PHASE=08 npm run qa` |
| 08 D | The cues and the docs | `redesign/08-cues` | 13-18 | M | 6 | `QA_PHASE=08 npm run qa` |
| 09 A | The blog | `redesign/09-p2-and-docs` | 1-6 | M | 6 | at 08 in full, then 09 on the blog rows and `npm test` at 09 (see its prompt) |
| 09 B | The backoffice | `redesign/09-staff` | 7-13 | L | 7 | at 08 in full, then 09 on the staff rows and `npm test` at 09 |
| 09 C | Reuni and the written standard | `redesign/09-reunions` | 14-17 | M | 4 | `QA_PHASE=09 npm run qa` |
| 09 D | Two extras, **only if the owner asks** | `redesign/09-extras` | 18-20 | S | 3 | `QA_PHASE=09 npm run qa` |
| 10 A | Clean-up | `redesign/10-qa` | 1-5 | M | 4 | `QA_PHASE=10 npm run qa` |
| 10 B | Checks, fixes, closing | `redesign/10-qa-final` | 6-12 | L | up to 7 | `QA_PHASE=10 npm run qa` |

S, M and L compare the parts with each other. Some phase files add a number of days; read it the same way, not as a forecast.

## 4. Execution order

Strictly top to bottom, one at a time. **Never start a part before the one above it is merged**: each file assumes that
everything before it is on `main`. Do not run two parts side by side, even when they seem unrelated.

Merging does not change the live site. CI builds the images for `main`; the owner releases them with
`sh scripts/deploy.sh` on the server. Between phases the app mixes old and new looks, so deploys may be held back, with three
things to know:

- **Between 01 B and 01 C a deploy is needed.** 01 B brings a read-only command, `audit_relationships`. Deploy 01 B, run the
  command on the server (it is in that pull request's description), and give the "Totals" lines to the 01 C session. 01 C must
  not be merged without them.
- From that deploy until 02 A is live, Pembaca and public links can miss one parent in "Garis keturunan". It is expected;
  continue soon.
- **From the merge of 06 D, no production image is built until the owner's values are in.** See section 8.

## 5. Global rules

They bind every part, whatever its phase file says.

### 5.1 Read order

`CLAUDE.md`, `frontend/AGENTS.md`, this README, [`CONTRACTS.md`](CONTRACTS.md), then your phase file: its header, "Before you
start", its rules, your part and its tasks. Then the DECISIONS, spec and reference sections your prompt names.

When two files disagree:

1. Names, props, keys, paths, endpoints and commands: `CONTRACTS.md` wins. If it lacks a name that your phase file adds (its
   appendix "Names this file adds"), use the phase file's.
2. Colours, sizes, copy and motion: `DECISIONS.md` wins over the specs and the boards, its §11 and §12 over its earlier
   sections, and the newest ruling (§12.18) over older ones.
3. `CLAUDE.md` still describes the old tree in places until phases 02, 04, 08 and 09 update it. `CONTRACTS.md` says which
   lines are out of date; every other rule in it binds.

### 5.2 Git and scope

- Never commit or push to `main`. One branch and one pull request per part, branched from an up-to-date `main`.
- Do every task of your part in order, and nothing of another part. Commit after every task, with the subject from the file's
  "Commits" section, which also says where tasks share a commit. End each message with the attribution lines your session
  requires.
- Make no design decisions. If something is ambiguous or missing, or a source contradicts another and the rules above do not
  settle it, stop: commit what is finished, push the branch, open a **draft** pull request, and write the question at the top
  of its description.
- Run the baseline of "Before you start" first. If it fails on a clean `main`, stop and report it; do not repair another
  phase inside yours.
- Reference code and patches are tested results. Copy or apply them as the task says, and read the diff. If a patch no longer
  fits, merge it by the task's text and say so in the pull request.
- Add no package that your task does not name. Follow `deploy/SHARED-VPS.md` before touching `docker-compose.prod.yml`, a
  `Dockerfile`, or `scripts/`.

### 5.3 The gate

- A part is finished when its end check (section 3) prints `Gate passed.` as its last line.
- Never change a threshold, `ENFORCE_FROM`, a route's `from`, `LEGACY_FILES`, `LEGACY_LOCAL`, `EXEMPT` or another exemption to
  get there (CONTRACTS §9.3). Phase 10 alone empties the two legacy lists. If a check is wrong, leave it red, stop, and describe
  the case in the pull request.
- A `FAIL` on a page you did not touch is yours if your change caused it.

### 5.4 Privacy

**The dev database holds real families.** Never open, query, migrate, seed or photograph it, neither `backend/db.sqlite3` nor
the Postgres of `docker compose`. Run the app with `npm run qa:stack` (ports 3200 and 8200, its own `backend/qa.sqlite3`).
Every `manage.py` command except `test` connects to the default database, `makemigrations` included, so in `backend/` run it as
`env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py …` (from 00 B on, which adds
`SQLITE_PATH`), also where a phase file writes the command short.
Only the fictional families of BOARDS §1, `seed_demo` and `seed_structures` may appear in fixtures, screenshots, commits and
pull requests.

### 5.5 Stack traps

- Next.js 16 differs from what you remember. Before using any Next API, read its file in `frontend/node_modules/next/dist/docs/`;
  the phase files name the ones you need. `next lint` does not exist, and the plan adds no ESLint.
- Validate with `npm run build`, never with `next dev` alone.
- Use the repo's own Playwright: `npx playwright install chromium`, once per machine, after 00 B. Never a global one.
- Modules that a `.test.mjs` imports are plain TypeScript: relative imports with the `.ts` extension, no `@/`, no JSON, no React.
- Global CSS is imported only in layouts. New rules win over old ones by their order.

### 5.6 Design rules that bind every part

| Rule | DECISIONS |
|---|---|
| One filled button per screen; everything else is outline, a text link, or an icon with a word | §2.1 |
| Shape and word first, colour third. No state speaks by colour alone | §2.1 |
| Cards and controls stand out by a border, not a shadow. One shadow exists, for floating layers | §2.1 |
| Body, inputs and buttons 16 px, everything else at least 14 px, at any zoom | §4.6 |
| Controls 48 px high, 40 only with a fine pointer; 56 for the main button on a phone. Nothing tappable lies on a tree line | §5.5 |
| Only `transform`, `opacity` and colours animate, with the motion tokens. No bounce, no count-up, no loop | §7.2 |
| Base styles are the final state. Reduced motion shows it at once | §7.2 |
| The camera moves at most once per action, and never while a finger or mouse button is down | §7.2 |
| Every line, frame and shape in the tree has one meaning; dashed always means "not real yet" | §8.5 |
| Sentence case everywhere: no uppercase labels, no letter-spacing | §11.19 |

## 6. Resuming after an interruption

A session can stop midway, at a usage limit or in a crash. Nothing is lost, because every finished task is a commit. Open a new
session, paste the same prompt, and add this under it:

```text
Continue an interrupted session: the branch already exists, so switch to it instead of creating it. Read git log and git status on the branch, find the first task of the phase file whose acceptance checks do not pass yet, and continue there; never redo committed tasks. If there are uncommitted changes, they belong to that task: finish it and check its acceptance before committing. Do not retake before-shots that are already committed.
```

If a session stopped with a question in a draft pull request, answer it there, then use the same text and add your answer.

## 7. How to verify a part

For the session, before it opens the pull request:

1. Tick the phase file's "Done when" items that belong to your part.
2. Look at the changed pages yourself at 390 x 844 and 1440 x 900 on the QA stack, beside the renders that "Compare with the
   canvas" names, in `docs/redesign/reference/boards/`. A difference that DECISIONS §12 explains is not a fault.
3. Run the end check from section 3. The setup it needs once per machine is in CONTRACTS §9.3.
4. Copy the screenshots when the part changes a screen: `QA_PHASE=NN npm run qa -- --copy-shots --only <rows>`. It writes small
   JPEGs to `docs/redesign/shots/NN/`, with `--before` to its `before/` folder; they are the part's last commit, and a phase
   stays under 2 MB. (01 B uses the small script in its Task 7.)
5. Open the pull request against `main` with this description:

```markdown
## Result
Gate passed. (QA_PHASE=NN, <n> routes)   <!-- or: draft, waiting for an answer to the question below -->

## Open questions
<what was ambiguous or missing, where, and what it blocks; or "None">

## What changed
<two to five lines: what a person sees, what changed underneath, what still looks unfinished and which phase finishes it>

## Screenshots
docs/redesign/shots/NN/ (before: docs/redesign/shots/NN/before/)
<each picture with the board it was compared with, and any difference left>

## Differences from the plan
<patches merged by hand, code that did not match the phase file; or "None">

## Remaining warnings
<the WARN lines of the gate, unchanged>

## For the owner
<steps the phase file asks the owner to do; or "None">

<details><summary>Gate report</summary>
<paste frontend/qa/out/report.md>
</details>
```

For the owner, reviewing it: read "Result" and "Open questions" first, look at the pictures beside the boards, try the change
at phone width, then merge. 00 A shows passing tests and a build instead of the gate, 01 A and 01 C and the logic-only parts have
no pictures, and 10 B uses the longer description in its Task 12.

## 8. Owner decisions and values

> **B1-B15 and B23 in OWNER-INPUTS.md were answered on 20 December 2026, and 06 D (`redesign/06-legal-seo`) copies them in. Have
> the legal pages reviewed (C2) before you merge it. While any value is missing, CI builds no production image, so nothing new can be deployed, urgent fixes included.** The live
> site keeps running its last version.

**Values.** [`OWNER-INPUTS.md`](OWNER-INPUTS.md) Part B lists what only the owner knows. 
The bank, QRIS and WhatsApp settings (B16-B20) go on the server after 07 A is deployed, never into a
file here.

**Decisions (accepted).** All 24 defaults of DECISIONS §10 were accepted with the canvas on 20 December 2026. None waits for an
answer. Any can still change; these cost the most once their phase is merged:

| # | Default | Built in |
|---|---|---|
| A2 | Dark mode stays for the signed-in app | 00, 03, 05, checked on every page in 10 |
| A3 | Pembaca and public links see no divorce between living people and no adoption marks | 01, 02, 05 |
| A4 | No photos on tree cards | 02: cards, and the speed of large trees |
| A5 | "asuh" and "kembar" are shown | 08: new data and new marks |
| A8 | The current icon set, not one of our own | 00; another set is a project of its own |
| A9 | Tree cards are 76 px high | 02: every position in the tree |
| A10 | In-law and step words wait for the kinship engine | 05, 08 |
| A12 | Pemilik, Kontributor, Pembaca | 00, then every page |

To change one, write it in OWNER-INPUTS.md Part A and say so in the first message to the session that builds it. If that phase is
already merged, ask for a separate small pull request. The smaller points S1-S6 in the same file also have defaults; S6 decides
whether 09 D is built.

## 9. Prompts

Paste one prompt into a fresh Claude Opus 5.5 session at medium effort (not ultracode), opened in this repo. One part per
session, in this order. To resume a stopped session, add the text of section 6. Section numbers without a file name are
sections of `DECISIONS.md`.

<!-- PROMPTS -->

### Phase 00: Foundations

#### 00 A: Foundations

```text
You are executing Part A ("Foundations") of docs/redesign/00-foundations.md in this repo, and only that part. If docs/redesign/ is not in git yet, make it the first commit of your branch, as the phase file says.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md, all of it (it wins on every shared name, prop, key, path and command)
5. docs/redesign/00-foundations.md: the opening table, Part A, and both appendices
6. docs/redesign/DECISIONS.md §2.1, §3.1-§3.9, §4.1-§4.8, §5.1-§5.8, §6.1-§6.4, §7.1-§7.3, §7.6, §9 (rows 1-19, 28-30, 33, 34), §11.1, §11.2, §11.8, §11.10, §11.11, §11.16-§11.19, §11.28, §11.31, §12.7, §12.9, §12.12
7. docs/redesign/specs/spec-pages.md §0.5-§0.10; spec-editor.md §6.3, §6.7
8. docs/redesign/reference/: tokens.css, palette/, kit/recipes.mjs, kit/RECIPES.md (the sections each task names), kit/helmet.html; canvas/BOARDS.md §2.2, §2.3, §9.4
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/00-foundations, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks A1 to A12. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Each task is a tested patch in docs/redesign/reference/foundations/: apply them in order as "The patches" says, and read every diff against its task. This part needs no database.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, npm test, npm run typecheck and npm run build, all passing. The gate does not exist yet. Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 00 B: The QA kit and the gate

```text
You are executing Part B ("The QA kit and the gate") of docs/redesign/00-foundations.md in this repo, and only that part. Part 00 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md, §1, §8.4 and §9 (it wins on every shared name, prop, key, path and command)
5. docs/redesign/00-foundations.md: the opening table, Part B, and both appendices
6. docs/redesign/reference/canvas/BOARDS.md §1.1-§1.5, §1.8
7. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/00-qa-kit, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks B1 to B5. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Plant the faults of Task B4, see each one fail, and remove them again.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=00 npm run qa, twice in a row; both runs must end with "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 01: Backend data

#### 01 A: Fixtures, error contract, link fields

```text
You are executing Part A ("Fixtures, error contract, link fields") of docs/redesign/01-backend-data.md in this repo, and only that part. Part 00 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/01-backend-data.md: its header, "Before you start" with its rules, your part and its tasks, and "Compare with the canvas" to "Hand-off notes"
6. docs/redesign/DECISIONS.md §8.7, §11.1, §11.4, §11.13, §11.26, §11.27, §11.30, §11.31, §12.6 (first bullet), §12.11
7. docs/redesign/specs/spec-kinship.md §0, §1.1-§1.12, §2.5, §4, §6.1, §6.2, §7; spec-structures.md §3.3 (L10, L11)
8. docs/redesign/reference/canvas/BOARDS.md §1.2-§1.5, and the reference files that "Before you start" item 5 names
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/01-backend-data, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 3. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Apply the patches 01-K0, 01-K1 and 01-K2 as "How to use the patches" says.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=01 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 01 B: Privacy audiences, ranks, the graph endpoint and the audit

```text
You are executing Part B ("Privacy audiences, ranks, the graph endpoint and the audit") of docs/redesign/01-backend-data.md in this repo, and only that part. Part 01 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/01-backend-data.md: its header, "Before you start" with its rules, your part and its tasks, and "Compare with the canvas" to "Hand-off notes"
6. docs/redesign/DECISIONS.md §8.7, §11.1, §11.4, §11.13, §11.26, §11.27, §11.30, §11.31, §12.6 (first bullet), §12.11
7. docs/redesign/specs/spec-kinship.md §0, §1.1-§1.12, §2.5, §4, §6.1, §6.2, §7; spec-structures.md §3.3 (L10, L11)
8. docs/redesign/reference/canvas/BOARDS.md §1.2-§1.5, and the reference files that "Before you start" item 5 names
9. frontend/node_modules/next/dist/docs/01-app/01-getting-started/06-fetching-data.md ("Client Components")
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/01-privacy-graph, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 4 to 7. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Take the before-shots (Task 7.3 step 1) before your first edit. Copy the owner step of Task 6.5 into the PR description; do not run the audit yourself.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=01 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

Before this one: deploy 01 B, run the audit on the server, and paste its "Totals" lines at the end of the prompt.

#### 01 C: Link rules and smaller fixes

```text
You are executing Part C ("Link rules and smaller fixes") of docs/redesign/01-backend-data.md in this repo, and only that part. Part 01 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/01-backend-data.md: its header, "Before you start" with its rules, your part and its tasks, and "Compare with the canvas" to "Hand-off notes"
6. docs/redesign/DECISIONS.md §8.7, §11.1, §11.4, §11.13, §11.26, §11.27, §11.30, §11.31, §12.6 (first bullet), §12.11
7. docs/redesign/specs/spec-kinship.md §0, §1.1-§1.12, §2.5, §4, §6.1, §6.2, §7; spec-structures.md §3.3 (L10, L11)
8. docs/redesign/reference/canvas/BOARDS.md §1.2-§1.5, and the reference files that "Before you start" item 5 names
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/01-link-rules, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 8 to 13. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=01 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.

The audit totals from production are below. If that line is empty, build the part and open the PR as a draft that asks for them.
Audit totals (the owner pastes the "Totals" lines here):
```

### Phase 02: Tree

#### 02 A: Engine and family logic

```text
You are executing Part A ("Engine and family logic") of docs/redesign/02-tree.md in this repo, and only that part. Part 01 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/02-tree.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §8 (all), §11.1 (the spec-editor and spec-structures rows), §11.3-§11.7, §12.1-§12.6, §12.10-§12.18; for this part also §8.1, §8.7, §11.13
7. docs/redesign/reference/engine/ENGINE.md (the sections its "Read" line names) and lineage.test.mjs
8. CONTRACTS §4, §6.2 ("Ranks"), §9.6
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/02-tree, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 4. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The engine and lib/lineage.ts are copied from the reference, not written; Task 2 replaces one function exactly as given.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 02 B: Drawing libraries

```text
You are executing Part B ("Drawing libraries") of docs/redesign/02-tree.md in this repo, and only that part. Part 02 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/02-tree.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §8 (all), §11.1 (the spec-editor and spec-structures rows), §11.3-§11.7, §12.1-§12.6, §12.10-§12.18; for this part also §4.6-§4.8
7. docs/redesign/reference/kit/tree-draw.mjs, tools/fit.test.mjs, TREE-STYLE.md (section 4) and textmetrics.json, as its "Read" line says
8. docs/redesign/specs/spec-editor.md §3.1-§3.6, §11.2-§11.4 (with the voids of §11.1); CONTRACTS §4, §5.3, §9.6
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/02-tree-draw, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 5 to 8. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The code blocks are the modules: create each file with exactly that content.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 02 C1: The scene

```text
You are executing Part C1 ("The scene") of docs/redesign/02-tree.md in this repo, and only that part. Part 02 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/02-tree.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §8 (all), §11.1 (the spec-editor and spec-structures rows), §11.3-§11.7, §12.1-§12.6, §12.10-§12.18; for this part also §3.5, §4.6-§4.8
7. docs/redesign/specs/spec-editor.md §11.1-§11.4 (with the voids of §11.1)
8. docs/redesign/reference/canvas/BOARDS.md §2.2 ("Warna pohon"), §7.1; docs/redesign/reference/kit/TREE-STYLE.md
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/02-tree-scene, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 9 and 10. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

This part takes the phase's before-shots (Task 9); restore frontend/qa/routes.mjs before that commit.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 02 C2: The new TreeView

```text
You are executing Part C2 ("The new TreeView") of docs/redesign/02-tree.md in this repo, and only that part. Part 02 C1 must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/02-tree.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §8 (all), §11.1 (the spec-editor and spec-structures rows), §11.3-§11.7, §12.1-§12.6, §12.10-§12.18; for this part also §3.5, §4.6-§4.8, §7.1-§7.4, §9 (rows 20, 21, 24), §11.11, §12.7
7. docs/redesign/specs/spec-editor.md §3.1-§3.6, §11.1-§11.3 (with the voids of §11.1)
8. docs/redesign/reference/canvas/BOARDS.md §2.2 ("Warna pohon"), §5.1, §7.1, §7.4; docs/redesign/reference/kit/TREE-STYLE.md and the recipe zoomBar; "Automatic folding" in reference/engine/ENGINE.md
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/02-tree-view, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 11 to 14. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 02 D1: Overview, rail and legend

```text
You are executing Part D1 ("Overview, rail and legend") of docs/redesign/02-tree.md in this repo, and only that part. Part 02 C2 must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/02-tree.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §8 (all), §11.1 (the spec-editor and spec-structures rows), §11.3-§11.7, §12.1-§12.6, §12.10-§12.18; for this part also §7.1-§7.4, §7.6, §9 (rows 25, 26)
7. docs/redesign/reference/canvas/BOARDS.md §7.2, §7.4; the recipe legend, glyphs.json and TREE-STYLE.md (Ikhtisar) in docs/redesign/reference/kit/
8. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/02-tree-overview, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 15 to 17. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

No screenshots commit: Part D2 copies the final shots.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 02 D2: Motion, 600 people and docs

```text
You are executing Part D2 ("Motion, 600 people and docs") of docs/redesign/02-tree.md in this repo, and only that part. Part 02 D1 must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/02-tree.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §8 (all), §11.1 (the spec-editor and spec-structures rows), §11.3-§11.7, §12.1-§12.6, §12.10-§12.18; for this part also §7.1-§7.4, §7.6, §11.11, §11.26
7. docs/redesign/specs/spec-editor.md §3.2, §3.4, §9.6
8. docs/redesign/reference/canvas/BOARDS.md §3.1, §7.4
9. docs/redesign/CLAUDE-SECTION.md: how to apply a section, and Part 1 (Task 20)
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/02-tree-motion, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 18 to 21. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 03: Workspace

#### 03 A: The frame: top bar, notice row, Kotak masuk, search, Usulan and Anggota

```text
You are executing Part A ("The frame: top bar, notice row, Kotak masuk, search, Usulan and Anggota") of docs/redesign/03-workspace.md in this repo, and only that part. Part 02 D2 must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/03-workspace.md: its header, "Before you start" with its rules, your part, and the section "Both parts"
6. docs/redesign/DECISIONS.md §3.4, §3.6, §3.8, §4.5-§4.8, §5.5-§5.8, §6.4, §7.1-§7.4, §8.2, §8.6, §8.8, §8.9, §9 (the rows the phase file lists), §9.1 (first paragraph), §9.2, §11.1 (the spec-editor rows), §11.3, §11.5, §11.8-§11.11, §11.13, §11.16, §11.18, §11.28, §12.7, §12.10, §12.12-§12.18
7. docs/redesign/specs/spec-editor.md §2.2-§2.9, §6.3, §6.5, §6.6, §7.1, §7.2, §7.5, §8.1 (navigation keys), §9.2-§9.6, §11.1-§11.4
8. docs/redesign/reference/canvas/BOARDS.md §1, §5.1, §5.2, §6.3, §6.4, §12 (the frames and rows the phase file lists)
9. the recipes in docs/redesign/reference/kit/recipes.mjs that the phase file lists; "Hand-off notes" of docs/redesign/02-tree.md
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/03-workspace, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks A1 to A7. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Copy the files of docs/redesign/reference/workspace/frontend/ in the tasks that name them; do not invent copy.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=02 npm run qa, whose last line must be "Gate passed." Then run the workspace rows at QA_PHASE=03 as Task A7 says: fix what lies in your own parts and list the rest in the PR under "Closed by Part B". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 03 B: Panel, phone sheet, context bar, canvas controls and states

```text
You are executing Part B ("Panel, phone sheet, context bar, canvas controls and states") of docs/redesign/03-workspace.md in this repo, and only that part. Part 03 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/03-workspace.md: its header, "Before you start" with its rules, your part, and the section "Both parts"
6. docs/redesign/DECISIONS.md §3.4, §3.6, §3.8, §4.5-§4.8, §5.5-§5.8, §6.4, §7.1-§7.4, §8.2, §8.6, §8.8, §8.9, §9 (the rows the phase file lists), §9.1 (first paragraph), §9.2, §11.1 (the spec-editor rows), §11.3, §11.5, §11.8-§11.11, §11.13, §11.16, §11.18, §11.28, §12.7, §12.10, §12.12-§12.18; for this part also §7.1-§7.4
7. docs/redesign/specs/spec-editor.md §2.2-§2.9, §6.3, §6.5, §6.6, §7.1, §7.2, §7.5, §8.1 (navigation keys), §9.2-§9.6, §11.1-§11.4
8. docs/redesign/reference/canvas/BOARDS.md §1, §5.1, §5.2, §6.3, §6.4, §12 (the frames and rows the phase file lists)
9. the recipes in docs/redesign/reference/kit/recipes.mjs that the phase file lists; "Hand-off notes" of docs/redesign/02-tree.md
10. the PR description of 03 A, "Closed by Part B": those items are yours
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/03-workspace-panel, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks B1 to B7. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Copy the files of docs/redesign/reference/workspace/frontend/ in the tasks that name them; do not invent copy.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=03 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 04: Editor

#### 04 A: Data for the editor

```text
You are executing Part A ("Data for the editor") of docs/redesign/04-editor.md in this repo, and only that part. Part 03 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/04-editor.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §11.1 (the spec-editor rows), §12.7, §12.8, §12.12, §12.16, §12.17; for this part also §10 (3), §11.13, §11.26, §11.27
7. docs/redesign/specs/spec-kinship.md §1.3, §1.6-§1.8, §2.1, §2.2, §2.6, §4.2, §6.1 (Uji 4), §7; spec-editor.md §4.0, §6.5, §6.6, §7.4, §13.1
8. docs/redesign/CLAUDE-SECTION.md: how to apply a section, and "Review rights" (it goes into the commit of Task 3)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/04-editor, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 5. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Task 5 takes the before-shots of the whole phase.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=04 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 04 B: Building blocks

```text
You are executing Part B ("Building blocks") of docs/redesign/04-editor.md in this repo, and only that part. Part 04 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/04-editor.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §11.1 (the spec-editor rows), §12.7, §12.8, §12.12, §12.16, §12.17; for this part also §3.6, §4.6-§4.8, §5.2-§5.5, §7.3, §9 (rows 3, 7, 14, 17), §10 (14), §11.10, §11.18
7. docs/redesign/specs/spec-editor.md §6.1, §6.2
8. docs/redesign/reference/canvas/BOARDS.md §6.1 (the frames its "Read" line names); docs/redesign/reference/editor/README.md
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/04-editor-blocks, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 6 to 11. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Copy the files of docs/redesign/reference/editor/ byte for byte; never edit an expected value in their tests.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=04 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 04 C: Composer logic

```text
You are executing Part C ("Composer logic") of docs/redesign/04-editor.md in this repo, and only that part. Part 04 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/04-editor.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §11.1 (the spec-editor rows), §12.7, §12.8, §12.12, §12.16, §12.17; for this part also §9.2, §11.18
7. docs/redesign/specs/spec-editor.md §4.0-§4.4, §5.5, §7.5; spec-kinship.md §1.6, §2.2
8. docs/redesign/reference/editor/composer.ts and composer.test.mjs; docs/redesign/reference/canvas/BOARDS.md §1.2, §1.3
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/04-composer-logic, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 12 to 14. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The module is copied from the reference in three commits; no screen changes.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=04 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 04 D: The relative composer in the workspace

```text
You are executing Part D ("The relative composer in the workspace") of docs/redesign/04-editor.md in this repo, and only that part. Part 04 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/04-editor.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §11.1 (the spec-editor rows), §12.7, §12.8, §12.12, §12.16, §12.17; for this part also §3.5, §3.8, §5.5, §7.2-§7.4, §9.2, §11.9-§11.11, §12.10
7. docs/redesign/specs/spec-editor.md §4.0-§4.4, §5, §6.3, §6.5, §7.5
8. docs/redesign/reference/canvas/BOARDS.md §5.1 (S1, S2), §5.2 (P2, P3), §6.1; "Composer footer" in docs/redesign/reference/kit/RECIPES.md
9. "Hand-off notes" of docs/redesign/03-workspace.md
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/04-composer, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 15 to 17. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=04 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 04 E: Edit, marriage, link and review views; archive; keys

```text
You are executing Part E ("Edit, marriage, link and review views; archive; keys") of docs/redesign/04-editor.md in this repo, and only that part. Part 04 D must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/04-editor.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §11.1 (the spec-editor rows), §12.7, §12.8, §12.12, §12.16, §12.17; for this part also §3.4, §3.6, §3.8, §4.7, §4.8, §7.2-§7.4, §9 (rows 4, 13, 14, 18, 34), §10 (14, 15), §11.3 (item 1), §11.9, §11.10, §11.13, §11.16, §11.18, §11.27
7. docs/redesign/specs/spec-editor.md §4.0, §4.5-§4.7, §4.11, §4.12, §4.14, §4.15, §4.18, §6.3, §7.1-§7.4, §8.1
8. docs/redesign/reference/canvas/BOARDS.md §5.1 (S5, S6), §6.2, §6.3 (the frames its "Read" line names)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/04-editor-views, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 18 to 22. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=04 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 04 F: Dialogs, retries and the guided start

```text
You are executing Part F ("Dialogs, retries and the guided start") of docs/redesign/04-editor.md in this repo, and only that part. Part 04 E must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/04-editor.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §11.1 (the spec-editor rows), §12.7, §12.8, §12.12, §12.16, §12.17; for this part also §7.2, §7.3, §9 (rows 5, 13, 29, 33), §11.9-§11.11
7. docs/redesign/specs/spec-editor.md §4.8, §4.9, §4.13, §4.16, §6.3, §6.6, §6.7, §9.1, §9.4
8. docs/redesign/reference/canvas/BOARDS.md §6.2, §6.4 (the frames its "Read" line names)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/04-onboarding, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 23 to 27. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=04 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 05: Share, join, login

#### 05 A: Preview cards, accounts and login

```text
You are executing Part A ("Preview cards, accounts and login") of docs/redesign/05-share-join-login.md in this repo, and only that part. Part 04 F must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/05-share-join-login.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §9.1, §11.1 (the spec-share rows), §11.12, §11.13, §12.7, §12.9, §12.12, §12.16-§12.19; for this part also §4.5, §9 (rows 1, 3, 6, 11, 30), §11.8, §11.19, §11.21, §11.22
7. docs/redesign/specs/spec-share.md §1.1 (the OG paragraph), §4, §5.1 (last paragraph), §5.5
8. docs/redesign/reference/canvas/BOARDS.md §4.3, §8.4; today's login page, GoogleButton and backend/accounts
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/05-share-join-login, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 6, then the screenshots commit. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Your baseline on main runs at QA_PHASE=04, because Task 1 rewrites the two files that fail at 05.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 05 B: Kinship engine and share backend

```text
You are executing Part B ("Kinship engine and share backend") of docs/redesign/05-share-join-login.md in this repo, and only that part. Part 05 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/05-share-join-login.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §9.1, §11.1 (the spec-share rows), §11.12, §11.13, §12.7, §12.9, §12.12, §12.16-§12.19; for this part also §10 (10, 16, 17), §11.15, §11.16, §11.18
7. docs/redesign/specs/spec-kinship.md §3.1, §3.2, §3.4, §6.4; spec-share.md §1.1, §1.2, §1.8.2-§1.8.5, §1.9 A
8. docs/redesign/reference/canvas/BOARDS.md §1.5, §7.3; docs/redesign/reference/share/lib/ and reference/backend/ (the files your tasks name)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/05-kin-share-api, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 7 to 11. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The code is copied from the reference; GATES.kinAffinal stays false. No screenshots in this part.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 05 C: Share page: cover, tree and list

```text
You are executing Part C ("Share page: cover, tree and list") of docs/redesign/05-share-join-login.md in this repo, and only that part. Part 05 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/05-share-join-login.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §9.1, §11.1 (the spec-share rows), §11.12, §11.13, §12.7, §12.9, §12.12, §12.16-§12.19; for this part also §3.1, §7.2, §7.3, §8.6, §9 (rows 5, 14, 15, 24, 26, 28, 29), §11.11, §12.10
7. docs/redesign/specs/spec-share.md §1.1-§1.5, §1.10, §1.12, §1.13, §2, §5.2, §5.4, §5.5 (with the voids of §11.1)
8. docs/redesign/reference/canvas/BOARDS.md §8.1, §8.2; the recipes shareCover, garisKeluarga and wordmark
9. "Hand-off notes" of docs/redesign/02-tree.md and Task B4 of docs/redesign/03-workspace.md
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/05-share-page, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 12 to 16, then the screenshots commit. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 05 D: Share page: person, kinship and asks

```text
You are executing Part D ("Share page: person, kinship and asks") of docs/redesign/05-share-join-login.md in this repo, and only that part. Part 05 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/05-share-join-login.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §9.1, §11.1 (the spec-share rows), §11.12, §11.13, §12.7, §12.9, §12.12, §12.16-§12.19; for this part also §9 (rows 7, 12-18, 27, 34, 35), §10 (10, 16, 17), §11.5, §11.16-§11.18, §12.2, §12.3
7. docs/redesign/specs/spec-share.md §1.6-§1.9, §1.11, §5.5 (with the voids of §11.1)
8. docs/redesign/reference/canvas/BOARDS.md §7.3, §8.1 (4-6, 8), §8.2 (2, 3); the recipes sheet, lightbox and personRow
9. Task 10 of docs/redesign/04-editor.md (PersonPicker); frontend/lib/panel-family.ts
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/05-share-person, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 17 to 21, then the screenshots commit. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 05 E: Join and patungan previews

```text
You are executing Part E ("Join and patungan previews") of docs/redesign/05-share-join-login.md in this repo, and only that part. Part 05 D must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/05-share-join-login.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, "Compare with the canvas" to "Hand-off notes", and both appendices
6. docs/redesign/DECISIONS.md §9.1, §11.1 (the spec-share rows), §11.12, §11.13, §12.7, §12.9, §12.12, §12.16-§12.19; for this part also §3.6, §9 (rows 3, 4, 30, 33), §11.16
7. docs/redesign/specs/spec-share.md §3
8. docs/redesign/reference/canvas/BOARDS.md §1.5, §4.3 (cards 3, 4), §8.3; today's join page
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/05-join-pay, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 22 to 25, then the screenshots commit. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 06: Landing and legal

#### 06 A: Route groups, catalog, copy and legal text

```text
You are executing Part A ("Route groups, catalog, copy and legal text") of docs/redesign/06-landing-seo-og-legal.md in this repo, and only that part. Part 05 E must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/06-landing-seo-og-legal.md: all of it, every part
6. docs/redesign/DECISIONS.md §3.1, §4.5, §4.6, §5.5-§5.7, §6.1-§6.3, §7.2, §7.3, §7.4 ("First reveal"), §7.5, §9.1 (the OG bullet), §10 (7, 17-23), §11.1 (the spec-landing and spec-pages rows), §11.8, §11.14, §11.16, §11.18-§11.21, §11.23, §11.24, §11.26, §11.28-§11.30, §12.7, §12.11, §12.12, §12.16-§12.19
7. docs/redesign/specs/spec-landing.md (all); spec-pages.md §0.1 (public), §1.12, §1.14, §5
8. docs/redesign/reference/canvas/BOARDS.md §0.7, §1, §4, §12 (G7, G9, G14, G15, G16, G29); the renders Landing, Landing-akhir, Landing-phone and OG
9. docs/redesign/reference/landing/ (the code your tasks copy), the sections of reference/kit/RECIPES.md that the phase file lists, and "API" in reference/engine/ENGINE.md
10. deploy/SHARED-VPS.md
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/06-landing-seo-og-legal, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 4. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Take the before-shots before Task 1, as "Before you start" says. Leave every {{OWNER_...}} placeholder as it is.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 06 B: Public header, footer and the hero tree

```text
You are executing Part B ("Public header, footer and the hero tree") of docs/redesign/06-landing-seo-og-legal.md in this repo, and only that part. Part 06 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/06-landing-seo-og-legal.md: all of it, every part
6. docs/redesign/DECISIONS.md §3.1, §4.5, §4.6, §5.5-§5.7, §6.1-§6.3, §7.2, §7.3, §7.4 ("First reveal"), §7.5, §9.1 (the OG bullet), §10 (7, 17-23), §11.1 (the spec-landing and spec-pages rows), §11.8, §11.14, §11.16, §11.18-§11.21, §11.23, §11.24, §11.26, §11.28-§11.30, §12.7, §12.11, §12.12, §12.16-§12.19
7. docs/redesign/specs/spec-landing.md (all); spec-pages.md §0.1 (public), §1.12, §1.14, §5
8. docs/redesign/reference/canvas/BOARDS.md §0.7, §1, §4, §12 (G7, G9, G14, G15, G16, G29); the renders Landing, Landing-akhir, Landing-phone and OG
9. docs/redesign/reference/landing/ (the code your tasks copy), the sections of reference/kit/RECIPES.md that the phase file lists, and "API" in reference/engine/ENGINE.md
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/06-hero, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 5 and 6. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Leave every {{OWNER_...}} placeholder as it is.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 06 C: Sections and the switch to the new landing

```text
You are executing Part C ("Sections and the switch to the new landing") of docs/redesign/06-landing-seo-og-legal.md in this repo, and only that part. Part 06 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/06-landing-seo-og-legal.md: all of it, every part
6. docs/redesign/DECISIONS.md §3.1, §4.5, §4.6, §5.5-§5.7, §6.1-§6.3, §7.2, §7.3, §7.4 ("First reveal"), §7.5, §9.1 (the OG bullet), §10 (7, 17-23), §11.1 (the spec-landing and spec-pages rows), §11.8, §11.14, §11.16, §11.18-§11.21, §11.23, §11.24, §11.26, §11.28-§11.30, §12.7, §12.11, §12.12, §12.16-§12.19
7. docs/redesign/specs/spec-landing.md (all); spec-pages.md §0.1 (public), §1.12, §1.14, §5
8. docs/redesign/reference/canvas/BOARDS.md §0.7, §1, §4, §12 (G7, G9, G14, G15, G16, G29); the renders Landing, Landing-akhir, Landing-phone and OG
9. docs/redesign/reference/landing/ (the code your tasks copy), the sections of reference/kit/RECIPES.md that the phase file lists, and "API" in reference/engine/ENGINE.md
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/06-landing-sections, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 7 and 8. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Leave every {{OWNER_...}} placeholder as it is.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=05 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

**Before you merge this one: B1-B15 and B23 of OWNER-INPUTS.md, and the legal review (C2). Until every value is in, production deploys stop.**

#### 06 D: Legal pages, SEO, preview cards and the final gate

```text
You are executing Part D ("Legal pages, SEO, preview cards and the final gate") of docs/redesign/06-landing-seo-og-legal.md in this repo, and only that part. Part 06 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/06-landing-seo-og-legal.md: all of it, every part
6. docs/redesign/DECISIONS.md §3.1, §4.5, §4.6, §5.5-§5.7, §6.1-§6.3, §7.2, §7.3, §7.4 ("First reveal"), §7.5, §9.1 (the OG bullet), §10 (7, 17-23), §11.1 (the spec-landing and spec-pages rows), §11.8, §11.14, §11.16, §11.18-§11.21, §11.23, §11.24, §11.26, §11.28-§11.30, §12.7, §12.11, §12.12, §12.16-§12.19
7. docs/redesign/specs/spec-landing.md (all); spec-pages.md §0.1 (public), §1.12, §1.14, §5
8. docs/redesign/reference/canvas/BOARDS.md §0.7, §1, §4, §12 (G7, G9, G14, G15, G16, G29); the renders Landing, Landing-akhir, Landing-phone and OG
9. docs/redesign/reference/landing/ (the code your tasks copy), the sections of reference/kit/RECIPES.md that the phase file lists, and "API" in reference/engine/ENGINE.md
10. deploy/SHARED-VPS.md; docs/redesign/OWNER-INPUTS.md Part B
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/06-legal-seo, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 9 to 13. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

If OWNER-INPUTS.md Part B has answers for B1-B15 and B23, copy them word for word into the OWNER object; never invent one. If any is missing, finish the part with its placeholder and list it at the top of the PR description, with this line in bold: merging this PR stops production deploys until every owner value is in.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=06 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 07: App pages

#### 07 A: Data and client types

```text
You are executing Part A ("Data and client types") of docs/redesign/07-app-pages.md in this repo, and only that part. Part 06 D must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/07-app-pages.md: its header, "Before you start" with "The gate per part" and its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9, §12.16-§12.19
7. docs/redesign/specs/spec-pages.md §0 (skip what is marked VOID)
8. docs/redesign/reference/canvas/BOARDS.md §1; the RECIPES.md section of each primitive you use
9. docs/redesign/specs/spec-pages.md §1.1, §1.5-§1.8, §1.10, §1.15, as its "Read" line says; CONTRACTS §6.1, §6.3, §6.5, §8.3, §8.4, §9
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/07-app-pages, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 7. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Task 1 takes the before-shots of the whole phase. From then on a full run at QA_PHASE=07 fails until Part F; that is expected.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=06 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 07 B: Header, Pohon saya, Akun and error screens

```text
You are executing Part B ("Header, Pohon saya, Akun and error screens") of docs/redesign/07-app-pages.md in this repo, and only that part. Part 07 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/07-app-pages.md: its header, "Before you start" with "The gate per part" and its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9, §12.16-§12.19
7. docs/redesign/specs/spec-pages.md §0 (skip what is marked VOID)
8. docs/redesign/reference/canvas/BOARDS.md §1; the RECIPES.md section of each primitive you use
9. docs/redesign/specs/spec-pages.md §0.1 (app), §0.7, §1.1, §1.12, §1.15
10. docs/redesign/reference/canvas/BOARDS.md §9.1, §9.4
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/07-home, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 8 to 12. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=06 npm run qa, then QA_PHASE=07 npm run qa -- --only trees,akun; the last line of both must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 07 C: Anggota and Usulan

```text
You are executing Part C ("Anggota and Usulan") of docs/redesign/07-app-pages.md in this repo, and only that part. Part 07 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/07-app-pages.md: its header, "Before you start" with "The gate per part" and its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9, §12.16-§12.19
7. docs/redesign/specs/spec-pages.md §0 (skip what is marked VOID)
8. docs/redesign/reference/canvas/BOARDS.md §1; the RECIPES.md section of each primitive you use
9. docs/redesign/specs/spec-pages.md §1.2 ("Riwayat tab"), §1.3, §1.4
10. docs/redesign/reference/canvas/BOARDS.md §6.3, §9.3, §12 (G2, G18)
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/07-members, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 13 to 16. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=06 npm run qa, then QA_PHASE=07 npm run qa -- --only trees,akun,anggota,usulan; the last line of both must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 07 D: Paket, patungan and checkout

```text
You are executing Part D ("Paket, patungan and checkout") of docs/redesign/07-app-pages.md in this repo, and only that part. Part 07 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/07-app-pages.md: its header, "Before you start" with "The gate per part" and its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9, §12.16-§12.19
7. docs/redesign/specs/spec-pages.md §0 (skip what is marked VOID)
8. docs/redesign/reference/canvas/BOARDS.md §1; the RECIPES.md section of each primitive you use
9. docs/redesign/specs/spec-pages.md §1.5-§1.7
10. docs/redesign/reference/canvas/BOARDS.md §1.6, §1.8, §10.1, §12 (G14)
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/07-billing, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 17 to 21. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=06 npm run qa, then QA_PHASE=07 npm run qa -- --only trees,akun,anggota,usulan,billing,pay,checkout; the last line of both must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 07 E: The person page

```text
You are executing Part E ("The person page") of docs/redesign/07-app-pages.md in this repo, and only that part. Part 07 D must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/07-app-pages.md: its header, "Before you start" with "The gate per part" and its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9, §12.16-§12.19
7. docs/redesign/specs/spec-pages.md §0 (skip what is marked VOID)
8. docs/redesign/reference/canvas/BOARDS.md §1; the RECIPES.md section of each primitive you use
9. docs/redesign/specs/spec-pages.md §1.2, §1.10
10. docs/redesign/reference/canvas/BOARDS.md §1.2-§1.5, §9.2
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/07-person, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 22 to 28. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=06 npm run qa, then QA_PHASE=07 npm run qa -- --only trees,akun,anggota,usulan,billing,pay,checkout,person,person-citra; the last line of both must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 07 F: Poster studio

```text
You are executing Part F ("Poster studio") of docs/redesign/07-app-pages.md in this repo, and only that part. Part 07 E must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/07-app-pages.md: its header, "Before you start" with "The gate per part" and its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9, §12.16-§12.19; for this part also §8.1, §8.6
7. docs/redesign/specs/spec-pages.md §0 (skip what is marked VOID)
8. docs/redesign/reference/canvas/BOARDS.md §1; the RECIPES.md section of each primitive you use
9. docs/redesign/specs/spec-pages.md §1.8 (its "Gaya", Klasik/Bersih and poster colours are void)
10. docs/redesign/reference/canvas/BOARDS.md §10.1 (8-12); Tasks 10, 11 (step 11), 15 and 16 of docs/redesign/02-tree.md
11. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/07-print, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Prints are not sold (DECISIONS §12.19): the note at the top of Part F wins over its tasks.

Do every task in order: Tasks 29, 30, 32 and 33; skip Task 31. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=07 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 08: Data-gated cues

#### 08 A: Backend fields and GEDCOM

```text
You are executing Part A ("Backend fields and GEDCOM") of docs/redesign/08-data-gated-cues.md in this repo, and only that part. Part 07 F must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/08-data-gated-cues.md: all of it
6. docs/redesign/DECISIONS.md §10 (3, 5, 10, 11, 17), §11.1, §11.3, §11.13, §11.15, §11.16, §11.25, §11.26, §11.31, §12.12-§12.18
7. docs/redesign/specs/spec-kinship.md §2.3, §2.4, §2.6, §5, §6.1, §6.2; spec-editor.md §4.19
8. docs/redesign/reference/backend/people/gedcom.py
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/08-data-gated-cues, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 6. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Take the before-shots on main before the branch has a commit; Task 6 commits them.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=08 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 08 B: The kinship engine

```text
You are executing Part B ("The kinship engine") of docs/redesign/08-data-gated-cues.md in this repo, and only that part. Part 08 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/08-data-gated-cues.md: all of it
6. docs/redesign/DECISIONS.md §10 (3, 5, 10, 11, 17), §11.1, §11.3, §11.13, §11.15, §11.16, §11.25, §11.26, §11.31, §12.12-§12.18
7. docs/redesign/specs/spec-kinship.md §3, §4.1-§4.4, §6.3, §6.4, §8 (2, 3, 5); spec-share.md §1.8.2-§1.8.5
8. docs/redesign/reference/backend/people/ (kinship/, relationship_utils.py) and reference/share/lib/; docs/redesign/reference/canvas/BOARDS.md §1.5, §12 (G7)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/08-kinship-engine, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 7 to 9. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Copy the reference engine; when Python and TypeScript disagree, the reference relate.py decides.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=08 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 08 C: The family views

```text
You are executing Part C ("The family views") of docs/redesign/08-data-gated-cues.md in this repo, and only that part. Part 08 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/08-data-gated-cues.md: all of it
6. docs/redesign/DECISIONS.md §10 (3, 5, 10, 11, 17), §11.1, §11.3, §11.13, §11.15, §11.16, §11.25, §11.26, §11.31, §12.12-§12.18; for this part also §4.7, §8.7, §11.17, §12.7
7. docs/redesign/specs/spec-pages.md §1.2; spec-editor.md §2.5; spec-kinship.md §1.9, §1.10, §3.3
8. docs/redesign/reference/family/README.md and its files; docs/redesign/reference/canvas/BOARDS.md §5.1, §7.1 (9-13), §7.3, §9.2 (1, 2, 5)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/08-family-views, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 10 to 12. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=08 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 08 D: The cues and the docs

```text
You are executing Part D ("The cues and the docs") of docs/redesign/08-data-gated-cues.md in this repo, and only that part. Part 08 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/08-data-gated-cues.md: all of it
6. docs/redesign/DECISIONS.md §10 (3, 5, 10, 11, 17), §11.1, §11.3, §11.13, §11.15, §11.16, §11.25, §11.26, §11.31, §12.12-§12.18; for this part also §8.2-§8.5, §8.7, §8.9
7. docs/redesign/specs/spec-editor.md §4.2 (item 5), §4.4, §4.9, §4.10; spec-structures.md S22, S24; spec-kinship.md §2.3, §2.4
8. docs/redesign/reference/family/frontend/ (the two patches), reference/kit/tree-draw.mjs and reference/engine/ENGINE.md, as the table "Read, per part" says; docs/redesign/reference/canvas/BOARDS.md §7.1 (7, 8, 18), §7.2
9. docs/redesign/CLAUDE-SECTION.md: how to apply a section, and Part 2 (Task 17)
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/08-cues, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 13 to 18. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=08 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 09: Blog, staff, Reuni, docs

#### 09 A: The blog

```text
You are executing Part A ("The blog") of docs/redesign/09-p2-and-docs.md in this repo, and only that part. Part 08 D must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/09-p2-and-docs.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.8, §4.5-§4.7, §5.5-§5.7, §6.3, §6.4, §7.2, §7.3, §9, §11.8, §11.10, §11.16, §11.19, §11.20, §12.7, §12.16, §12.18; for this part also §9.1 (the OG bullet), §11.21, §11.24
7. docs/redesign/specs/spec-pages.md §1.11
8. docs/redesign/reference/canvas/BOARDS.md §4.3, §10.2, §12 (G11, G24, G25); the tasks of docs/redesign/06-landing-seo-og-legal.md that build the public header, the footer and the blog layout
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/09-p2-and-docs, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 6. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Task 1 takes the before-shots of every part.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=08 npm run qa, whose last line must be "Gate passed."; then QA_PHASE=09 npm run qa -- --only blog,blog-kategori,blog-article, whose last line must be "Gate passed." too; then QA_PHASE=09 npm test, which may fail only on ui-rules and tokens lines that name components/staff/staff.css. Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 09 B: The backoffice

```text
You are executing Part B ("The backoffice") of docs/redesign/09-p2-and-docs.md in this repo, and only that part. Part 09 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/09-p2-and-docs.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.8, §4.5-§4.7, §5.5-§5.7, §6.3, §6.4, §7.2, §7.3, §9, §11.8, §11.10, §11.16, §11.19, §11.20, §12.7, §12.16, §12.18
7. docs/redesign/specs/spec-pages.md §1.13
8. docs/redesign/reference/canvas/BOARDS.md §10.3
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/09-staff, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 7 to 13. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: in frontend/, QA_PHASE=08 npm run qa, then QA_PHASE=09 npm run qa -- --only staf,staf-pohon,staf-bantuan,staf-cetak,staf-blog; the last line of both must be "Gate passed."; then QA_PHASE=09 npm test, which must pass. Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 09 C: Reuni, and the written standard

```text
You are executing Part C ("Reuni, and the written standard") of docs/redesign/09-p2-and-docs.md in this repo, and only that part. Part 09 B must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/09-p2-and-docs.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.8, §4.5-§4.7, §5.5-§5.7, §6.3, §6.4, §7.2, §7.3, §9, §11.8, §11.10, §11.16, §11.19, §11.20, §12.7, §12.16, §12.18; for this part also §11.26
7. docs/redesign/specs/spec-pages.md §1.9; CONTRACTS §10; Tasks 8, 9 and 18 of docs/redesign/07-app-pages.md
8. docs/redesign/DESIGN.md; docs/redesign/CLAUDE-SECTION.md: how to apply a section, and Part 3 (Task 16)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/09-reunions, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 14 to 17. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=09 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

Skip this one unless you want S6 of OWNER-INPUTS.md. If you do, first write "yes" in the answer column of S6 and commit that to `main`; the session checks it.

#### 09 D: P2 extras

```text
You are executing Part D ("P2 extras") of docs/redesign/09-p2-and-docs.md in this repo, and only that part. Part 09 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/09-p2-and-docs.md: its header, "Before you start" with its rules, your part with its "Read" line and tasks, and "Compare with the canvas" to the end
6. docs/redesign/DECISIONS.md §3.8, §4.5-§4.7, §5.5-§5.7, §6.3, §6.4, §7.2, §7.3, §9, §11.8, §11.10, §11.16, §11.19, §11.20, §12.7, §12.16, §12.18; for this part also §9.1 (the OG bullet), §11.13, §11.18, §11.21
7. docs/redesign/specs/spec-share.md §1.1 ("Per-person preview"); spec-editor.md §2.4, §8.1, §8.2
8. docs/redesign/reference/canvas/BOARDS.md §4.3 (card 6)
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/09-extras, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 18 to 20. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Run the check at the top of Part D first. If the answer to S6 in docs/redesign/OWNER-INPUTS.md is not yes, build nothing, open no PR, and say so.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=09 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

### Phase 10: Final check

#### 10 A: Clean-up

```text
You are executing Part A ("Clean-up") of docs/redesign/10-qa.md in this repo, and only that part. Part 09 C must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/10-qa.md: all of it
6. docs/redesign/DECISIONS.md §3.1, §3.8, §4.5-§4.8, §5.5-§5.8, §7.2-§7.4, §7.6, §8.6, §10, §11.1, §11.2, §11.31, §12 (all)
7. DESIGN.md at the repo root
8. CONTRACTS §2.1, §2.4, §9.6, §11.1, §11.2
9. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/10-qa, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 1 to 5. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Your baseline on main runs at QA_PHASE=09. Nothing in this part may change a pixel, except where Task 2 says so. Tasks 1 to 5 make four commits, as "Commits" says.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=10 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

#### 10 B: Checks, fixes and closing

```text
You are executing Part B ("Checks, fixes and closing") of docs/redesign/10-qa.md in this repo, and only that part. Part 10 A must already be merged into main; if it is not, stop and say so.

Read fully before editing, in this order:
1. CLAUDE.md
2. frontend/AGENTS.md
3. docs/redesign/README.md, sections 4 to 7
4. docs/redesign/CONTRACTS.md (it wins on every shared name, prop, key, path and command)
5. docs/redesign/10-qa.md: all of it
6. docs/redesign/DECISIONS.md §3.1, §3.8, §4.5-§4.8, §5.5-§5.8, §7.2-§7.4, §7.6, §8.6, §10, §11.1, §11.2, §11.31, §12 (all); for this part also §9.1, §9.2
7. DESIGN.md at the repo root
8. docs/redesign/specs/spec-editor.md §8.1, §9.6, §11.1-§11.4, §12; spec-share.md §5.4, §5.5, §6; spec-landing.md §5, §7
9. "Compare with the canvas" in every phase file; docs/redesign/reference/canvas/BOARDS.md §1; the renders in docs/redesign/reference/boards/
10. the Next.js 16 docs the phase file names, in frontend/node_modules/next/dist/docs/, before you use any Next API

Work on branch redesign/10-qa-final, created from an up-to-date main. Run the baseline of "Before you start" before your first edit.

Do every task in order: Tasks 6 to 12. Commit after each task, with the subjects of the phase file's "Commits" section, which also says where tasks share a commit. Do not make design decisions. If something is ambiguous or missing, stop and write the question in the PR description (a draft PR with the work so far).

Fix causes, build nothing new. A task that finds nothing makes no commit. Use the PR description of Task 12.

The dev database holds real families: never open, query, seed or photograph it. Use only the QA stack and the fictional families.

Finish with the "Done when" items of this part and the end check: cd frontend && QA_PHASE=10 npm run qa, whose last line must be "Gate passed.". Never change a threshold or an exemption to get there. Then push the branch and open a PR against main with the description of README section 7; never push to main.
```

<!-- /PROMPTS -->

## 10. File map

| Path in `docs/redesign/` | What it is |
|---|---|
| `README.md` | This file: order, rules, prompts |
| `00-foundations.md` … `10-qa.md` | The phases: tasks with code, acceptance checks, commits |
| `CONTRACTS.md` | Names, props, keys, endpoints, routes and commands shared by the phases, who owns each, and the QA gate (§9) |
| `DECISIONS.md` | The binding design. §10 holds the owner's decisions, §11 and §12 the later rulings that override the rest |
| `OWNER-INPUTS.md` | What the owner decides, supplies, reviews and does for each phase |
| `COVERAGE.md` | Every section of DECISIONS and the specs, with the task that builds it |
| `DESIGN.md` | The design standard that 09 C copies to the repo root |
| `CLAUDE-SECTION.md` | The exact `CLAUDE.md` edits, applied by 02 D2, 04 A, 08 D and 09 C |
| `specs/` | Detailed flows: `spec-editor`, `spec-kinship`, `spec-landing`, `spec-pages`, `spec-share`, `spec-structures`. DECISIONS wins where they differ |
| `audit/` | Today's app as it was found, and `playbook.md`, how the owner's other redesigns ran. Background; no task needs it unless it says so |
| `shots/NN/` | Screenshots each phase commits, with `before/` (created by the phases) |
| `reference/boards/`, `reference/canvas/` | The 29 board pictures; their markup, with `BOARDS.md` (frames and the fictional families) |
| `reference/tokens.css`, `reference/fonts/`, `reference/palette/` | The token file to ship, the fonts, the contrast checker and its pairs |
| `reference/foundations/` | Phase 00's patches, one per task group |
| `reference/backend/` | Backend code and patches for phases 01, 05 and 08 |
| `reference/engine/` | The tree engine, its tests, `ENGINE.md`, the patches and the harness (02) |
| `reference/kit/` | How the tree and every component are drawn: `TREE-STYLE.md`, `tree-draw.mjs`, `RECIPES.md`, `recipes.mjs`, icons |
| `reference/workspace/`, `editor/`, `share/`, `landing/`, `family/` | Finished code for phases 03, 04, 05, 06 and 08 |
| `reference/qa-pass/` | The scripts of phase 10 |
| `reference/RULINGS-LOG.md` | Why the rulings were made. History |
