# Phase 03: Workspace: the chrome around the tree (top bar, notice row, panel, phone sheet, context bar, Kotak masuk, search)

**Goal.** The signed-in tree page becomes one calm workspace: a 64 px top bar with search, "Usulan", "Undang",
"Bagikan" and the single filled button "Tambah orang"; at most one notice row; a 400 px person panel beside the canvas
(a drawer on tablets, a three-stop sheet on phones) that names the family in words; one context bar as the only add
entry on the desktop canvas; and "Keterangan", "Ke Anda" and the zoom bar in one row at the bottom. The four banners, the
add button on the canvas, the modals for proposals and members, and the 100-row loading of the old page go away. Source
of truth: DECISIONS §9.2, §9 rows 11, 14, 22-24, 26, 27, 32, §11.9, §12.7, §12.10, §12.12 and §12.17.

This phase has two parts. Each part is one session, one branch and one PR; Part B starts from a `main` that contains
Part A.

| Part | Branch | Builds | Tasks | Size | Commits |
|---|---|---|---|---|---|
| A | `redesign/03-workspace` | the frame: one `Workspace` component on `/graph/`, top bar, notice row, Kotak masuk, people search, keyboard map, the `usulan` and `anggota` routes, the upgrade sheet | A1-A7 | L, 1.5 days | 7 |
| B | `redesign/03-workspace-panel` | person panel, tablet drawer, phone sheet, context bar, canvas controls, loading, error, offline and read-only states, clean-up | B1-B7 | L, 1.5 days | 7 |

- **Depends on:** phases 00, 01 and 02 merged, every part (CONTRACTS §1 row 03: primitives, `lib/format.ts`,
  `lib/errors.ts`, `lib/layers.ts`, `lib/breakpoints.ts`, `api.getGraph`, `TreeView`, `TreeCameraHandle`, `ZoomBar`,
  `Legend`, `lib/tree-words.ts`, `lib/lineage.ts`).
- **Branch:** the table above.
- **Files touched (whole phase):**
  - New: `frontend/components/workspace/{Workspace, WorkspaceTopBar, WorkspaceDialogs, AccountMenu, SaveStatus, ViewSwitch,
    InboxPopover, KeyboardHelp, PersonPanel, PersonView, PersonSheet, SheetAddFooter, ContextBar, AddButton,
    CanvasControls, WorkspaceStates}.tsx`, `frontend/components/workspace/workspace.css`,
    `frontend/components/ui/SearchField.tsx`, `frontend/components/chrome/{ThemeChoice, LanguageChoice}.tsx`,
    `frontend/app/trees/[treeId]/usulan/page.tsx`, `frontend/app/trees/[treeId]/anggota/page.tsx`,
    `frontend/lib/{panel-family, notices, i18n-workspace}.ts`, `frontend/lib/{panel-family, notices}.test.mjs`,
    `docs/redesign/shots/03/**`.
  - Changed, frontend: `app/trees/[treeId]/page.tsx` (becomes a few lines), `app/layout.tsx` (one import),
    `app/tokens.css` (runtime group), `app/ui.css` (`.toast-host`, the menu footer), `app/globals.css` (deletions), `app/qa/Gallery.tsx`,
    `lib/{i18n.tsx, i18n-collab.ts, types.ts, changes.ts, proposals.ts, share-family.ts}`, `components/ui/Menu.tsx`, `components/billing/{PlanMeter, UpgradeSheet}.tsx`,
    `components/tree-view/{CommandPalette, TreeSwitcher}.tsx`, `components/occasions/OnThisDay.tsx`,
    `components/share/ShareView.tsx` (one prop), `qa/routes.mjs`.
  - Changed, backend: `proposals/serializers.py` (`author_name`), `people/serializers.py` (`claimed_by_name`),
    `proposals/tests.py`, and a new test in the `people` test package.
  - Removed: nothing as a file. `PersonDetailPanel.tsx`, `TopBar.tsx`, `ThemeToggle.tsx`, `LangToggle.tsx` and
    `Modal.tsx` keep other importers.
- **Size:** L, about 3 days in two sessions, 14 commits.

**What does not change here:** the tree itself (cards, lines, folding, camera, rail, legend content: phase 02); every form
(add a relative, edit, marriage, parents, merge, birth order, connect two people, guided start, import and export: they
keep working in today's `Modal`, opened from the new entries, until phase 04 replaces them); the review card (today's
`ProposalCard` inside the new panel until phase 04's `ReviewView`); the person, billing and print pages (07); the share
page (05); actions in the search palette (P2, never in this plan); CLAUDE.md (§11.26 puts no docs commit in this phase).
Expected to look unfinished at the end of the phase: forms open as old modals over the new chrome; `/usulan` and
`/anggota` show today's panels under a plain page header (07 redesigns them); the panel's first line stays empty for
people who married in ("Menantu H. Bapak Rahman") and "Anak tiri" is not listed, until phase 08 sets `GATES.kinAffinal`;
"Belum tersimpan, mencoba lagi" needs BE-6 and arrives in phase 04.

## Before you start (both parts)

1. Read, in this order: `CLAUDE.md`, `frontend/AGENTS.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` (it wins on
   every shared name), this file up to the end of your part, then:
   - DECISIONS §3.4, §3.6, §3.8, §4.5-§4.8, §5.5-§5.8, §6.4, §7.1-§7.4, §8.2 (the panel column), §8.6, §8.8, §8.9, §9 (rows 1,
     2, 5, 9-18, 22-24, 26-29, 32), §9.1 (the first paragraph), §9.2, §11.1 (the spec-editor rows), §11.3, §11.5, §11.8-§11.11,
     §11.13, §11.16, §11.18, §11.28, §12.7, §12.10, §12.12-§12.18.
   - spec-editor §2.2-§2.9, §6.3, §6.5, §6.6, §7.1, §7.2, §7.5, §8.1 (navigation keys only), §9.2-§9.6, §11.1-§11.4. Much of
     it is void: DECISIONS §11.1 says which parts, and this file already carries the values that remain.
   - `docs/redesign/reference/canvas/BOARDS.md` §1, §5.1, §5.2, §6.3 (frames 1, 6, 8, 10), §6.4 (frames 8-17) and the G rows
     G2, G4, G6, G7, G26-G28, G34 of §12.
   - In `docs/redesign/reference/kit/recipes.mjs`: `topBar`, `noticeRow`, `popover`, `panel`, `rowGroup`, `contextBar`, `addFooter`,
     `planMeter`, `skeleton` (look only; you build React with the phase 00 primitives).
   - `docs/redesign/02-tree.md`, "Hand-off notes" (what `TreeView` does for you).
2. Next.js 16 changed APIs. Before using one, read its file in `frontend/node_modules/next/dist/docs/`:
   `01-app/01-getting-started/04-linking-and-navigating.md` ("Native History API": `window.history.replaceState`),
   `01-app/03-api-reference/04-functions/use-params.md`, `use-router.md`, `01-app/01-getting-started/11-css.md` ("Ordering and
   Merging"), `01-app/03-api-reference/04-functions/use-offline.md` (why it is **not** used: it needs an experimental flag).
3. Branch from an up-to-date `main`: `git switch main && git pull --ff-only && git switch -c <your part's branch>`.
4. Baseline, before any edit; every line must pass:
   ```sh
   cd frontend
   npm test
   npm run typecheck
   QA_PHASE=02 npm run qa          # last line "Gate passed."
   ```
   If the baseline fails on `main`, stop and describe it in the PR description; do not repair another phase here.
5. Screenshots: Task A1 takes the phase's before-shots. Look at your work in the QA stack (`npm run qa:stack`,
   `http://127.0.0.1:3200`, accounts of CONTRACTS §9.4), at 390 x 844 and 1440 x 900, beside
   `docs/redesign/reference/boards/Workspace.jpg` and `Workspace-phone.jpg`.
6. Data: only the QA seed and BOARDS §1. The dev database holds real families: never open, query, seed or screenshot it.

**Rules that bite in this phase:**

- **Reference files are copied, not retyped.** `docs/redesign/reference/workspace/frontend/` mirrors `frontend/` and holds
  `lib/panel-family.ts`, `lib/notices.ts`, their tests (12 in all, they pass), `lib/i18n-workspace.ts` (every new string of this
  phase, both languages) and `components/workspace/workspace.css`. Copy each in the task that names it. A string you need is
  already there; do not invent copy.
- **One source of people and links:** `api.getGraph(treeId)`. The server already redacted it for this account (§11.13). Never
  call `/people/`, `/relationships/` or `/relatives/` from the workspace: `/relatives/` is not redacted by audience until
  phase 08 and would show a Pembaca an ended marriage.
- **`TreeView` owns the canvas.** It handles arrow keys, `+`, `-`, `0`, Enter, Space, folding, the opening frame, the reveal
  after an add and the position when insets change. The workspace only passes props and calls `TreeCameraHandle`. One user
  action moves the camera once (§7.2 rule 7): never call `centerOn` after a save.
- **`insets` do not include the rail:** `TreeView` adds the rail's width itself.
- **One filled button** per screen state (§3.8 rule 1; gate check `one-filled`). On desktop it is "Tambah orang"; on a phone at
  rest there is none (G6). While the panel shows a proposal, "Tambah orang" is outline (G2), because "Setujui" is filled.
- **Exactly one `h1`:** the visually hidden "Pohon {tree}". The tree switcher's old `h1` becomes a `span`.
- **Disabled with a reason** is `aria-disabled="true"`: focusable, reason visible, does nothing (§12.12). Without a reason:
  `disabled`.
- **Plan limits are not errors:** a locked add entry opens `openUpgradeSheet`, shows `lock` and never turns red (§3.4).
- **Nobody sees a control that ends in 403:** `my_write_mode === null` (Pembaca, and a Kontributor over the plan's limit) gets no
  add, edit, undo or arrange control at all.
- **CSS is imported only in `app/layout.tsx`** (CONTRACTS §2.1), after `tree.css`. Only `transform`, `opacity` and colours animate;
  the sheet moves by `translateY` and never changes height (§7.2).
- **Widths:** only 760 and 1024 in CSS; the 1280 rule of the context bar and zoom readout is JavaScript
  (`useMediaQuery(MQ.wide)`).
- **Polling must not repaint the tree.** `api.getGraph` answers 304 with the same object; keep it by identity, and compare the
  other answers before calling `setState`.
- **Document-level keys** return early when `e.defaultPrevented` (the canvas handled it), inside a text field, or while a
  `dialog[open]` exists.

---

# Part A: The frame: top bar, notice row, Kotak masuk, search, Usulan and Anggota

- **Depends on:** phase 02 merged.  - **Branch:** `redesign/03-workspace`.  - **Size:** L, 1.5 days, 7 commits.
- **Gate:** `QA_PHASE=02`. The `workspace*` rows (from 03) join in Task A1 but are enforced from Part B, when the panel is new;
  Part A still shoots them (Task A7).
- **Looks unfinished at the end:** the panel and the phone sheet are today's, inside the new frame; the zoom bar, legend and
  view switch sit in phase 02's interim places. Part B replaces all of it.

## Task A1: Workspace routes under the gate (commit 1)

### A1.1 What
Add the five workspace rows to the QA kit and take the before-shots of the phase.

### A1.2 Where
`frontend/qa/routes.mjs`; `docs/redesign/shots/03/before/` (new).

### A1.3 How
1. Append the rows `workspace`, `workspace-ahmad`, `workspace-budi`, `workspace-citra` and `workspace-inbox` exactly as CONTRACTS §9.5
   gives them (path, account, themes, `from: 3`), in the file's own format. Step of `workspace-inbox`: on `desktop` click
   `[data-testid="inbox-button"]`; on `phone` click `[data-testid="more-button"]`, then `[data-testid="inbox-button"]` (there
   "Usulan (2)" is a row of the `⋯` sheet, G6). Wait for `[data-testid="inbox"]`.
2. Take the before-shots with the old page still in place, without `workspace-inbox` (its buttons do not exist yet):
   ```sh
   cd frontend
   QA_PHASE=03 npm run qa -- --before --only workspace,workspace-ahmad,workspace-budi,workspace-citra
   QA_PHASE=03 npm run qa -- --copy-shots --before --only workspace,workspace-ahmad,workspace-budi,workspace-citra
   ```

### A1.4 Acceptance
- `grep -c "workspace" frontend/qa/routes.mjs` is at least 5; `QA_PHASE=02 npm run qa` does not visit them.
- Eight JPEG files in `docs/redesign/shots/03/before/`, named `{row}.{phone|desktop}.light.jpg`.

### A1.5 Verify
```sh
cd frontend && npm test && ls ../docs/redesign/shots/03/before | wc -l
```

## Task A2: One Workspace component on `/graph/` (commit 2)

### A2.1 What
Move the page into `components/workspace/Workspace.tsx`, load everything once, own the view state, the URL parameters and the
polling. The page looks almost the same after this commit.

### A2.2 Where
New `components/workspace/{Workspace, WorkspaceDialogs, ViewSwitch}.tsx`, `components/workspace/workspace.css`,
`lib/i18n-workspace.ts`. Changed `app/trees/[treeId]/page.tsx`, `app/layout.tsx`, `lib/i18n.tsx`.

### A2.3 How
1. From the repository root:
   ```sh
   mkdir -p frontend/components/workspace
   cp docs/redesign/reference/workspace/frontend/components/workspace/workspace.css frontend/components/workspace/
   cp docs/redesign/reference/workspace/frontend/lib/i18n-workspace.ts frontend/lib/
   ```
   `app/layout.tsx`: `import "@/components/workspace/workspace.css";` directly after the `tree.css` import. `lib/i18n.tsx`: import
   `workspaceEn`, `workspaceId` and add them last in `DICTS` (`en: { …, ...workspaceEn }`, `id: { …, ...workspaceId }`).
2. `app/trees/[treeId]/page.tsx`, the whole file:
   ```tsx
   "use client";

   import { useParams } from "next/navigation";
   import Workspace from "@/components/workspace/Workspace";

   export default function TreePage() {
     const { treeId } = useParams<{ treeId: string }>();
     return <Workspace key={treeId} treeId={Number(treeId)} />;
   }
   ```
   (`key`: another tree starts with a clean state.)
3. `WorkspaceDialogs.tsx`: move, unchanged in behaviour, every `Modal` of today's page (`addPerson`, `GuidedStart`, `editPerson`,
   `BirthOrderForm`, `MergeForm`, `ChangeParentsForm`, `MarriageForm`, `connect`, `archived`, `rename`, `share`, `places`, `data`,
   `AddRelativeForm`; until Task A6 also `members` and `proposals`) and `RenameForm`. It takes one prop, `ws: WorkspaceState`, the
   object of step 4. Today's handlers (`attempt`, `announceProposal`, `toggleLiving`, `removePerson`, `restorePerson`,
   `deleteForever`, `disconnectRel`, `linkParent`, `pinMainLine`, `takeover`, `handleDeleteTree`, `requestAdd`, `addBlockedBy`) move to
   `Workspace.tsx` unchanged, except that `reload()` is the new `refresh()` and errors go through `humanizeError(err, t)`.
4. `Workspace.tsx` exports default `Workspace` and `type WorkspaceState` (what the children need: `treeId`, `tree`, `people`,
   `relationships`, `coparents`, `archived`, `pending`, `decisions`, `ghosts`, `selected`, `centredId`, `view`, `canEdit`, `canReview`,
   `isOwner`, `select`, `openComposer`, `openDialog`, `refresh`, `camera`). Loading:
   ```tsx
   const refresh = useCallback(async () => {
     const [tr, graph, prs, dec] = await Promise.all([
       api.getTree(treeId),
       api.getGraph(treeId),
       api.listChangeRequests(treeId, { status: "pending" }).catch(() => []),
       api.listChangeRequests(treeId, { status: "approved,rejected", mine: true, limit: 20 }).catch(() => []),
     ]);
     setTree((cur) => same(cur, tr));
     setGraph(graph); // the same object on a 304: React skips the render
     setPending((cur) => same(cur, prs));
     setDecided((cur) => same(cur, dec));
   }, [treeId]);
   /** Keep the old object when nothing changed, so memos and the tree do not run again. */
   function same<V>(cur: V, next: V): V { return JSON.stringify(cur) === JSON.stringify(next) ? cur : next; }
   ```
   `status`: `"loading"` until the first answer, then `"ready"`; `"denied"` on an `ApiError` with status 403 or 404; `"error"` otherwise.
   A failed later refresh keeps the last data and stays silent. Not signed in: `router.replace("/login?next=/trees/{id}")`.
   Refresh again every 60 s while `document.visibilityState === "visible"`, on `visibilitychange` to visible and on window `focus`,
   never twice within 5 s, and never while a dialog is open.
5. Derived: `people = graph.people`, `relationships = graph.relationships`, `coparents = graph.coparents`, `archived = graph.archived`,
   `ghosts = buildGhosts(pending, treeId)`. `decisions` = `decided` without `auto_applied`, with `reviewed_at` later than
   `localStorage["silsilah_inbox_seen_" + treeId]`; when that key is absent, write the current time and show none. On the first
   ready state move `treeId` to the front of `localStorage["silsilah_last_trees"]` (JSON array, at most 20).
6. View state. The root of the view is also the centred person, so the Jalur and the panel's first line tell the same relation
   (§11.5; the Workspace board: centred H. Bapak Rahman, selected Ahmad Rahman):
   ```tsx
   const [view, setView] = useState<TreeViewMode>("lineage");
   const [lineRoot, setLineRoot] = useState<number | null>(null); // null = the main line
   const [start, setStart] = useState<number | null>(null);       // Leluhur and Keturunan
   const g = useMemo(() => familyGraph(people, relationships), [people, relationships]);
   const mainRoot = tree?.main_root != null && g.byId.has(tree.main_root) ? tree.main_root : defaultRoot(g);
   const root = lineRoot != null && g.byId.has(lineRoot) ? lineRoot : mainRoot;
   const line = useMemo(() => (root == null ? new Set<number>() : lineageSet(g, root)), [g, root]);
   const viewRoot = view === "lineage" ? root : view === "all" ? mainRoot : start;
   ```
   `lineRoot` is read from `localStorage["silsilah_line_" + treeId]` when the data arrives and written on change (removed when it equals
   `mainRoot`). `TreeView` gets `lineRootId={view === "all" ? null : viewRoot}`, `centredId={viewRoot}`, `mainRootId={tree.main_root ?? null}`,
   `view`, `selectedId`, `ghosts`, `coparents`, `privateMarks={canEdit}`, `variant="app"`, `storageKey={"silsilah_line_" + treeId}`,
   `cameraRef`, `onCamera`, `onLayout`, `insets` (phase 02's values until Task B4) and `label` as phase 02 left them.
   `changeView(v)`: for `ancestors` and `descendants` first `setStart(selectedReal ?? my_person ?? mainRoot)`; it then stays fixed while
   the viewer selects other people; a `null` selection becomes the start person.
7. `select(id, opts?: { centre?: boolean })`, the one way to select:
   - `null` clears. Else `anchor` = `id`, or for a ghost the real person its proposal links it to (`ghosts.relationships`).
   - If `view === "lineage"` and `anchor` is not in `line`: `setLineRoot(rootFor(g, anchor))`. If `view` is `ancestors` or
     `descendants` and the last `onLayout` drew no node for `id`: `setView("lineage")` too, with the same line rule.
   - `setSelectedId(id)`; open the panel; put a real person first in `recent` (a ref, 5 ids, this session);
     `window.history.replaceState({ silsilahDepth: window.history.state?.silsilahDepth ?? 0 }, "", id > 0 ? "?p=" + id : location.pathname)`
     (a replace, never a push). Never pass `null`: `lib/layers.ts` counts the open layers in `history.state`, Next keeps only its own
     keys, and a lost count makes one later Back press do nothing.
   - With `centre`, remember the id in a ref and call `camera.current?.centerOn(id)` in an effect after the commit, so the new line is
     laid out first. `centre` is used by search, "Ke Anda", the notice row, the Kotak masuk and panel rows; a tap on a card never
     centres (`TreeView` pans only when the card is cut).
8. First selection, once, when the state becomes ready, from `new URLSearchParams(location.search)`: `?usulan={id}` → that pending
   proposal's ghost (else the first person it touches), centred; else `?p={id}` when the person exists, centred; else the viewer's own
   person (`tree.my_person`); else nobody. Then `?panel=bagikan` opens the share dialog, `?panel=arsip` the archive list. Today's rule
   "select the first person" goes away.
9. `openComposer(anchorId, kind?)` (CONTRACTS §5.2): with an id, today's `requestAdd(anchorId, kind ?? "child")`; with `null`, the people
   search in pick mode (Task A5; until then the old palette) titled "Tambah keluarga untuk siapa?", then the same. Phase 04 swaps the
   body, never the signature.
10. `ViewSwitch.tsx` (props `view`, `onChange`, `pill`): from 760 the `SegmentedControl` (label `words.viewsLabel`, options
    `treeWords(locale).views` in the order "Garis keturunan", "Semua", "Leluhur", "Keturunan"); below 760 a `Menu` whose trigger is an
    outline 48 button "Tampilan: {view}" with `chevron-down`, each item with the `view.hint.{view}` line under its name and a `check` on
    the current one. The pill: an outline button (class `wk-pill`, `chevron-down`) that opens a menu, drawn **only** when the view does
    not show what the viewer would expect, so at rest the canvas is as on the board:
    - `lineage` and `root !== mainRoot`: "Garis keturunan {root}"; items "Garis utama: {mainRoot}" and "Pilih orang lain…".
    - `ancestors`, `descendants` and the selected real person is not `start`: "Leluhur {start}" / "Keturunan {start}"; items "Mulai dari
      {selected}" and "Pilih orang lain…".
    "Pilih orang lain…" opens the search in pick mode titled "Lihat garis keturunan siapa?" and then `select(id, { centre: true })`
    (or `setStart(id)`). Keep it in phase 02's interim place; below 760 the pill's items go into the "Tampilan" menu after a separator.

### A2.4 Acceptance
- `wc -l < frontend/app/trees/\[treeId\]/page.tsx` is under 15.
- `grep -rnE "listPeople|listRelationships|getRelatives" frontend/components/workspace` prints nothing.
- QA stack, `demo`, `/trees/{Rahman}`: Dewi Rahman, S.Pd. is selected; `?p={Ahmad}` selects Ahmad, the path runs from H. Bapak Rahman to
  him, and no line pill shows. In the Network panel a second refresh answers `/graph/` with 304.
- `demo`, "Bani Darmo": pick a person outside the open line with the search: the line changes, the pill "Garis keturunan …" appears,
  "Garis utama: …" brings the first line back, and a reload keeps the last line.

### A2.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task A3: Top bar, account menu, plan meter and save status (commit 3)

### A3.1 What
The top bar of §9.2 for desktop and phone, with the account menu, the plan meter chip, the save status and the search field; nothing
named ever falls off, it moves into `⋯`.

### A3.2 Where
New `components/workspace/{WorkspaceTopBar, AccountMenu, SaveStatus}.tsx`, `components/ui/SearchField.tsx`,
`components/chrome/{ThemeChoice, LanguageChoice}.tsx`. Changed `components/billing/PlanMeter.tsx`,
`components/tree-view/TreeSwitcher.tsx`, `components/occasions/OnThisDay.tsx`, `components/ui/Menu.tsx`, `app/ui.css`, `lib/changes.ts`,
`app/qa/Gallery.tsx`.

### A3.3 How
1. Desktop (from 1024), `<header className="wk-top" data-testid="top-bar">`, left to right. Controls are `size={40}` (dense, accepted in
   §12.17):

   | Item | What | Shown to |
   |---|---|---|
   | Wordmark | `Wordmark` in a link to `/trees`, `aria-label` `workspace.home`, then `.wk-rule` | all |
   | Tree switcher | `TreeSwitcher` in `.wk-switch-slot`: name + `chevron-down` 20; the menu lists "{name}" with the hint "{n} orang", `check` and "sedang dibuka" on the current one, then "Semua pohon saya" | all |
   | Count | `.wk-count` `t("tree.people")`: "12 orang", pending people never counted | all |
   | Role chip | `.wk-chip`: `my_write_mode === "propose"` → `clock` 16 "Perlu persetujuan" (title `workspace.chip.proposeHint`); editor with `null` → `info` "Hanya bisa menyarankan"; viewer → `info` "Hanya melihat" | those three |
   | Plan chip | `PlanMeter compact`, only from 90 % of people or at the last allowed generation; links to `/trees/{id}/billing` | all |
   | Save status | `SaveStatus` | all |
   | Space | `.wk-grow` | |
   | Search | `SearchField placeholder={t("search.placeholder")} kbd` | all |
   | "Usulan" | outline, `inbox`, `count` = `inboxCount(...)` (Task A4), `data-testid="inbox-button"`, `aria-label` `workspace.usulanAria` | Pemilik, Kontributor; Pembaca only when the count is above 0 |
   | "Akan datang" | `OnThisDay`: outline, `calendar`, menu as today; hidden when there is nothing (no badge) | all |
   | "Undang" | outline, href `/trees/{id}/anggota?tab=undangan` | Pemilik, Kontributor |
   | "Bagikan" | outline, `share-2`; opens today's `ShareButton` sheet | Pemilik, Kontributor (only they may make links) |
   | "Tambah orang" | `plus`; `filled`, or `outline` while the panel shows a proposal or a form view; `openComposer(selectedReal)`; at the people limit the icon is `lock` and it opens the upgrade sheet | `my_write_mode != null` |
   | `⋯` | `IconButton kind="more"` "Menu lainnya", `data-testid="more-button"` | all |
   | Account | `.wk-account`: `Avatar size={32}`, person `{ name: first_name or username, gender: of my_person or "" }`, `aria-label` "Akun: Dewi" | all |

2. Fit (§11.4 of spec-editor, G6). The bar measures itself; nothing is guessed from the window width:
   ```tsx
   const [step, setStep] = useState(0);
   useLayoutEffect(() => {
     const el = bar.current;
     if (!el) return;
     const ro = new ResizeObserver(() => setStep(0)); // start again, then shrink until it fits
     ro.observe(el.parentElement!);
     return () => ro.disconnect();
   }, []);
   useLayoutEffect(() => {
     const el = bar.current;
     if (el && step < LAST_STEP && el.scrollWidth > el.clientWidth) setStep(step + 1);
   });
   ```
   `LAST_STEP = 9`; each step keeps the ones before it: 1 search 240 wide (`data-narrow`); 2 the keyboard hint goes; 3 "Akan datang" → `⋯`;
   4 "Undang" → `⋯`; 5 "Bagikan" → `⋯`; 6 "12 orang" goes; 7 `Mark` instead of `Wordmark`; 8 search as `IconButton kind="search"`;
   9 "Usulan" → `⋯` and `data-tight="true"` (the tree's name may shorten). The switcher, "Tambah orang", `⋯` and the account never move.
   Also `setStep(0)` when the tree's name, the count, the role or the language changes. At 1440 the seeded bar ends at step 1, as on the
   board.
3. Below 1024 (phone and tablet, G6): `Mark size={28}` in a 48 px link, the switcher (flexes, shortens), `IconButton kind="search"` ("Cari
   nama", `data-testid="search"`), `IconButton kind="more"`. No filled button, no account button. The role chip and the save status are
   not in the bar: the chip's text is the first, disabled row of the `⋯` sheet, and the save status shows (as an icon with its text as
   `aria-label`) only in the state `offline`.
4. The `⋯` menu (below 760 `Menu` draws its own sheet), groups separated by `MenuSeparator`:
   1. below 1024 only: "Usulan ({n})" (`inbox`, `data-testid="inbox-button"`), "Akan datang", "Undang", "Bagikan"; from 1024 the ones the fit
      steps moved here;
   2. `my_write_mode != null`: "Tambah orang tanpa hubungan" (today's `addPerson` dialog), "Hubungkan dua orang" (`disabled` under two people);
   3. "Tempat & asal", "Cetak" (`/trees/{id}/print`), "Impor & ekspor" (editors), "Orang yang diarsipkan" with the hint `{n}` (editors, `n > 0`),
      "Reuni", "Paket & pembayaran" (below 1024 with the hint `meter.people` when the plan has a limit; a `PlanMeter` is not a menu item);
   4. "Anggota" (`/trees/{id}/anggota`), and for the owner "Ganti nama pohon" and, last, "Hapus pohon" (danger);
   5. below 1024 only: "Pohon saya", "Backoffice" (`is_staff`); then, in the menu's `footer`, `ThemeChoice`, `LanguageChoice variant="segmented"` and
      "Keluar" (a plain `<button type="button" className="menu-row">`, `LogOut` 20).

   `components/ui/Menu.tsx` (phase 00) gets that `footer?: ReactNode` prop, because an element with `role="menu"` may hold only menu items and a segmented
   control is a radio group: in both branches the items stand in `<div ref={popRef} id={id} role="menu" aria-label={label}>` (from 760 px inside the
   `.menu.float` element, which loses those four attributes and gets the class `has-foot` with a footer), followed by `{footer && <div
   className="menu-foot">{footer}</div>}`. `onKeyDown` returns at once when `(e.target as HTMLElement).closest(".menu-foot")`, and Tab closes the
   menu only without a footer; with one, `onBlur` on the root closes it from 760 px when `e.relatedTarget` is set and lies outside `rootRef`. In
   `app/ui.css`, after `.menu-caption`:
   ```css
   .menu.has-foot { width: 360px; }
   .menu-foot { display: grid; gap: var(--s-3); margin-top: 4px; padding: var(--s-3) var(--s-3) var(--s-2); border-top: 1px solid var(--border); }
   .menu-foot .menu-row { width: auto; margin: 0 calc(-1 * var(--s-3)); }
   .menu-foot .seg button { padding-inline: var(--s-2); }
   ```
5. `AccountMenu` is phase 00's `Popover` (not `Menu`, for the same reason): the `.wk-account` button with `aria-haspopup="dialog"` and `aria-expanded`;
   `title={t("nav.account")}` "Akun", `width={400}`; name and e-mail (16/600, 14 `--muted`); `ThemeChoice` ("Tema"); `LanguageChoice variant="segmented"`
   ("Bahasa"); `.menu-rule`; then plain `.menu-row` links and buttons: "Pohon saya"; "Backoffice" (`is_staff`); "Keluar" (today's `handleLogout` of
   `TopBar.tsx`). Each row closes the popover. `ThemeChoice`: `SegmentedControl` over `readThemeChoice` / `setThemeChoice`,
   options `theme.system`, `theme.light`, `theme.dark`. `LanguageChoice`: `segmented` = `SegmentedControl` (`lang.id`, `lang.en`), `button` = one 48 px
   outline button with the other language's code ("EN" / "ID", `aria-label` `lang.label`); both call the i18n hook's `setLocale`, which writes through
   `lib/locale.ts`. `ThemeToggle` and `LangToggle` stay for `TopBar`.
6. `SearchField` (CONTRACTS row 27): a `<button type="button" className="search-field" data-testid="search" aria-label={placeholder without "…"}>` with
   `Search` 20, the placeholder in a `span`, and with `kbd` a `<kbd>`: "⌘K" when `(navigator.userAgentData?.platform ?? navigator.platform)` matches
   `/mac|iphone|ipad/i`, else "Ctrl K" (set after mount, so server and client agree). Click, Enter and Space call `onOpen`.
7. `PlanMeter` (rewrite, CONTRACTS row 32): `pct = used / max`. Full form: `.wk-meter` with `data-state` `ok` | `near` (≥ 0.9) | `full` (≥ 1), the text
   `meter.people` / `meter.generations`, the state word with its icon (`clock` "Hampir penuh", `lock` "Penuh"), and `role="meter"` with
   `aria-valuemin/max/now` and the text as `aria-label`; the fill's width is an inline `%` without a transition. `compact`: a link chip (`.wk-chip`)
   with the same text and icon, rendered only when `near` or `full`. `max === null` renders nothing.
8. `SaveStatus` and its source. In `lib/changes.ts`:
   ```ts
   /** Every write of the tree announces itself; the top bar listens (spec-editor §6.6). */
   export const SAVE_EVENT = "silsilah:save";
   export type SaveEventDetail = { phase: "start" | "done" | "error" };
   const announce = (phase: SaveEventDetail["phase"]) => {
     if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<SaveEventDetail>(SAVE_EVENT, { detail: { phase } }));
   };
   ```
   `commit()` calls `announce("start")` before the request and `"done"` or `"error"` after it (in `try` / `catch`, rethrowing). `SaveStatus`
   renders `<span className="wk-save" role="status" data-state=…>`: idle → empty; a save still running after `SPINNER_DELAY_MS` → spinner 16 +
   "Menyimpan…"; done → `check` 16 + "Tersimpan" (`status.saved`), which stays 4 s and then empties; `error` → empty (the toast or the
   form says what happened); `navigator.onLine === false` → `wifi-off` 16 + "Tidak ada koneksi". On the `online` event after an offline spell: toast
   "Koneksi kembali." and `refresh()`. The icon swaps with `.anim-fade-in`; nothing draws a stroke (§11.11).
9. `Workspace` renders, in this order: the skip link `<a className="wk-skip btn" href="#pohon">` "Lewati ke pohon", the visually hidden
   `<h1>` `workspace.title`, the top bar, the old banners (Task A4 removes them), `<main className="wk-body">`. `.wk-canvas` gets `id="pohon"`
   and `tabIndex={-1}`. Add `SearchField`, `PlanMeter` (38/50, 46/50, 50/50), `ThemeChoice` and `LanguageChoice` to `/qa`.

### A3.4 Acceptance
- `grep -rn "components/TopBar\|LangToggle\|ThemeToggle" frontend/components/workspace frontend/app/trees/\[treeId\]/page.tsx` prints nothing.
- At 1440 x 900 as `demo` the bar shows every item of `docs/redesign/reference/boards/Workspace.jpg` in its order, search 240 wide, with
  `document.querySelector(".wk-top").scrollWidth <= innerWidth`; the same inequality holds at 1280, 1024, 760, 390 and 360.
- At 390 the bar has four controls, each at least 48 x 48, and no `.btn-filled`.
- As `citra` there is no "Tambah orang", "Undang" or "Bagikan", and the chip reads "Hanya melihat"; as `budi` the chip reads "Perlu persetujuan".
- The theme row switches light, dark and device without a reload; the language row changes every label at once.
- With the account popover open at 1440 and the `⋯` sheet open at 390, the axe DevTools extension (or `axe.run()` pasted in the console) reports no
  `aria-required-children`; Tab from the last item of `⋯` reaches "Tema", and the arrow keys there change the choice. No gate row opens either: say so in the PR.

### A3.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=02 npm run qa -- --only qa-gallery
```

## Task A4: Notice row and Kotak masuk (commit 4)

### A4.1 What
One notice row with one message, by priority, in place of four banners; and the Kotak masuk behind "Usulan", which lists everything.

### A4.2 Where
New `lib/notices.ts`, `lib/notices.test.mjs`, `components/workspace/InboxPopover.tsx`. Changed `components/workspace/{Workspace, WorkspaceTopBar}.tsx`,
`lib/proposals.ts`, `lib/types.ts`, `backend/proposals/serializers.py`, `backend/proposals/tests.py`.

### A4.3 How
1. Copy `lib/notices.ts` and `lib/notices.test.mjs` from `docs/redesign/reference/workspace/frontend/lib/`.
2. Backend: the sentences name people, not usernames. In `ChangeRequestSerializer` add `author_name = serializers.SerializerMethodField()` with
   ```python
   def get_author_name(self, obj):
       """What the family calls the author: their first name, else the username."""
       return (obj.author.first_name or obj.author.username) if obj.author else None
   ```
   and `"author_name"` after `"author_username"` in `fields`. Test in `proposals/tests.py`: a user with `first_name="Budi"` gives "Budi", one without
   gives the username. `lib/types.ts` `ChangeRequest`: `author_name: string | null;`.
3. `lib/proposals.ts`: a person who is in the tree is named as everywhere else. In `refName` a numeric `ref` first looks in `people` and returns
   `fullName(person)`, then `cr.names`, then `#id`; in `proposalTitle` use `refName(...)` before `target_name`. The board's title is "Ubah data
   H. Bapak Rahman".
4. In `Workspace`: `const list = notices({ tree, people: people.length, pending, decisions, view, nameOf, titleOf, t })`; `pickNotice(list, (kind) =>
   sessionStorage.getItem("silsilah_notice_" + treeId + "_" + kind))`; render phase 00's `NoticeRow` inside `<div data-testid="notice-row">`, between the
   top bar and the body, with the class `anim-fade-in`: `tone`, children `{head}` followed by `<span className="rest"> · {detail}</span>`, `action`, and
   `onDismiss` = write `String(notice.count)` under that key. At most one row; nothing floats.

   | `kind` | Example | Action |
   |---|---|---|
   | `takeover` | "Admin sudah tidak aktif selama 70 hari. …" | `takeover()` (today's confirm) |
   | `review` | "2 usulan menunggu persetujuan Anda · Kirana, anak Citra, dan tanggal lahir H. Bapak Rahman, diusulkan oleh Budi" | "Tinjau" → `review(pending[0])` |
   | `join` | "1 orang ingin bergabung" | "Tinjau" → `/trees/{id}/anggota` |
   | `decision` | "1 usulan Anda disetujui" | "Lihat" → open the Kotak masuk |
   | `mine` | "2 usulan Anda menunggu admin" | "Lihat" → `review(mine[0])` |
   | `suggestOnly` | "Untuk sementara Anda hanya bisa menyarankan koreksi." | "Kenapa?" → a `Dialog` (440) with `workspace.overLimit` |
   | `claim` | "Yang mana Anda di pohon ini?" | "Pilih" → the search in pick mode with that title, then `select(id, { centre: true })`; the panel's "Ini saya" does the rest |
   | `bigTree` | "Pohon besar: 595 orang. …" | none |

   The backup admin's line "Admin belum membuka pohon ini selama {n} hari. …" (`backup.reviewing`) moves to the top of the Kotak masuk as plain text.
   `review(cr)` = `select(ghost id, else the first real person the proposal touches, { centre: true })`; the panel then shows today's
   `ProposalCard`: for a ghost as today, for a touched person through the pending strip.
5. `InboxPopover` (props `open`, `onClose`, `anchorRef`, `ws`): phase 00 `Popover`, `title={t("inbox.title")}`, width 400 (a sheet below 760), content
   `<ul className="inbox" data-testid="inbox">`, each row an icon 20, title 16/600, a 14 px line and at most one outline 40 button:

   | Order | Icon | Title | Line | Button |
   |---|---|---|---|---|
   | 1 takeover | `info` | the notice's head | | "Minta ambil alih" / "Jadi admin" |
   | 2 reviewer: each pending | `clock` in `--pending` | `proposalTitle(cr, t, people)` | `inbox.by`; with one changed field `inbox.byField` ("Tanggal lahir · diusulkan oleh Budi · 2 jam lalu") | "Tinjau" |
   | 3 join requests (owner; `api.listJoinRequests(treeId)`, read when it opens; three at most, then `inbox.joinMore`) | `user-plus` | `inbox.joinAs`: `person_name`, else the new person's name, else `username`; `role.{role}` | `inbox.joinVia` | "Tinjau" → `/anggota` |
   | 4 decisions | `check` in `--success` / `info` in `--info`, never danger | `inbox.approved` / `inbox.rejected` (`inbox.rejectedPlain` without a reason) | `relative(reviewed_at)` | |
   | 5 own pending | `clock` | `proposalTitle` | `inbox.mine` | "Lihat" |

   Times come from `relative()` in `lib/format.ts`. Last, always: the text link "Lihat semua usulan" to `/trees/{id}/usulan`. With no rows: `inbox.empty`
   and `inbox.emptyBody`. A row's button closes the popover first, then acts. Opening it writes the current time to
   `silsilah_inbox_seen_{treeId}`, but the decisions on screen stay until it closes. "Akan datang" is not mixed in.
6. Delete the `cr-banner` markup from the workspace. The badge is `inboxCount(tree, pending, decisions)`.

### A4.4 Acceptance
- `cd frontend && node --experimental-strip-types --test lib/notices.test.mjs` ends with `pass 5`.
- `grep -rn "cr-banner" frontend/components/workspace` prints nothing.
- `demo`, 1440: the row reads exactly the `review` sentence above, "Usulan" shows 2, and the popover lists the two proposals, then "Gita ingin
  bergabung sebagai Kontributor", then "Lihat semua usulan" (`docs/redesign/reference/boards/Usulan.jpg`, frame 1).
- Closing the row hides that message for the session and the next one by priority takes its place ("1 orang ingin bergabung"); closing that too
  leaves no row. A reload keeps both closed; a third proposal brings the first one back with the new count.
- `budi`: "2 usulan Anda menunggu admin"; approve one as `demo` and within 60 s `budi` sees "1 usulan Anda disetujui · …" without a reload.
- `cd backend && python manage.py test proposals` passes.

### A4.5 Verify
```sh
cd frontend && npm test && npm run typecheck
cd ../backend && .venv/bin/python manage.py test proposals
```

## Task A5: People search and the keyboard map (commit 5)

### A5.1 What
The search finds people, not commands: by name, nickname and other names, with a line that tells two people of one name apart. The keys of
spec-editor §8.1 that move around the tree, and their help.

### A5.2 Where
`components/tree-view/CommandPalette.tsx` (rewrite), `components/share/ShareView.tsx` (its one call), new `components/workspace/KeyboardHelp.tsx`,
`components/workspace/Workspace.tsx`.

### A5.3 How
1. `CommandPalette` props: `open`, `onClose()`, `people: Person[]`, `relationships: Relationship[]`, `onPickPerson(id)`, `title?: string` (default
   `search.label`; pick mode passes its question), `placeholder?`, `meId?: number | null`, `recent?: number[]`, `emptyText?: (q: string) => string` (default
   `t("search.none", { q })`; the share page passes its own sentence in phase 05). `PaletteAction` and `actions` are deleted; in
   `ShareView.tsx` drop `actions={[]}` and pass `relationships`.
2. A native `<dialog className="find-dialog">` opened with `showModal()` and registered with `pushLayer` (Escape and system Back close it alone). Inside: a
   head with `<h2>` `title` and `IconButton kind="close"`; the input (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`,
   `autoComplete="off"`, focused on open); the list (`role="listbox"`, rows `.find-row` `role="option"`). Up and Down wrap, Enter picks, a click on the backdrop
   closes, focus returns to the opener. While any other `dialog[open]` exists the search does not open.
3. Empty query: group "Anda" (`meId`, second line "Lihat diri Anda") and group "Terakhir dibuka" (`recent`, newest first, without `meId`). In pick mode both
   groups hold the same people. Nothing to show: no groups.
4. Match, at most 8 people: fold case and diacritics (`normalize("NFD").replace(/\p{M}/gu, "")`), compare with the parts of `fullName(p)`, `nickname` and
   `other_names`: name starts with the query 0, a word starts with it 1, contains it 2; then by name. Phase 04 replaces this with
   `lib/person-search.ts` ("achmad" finds "Ahmad").
5. Row: `GenderGlyph` 24; first line the name with the matched letters in `<b>`, and `“{nickname}”` after it; second line `lifespan(p)` and "anak Ahmad
   Rahman & Nadia" (`search.childOf`, `search.childOf1`), or "pasangan {a}" without parents, joined by " · ". No result: `emptyText(q)`.
6. A pick closes the dialog and runs `select(id, { centre: true })`; on a phone the sheet goes to `peek`.
7. Keys, one `keydown` listener on `document` in `Workspace` (early returns: "Rules that bite"):

   | Key | Action |
   |---|---|
   | Ctrl/⌘ + K, `/` | open the search |
   | Home | `my_person`: select and centre; without one, nothing |
   | End | select and centre the view's root |
   | C | centre the selected person |
   | 1, 2, 3, 4 | "Garis keturunan", "Semua", "Leluhur", "Keturunan" |
   | F | `camera.toggleFold(selected)` |
   | I | open the Kotak masuk |
   | ? | open the help |
   | Escape | `topLayer()` when there is one; else clear the selection |

   Letters, digits, Home and End work only while the focus is inside `#pohon`, the panel or on `body`; with Ctrl, ⌘ or Alt held they do nothing.
8. `KeyboardHelp`: `Dialog` 560, title `keys.title`, a `<dl className="keys">` with the rows above plus the canvas keys phase 02 handles ("↑ ↓"
   `keys.parentChild`, "← →" `keys.sameGen`, "Enter" `keys.select`, "Shift Enter" `keys.profile`, "+ −" `keys.zoomInOut`, "0" `keys.fitAll`, arrows on the
   canvas `keys.pan`), and `keys.foot` with `{mod}` = "⌘" or "Ctrl". On desktop the `⋯` menu's last item before the owner's group is "Pintasan
   keyboard".

### A5.4 Acceptance
- `grep -rn "PaletteAction\|palette\.actions" frontend/app frontend/components` prints nothing.
- `demo`: typing "cit" shows one row "Citra", "lahir 1994 · anak Ahmad Rahman & Nadia"; Enter closes, selects and centres her with one move.
- "Mbah Uti" finds Hj. Ibu Siti; "xyz" shows the `search.none` sentence with “xyz”.
- With an add form open, Ctrl + K does nothing; with the search open over the workspace, Escape closes only the search.
- On `/share/contoh-rahman` the search still opens and picks.

### A5.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task A6: Usulan and Anggota pages, and the upgrade sheet (commit 6)

### A6.1 What
Two routes for what used to be modals, so "Lihat semua usulan", "Undang" and "Anggota" lead somewhere a person can return to; and the upgrade
sheet in the new dialog, with a way forward for people who cannot pay for the tree.

### A6.2 Where
New `app/trees/[treeId]/usulan/page.tsx`, `app/trees/[treeId]/anggota/page.tsx`. Changed `components/workspace/{Workspace, WorkspaceDialogs}.tsx`,
`components/billing/UpgradeSheet.tsx`, `lib/i18n.tsx`, `lib/i18n-collab.ts`.

### A6.3 How
1. Both pages are client components like `app/trees/[treeId]/billing/page.tsx`: `TopBar` with a link "Kembali ke pohon" to `/trees/{id}`, then
   `<main className="page-content">` with `PageHeader` (`overline` = the tree's name, `title`, `subtitle`) and today's panel:
   - `usulan`: title `proposals.title`, subtitle `proposals.sub`; `ProposalsPanel` with `treeId`, `people` (from `api.getGraph`), `canReview`, `treeName`,
     `personId` from `?p=`, `initialTab="pending"`, `onChanged` = read again.
   - `anggota`: title `tree.members`, subtitle `tree.membersSub`. Owner: `MembersPanel` as today; `?tab=undangan` scrolls the invite section
     (`InviteCodes`) into view. Everyone else: `EmptyState` with `members.ownerOnlyTitle`, `members.ownerOnlyBody` and an outline "Kembali ke pohon" (the
     invitation endpoints answer only the owner).
   A 403 or 404 shows `ErrorState level="page"` with `back` to `/trees`. `/trees/:path*` already sends `noindex`.
2. Delete the `members` and `proposals` dialogs; `openProposals(personId)` becomes `router.push("/trees/{id}/usulan?p={personId}")`.
3. `UpgradeSheet` on `Dialog` (560): title as today (`upgrade.title.*`), the reason `limit.{limit}` at 16/24 with `lock` 20 in `--pending`, the line
   `upgrade.safe` in 14 px, and for `people` and `generations` a `PlanMeter`. Footer:
   - Owner: text "Nanti saja" · outline "Patungan keluarga" (`/billing?split=1`) · filled "Lihat paket" (`/billing`).
   - Not the owner (`(await api.treeBilling(treeId)).is_owner`, read when the sheet opens; until it answers the footer shows only "Nanti saja"): the line
     `upgrade.ownerOnly`, text "Nanti saja" · outline `message-circle` "Kabari pemilik lewat WhatsApp" (`https://wa.me/?text=` + encoded `upgrade.waText`
     with the billing address) · outline "Ikut patungan" (`/pay/{token}`) when a patungan has `status === "open"`. No "Lihat paket".
   `openUpgradeSheet` and `PLAN_LIMIT_EVENT` keep their signatures.
4. Correct two old strings in both dictionaries: `limit.people` → "Pohon ini sudah mencapai batas {n} orang pada paket Gratis. Tingkatkan paket untuk terus
   menambah kerabat. Tidak ada data yang dihapus." / "This tree has reached the {n}-person limit of the free plan. Upgrade to keep adding relatives. No data is
   deleted."; `proposals.review` → "Tinjau" / "Review".

### A6.4 Acceptance
- `grep -n '"members"\|"proposals"' frontend/components/workspace/*.tsx` prints nothing.
- `/trees/{Rahman}/usulan` and `/anggota` answer 200 with one `h1` and `X-Robots-Tag: noindex, nofollow, noarchive`; `budi` sees the owner-only state on
  `/anggota`.
- On `/trees/{Rahman}` run in the console `window.dispatchEvent(new CustomEvent("silsilah:plan-limit", { detail: { code: "plan_limit", limit: "people",
  allowed: 50, plan: "", detail: "" } }))`. As `demo`: title "Pohon Anda makin besar" and three buttons, "Lihat paket" the only filled one. As `budi`: the owner-only
  sentence, "Kabari pemilik lewat WhatsApp", "Ikut patungan" (the seed's patungan is open), and no "Lihat paket". Nothing is red.

### A6.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
curl -sI http://127.0.0.1:3200/trees/1/usulan | grep -i x-robots-tag      # with npm run qa:stack running
```

## Task A7: Part A screenshots (commit 7)

### A7.1 What
The gate for what Part A owns, and the shots of the new frame.

### A7.2 Where
`docs/redesign/shots/03/`.

### A7.3 How
```sh
cd frontend
QA_PHASE=02 npm run qa                                    # must end with "Gate passed."
QA_PHASE=03 npm run qa -- --only workspace,workspace-ahmad,workspace-budi,workspace-citra,workspace-inbox
QA_PHASE=03 npm run qa -- --copy-shots --only workspace,workspace-ahmad,workspace-budi,workspace-citra,workspace-inbox
```
The second line may end with `Gate failed.`: the old panel and sheet are still in those pages. Fix every `FAIL` whose element lies inside
`[data-testid="top-bar"]`, `[data-testid="notice-row"]`, `[data-testid="inbox"]` or `.find-dialog`; paste the others into the PR description under "Closed
by Part B".

### A7.4 Acceptance
- `Gate passed.` for `QA_PHASE=02`; ten JPEG files in `docs/redesign/shots/03/` besides `before/`, under 2 MB.

### A7.5 Verify
```sh
ls docs/redesign/shots/03 && du -sh docs/redesign/shots/03
```

## Done when (Part A)

- [ ] `app/trees/[treeId]/page.tsx` only renders `Workspace`; people and links come from `/graph/`, and an unchanged refresh repaints nothing.
- [ ] The top bar matches the Workspace board at 1440 and the Workspace-phone board at 390, and never overflows from 360 up.
- [ ] One notice row, by priority, dismissible; "Usulan" opens the Kotak masuk with every item; all four banners are gone.
- [ ] Search finds people only, on the workspace and the share page; the keys of Task A5 work and "?" lists them.
- [ ] `/usulan` and `/anggota` exist; their modals are gone; the upgrade sheet speaks to owners and to everyone else.
- [ ] `npm test`, `npm run typecheck`, `npm run build`, backend tests and `QA_PHASE=02 npm run qa` pass.

## Commits (Part A)

Run the gate before each commit (`QA_PHASE=02 npm run qa -- --only qa-gallery,qa-tree-full` while working, the full gate before the last). End each
message with the attribution lines your session requires.

1. `test(qa): workspace routes and the before-shots`
2. `feat(workspace): one Workspace component reads the whole tree from /graph/`
3. `feat(workspace): top bar with search, save status, plan meter and account menu`
4. `feat(workspace): one notice row and the Kotak masuk`
5. `feat(workspace): people search and the keyboard map`
6. `feat(workspace): Usulan and Anggota pages, and the upgrade sheet`
7. `docs(redesign): phase 03 screenshots (Part A)`

---
# Part B: Panel, phone sheet, context bar, canvas controls and states

- **Depends on:** Part A merged.  - **Branch:** `redesign/03-workspace-panel`.  - **Size:** L, 1.5 days, 7 commits.
- **Gate:** `QA_PHASE=03` from the first commit on; the final run must end with `Gate passed.` on all five `workspace*` rows.
- **Read again:** "Rules that bite" above; DECISIONS §9 rows 14, 17, 18, 22, 23, §9.2, §11.3, §11.5, §12.7, §12.10, §12.12, §12.17; BOARDS
  §5.1 (the panel table) and §5.2; the Hand-off notes of `02-tree.md`.
- **Baseline:** as "Before you start" step 4. A `QA_PHASE=03` run on `main` may fail only on the items Part A's PR lists under "Closed by Part B".

## Task B1: Panel family groups from the tree in hand (commit 1)

### B1.1 What
One pure module turns the graph into the panel's words: the relation line, the facts, and the four family groups in order.

### B1.2 Where
New `lib/panel-family.ts`, `lib/panel-family.test.mjs`. Changed `lib/share-family.ts`, `backend/people/serializers.py`, a new `backend/people/tests/test_claimed_by_name.py`,
`lib/types.ts`.

### B1.3 How
1. Copy both files from `docs/redesign/reference/workspace/frontend/lib/`. The module is built on `lib/share-family.ts` (`shareGraph`, `relativesOf`,
   `kinStruct`) and `lib/format.ts` (`lifeLine`, `lifespan`). Its rules, so you can review them:
   - Relation to the centred person: blood words and spouse words only. In-laws answer `null`, and the line is left out, never guessed.
   - "Anak ke-1 dari 2" only when the person has a recorded `birth_order`. "dari" counts every child of the parent who has the most
     children (spec-kinship §3.2, B8; `birthScope` of step 2), because that is what the numbers count. The QA seed numbers Ahmad and Dewi 1
     and 2, and Ahmad's children Budi, Citra, Eka and Fajar 1 to 4, so those four read "Anak ke-1 dari 4" to "Anak ke-4 dari 4".
   - Spouses in `marriage_rank` order; "ke-{n}" only with two or more visible marriages. Children grouped "dengan {name}" only when there is more than
     one other parent, or (editors) when the two are not recorded as married: "dengan Rina · tidak tercatat menikah".
   - "seayah" and "seibu" need two recorded parents on both sides. Siblings of the same parents come first. Never "tiri".
   - Adoption marks and "Ayah belum diisi" only with `editor: true`.
2. `lib/share-family.ts`: add this above `birthPosition`, so that Eka, who has one full brother and number 3, is "ke-3 dari 4" and not
   "ke-3 dari 3":
   ```ts
   /** Among how many children "anak ke-n" counts: all children of the parent who has the most (spec-kinship §3.2, B8). */
   export function birthScope(g: ShareGraph, id: number): number {
     const counts = (g.parents.get(id) ?? []).map((p) => [...g.parents.values()].filter((list) => list.includes(p)).length);
     return Math.max(1, ...counts);
   }
   ```
   In `birthPosition` (the share page's) `const of = birthScope(g, id);` replaces the count of full siblings, and the comment "Only infer the
   position …" becomes `// Only infer the position when every child counted is a full sibling with an order or a date.`, followed by the new line
   `if (of !== r.siblingsFull.length + 1) return null;`. In the copied `lib/panel-family.ts` import `birthScope` from `./share-family.ts` and, unless
   the file already reads so, write `const ofN = Math.max(birthScope(g, me), person.birth_order ?? 0);`. Its 7 tests pass unchanged.
3. If `node --test` reports a string that differs, the difference is in `lib/format.ts` (phase 00) or a missing key: compare with DECISIONS §4.7 and fix the
   cause; never change an expected string.
4. Backend: `PersonSerializer` gets `claimed_by_name = serializers.SerializerMethodField()`: the claimant's `first_name`, else `username`, `None` without a
   claim; listed after `claimed_by_username`, and popped with it when `role is None`. Test: `/graph/` gives Pemilik, Kontributor and Pembaca "Dewi" for
   Dewi Rahman; `/api/share/{token}/` has no such key. `lib/types.ts` `Person`: `claimed_by_name?: string | null;`.

### B1.4 Acceptance
- `cd frontend && node --experimental-strip-types --test lib/panel-family.test.mjs lib/notices.test.mjs` ends with `pass 12`.
- `cd backend && python manage.py test people` passes; `makemigrations --check --dry-run` is clean.

### B1.5 Verify
```sh
cd frontend && npm test && npm run typecheck
cd ../backend && .venv/bin/python manage.py test people && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
```

## Task B2: Person panel and tablet drawer (commit 2)

### B2.1 What
The 400 px panel of §9.2: who this is, what you can do, and the family in four groups. Docked from 1024, a drawer on tablets.

### B2.2 Where
New `components/workspace/{PersonPanel, PersonView}.tsx`. Changed `components/workspace/{Workspace, WorkspaceDialogs, WorkspaceTopBar}.tsx`.

### B2.3 How
1. `PersonView` (props `ws`, `detent?: "peek" | "half" | "full"`) is the content for panel and sheet. `const f = panelFamily({ person: selected, centredId,
   people: [...people, ...ghosts.people], relationships: [...relationships, ...ghosts.relationships], coparents, editor: canEdit, canReview, nameOf: fullName,
   t, locale })` in a `useMemo`. Markup: `<div className="pv wk-swap" key={selected.id}>` (the key replays the 120 ms fade), in this order:

   | Part | Content |
   |---|---|
   | `.pv-rel` | `f.centred`: `locate-fixed` 16 + "Pusat tampilan"; else `f.relation`; else nothing |
   | `.pv-who` | `Avatar` 64 (`photoUrl={mediaUrl(person.photo)}`) + `<h2 className="pv-name">` `fullName(person)`, never shortened |
   | `.pv-nick` | “{nickname}” when there is one |
   | `.pv-facts` | `f.facts` |
   | `.pv-line` | in this order, each with its icon 16: redacted living person: `lock` + `privacy.lockNote`; claimed: `user-check` + "Akun {claimed_by_name} terhubung"; `f.adopted` |
   | `.pv-actions` | item 2 |
   | `.pv-strip` | when pending proposals touch this person: `clock` 20, "1 usulan untuk {name}" / "{n} usulan untuk {name}", outline 40 "Tinjau" (reviewer) or "Lihat" (author) → `/trees/{id}/usulan?p={person}` |
   | suggestions | editors only: today's box, restyled as a `Card` with the heading `panel.suggested`: `likelyDuplicates` → `MergeForm`, `coParentSuggestions` → `linkParent` |
   | `.pv-groups` | item 3 |
   | photos | `api.listMedia(treeId, id)`, the first 6, heading "Foto" and the text link "Lihat semua" → the person page; nothing while loading or empty |
   | `ClaimStrip` | as today ("Ini saya"), only for a living, unclaimed person when the viewer has no claim |

   A ghost (`id < 0`): the heading `proposals.ghostTitle` and today's `ProposalCard` in place of everything above. Phase 04 replaces it with `ReviewView`.
2. Actions (one row; 40 px with a fine pointer, 48 on touch):

   | Who | Buttons | `⋯` ("Pilihan untuk {name}") |
   |---|---|---|
   | `my_write_mode != null` | outline `pencil` "Ubah" (dialog `editPerson`), text "Buka profil" | "Tandai telah wafat" / "Tandai masih hidup"; "Ganti orang tua"; "Urutan lahir" (two or more children); "Gabungkan duplikat…"; "Ubah hubungan"; owner: "Jadikan garis keturunan utama" / "Lepaskan sebagai garis utama"; "Ciutkan anak" / "Tampilkan"; separator; "Arsipkan orang" (danger); owner: "Hapus permanen" (danger) |
   | the viewer's own person, `null` | outline `pencil` "Ubah data saya" → `/trees/{id}/person/{pid}?edit=1`, text "Buka profil" | "Ciutkan anak" / "Tampilkan" |
   | others, `null` | **filled** "Sarankan koreksi" → the same address (the person page opens its suggestion form; G34), text "Buka profil" | "Ciutkan anak" / "Tampilkan" |

   A trusted Kontributor sees "Arsipkan orang" with the hint "Perlu persetujuan admin" (`panel.needsAdmin`; the server decides). The fold item
   shows only with drawn children and not in Leluhur; it calls `camera.toggleFold(id)`, its label follows `camera.isFolded(id)`.
   "Ubah hubungan" (`person.editConnections`) opens a `Dialog` 560: every parent, spouse and child link as a `PersonRow` with trailing buttons, "Ubah
   pernikahan" (spouses → `MarriageForm`) and outline danger "Putuskan hubungan ini" (`disconnectRel`, undo toast as today). It keeps today's "Ubah" mode
   of the family list reachable until phase 04's marriage and link views.
3. Groups: `<section className="pv-group">` with `<h3>` `panel.group.{kind}`; a section label as `.pv-sub`; rows as phase 00 `PersonRow` with
   `meta`, `onSelect={(id) => select(id, { centre: true })}`; a pending row has `clock` 16 as `trailing` and selects the ghost. Then:
   - `missing` lines as `.pv-empty`; the first carries the text button "Tambah" → `openComposer(id, "parent")`, `aria-label` `panel.addFor`.
   - An empty spouse, child or sibling group: with `my_write_mode != null` `.pv-empty` "Belum ada" + "Tambah" → `openComposer(id, kind)`; siblings only when
     the person has a parent. Otherwise the group is not drawn. No group at all: `panel.noFamily`.
   - Child group, when `camera.isFolded(id)`: `.pv-more` "1 anak disembunyikan di pohon" + text button "Tampilkan" (`toggleFold`). Read the fold state again on
     `onLayout`.
   - After the groups, for a person who married into the line (`view` `lineage` or `descendants`): `n = foldedFamilies(g, visible).counts.get(id)`, with
     `visible` = `line` or `descendantSet(g, start)`; when `n > 0`: "Keluarga Nadia: 6 orang tidak ditampilkan" + "Lihat keluarga Nadia" →
     `setLineRoot(rootFor(g, parent))` and select the person, centred.
4. `PersonPanel`: `<aside className="wk-panel" data-testid="person-panel" aria-label={t("panel.label", { name })}>`, exports `type PanelView` exactly as CONTRACTS
   §5.2. Only `"person"` and, for ghosts, `"review"` exist now; `Workspace` holds `panelView` and the top bar reads it for G2.
   - From 1024: docked, always there, no close button. Nobody selected: `.pv-pick` with `<h2>` "Pilih seseorang", "Ketuk kartu di pohon untuk melihat
     keluarganya." and a `SearchField` that opens the search.
   - 760-1023: an overlay over the right of the canvas, only with a selection; classes `is-drawer`, and `is-leaving` for `DUR.exit` ms before it is removed
     (immediately under reduced motion); a sticky head row with `IconButton kind="close"` ("Tutup") that clears the selection; `pushLayer` while open. No
     scrim: the canvas stays in use.
   - It scrolls to the top when the person changes. Focus does not move on a plain selection.

### B2.4 Acceptance
- `demo`, `?p={Ahmad Rahman}`, 1440 x 900: the panel's text equals `docs/redesign/reference/boards/Workspace.jpg` line by line, and the panel is
  400 x (viewport height - 112).
- `demo`: H. Bapak Rahman shows "Pusat tampilan" and "1 usulan untuk H. Bapak Rahman"; Citra lists Kirana with "Usulan · menunggu persetujuan Anda"; Dewi
  shows "Belum ada" + "Tambah" under Pasangan and Anak, and "Akun Dewi terhubung".
- `citra`, Ahmad Rahman: no "cerai", "angkat" or "belum diisi" anywhere in the panel, "dengan Nadia" before "dengan Rina", no "Tambah", one filled button
  "Sarankan koreksi".
- `grep -rn "PersonDetailPanel\|getRelatives" frontend/components/workspace` prints nothing.
- 900 x 1024: selecting opens the drawer over the canvas; Escape closes it and focus stays in the canvas.

### B2.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=03 npm run qa -- --only workspace,workspace-ahmad,workspace-citra
```

## Task B3: Phone person sheet and the add footer (commit 3)

### B3.1 What
The same person view in a bottom sheet with three stops, and the add buttons at its foot.

### B3.2 Where
New `components/workspace/{PersonSheet, SheetAddFooter, AddButton}.tsx`. Changed `components/workspace/Workspace.tsx`, `app/qa/Gallery.tsx`.

### B3.3 How
1. `AddButton.tsx` exports `ADD_KINDS` (in this order: `parent` `ArrowUp` "Orang tua"; `spouse` `Heart` "Pasangan"; `child` `ArrowDown` "Anak"; `sibling`
   `ArrowLeftRight` "Saudara"; words `add.{kind}`) and the default `AddButton` (`kind`, `personName`, `onAdd`, `reason?`, `locked?`), used by the footer and the
   context bar:
   ```tsx
   const id = useId();
   const line = reason ?? locked;
   return (
     <button
       type="button"
       className={`btn add-btn${line ? " has-reason" : ""}`}
       aria-label={t("panel.addFor", { kind: word.toLowerCase(), name: personName })}
       aria-disabled={reason ? true : undefined}
       aria-describedby={line ? id : undefined}
       onClick={reason ? undefined : () => onAdd(kind)}
     >
       {locked ? <Lock size={20} aria-hidden /> : <Icon size={20} aria-hidden />}
       <span className="words">
         {word}
         {line && <span className="reason" id={id} aria-hidden="true">{line}</span>}
       </span>
     </button>
   );
   ```
   `reason` = the action is impossible: `parent` with two parent links, pending ones included → "Ayah dan ibu sudah ada". `locked` = the plan's limit
   (`addBlockedBy(id, kind)`) → "Batas paket {plan}"; the button works and opens the upgrade sheet.
2. `SheetAddFooter` (CONTRACTS row 23, plus `onExpand(): void`, `aside?: ReactNode`, `locked?`), `data-testid="sheet-add-footer"`:
   - `peek`: `<div className="ps-peek">` with one outline 48 `plus` "Tambah keluarga" → `onExpand`, and `aside` (outline `pencil` "Ubah"). Without write
     rights: only the action of Task B2 item 2 ("Sarankan koreksi" or "Ubah data saya"), full width.
   - `half`, `full`: `<div className="add-foot">` with "Tambah keluarga untuk {name}" and the 2 x 2 grid in the `ADD_KINDS` order. No preview line (§12.12).
     Without write rights: no footer.
3. `PersonSheet`: phase 00 `BottomSheet` with `detent`, `onDetentChange`, `label={t("panel.label", { name })}`, `modal={false}`, the footer of item 2 from `half` up,
   and as children `<div className="ps" data-detent={detent}><PersonView … detent={detent} /></div>` followed at `peek` by the footer's peek row. `data-testid="person-sheet"` goes in through
   `BottomSheet`'s `testId` prop; its `<aside>` carries `data-detent` already, so add no wrapper for either. In the copied `workspace.css` `.ps` must have `padding: 0`
   (change it if the file still says `0 var(--s-5) var(--s-5)`): `.detent-body` already gives 20 px at the sides and 16 below. At `peek` `PersonView` renders only the head: relation, name on one line, `f.factsShort` on one line, no
   avatar, so everything fits 200 px. Below 760 the sheet exists only with a selection; a ghost opens at `half` with the `ProposalCard` and no footer.
4. Stops: a card tap keeps the current stop; the first selection and a pick from the search open at `peek`; `onExpand` goes to `half` and focuses the footer's
   first button that is not `aria-disabled`. While the stop is not `peek`, `pushLayer(() => setDetent(detent === "full" ? "half" : "peek"))`: Escape and the
   phone's Back step down once, and at `peek` Back leaves the page.
5. `.wk` gets `data-sheet="true"` while the sheet exists.

### B3.4 Acceptance
- `demo`, `?p={Ahmad Rahman}`, 390 x 844: the sheet is 200 px tall at rest and reads "Anak H. Bapak Rahman", "Ahmad Rahman", "Lahir 2 November 1965 · 61 tahun ·
  Anak ke-1 dari 2", "Tambah keluarga", "Ubah", as on `docs/redesign/reference/boards/Workspace-phone.jpg`; no `.btn-filled` on the screen.
- Half is 422 px and full 776 px (± 1). "Orang tua" has `aria-disabled="true"`, can be focused and shows "Ayah dan ibu sudah ada"; tapping it does nothing.
- From full, Back three times: half, peek, the page before. The same after a selection in between: at half tap another card, drag to full,
  then Back three times gives half, peek, the page before, with no press that does nothing.
- In DevTools' Performance panel a drag changes only `transform` (no layout of the canvas).

### B3.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=03 npm run qa -- --only workspace-ahmad,qa-gallery
```

## Task B4: Context bar, canvas controls and the safe viewport (commit 4)

### B4.1 What
The one add entry on the desktop canvas, the final places of every control on the canvas (§12.10), and a tree that never opens underneath them.

### B4.2 Where
New `components/workspace/{ContextBar, CanvasControls}.tsx`. Changed `components/workspace/Workspace.tsx`, `app/tokens.css`, `app/ui.css`, `app/qa/Gallery.tsx`.

### B4.3 How
1. `ContextBar` (CONTRACTS row 22, plus `locked?`): `<div role="toolbar" data-testid="context-bar" aria-label={t("add.familyFor", { name })} className={"ctx-bar anim-pop-in" +
   (showLabel ? "" : " is-compact")}>`, the label "Tambah untuk {name}:" when `showLabel`, then the four `AddButton`s. It sits in `<div className="wk-float wk-ctx">`:
   centred on the canvas between rail and panel, 80 px above the canvas's bottom edge. Drawn from 1024, with `my_write_mode != null`, a selected real person and
   the panel on `person`. It enters once; another selection only changes the name (do not key it by person). `showLabel = useMediaQuery(MQ.wide)`; without the label
   it is 526 px wide and fits the 560 px canvas at 1024.
2. `CanvasControls` replaces phase 02's interim places:

   | Place | From 1024 | 760-1023 | Below 760 |
   |---|---|---|---|
   | `.wk-top-left` | `ViewSwitch` segmented, pill beside it | same | "Tampilan: …" button |
   | `.wk-bottom-left` | `Legend presentation="popover"` | same | `presentation="sheet"`, one row above the zoom bar |
   | `.wk-bottom-right` | `ZoomBar` with "Ke Anda" to its left | same, left of an open drawer | 12 px above the sheet's peek; "Ke Anda" icon-only; 16 px from the edge without a sheet |

   `Legend`: `audience={canEdit ? "member" : "redacted"}`, `leluhur={view === "ancestors"}`. `ZoomBar`: `showReadout = bp === "tablet" || (bp === "desktop" && wide)`; `toMe` only with
   `tree.my_person`: `select(my_person, { centre: true })`. Below 760 the bottom groups get `is-covered` while the sheet is at `half` or `full`. Wrap `Legend` in
   `<span className="wk-legend">`. With `status !== "ready"` or an empty tree none of them is drawn.
3. `insets` for `TreeView`, CSS px, the rail not included. They depend on layout and role, never on whether somebody is selected, so a first selection does not
   move the tree:

   | | top | right | bottom | left |
   |---|---|---|---|---|
   | desktop | 80 | 16 | 160 with write rights, else 80 | 16 |
   | tablet | 80 | 416 with the drawer open, else 16 | 80 | 16 |
   | phone | 72 | 12 | 212 (peek + 12); 434 at `half` and `full` | 12 |

   Memoise the object; a new object every render would re-lay out the camera.
4. Toasts must not cover the context bar, the panel or the sheet (§9 row 12; BOARDS §5.1). Add to the runtime group of `app/tokens.css`:
   `--toast-bottom: 0px; --toast-right: 0px;`. `Workspace` sets them on `document.documentElement` and removes them on unmount: from 1024 `--toast-right: var(--w-panel)` and
   `--toast-bottom: 156px` with a context bar (its top edge at 144 plus 12), else `76px` (the zoom bar's top edge at 64 plus 12); tablets `--toast-right: 400px` with the
   drawer, `--toast-bottom: 76px`; phones neither (`--sheet-top` is enough). In `app/ui.css` replace the `inset-inline` and `bottom` of phase 00's `.toast-host`:
   ```css
   .toast-host {
     left: var(--s-4); right: calc(var(--s-4) + var(--toast-right));
     bottom: max(calc(var(--s-4) + env(safe-area-inset-bottom, 0px)), calc(max(var(--sheet-top), var(--toast-bottom)) + var(--s-3)));
   }
   ```
   (its other declarations stay) and add `right: var(--s-4);` to `.dialog .toast-host`: a toast inside a dialog ignores the panel. The last 12 px come from this rule, so
   a toast ends 24 px above the context bar or the zoom bar, centred between its edges. With both properties at `0px` it is exactly where phase 00 put it.
5. Add `ContextBar` (with and without label, with a reason, locked) and `SheetAddFooter` (all three stops) to `/qa`.

### B4.4 Acceptance
- `demo`, Ahmad, 1440 x 900: context bar bottom edge at `canvas bottom - 80`, zoom bar and "Keterangan" at `- 16`, the bar's centre within 1 px of the middle between
  rail and panel (`getBoundingClientRect`).
- 1024 x 768: no label, no "100%", and the bar lies inside the canvas with at least 16 px on each side. 900 x 1024: "100%" shows, no context bar.
- 390 x 844: "Keterangan" ends 12 px above the zoom bar; "Ke Anda" and the zoom bar are whole.
- A toast with the context bar open ends 24 px above it and never overlaps `[data-testid="person-panel"]`.
- "Ke Anda" selects and centres Dewi with one camera move; tapping a card that is fully visible moves nothing.
- `grep -rn "SHEET_PEEK\|PANEL_GAP\|interim" frontend/components/workspace` prints nothing.

### B4.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=03 npm run qa -- --only workspace,workspace-ahmad,workspace-budi,qa-gallery
```

## Task B5: Loading, error, offline and read-only states (commit 5)

### B5.1 What
The workspace in the moments when there is no tree to draw.

### B5.2 Where
New `components/workspace/WorkspaceStates.tsx` (named exports `WorkspaceSkeleton`, `PanelSkeleton`, `WorkspaceError`, `EmptyTree`). Changed `components/workspace/Workspace.tsx`.

### B5.3 How
1. Loading (`status === "loading"`): the top bar at once, with a 160 x 20 `Skeleton` where the tree's name will be and no other item but the wordmark and the account; the canvas has `aria-busy="true"`, a visually hidden `role="status"` "Memuat pohon…" and `WorkspaceSkeleton`: boxes of `var(--node-w)` x
   `var(--node-h)` in `.wk-skel`, centred on `left: 50%`: two side by side 40 px apart at `top: 96px`; three, 34 px apart, 80 px below them; two, 34 px apart, 80 px below the middle one;
   and 2 px lines between the rows in `var(--border)`. `PanelSkeleton`: a 64 circle, bars 160 x 24 and 240 x 14, then four bars 100 % x 40. Only the `skel` pulse moves; nothing
   under reduced motion. When the data arrives the tree takes over with `.anim-fade-in`. Never show the empty state while loading.
2. `error`: in the canvas `.wk-state`: `circle-alert` 24 in `--danger`, `<h2>` "Pohon belum bisa dimuat.", "Periksa koneksi Anda, lalu coba lagi.", **filled** "Coba lagi" →
   `refresh()`. The panel is not drawn, and "Tambah orang" is hidden until `ready`. `denied`: "Pohon ini tidak bisa dibuka.", "Pohon ini tidak ditemukan, atau Anda belum menjadi
   anggotanya.", outline "Kembali ke Pohon saya" → `/trees`; the top bar then shows only the wordmark and the account.
3. Empty tree (`ready`, no people): without write rights `EmptyState` with the fragment, "Pohon ini masih kosong", "Pemilik pohon sedang menyiapkannya.", no button. With write rights
   today's onboarding (`tree.onboardTitle` … `guided.start`, `tree.startSelf`, the three steps) moves here unchanged; phase 04 rewrites it. No panel, sheet, notice `claim` or canvas
   controls in an empty tree, and "Tambah orang" is hidden, so the onboarding's button is the only filled one.
4. Offline: Task A3's save status shows "Tidak ada koneksi"; the tree, the panel and the search keep working from memory, and the polling pauses until `online`.
5. After an action fails because of the network the toast is `humanizeError`'s text with the tone `error`; it stays until closed (§9 row 12).

### B5.4 Acceptance
- With `/graph/` blocked in DevTools the error state shows, "Coba lagi" loads the tree once unblocked, and the page has one `h1` in every state.
- `gita` opening `/trees/{Rahman}` sees "Pohon ini tidak bisa dibuka." and one button.
- DevTools offline: "Tidak ada koneksi" in the top bar within a second; back online: the toast "Koneksi kembali.".
- "Uji 9" opens as `demo` in Garis keturunan, and the search finds any of its people.

### B5.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=03 npm run qa -- --only workspace
```

## Task B6: Remove what the workspace no longer uses (commit 6)

### B6.1 What
Delete the old panel wiring, styles and strings that nothing reaches any more.

### B6.2 Where
`app/globals.css`, `lib/i18n.tsx`, `lib/i18n-collab.ts`, `components/workspace/*`.

### B6.3 How
1. In `app/globals.css` delete each rule whose classes have no user left in `frontend/app` or `frontend/components`. Candidates: `.workspace`, `.ws-actions`, `.ws-crumb(s)`,
   `.ws-error`, `.ws-foot`, `.ws-proposals*`, `.ws-search`, `.ws-sep`, `.ws-title`, `.ws-panel-*`, `.ws-panel-reopen`, `.tree-float`, `.cr-banner`, `.fab`, `.split-btn*`, `.plan-chip*`, `.panel-empty`,
   `.panel-pending*`, `.panel-proposal`, `.palette*`, `.occasion-*`, `.upgrade-*`, `.ws-body`, `.ws-canvas`, `.ws-switch`, `.ws-count` (the new chrome uses `wk-` classes, so no old rule ever touches it). For each class: `grep -rnE "(\"|'|\`| )<class>(\"|'|\`| )" frontend/app frontend/components --include=*.tsx`; keep the rule when anything but
   the new workspace uses it. **Keep** `.ws-panel`, `.ws-panel.sheet`, `.sheet-handle`, `.sheet-body` (the share page until phase 05), `.pd*`, `.person-chip*`, `.rel-*` if `PersonDetailPanel.tsx` is
   still imported by the person page, `.onboarding*`, `.guided-float`, `.member-*`, `.form-actions`, `.empty-icon`.
2. Delete the dictionary keys that `grep -rn "\"<key>\"" frontend/app frontend/components frontend/lib` finds only in the dictionaries, among `palette.*`, `tree.hidePanel`, `tree.showPanel`,
   `tree.selectEmpty`, `tree.addMore`, `proposals.banner*`, `joinreq.banner*`, `joinreq.review`, `meter.*Short`, `meter.fullHint`, `keys.open`, `keys.zoom`, `keys.search`. Keep
   `proposals.bannerOwner` and `proposals.bannerOwnerOne`: `lib/notices.ts` uses them.
3. Keep `PersonDetailPanel.tsx` for its `genderLabel` and `lifeLine` exports (the person page, until phase 07); delete its default component and everything only that component used.

### B6.4 Acceptance
- `grep -rnE "cr-banner|split-btn|\"fab|palette-" frontend/app frontend/components` prints nothing.
- `npm run build` succeeds; the person page, the share page and `/trees` look as before (compare with `QA_PHASE=03 npm run qa` shots of `main`).

### B6.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task B7: Phase screenshots (commit 7)

### B7.1 What
The phase's gate and the final shots.

### B7.2 Where
`docs/redesign/shots/03/` (the five rows, over Part A's files).

### B7.3 How
```sh
cd frontend
QA_PHASE=03 npm run qa            # must end with "Gate passed."
QA_PHASE=03 npm run qa -- --copy-shots --only workspace,workspace-ahmad,workspace-budi,workspace-citra,workspace-inbox
```
Then go through "Compare with the canvas" by eye and write each difference that is not under "What does not change here" into the PR description, or fix it.

### B7.4 Acceptance
- `Gate passed.`; ten JPEG files besides `before/`, `du -sh docs/redesign/shots/03` under 2 MB.

### B7.5 Verify
```sh
ls docs/redesign/shots/03 && du -sh docs/redesign/shots/03
```

## Done when (Part B)

- [ ] The panel of every person of Keluarga Besar Rahman reads as BOARDS §5.1 gives it, except the known differences under "Compare with the canvas".
- [ ] The sheet stops at 200, 50 % and 92 %, moves only by `translateY`, and Back steps down.
- [ ] The context bar is the only add entry on the desktop canvas; "Orang tua" says why it is unavailable.
- [ ] "Keterangan", "Ke Anda" and the zoom bar stand where §12.10 puts them at 1440, 1024, 760 and 390; toasts never cover them.
- [ ] Pembaca and a Kontributor over the limit see no control that would be refused; "Sarankan koreksi" is theirs.
- [ ] Loading, error, no access, empty and offline each say what happens and what to do.
- [ ] No rule or string of the old workspace is left without a user.
- [ ] `QA_PHASE=03 npm run qa` ends with `Gate passed.`; the shots are in `docs/redesign/shots/03/`.

## Commits (Part B)

Run the gate before each commit (`--only` the `workspace*` rows while working, the full gate before the last). End each message with the attribution lines your
session requires.

1. `feat(panel): family groups from the tree in hand`
2. `feat(workspace): person panel and tablet drawer`
3. `feat(workspace): phone person sheet with the add footer`
4. `feat(workspace): context bar and canvas controls`
5. `feat(workspace): loading, error, offline and read-only states`
6. `refactor(workspace): drop the old panel, banners and their styles`
7. `docs(redesign): phase 03 screenshots (Part B)`

---

# Both parts

## Compare with the canvas

Open the render beside the page at the same size. Differences not listed under "What does not change here" are findings.

| Board render (`docs/redesign/reference/boards/`) | Frames (BOARDS) | Compare with | Part |
|---|---|---|---|
| `Workspace.jpg` (1440 x 900) | §5.1 S0: top bar, notice row, panel, context bar, controls | `workspace-ahmad.desktop`; the folded "1 anak" of Budi and Gita is the viewer's own fold (G28): press F on Budi to get it | A, B |
| `Workspace-phone.jpg` (390 x 844) | §5.2 P0 | `workspace-ahmad.phone` | A, B |
| `Usulan.jpg` | frame 1 (Kotak masuk), 6 (`budi`'s workspace), 8 (decisions), 10 (`citra`) | `workspace-inbox`, `workspace-budi`, `workspace-citra` | A, B |
| `Mulai.jpg` | frames 8 (loading), 9 (Pembaca, empty tree), 10 (nobody selected), 11 (search without a result), 12 (empty groups), 13 (offline), 16 (upgrade sheet), 17 (not loaded) | by hand on the QA stack | A (11, 13, 16), B |
| `Keterangan.jpg`, `Zoom.jpg` | the legend and the controls in place | `workspace` at 1440 and 390 | B |
| `Fondasi.jpg` | primitives 11, 14, 22, 23, 24, 27, 32 | `qa-gallery` | A, B |

Known differences from the boards: Nadia's own panel shows "menikah 1990, bercerai 2001" without "ke-1" (she has one visible marriage); in-law first lines and "Anak tiri" are missing until
phase 08; the facts lines of Budi, Citra, Eka and Fajar carry "Anak ke-n dari 4", which BOARDS §5.1 does not draw (the seed numbers them, Task B1).

## Hand-off notes

What later phases may rely on, by name:

- `Workspace` (`components/workspace/Workspace.tsx`), `type WorkspaceState`, `select(id, { centre })`, `openComposer(anchorId, kind?)`, `refresh()`. Phase 04 swaps the body of
  `openComposer`, replaces `WorkspaceDialogs`' modals view by view, and sets `panelView`: any value but `person` hides the context bar and turns "Tambah orang" outline.
- `PanelView` (from `PersonPanel.tsx`); `PersonView` for panel and sheet; `AddButton`, `ADD_KINDS`, `ContextBar`, `SheetAddFooter` with `disabled` and `locked`.
- `lib/panel-family.ts` (`panelFamily`, `relationLine`, `siblingWord`): phase 08 keeps its output type and feeds it from `GET /people/{id}/family/`, adds in-law words and "Anak tiri" when
  `GATES.kinAffinal`, and "kembar" and "asuh" with their gates.
- `lib/notices.ts` (`notices`, `pickNotice`, `inboxCount`); `lib/i18n-workspace.ts` for every workspace string.
- `SAVE_EVENT` in `lib/changes.ts`: phase 04 adds the phase "retrying" for "Belum tersimpan, mencoba lagi" (BE-6).
- `SearchField`, `CommandPalette` (people only; `title` for pick mode): phase 04 replaces the matcher with `lib/person-search.ts` and pick mode with `PersonPicker`; phase 05 uses
  `SearchField` on the share page.
- `PlanMeter`, `UpgradeSheet`, `ThemeChoice`, `LanguageChoice` for phases 05-07. `ThemeToggle`, `LangToggle` and `TopBar` still serve the pages phase 07 rebuilds.
- `/trees/{id}/usulan` (`?p=` filters by person) and `/trees/{id}/anggota` (`?tab=undangan`): phase 07 redesigns both behind the same addresses.
- `?p=`, `?usulan=`, `?panel=bagikan|arsip` on `/trees/{id}`; `silsilah_last_trees`, `silsilah_inbox_seen_{id}`, `silsilah_notice_{id}_{kind}`.
- `ChangeRequest.author_name`, `Person.claimed_by_name`: names to show instead of usernames.
- `--toast-bottom`, `--toast-right` (runtime properties): a surface with controls at the bottom sets them and removes them on unmount.

## Values this phase chose

Where DECISIONS, the specs, BOARDS and CONTRACTS give no value, this file chose these, with the design's logic:

1. Two parts; Part A gates at `QA_PHASE=02` because the old panel is still in the workspace rows.
2. The centred person is the root of the open view, so the path and the first line always agree; Leluhur and Keturunan keep their start person until it is changed.
3. The line pill appears only away from the main line, so the canvas at rest matches the board; its menu returns to "Garis utama".
4. With no `?p=` the viewer's own person is selected, else nobody (today: the first person by id).
5. The plan chip shows from 90 % only; the board's paid tree shows none.
6. The order in which the top bar gives up items; G6 fixes only the first two steps.
7. Pembaca see "Usulan" only when something waits for them, and no "Bagikan": only Pemilik and Kontributor may create links.
8. Decisions made before a member first opens the new workspace do not count as unseen.
9. 120 ms is `calc(var(--dur-exit) * 0.75)`; no new motion token.
10. Compact context bar from 1024 to 1279: 4 px gaps and 8 px button padding, 526 px in all.
11. Insets that do not change with the selection; toasts 24 px above the context bar through two runtime properties.
12. "Anak ke-n" only from a recorded birth order, counted among all children of the parent who has the most (spec-kinship B8); no half-sibling word unless both have two recorded parents; "ke-n" only with two visible marriages.
13. Missing-parent lines for everyone without recorded parents, founders included; one "Tambah" per group.
14. "Ubah hubungan" as a dialog keeps disconnecting and marriage editing reachable until phase 04.
15. "Tambah keluarga" at the sheet's peek raises the sheet to half, where the four buttons are.
16. `bigTree` from 300 people, only in "Semua" (spec-editor §9.6).
17. The sentence for WhatsApp in the upgrade sheet, the owner-only text on `/anggota`, and the English column of `lib/i18n-workspace.ts`.
