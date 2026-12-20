# Phase 04: Editor flows: the relative composer, edit views, proposals and undo

**Goal.** Every way a member changes the tree goes through calm, honest forms that speak about the family, not the
database. One `RelativeComposer` adds parents, a spouse, children or siblings beside the tree (desktop panel view,
phone sheet) with a live preview sentence in its footer; edit, marriage, link and review views replace today's modals;
every applied change gets one toast with "Urungkan" (a real revert, BE-5), every pending one a withdraw; a retried
save never doubles (BE-6); marriages carry date precision (K3) and parent links say "angkat" or "asuh" (K4). The
guided start builds the first family. Source of truth: DECISIONS §9.2, §11.9-§11.11, §11.18, §12.8, §12.12, §12.16 and
§12.17 over spec-editor §4-§7 (DECISIONS §11.1 lists what in spec-editor is void).

The phase is too big for one session, so it ships in six parts. Each part is one session, one branch and one PR
against `main`; a part starts only when the part before it is merged.

| Part | Name | Branch | Tasks | Size | Commits |
|---|---|---|---|---|---|
| A | Data for the editor | `redesign/04-editor` | 1-5 | M, 1 day | 5 |
| B | Building blocks | `redesign/04-editor-blocks` | 6-11 | M, 1 day | 6 |
| C | Composer logic | `redesign/04-composer-logic` | 12-14 | S, 0.5 day | 3 |
| D | The composer in the workspace | `redesign/04-composer` | 15-17 | L, 1.5 days | 3 |
| E | Views, archive, keys | `redesign/04-editor-views` | 18-22 | L, 1.5 days | 5 |
| F | Dialogs, retries, guided start | `redesign/04-onboarding` | 23-27 | L, 1.5 days | 5 |

- **Depends on:** phases 00, 01, 02 and 03 merged (CONTRACTS §1 row 04: the workspace, `openComposer`, the panel
  views, `PlanMeter`, `SearchField`; phase 01's `people/rules.py`, `people/privacy.py`, `Relationship.DATA_FIELDS`,
  `/graph/`; phase 00's primitives, `lib/format.ts`, `lib/errors.ts`, `lib/layers.ts`, `lib/motion.ts`). Parts B-F
  each depend on the part before.
- **Branch:** the table above (CONTRACTS §1, split phases).
- **Finished code to copy:** `docs/redesign/reference/editor/` holds the phase's pure logic with its tests (person
  search, birth order, date parsing, the composer's ops and sentences) and the dictionary file with every string of
  Parts B-F in both languages. Tasks 6-8 and 12-14 copy those files; they are not written again. Where a task below
  names an i18n key without its text, the text is in `reference/editor/i18n-editor.ts`.
- **Files touched (whole phase):**
  - New, backend: `backend/people/migrations/0018_relationship_date_precision.py`, `0019_relationship_nonbio_kind.py`,
    `0020_backfill_nonbio_kind.py`; `backend/proposals/migrations/0006_changerequest_idempotency_key.py`;
    `backend/people/tests/test_link_precision.py`, `backend/people/tests/test_nonbio_kind.py`,
    `backend/proposals/test_self_revert.py`, `backend/proposals/test_idempotency.py`.
  - New, frontend: `lib/person-search.ts`, `lib/birth-order.ts`, `lib/composer.ts`, `lib/i18n-editor.ts`,
    `lib/undo.ts`, `lib/save-retry.ts`, `lib/guided.ts` and their `lib/*.test.mjs`; `components/proposals/op-rows.tsx`; `lib/form-draft.ts`, `lib/quick-names.test.mjs`;
    `components/ui/GenderChoice.tsx`, `DateInput.tsx`, `PersonPicker.tsx`;
    `components/relative-composer/{RelativeComposer, KindSwitch, CoParentField, NamesField, BirthOrderField,
    NameOrPerson, FamilyPreview, ComposerFooter}.tsx`; `components/workspace/ArchivedDialog.tsx`;
    `components/workspace/views/{ViewHeader, EditView, MarriageView, LinkView, ReviewView}.tsx`;
    `docs/redesign/shots/04/**`.
  - Changed, backend: `people/models.py`, `people/rules.py`, `people/privacy.py`, `people/views.py` (`OnThisDayView`),
    `people/structures.py`, `people/tests/factory.py`, `people/management/commands/audit_relationships.py`,
    `proposals/models.py`, `proposals/services.py`, `proposals/views.py`, `trees/permissions.py`, `CLAUDE.md` (the
    "Review rights" bullet only).
  - Changed, frontend: `lib/types.ts`, `lib/changes.ts`, `lib/api.ts`, `lib/proposals.ts`, `lib/format.ts`,
    `lib/format.test.mjs`, `lib/quick-names.ts`, `lib/i18n.tsx`, `lib/i18n-collab.ts`, `app/ui.css`,
    `app/qa/Gallery.tsx`, `components/workspace/{Workspace, PersonPanel, PersonSheet}.tsx`,
    `components/workspace/workspace.css`, `components/person-form/PersonForm.tsx` (rewritten),
    `components/relationship-form/{MarriageForm, ChangeParentsForm, BirthOrderForm, RelationshipForm, MergeForm}.tsx`
    (rewritten), `components/proposals/{ProposalCard, ClaimStrip}.tsx`, `components/onboarding/GuidedStart.tsx`
    (rewritten), `frontend/qa/routes.mjs`, `frontend/qa/fixture.mjs`.
  - Removed: `components/relationship-form/AddRelativeForm.tsx` (Part D), `components/person-form/GenderSwitch.tsx`
    (Part B).
- **Size:** L, about 6.5 working days in six sessions, 27 commits.

**What does not change here:** the tree renderer and its motion (phase 02: arrival, leaving, relayout crossfade, ghost
approval, the camera); the workspace chrome (phase 03: top bar, notice row, Kotak masuk, search, the context bar and
sheet footer look and placement, the person view's rows); the `/usulan` and `/anggota` routes and the person page
(phases 03 and 07; the person page keeps importing `PersonForm`, which gets its new look here); Riwayat (phase 07,
`lib/history.ts`); the "Impor & ekspor" dialog (`DataPanel` stays as phase 03 left it: spec-editor §4.19's preview
needs K19, phase 08); "Saran hubungan", twins, the placeholder person and the asuh cue (phase 08). Expected to look
unfinished at the end of the phase: the "Diasuh" choice, "Kembar dengan atas" and the placeholder-parent choice "Belum
diketahui" for siblings are hidden until phase 08 sets `GATES.asuh`, `GATES.kembar` and `GATES.placeholderPerson`; the
person page frames the new `PersonForm` in its old layout until phase 07; "Impor & ekspor" keeps its old dialog.

## Before you start (every part)

1. Read, in this order: `CLAUDE.md`, `frontend/AGENTS.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` (it
   wins on every shared name), this file's header, this section, "Rules that bite", then your part's block and its
   tasks, then the sources your part block lists under **Read**. Every part also reads DECISIONS §11.1 (the
   spec-editor rows), §12.7, §12.8, §12.12, §12.16 and §12.17.
2. Next.js 16 changed APIs (`frontend/AGENTS.md`): before using one, read its file in
   `frontend/node_modules/next/dist/docs/`: `01-app/03-api-reference/04-functions/use-search-params.md`,
   `use-router.md` and `use-pathname.md` (Parts E and F: `?usul=1`, `?mulai=`); `01-app/02-guides/lazy-loading.md`,
   section "Importing External Libraries" (Part A: `await import("./api")`);
   `01-app/03-api-reference/04-functions/use-offline.md` (Part F: why the plan does not use it).
3. Branch from an up-to-date `main`: `git switch main && git pull && git switch -c <the part's branch>`.
4. Baseline on the new branch, before any edit (every line must pass):
   ```
   cd frontend
   npm test
   npm run typecheck
   QA_PHASE=04 npm run qa          # last line must be "Gate passed."
   ```
   The gate also runs `python manage.py makemigrations --check --dry-run` and `python manage.py test` in `backend/`
   against the QA database (CONTRACTS §9.3). If the baseline fails on `main`, stop and describe it in the PR
   description; do not repair another phase's failure here.
5. Screenshots: the before-shots of the whole phase are taken once, in Part A (Task 5). Each later part's last commit
   copies the after-shots of the routes that part changed with `QA_PHASE=04 npm run qa -- --copy-shots --only <rows>`
   (CONTRACTS §9.3: JPEG quality 75, 1x, first screen only, 390 x 844 and 1440 x 900; full-page shots stay in the
   gitignored `frontend/qa/out/`; under 2 MB for the phase). Compare each with its board render in
   `docs/redesign/reference/boards/` ("Compare with the canvas").
6. Data: only the QA seed (`seed_demo`, `seed_structures`, CONTRACTS §9.4) and the fictional families of BOARDS §1.
   The dev database holds real families: never take names, screenshots or fixtures from it.

**Rules that bite in this phase**

- Every structural write is one `ChangeSet` sent once through `commit()` (CLAUDE.md "Proposals"). The new forms never
  call the `/people/` or `/relationships/` write endpoints. Inside one bundle every `unlink` comes before any `link`
  (spec-kinship §1.6: the parent caps are checked op by op).
- The server decides applied or pending (`proposals.services.classify`); the UI only predicts it from
  `tree.my_write_mode` to label the submit before the tap. Pembaca and over-limit Kontributor (`my_write_mode ===
  null`) never see a structural control (DECISIONS §11.27, spec-editor §7.1): their one write is a field suggestion,
  "Kirim saran".
- Names are stored and shown exactly as typed (DECISIONS §4.8, §11.18). The app never adds "Alm." or "Almh."; a typed
  prefix leaves the name only when the user presses "Hapus ‘Alm.’ dari nama".
- Gender input is `GenderChoice` everywhere: two shape buttons and the text option "Belum tahu"; never a chip you tap
  again to clear (DECISIONS §3.6, §11.10).
- `lib/*.ts` modules loaded by `node --test` import other modules at runtime only with a relative path and an explicit
  `.ts` extension, no `@/`, no JSON, erasable TypeScript only (CONTRACTS §4). `lib/changes.ts` imports `./api`
  statically today and `node --test` cannot load that chain, so Task 4 moves it to `await import("./api")` inside
  `commit()` and `undoCommit()`; `lib/composer.ts` then imports `ChangeSet` from `./changes.ts`.
- `crypto.randomUUID()` exists only in secure contexts (the dev site opened on a LAN address over http has none):
  always call `newIdempotencyKey()` (Task 4).
- One filled button per screen (DECISIONS §3.8 rule 1). While any panel view other than `person` is open, the top
  bar's "Tambah orang" is outline (BOARDS §5.1, choice G2); the gate's `one-filled` check measures it. Destructive
  actions are outline `danger` or danger text, never a red fill.
- Disabled with a reason: `aria-disabled="true"`, focus kept, a visible `aria-hidden` reason line referenced by
  `aria-describedby`, activation does nothing (DECISIONS §12.12, CONTRACTS §5). Disabled without a reason: `disabled`.
- Motion comes only from the tokens and the `anim-*` classes of `tokens.css`: only `transform`, `opacity` and colours
  move; nothing animates height (disclosures snap open and their content fades over `--dur-state`); reduced motion
  shows the final state at once (DECISIONS §7.2). The tree's arrival, leaving, relayout and ghost motion belong to
  `TreeView` (phase 02): a save hands it one data update, never two.
- A 402 never shows inside a form: `lib/api.ts` already dispatches `PLAN_LIMIT_EVENT`, phase 03's `UpgradeSheet` opens
  on top, and the form stays open with every value (spec-editor §4.0).
- Errors go through `humanizeError` and `fieldErrors` (`lib/errors.ts`, phase 00): one form alert (`role="alert"`,
  danger triple, `circle-alert` 20) directly above the footer, focus moved to it, every value kept. No raw JSON,
  English or "Change N:" text reaches the screen.
- Copy comes from `lib/i18n-editor.ts` (copied in Task 6), which quotes DECISIONS, the specs and BOARDS. A string it
  lacks is a question for the PR description, not a new sentence. No "kamu"/"-mu", no bare "editor", no "penonton" in
  Indonesian strings (`lib/register.test.mjs`).
- Backend: one migration per logical change, numbered as CONTRACTS §6.5 (`people/0018`, `0019`, `0020`,
  `proposals/0006`); `makemigrations --check --dry-run` stays clean. Never touch `docker-compose.prod.yml`, the
  Dockerfiles or `scripts/` (CLAUDE.md "Production").
- Do not enable `experimental.useOffline`: without that flag `useOffline()` always returns `false` (`use-offline.md`).
  Retries listen to the browser's `online` event.
- `GATES` (`lib/gates.ts`, phase 02) gates inputs too: "Diasuh" shows only when `GATES.asuh`, "Kembar dengan atas"
  only when `GATES.kembar`, the placeholder choice for unknown parents only when `GATES.placeholderPerson`. All three
  stay `false` in this phase (phase 08 sets them).

---

## Part A: Data for the editor (K3, K4, BE-5, BE-6)

- **Depends on:** phases 00-03 merged.  - **Branch:** `redesign/04-editor`.
- **Files touched:** new: the three `people` migrations, `proposals/0006`, `people/tests/test_link_precision.py`,
  `people/tests/test_nonbio_kind.py`, `proposals/test_self_revert.py`, `proposals/test_idempotency.py`,
  `frontend/lib/changes.test.mjs`, `docs/redesign/shots/04/before/*`; changed: `people/models.py`, `people/rules.py`,
  `people/privacy.py`, `people/views.py`, `people/structures.py`, `people/tests/factory.py`,
  `people/management/commands/audit_relationships.py`, `proposals/models.py`, `proposals/services.py`,
  `proposals/views.py`, `proposals/test_relationship_fields.py`, `trees/permissions.py`, `CLAUDE.md`,
  `frontend/lib/{types,changes,api,proposals}.ts`, `components/proposals/ProposalCard.tsx`,
  `frontend/lib/i18n-collab.ts`.
- **Size:** M (1 day), 5 commits.
- **What does not change here:** no screen changes. `ProposalCard` only learns to show the new fields; the forms that
  write them come in Parts D-F.

**Read (Part A):** CONTRACTS §6.1, §6.2 (rows K3, K4, BE-5, BE-6), §6.4, §6.5, §10 (the "Review rights" part);
DECISIONS §10 #3, §11.13, §11.26, §11.27; spec-kinship §1.3, §1.6, §1.7, §1.8, §2.1, §2.2, §2.6, §4.2, §6.1 (Uji 4),
§7 (rows K3, K4 and the note under the table on BE-5 and BE-6); spec-editor §4.0, §6.5, §6.6, §7.4, §13.1;
`docs/redesign/CLAUDE-SECTION.md` part `## Review rights (phase 04, inside the BE-5 commit)`; Next
`01-app/02-guides/lazy-loading.md` ("Importing External Libraries").

**Rules that bite in Part A**
- Phase 01 wrote stand-ins for the fields that arrive here (K10 caps, K11 field rules, K12 dates, K13 anniversaries,
  K7 audit, K5 redaction) and skipped the cases that need them. Find every one before you start: `grep -rn
  'nonbio_kind\|_precision\|K3\|K4' backend/people backend/proposals`. Each stand-in becomes the real field read in
  the task below; each skipped case becomes a live test. If phase 01 left none, the tasks still apply as written.
- Add a field to `Relationship.DATA_FIELDS` and every copy of an edge picks it up (proposal create, update, revert,
  merge, unmerge). Never add a field by hand to one of those paths; the parity test
  `proposals/test_relationship_fields.py` fails until its `SAMPLES` dict has the new key, by design.
- `trees/permissions.py` must not import `proposals` at module level (circular import through `trees.models`); import
  inside the method.

## Task 1: K3, marriage date precision (Part A, commit 1)

### 1.1 What
Every relationship stores `start_date_precision` and `end_date_precision` with the five values a Person's dates have,
so "menikah sekitar 1960" and "cerai sebelum 1980" are recorded honestly (spec-kinship §2.1). They travel through
every copy of an edge, redaction nulls them with the dates, and the date rule and the anniversaries read them
(CONTRACTS §6.2 row K3).

### 1.2 Where
`backend/people/models.py`, `backend/people/migrations/0018_relationship_date_precision.py` (generated),
`backend/people/rules.py`, `backend/people/privacy.py`, `backend/people/views.py` (`OnThisDayView`),
`backend/people/management/commands/audit_relationships.py`, `backend/proposals/test_relationship_fields.py`,
`backend/people/tests/test_link_precision.py` (new); `frontend/lib/types.ts`, `frontend/lib/changes.ts`,
`frontend/lib/proposals.ts`, `frontend/components/proposals/ProposalCard.tsx`, `frontend/lib/i18n-collab.ts`.

### 1.3 How
1. `class Relationship` in `people/models.py`: directly after `start_date` and after `end_date` add
   ```python
   start_date_precision = models.CharField(max_length=8, choices=Person.PRECISION_CHOICES, default=Person.PRECISION_EXACT)
   end_date_precision = models.CharField(max_length=8, choices=Person.PRECISION_CHOICES, default=Person.PRECISION_EXACT)
   ```
   `DATA_DEFAULTS` gains `"start_date_precision": "exact"` after `"start_date"` and `"end_date_precision": "exact"` after
   `"end_date"` (Task 2 appends `"nonbio_kind": ""`). `DATA_FIELDS` is `list(DATA_DEFAULTS)` (CONTRACTS §6.5), so it follows
   by itself: start_date, start_date_precision, end_date, end_date_precision, end_reason, is_biological.
2. `cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations people --name relationship_date_precision`. The file must
   be `0018_relationship_date_precision.py` with exactly two `AddField` operations and no data step (existing dates
   stay `exact`, which is what they claim today).
3. `people/rules.py`, `_normalise` (always runs, silent): `if rel.start_date is None: rel.start_date_precision =
   "exact"`; the same for the end date.
4. `people/rules.py`, the relationship date check (V5): compare `certainly_before(bounds(rel.end_date,
   rel.end_date_precision), bounds(rel.start_date, rel.start_date_precision))` and raise `date_order` with
   `field="end_date"` as phase 01 does (spec-kinship §1.8).
5. `people/privacy.py` `redact_edges`: R1 sets `start_date_precision` and `end_date_precision` to `None` together with
   the two dates; R4 sets both to `None` on every kept parent edge of a living child. A nulled key marks the edge
   `"_redacted": True` like the dates do (spec-kinship §4.2).
6. `OnThisDayView`: a wedding anniversary also needs `start_date_precision == "exact"` (spec-kinship §1.12, added to
   phase 01's K13 conditions).
7. `audit_relationships`: the "end certainly before start" check reads the stored precisions.
8. `proposals/test_relationship_fields.py`: add `"start_date_precision": (SP, "about")` and `"end_date_precision": (SP,
   "before")` to `SAMPLES` (its values are `(link type, value)` pairs). A precision needs its date (step 3), so add beside it
   `WITH = {"start_date_precision": {"start_date": "1998-06-06"}, "end_date_precision": {"end_date": "2004-02-01"}}` and send
   `**WITH.get(field, {})` together with `field: value` in every create and update of the parity tests (change requests and
   the plain endpoint). The assertions keep comparing the tested field only.
9. Frontend types: in `lib/types.ts` add `"start_date_precision" | "end_date_precision"` to `RelationshipDataField`
   and to `interface Relationship` add `start_date_precision?: DatePrecision | null;` and `end_date_precision?:
   DatePrecision | null;` (CONTRACTS §4.2, `lib/types.ts` row 04). Add both names, in the `DATA_FIELDS` order, to
   every runtime list of relationship data fields phase 01 wrote (find them with `grep -rn '"end_reason"' frontend/lib
   frontend/components`): `relink()` copies them and the ghost edges of `lib/proposals.ts` carry them.
10. `ProposalCard.tsx`: relationship ops list the data fields in `DATA_FIELDS` order; a relationship date shows
    `day(value, precision)` from `lib/format.ts`, where `precision` is the op's matching `*_precision` (payload first,
    then `base`, then `"exact"`), so "sekitar 1985" reads "± 1985"; a `*_precision` value shows
    `t("pf.precision.<value>")` (the existing keys).
11. `lib/i18n-collab.ts`, both dictionaries:

    | Key | id | en |
    |---|---|---|
    | `cr.field.start_date_precision` | Ketepatan tanggal mulai | Start date precision |
    | `cr.field.end_date_precision` | Ketepatan tanggal berakhir | End date precision |

12. `people/tests/test_link_precision.py` (new; build trees with phase 01's `people/tests/factory.py`), one test per
    line:
    - `update_relationship` through `POST /api/trees/{id}/change-requests/` with `{"start_date": "1985-01-01",
      "start_date_precision": "about"}` on a spouse edge: stored `about`; `GET /api/trees/{id}/relationships/{rid}/`
      returns it.
    - start `1985-01-01` `about`, end `1980-01-01` `exact`: accepted (1980 lies inside 1975-1995).
    - start `1985-01-01` `exact`, end `1980-01-01` `exact`: 400, `code == "date_order"`, `params["field"] ==
      "end_date"`.
    - a spouse edge saved with `start_date=None` and `start_date_precision="about"`: stored `exact`.
    - as a Viewer, `GET /api/trees/{id}/graph/`: a spouse edge with a living partner carries `start_date_precision:
      null`, `end_date_precision: null` and `_redacted: true`.
    - `GET /api/trees/{id}/on-this-day/` as the Owner on the wedding day: an ongoing marriage of two living people
      dated `year` gives no anniversary; the same marriage dated `exact` gives one.

### 1.4 Acceptance
- `python manage.py makemigrations --check --dry-run` prints `No changes detected`.
- `people.tests.test_link_precision` and `proposals.test_relationship_fields` pass; removing `"start_date_precision"`
  from `SAMPLES` makes the parity test fail with `KeyError` (try it once, then restore).
- `grep -n 'start_date_precision' backend/people/models.py` shows the field and its `DATA_FIELDS` entry.
- `npm run typecheck` passes.

### 1.5 Verify
```
cd backend && .venv/bin/python manage.py test people.tests.test_link_precision proposals.test_relationship_fields
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
cd frontend && npm run typecheck && npm test
```

## Task 2: K4, adopted or raised (Part A, commit 2)

### 2.1 What
`Relationship.nonbio_kind` (`""`, `"adopted"`, `"raised"`) refines `is_biological = False`: "angkat" or "asuh"
(spec-kinship §2.2). The invariant after this task: `nonbio_kind == ""` exactly when the edge is a spouse edge or
biological (CONTRACTS §6.2 row K4). `is_biological` stays the stored source of truth for "kandung or not".

### 2.2 Where
`backend/people/models.py`, `backend/people/migrations/0019_relationship_nonbio_kind.py` (generated),
`backend/people/migrations/0020_backfill_nonbio_kind.py` (hand-written), `backend/people/rules.py`,
`backend/proposals/services.py` (`RelationshipEditSerializer.validate`), `backend/people/privacy.py`,
`backend/people/management/commands/audit_relationships.py`, `backend/people/structures.py`,
`backend/people/tests/factory.py`, `backend/proposals/test_relationship_fields.py`,
`backend/people/tests/test_nonbio_kind.py` (new); `frontend/lib/types.ts`, `frontend/lib/changes.ts`,
`frontend/lib/proposals.ts`, `frontend/components/proposals/ProposalCard.tsx`, `frontend/lib/i18n-collab.ts`.

### 2.3 How
1. `people/models.py`, in `class Relationship`:
   ```python
   NONBIO_KINDS = [("", "—"), ("adopted", "Anak angkat"), ("raised", "Anak asuh / diasuh")]
   nonbio_kind = models.CharField(max_length=10, choices=NONBIO_KINDS, blank=True, default="")
   ```
   `DATA_FIELDS` appends `"nonbio_kind"` (last); `DATA_DEFAULTS["nonbio_kind"] = ""`.
2. `makemigrations people --name relationship_nonbio_kind` gives `0019_relationship_nonbio_kind.py` (one `AddField`).
   Then write `0020_backfill_nonbio_kind.py` by hand:
   ```python
   from django.db import migrations


   def forwards(apps, schema_editor):
       Relationship = apps.get_model("people", "Relationship")
       Relationship.objects.filter(
           type="parent_child", is_biological=False, nonbio_kind=""
       ).update(nonbio_kind="adopted")


   class Migration(migrations.Migration):
       dependencies = [("people", "0019_relationship_nonbio_kind")]
       operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
   ```
3. `people/rules.py` `_normalise` (spec-kinship §1.7): `type == "parent_child" and is_biological` → `nonbio_kind =
   ""`; `type == "parent_child" and not is_biological and nonbio_kind == ""` → `nonbio_kind = "adopted"` (legacy
   clients send only `is_biological=false`). `_check_fields_for_type` refuses with `field_not_for_type`: a spouse edge
   whose `nonbio_kind` is not `""`; on an adopted parent edge an `end_date`; a raised parent edge accepts both dates.
   `parent_bucket(rel.is_biological, rel.nonbio_kind)` reads the stored field (no stand-in).
4. `proposals/services.py` `RelationshipEditSerializer.validate` (payload intent, before the model runs):
   `nonbio_kind` in `{"adopted", "raised"}` with `is_biological` absent → set `is_biological = False`; `is_biological:
   true` together with a non-empty `nonbio_kind` → raise `RuleError("field_not_for_type", …, field="nonbio_kind", …)`
   with the same message and params phase 01's `_check_fields_for_type` uses.
5. `people/privacy.py`: R4 sets `nonbio_kind` to `None` on kept parent edges of a living child.
6. `audit_relationships`: the check "`nonbio_kind` non-empty on a biological or spouse edge" counts real rows.
7. `people/structures.py`: `Plan.kids(parents, children, bio=True, kind="")` with `kind` in `""`, `"adopted"`,
   `"raised"`; edges are `("pc", parent, child, bio, kind)`; Uji 4 Rudi uses `kind="raised"`, Putri's adoptive edges
   `kind="adopted"` (spec-kinship §6.1). `people/tests/factory.py` writes `nonbio_kind=kind`.
8. `proposals/test_relationship_fields.py`: `SAMPLES["nonbio_kind"] = (PC, "raised")` and, in Task 1's `WITH`,
   `WITH["nonbio_kind"] = {"is_biological": False}`.
9. Frontend: `RelationshipDataField` gains `"nonbio_kind"`; `Relationship` gains `nonbio_kind?: "" | "adopted" |
   "raised" | null;`; every runtime field list of Task 1 step 9 appends `"nonbio_kind"`.
10. `ProposalCard.tsx`: a parent-edge op shows " · angkat" when `nonbio_kind` is `"adopted"` (or `is_biological` is
    false with no kind) and " · asuh" when `"raised"`; the `nonbio_kind` field row shows the word.
11. `lib/i18n-collab.ts`, both dictionaries:

    | Key | id | en |
    |---|---|---|
    | `cr.raised` | asuh | raised |
    | `cr.field.nonbio_kind` | Angkat atau asuh | Adopted or raised |

12. `people/tests/test_nonbio_kind.py` (new), one test per line:
    - the backfill: a parent edge with `is_biological=False, nonbio_kind=""` inserted at migration 0019 has
      `"adopted"` after 0020 (use the migration-executor pattern of phase 01's `people/tests/test_migrations.py`).
    - `update_relationship` `{"nonbio_kind": "raised"}` on a biological edge: stored `is_biological=False`,
      `nonbio_kind="raised"`.
    - `{"is_biological": true}` on a raised edge: stored `nonbio_kind=""`.
    - `{"is_biological": true, "nonbio_kind": "adopted"}`: 400 `field_not_for_type`, `params["field"] ==
      "nonbio_kind"`.
    - a spouse edge with `nonbio_kind="adopted"`: 400 `field_not_for_type`.
    - `create_relationship` with only `{"is_biological": false}`: stored `"adopted"`.
    - Uji 4: four raised parents for Raka are accepted; the fifth gives 400 `too_many_parents` with `params["kind"] ==
      "raised"`.
    - Uji 4 built by the factory: Rudi has exactly two parent edges, both `nonbio_kind="raised"`.
    - as a Viewer, `/graph/`: Putri's two kept edges carry `nonbio_kind: null`.

### 2.4 Acceptance
- `makemigrations --check --dry-run` clean; `0019` and `0020` exist, nothing else new under `people/migrations/`.
- `people.tests.test_nonbio_kind`, `people.tests.test_structures` (phase 01) and `proposals.test_relationship_fields`
  pass.
- `grep -rn 'nonbio_kind' backend/people/rules.py` shows `_normalise`, the field check and `parent_bucket`, and no
  `getattr(…, "nonbio_kind"` stand-in remains anywhere under `backend/`.

### 2.5 Verify
```
cd backend && .venv/bin/python manage.py test people proposals
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
cd frontend && npm run typecheck && npm test
```

## Task 3: BE-5, authors undo their own change for 15 minutes (Part A, commit 3)

### 3.1 What
The author of an applied change request may revert it for 15 minutes after it was applied; after that only the tree's
reviewer can (spec-editor §7.4, CONTRACTS §6.2 row BE-5). "Applied" is `ChangeRequest.reviewed_at`, which
`services.submit` sets for auto-applied requests and `approve` sets on approval. This is an explicit exception to
`Tree.can_review`, so the same commit edits the "Review rights" bullet of `CLAUDE.md` (DECISIONS §11.26, §11.27).

### 3.2 Where
`backend/proposals/services.py`, `backend/trees/permissions.py`, `backend/proposals/views.py`,
`backend/proposals/test_self_revert.py` (new), `CLAUDE.md`.

### 3.3 How
1. `proposals/services.py` (top, beside the other constants; `timedelta` from `datetime`):
   ```python
   SELF_REVERT_WINDOW = timedelta(minutes=15)


   def can_self_revert(cr, user, now=None):
       """BE-5: the author takes back their own applied change for 15 minutes."""
       now = now or timezone.now()
       return (
           cr.author_id == user.id
           and cr.status == ChangeRequest.STATUS_APPROVED
           and cr.reviewed_at is not None
           and now - cr.reviewed_at <= SELF_REVERT_WINDOW
       )
   ```
2. `trees/permissions.py`:
   ```python
   class CanRevertProposal(BasePermission):
       """Revert an applied request: the reviewer at any time, its author for
       15 minutes after it was applied (BE-5)."""

       message = "Only the tree's admin can review proposals."

       def has_permission(self, request, view):
           return get_tree_from_view(view) is not None

       def has_object_permission(self, request, view, obj):
           from proposals.services import can_self_revert  # local: avoids a circular import

           return obj.tree.can_review(request.user) or can_self_revert(obj, request.user)
   ```
3. `proposals/views.py` `get_permissions`: `revert` uses `[IsAuthenticated(), IsTreeMemberAnyRole(),
   CanRevertProposal()]`; `approve`, `reject` and `keep_alternative` keep `CanReviewProposals`. The `revert` action
   already calls `self.get_object()`, which runs the object check.
4. `CLAUDE.md`: replace the bullet that starts "- **Review rights**:" with the text under `## Review rights (phase 04,
   inside the BE-5 commit)` in `docs/redesign/CLAUDE-SECTION.md`, verbatim. Change no other line of `CLAUDE.md`.
5. `proposals/test_self_revert.py` (new), one test per line (Rahman-like tree from the factory: owner Dewi,
   Kontributor Budi; set times with `ChangeRequest.objects.filter(pk=…).update(reviewed_at=…)`):
   - approval off: Budi adds a person; `POST …/change-requests/{id}/revert/` as Budi 1 minute later: 200, `status ==
     "reverted"`, the person archived.
   - the same 16 minutes later: 403.
   - a third member (Kontributor, not the author) at 1 minute: 403.
   - Dewi reverts Budi's request 2 hours later: 200.
   - approval on: Budi's pending request: revert as Budi: 403 (withdraw is the author's path); Dewi approves it; Budi
     reverts 5 minutes after the approval: 200.

### 3.4 Acceptance
- `proposals.test_self_revert` and the existing `proposals` tests pass.
- `git diff main -- CLAUDE.md` shows one changed bullet, equal to the CLAUDE-SECTION part.
- `grep -n 'CanRevertProposal' backend/proposals/views.py backend/trees/permissions.py` prints two lines or more.

### 3.5 Verify
```
cd backend && .venv/bin/python manage.py test proposals
git diff main -- CLAUDE.md
```

## Task 4: BE-6, one request per user action (Part A, commit 4)

### 4.1 What
`POST /api/trees/{id}/change-requests/` takes an optional `idempotency_key` (UUID). The same key from the same author
on the same tree within 24 hours returns the first request with 200 instead of making a second one, so a retried save
after a dropped connection never adds Gilang twice (CONTRACTS §6.2 row BE-6, spec-editor §6.6). The client gets
`commit(…, idempotencyKey)`, `newIdempotencyKey()` and `undoCommit()`, and `lib/changes.ts` becomes loadable by `node
--test`.

### 4.2 Where
`backend/proposals/models.py`, `backend/proposals/migrations/0006_changerequest_idempotency_key.py` (generated),
`backend/proposals/services.py`, `backend/proposals/views.py`, `backend/proposals/test_idempotency.py` (new);
`frontend/lib/api.ts`, `frontend/lib/changes.ts`, `frontend/lib/changes.test.mjs` (new).

### 4.3 How
1. `ChangeRequest`: `idempotency_key = models.UUIDField(null=True, blank=True)` and in `Meta` `constraints =
   [models.UniqueConstraint(fields=["tree", "author", "idempotency_key"], name="one_request_per_idempotency_key")]`.
   `makemigrations proposals --name changerequest_idempotency_key` gives `0006_changerequest_idempotency_key.py` (an
   `AddField` and an `AddConstraint`).
2. `proposals/services.py`:
   ```python
   IDEMPOTENCY_WINDOW = timedelta(hours=24)


   def replayed_request(tree, author, key):
       """BE-6: the request this author already sent with this key in the last 24 hours, or None.
       An older request gives the key up, so it can be used again."""
       if key is None:
           return None
       cr = ChangeRequest.objects.filter(tree=tree, author=author, idempotency_key=key).first()
       if cr is None:
           return None
       if timezone.now() - cr.created_at <= IDEMPOTENCY_WINDOW:
           return cr
       ChangeRequest.objects.filter(pk=cr.pk).update(idempotency_key=None)
       return None


   def request_refs(cr):
       """temp_ref -> created person id, as submit() returns them, rebuilt from the ops."""
       return {op.temp_ref: op.result_id for op in cr.ops.all()
               if op.action == ChangeOp.CREATE_PERSON and op.temp_ref and op.result_id}
   ```
   `submit(tree, author, raw_ops, note="", idempotency_key=None)` sets `cr.idempotency_key = idempotency_key` before
   each `cr.save()` of a new request (the applied and the pending branch). The branch that merges into an open edit
   (`_merge_into_open_edit`) stores no key.
3. `proposals/views.py` `create`:
   ```python
   def create(self, request, tree_id=None):
       tree = self.get_tree()
       raw = request.data.get("idempotency_key")
       try:
           key = uuid.UUID(str(raw)) if raw not in (None, "") else None
       except ValueError:
           raise serializers.ValidationError(
               {"idempotency_key": [ErrorDetail("Must be a valid UUID.", code="invalid")]}
           )
       replay = services.replayed_request(tree, request.user, key)
       if replay is not None:
           return self._respond(replay, status.HTTP_200_OK, refs=services.request_refs(replay))
       try:
           cr, refs = services.submit(
               tree, request.user, request.data.get("ops"), request.data.get("note", ""), idempotency_key=key
           )
       except IntegrityError:  # the same key raced in from a second tab
           replay = services.replayed_request(tree, request.user, key)
           if replay is None:
               raise
           return self._respond(replay, status.HTTP_200_OK, refs=services.request_refs(replay))
       code = status.HTTP_201_CREATED if cr.status == ChangeRequest.STATUS_APPROVED else status.HTTP_202_ACCEPTED
       return self._respond(cr, code, refs=refs)
   ```
   (`uuid`, `IntegrityError` from `django.db`, `serializers` and `ErrorDetail` from `rest_framework`.) `submit` is
   `@transaction.atomic`, so a race rolls the second write back before the view looks again.
4. `lib/api.ts`: `submitChanges(treeId: number, ops: ChangeOpInput[], note = "", idempotencyKey?: string)` sends `{
   ops, note, idempotency_key: idempotencyKey }` (the key only when given).
5. `lib/changes.ts`: remove the static `import { api } from "./api"` and add the code below. Phase 03 made `commit()`
   announce itself to the top bar (`SAVE_EVENT`, `announce("start" | "done" | "error")`): keep those calls around the
   request in the new body.
   ```ts
   /** A v4 UUID. crypto.randomUUID() needs a secure context; getRandomValues does not. */
   export function newIdempotencyKey(): string {
     const c = globalThis.crypto;
     if (typeof c.randomUUID === "function") return c.randomUUID();
     const b = c.getRandomValues(new Uint8Array(16));
     b[6] = (b[6] & 0x0f) | 0x40;
     b[8] = (b[8] & 0x3f) | 0x80;
     const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
     return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
   }

   /** How long an author may take back their own applied change (BE-5). */
   export const UNDO_WINDOW_MS = 15 * 60 * 1000;

   export async function commit(
     treeId: number, changes: ChangeSet, note = "", idempotencyKey?: string
   ): Promise<CommitResult | null> {
     if (changes.empty) return null;
     const { api } = await import("./api"); // dynamic: keeps ChangeSet loadable by node --test
     const request = await api.submitChanges(treeId, changes.ops, note, idempotencyKey);
     return { applied: request.status === "approved", request, refs: request.refs ?? {} };
   }

   /** "Urungkan": revert an applied request (BE-5), withdraw a pending one. */
   export async function undoCommit(treeId: number, request: ChangeRequest): Promise<ChangeRequest> {
     const { api } = await import("./api");
     return request.status === "pending"
       ? api.withdrawChangeRequest(treeId, request.id)
       : api.revertChangeRequest(treeId, request.id);
   }
   ```
6. `lib/changes.test.mjs` (new; imports `./changes.ts`):
   - the module loads under `node --test` (the import itself is the test);
   - `newIdempotencyKey()` matches `/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/`, also
     with `globalThis.crypto.randomUUID` deleted for the call;
   - `new ChangeSet().link("spouse", 1, 2, { start_date: "1985-01-01", start_date_precision: "about" })` puts both
     keys in the op payload; `relink()` of a parent edge with `nonbio_kind: "raised"` keeps it.
7. `proposals/test_idempotency.py` (new), one test per line:
   - Dewi sends the same ops twice with one key: first 201, second 200 with the same `id` and equal `refs`; one
     `ChangeRequest`, one new `Person`.
   - Budi in approval mode, same key twice: 202, then 200 with the same `id`.
   - the same key from two authors: two requests (201 each).
   - a key whose request is 25 hours old (`created_at` moved back with `.update()`): a new request (201); the old
     row's `idempotency_key` is `None`.
   - `idempotency_key: "abc"`: 400 with an `idempotency_key` field error, code `invalid`.
   - no key: two posts make two requests, as before.

### 4.4 Acceptance
- `proposals.test_idempotency` passes; `makemigrations --check --dry-run` clean.
- `grep -n '^import { api }' frontend/lib/changes.ts` prints nothing.
- `npm test` runs `lib/changes.test.mjs` and passes; `npm run typecheck` and `npm run build` pass.

### 4.5 Verify
```
cd backend && .venv/bin/python manage.py test proposals
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 5: Before-shots for the phase (Part A, commit 5)

### 5.1 What
The workspace as phase 03 left it, before any editor flow changes, for the PRs of Parts D-F to compare against.

### 5.2 Where
`docs/redesign/shots/04/before/` (new).

### 5.3 How
1. Take them on `main` before Task 1 (or on this branch: Tasks 1-4 change no screen): `cd frontend && QA_PHASE=04 npm
   run qa -- --before`.
2. `QA_PHASE=04 npm run qa -- --copy-shots --before --only workspace-ahmad,workspace-budi,workspace-citra` writes
   `docs/redesign/shots/04/before/{row}.{phone,desktop}.light.jpg`.

### 5.4 Acceptance
- Six JPEG files in `docs/redesign/shots/04/before/`, together well under 1 MB.

### 5.5 Verify
```
ls -la docs/redesign/shots/04/before/
cd frontend && QA_PHASE=04 npm run qa      # last line "Gate passed."
```

---

## Part B: Building blocks (search, birth order, dates, gender, person picker)

- **Depends on:** Part A merged.  - **Branch:** `redesign/04-editor-blocks`.
- **Files touched:** new: `frontend/lib/{person-search, birth-order, i18n-editor}.ts` with their `.test.mjs`,
  `frontend/lib/quick-names.test.mjs`, `frontend/components/ui/{GenderChoice, DateInput, PersonPicker}.tsx`,
  `docs/redesign/shots/04/qa-gallery.*`; changed: `frontend/lib/{format, quick-names}.ts`, `lib/format.test.mjs`,
  `lib/i18n.tsx`, `app/ui.css`, `app/qa/Gallery.tsx`, `components/proposals/ProposalCard.tsx`,
  `components/person-form/PersonForm.tsx` (one import), `components/tree-view/CommandPalette.tsx`; removed:
  `components/person-form/GenderSwitch.tsx`.
- **Size:** M (1 day), 6 commits.
- **What does not change here:** no flow changes. The new controls show in `/qa`, in the search palette's matching,
  and where `GenderSwitch` was.

**Read (Part B):** CONTRACTS §4, §5.1 (rows 3, 7, 13, 14, 17, 18, 19 and the `PersonPicker`, `DateInput`,
`GenderChoice` rows), §7; DECISIONS §3.6, §4.6-§4.8, §5.2-§5.5, §7.3, §9 rows 3, 7, 14, 17, §10 #14, §11.10, §11.18;
spec-editor §6.1, §6.2; `docs/redesign/reference/editor/README.md`; BOARDS §6.1 frames 1, 4-8, 10, 19.

**Rules that bite in Part B**
- The files of `docs/redesign/reference/editor/` are copied byte for byte. If a test fails after the copy, the cause
  is a name an earlier phase changed: fix the import, and say so in the PR description; never edit an expected value.
- `lib/person-search.ts` and `lib/composer.ts` import `./people.ts` at runtime. Phase 00 turned the date helpers of
  `lib/people.ts` into wrappers: if `node --experimental-strip-types -e 'import("./lib/people.ts")'` (in `frontend/`)
  fails, change that file's own runtime imports to relative paths with `.ts`.
- `CommandPalette` keeps its own look and groups (phase 03); only its matching moves to `searchPeople`.

## Task 6: `lib/person-search.ts` and `lib/i18n-editor.ts` (Part B, commit 1)

### 6.1 What
The one matcher of spec-editor §6.1 ("achmad" finds Ahmad, "soekarno" finds Sukarno), used by the palette, the picker
and the composer; and the dictionary file with every string of Parts B-F.

### 6.2 Where
`frontend/lib/person-search.ts`, `person-search.test.mjs`, `i18n-editor.ts`, `i18n-editor.test.mjs` (new);
`frontend/lib/i18n.tsx`, `frontend/lib/i18n-collab.ts`, `frontend/components/tree-view/CommandPalette.tsx`.

### 6.3 How
1. Copy the four files from `docs/redesign/reference/editor/`.
2. `lib/i18n.tsx`: spread `editorEn` and `editorId` **last** in `DICTS` (after `collabEn`, `collabId` and every other
   dictionary), so their texts win over the old keys of the same name (`marriage.*`, `guided.*`, `order.*`, `merge.*`,
   `claim.*`). Today's forms keep working: no shared key has a new variable, and the old keys the new file lacks stay
   until their component is rewritten (the task that rewrites it deletes them from the old dictionaries).
3. Nothing to register: `frontend/qa/dicts.mjs`, which the tests read, finds every `lib/i18n*.ts(x)` by itself, so
   `register.test.mjs` covers `i18n-editor.ts` from now on.
4. `CommandPalette.tsx`: replace the matching code with `const index = useMemo(() => buildPersonIndex(people,
   relationships), [people, relationships]);` and `searchPeople(index, query, { anchorId: selectedId, limit: 8 })`. If
   the component has no `relationships` or `selectedId` prop yet, its one caller
   (`components/workspace/Workspace.tsx`) passes both. A row's meta line is unchanged.

### 6.4 Acceptance
- `npm test` runs `person-search.test.mjs` (7 tests) and `i18n-editor.test.mjs` (1 test) and passes.
- Workspace on the QA stack as `demo`: `Ctrl/⌘ K`, "achmad" → "Ahmad Rahman" first; "mbah" → "H. Bapak Rahman".
- `grep -rn 'toLowerCase().includes' frontend/components/tree-view/CommandPalette.tsx` prints nothing.

### 6.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 7: `lib/birth-order.ts` and the "Alm." rule in `lib/quick-names.ts` (Part B, commit 2)

### 7.1 What
Numbers for new children (spec-editor §4.2 item 6), and a name parser that reads "Alm." without removing it (DECISIONS
§11.18).

### 7.2 Where
`frontend/lib/birth-order.ts`, `birth-order.test.mjs` (new, copied); `frontend/lib/quick-names.ts`,
`quick-names.test.mjs` (new); `frontend/components/relationship-form/AddRelativeForm.tsx` (one call).

### 7.3 How
1. Copy the two `birth-order` files.
2. `lib/quick-names.ts`: `QuickName` gains `prefix: string` (what the reader typed before or after the name that says
   "wafat": `"Alm."`, `"Almh."`, `"Almarhum"`, `"†"`; `""` when none) and `bare: string` (the name without it). `name`
   now **keeps** a typed word: for "Alm. Ahmad L" → `{ name: "Alm. Ahmad", bare: "Ahmad", prefix: "Alm.", gender:
   "male", deceased: true }`. Rules, in this order: the gender marker at the end is read and removed from both `name`
   and `bare` as today; "Alm.", "Almarhum" give `deceased` and `gender: "male"` when no marker said otherwise;
   "Almh.", "Almarhumah" give `deceased` and `"female"`; "†" (before or after) gives `deceased` only, and is a mark,
   not a word: it is removed from `name` too, and `prefix` stays `""`. A trailing "(alm)" or "(almh)" counts like the
   prefix and stays in `name` as typed.
3. `AddRelativeForm.tsx` (alive until Part D) uses `bare` where it used `name`, so nothing changes there today.
4. `lib/quick-names.test.mjs`, one assertion each: "Ahmad L"; "Siti (P)"; "Budi - laki-laki"; "Alm. Ahmad"; "Almh.
   Siti"; "Alm. Harun P" (an explicit marker wins: female); "Ahmad †" → name "Ahmad", deceased, gender ""; "Siti
   Aminah (almh)" → name as typed, bare "Siti Aminah", female; "Alma" and "Paul" untouched; "" → name "".

### 7.4 Acceptance
- `birth-order.test.mjs` (7 tests) and `quick-names.test.mjs` pass.
- `grep -n 'prefix' frontend/lib/quick-names.ts` shows the new field.

### 7.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 8: `parseDateInput` in `lib/format.ts` (Part B, commit 3)

### 8.1 What
Pasted dates in any usual spelling become a date with its precision (spec-editor §6.2; CONTRACTS §4.1,
`lib/format.ts`). Month-and-year without a day is never accepted (DECISIONS §10 #14).

### 8.2 Where
`frontend/lib/format.ts`, `frontend/lib/format.test.mjs`.

### 8.3 How
1. Append the body of `docs/redesign/reference/editor/parse-date.ts` to `lib/format.ts`: it exports `parseDateInput`,
   `parseMonth`, `daysInMonth` and `isoDate`, and uses the file's own `MONTHS` and `DatePrecision`.
2. Append the cases of `parse-date.test-cases.mjs` to `lib/format.test.mjs` and extend its import.

### 8.4 Acceptance
- `npm test` passes; `parseDateInput("Maret 1965")` is `null` and `parseDateInput("± 1943")` is `{ date: "1943-01-01",
  precision: "about" }` (both are in the cases).

### 8.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 9: `GenderChoice` and `DateInput` (Part B, commit 4)

### 9.1 What
The two field controls every form uses: gender as two shapes plus "Belum tahu" (DECISIONS §3.6), and a date with
honest precision (spec-editor §6.2, BOARDS Composer frames 6, 7, 19).

### 9.2 Where
`frontend/components/ui/GenderChoice.tsx`, `frontend/components/ui/DateInput.tsx` (new); `frontend/app/ui.css` (append
a block `/* Editor controls (phase 04) */`); `frontend/app/qa/Gallery.tsx`.

### 9.3 How
1. **`GenderChoice`**: props `value: "male" | "female" | ""`, `onChange(v)`, `label?: string` (default
   `t("composer.gender")`), `hideLabel?: boolean` (rows of several names: the label stays as `aria-label`),
   `autoFocus?: boolean`. Markup: `<div role="radiogroup" aria-labelledby>`, the label 14/20 600 `--ink-soft`, gap 8,
   then a wrapping row, gap 8:
   - two `<button type="button" role="radio" aria-checked>`: height 48, padding 0 16 0 12, gap 8, `--r-md`, 1.5px
     `--border-control`, `--surface`, 16/20 600; `GenderGlyph` 24 (square "Laki-laki", circle "Perempuan"), the word
     `t("gender.male")` / `t("gender.female")`. Chosen: background `--accent-tint`, border and `box-shadow: 0 0 0
     1.5px` both `--selected-edge`, and a `check` 16 in `--link` after the word.
   - a text button "Belum tahu" (`t("gender.unknown")`), also `role="radio"`: height 48, padding 0 8, `--link`,
     underlined (offset 3px). Chosen (`value === ""`): `check` 16 before the word, no underline, colour `--ink`.
   - Roving tab stop: one Tab stop (the checked option); Left/Up and Right/Down move and choose; Space chooses.
     Tapping the chosen option does nothing (never clears). Colour change `var(--dur-state)`.
2. **`DateInput`**: props exactly as CONTRACTS §5.1 (`label`, `value: { date, precision }`, `onChange`, `hintYear?`,
   `error?`) plus `id?: string`, `onValidity?(ok: boolean): void` (called when the field starts or stops blocking the
   save) and `allowUnknown?: boolean` = `true`.
   - **Local state** `{ d: string; m: number | null; y: string; chip: DatePrecision | "none" }`, initialised from
     `value`: a `year`, `about`, `before` or `after` date ending in `-01-01` fills only the year; `date: null` → chip
     `exact` when the field was just opened empty (`"none"` only if the reader chose it); else all three parts.
     Re-initialise only when `value` changes from outside (compare with the last emitted value).
   - **Layout:** label 14/20 600 `--ink-soft`; 8px; `<div role="group" aria-labelledby>` with three segments 48 tall,
     gap 8: day `<input inputmode="numeric" maxlength="2">` 64 wide, centred, placeholder `t("dateinput.dayShort")`,
     `aria-label` `t("dateinput.day")`; month `<button aria-haspopup="dialog">` 152 wide, the long month name or the
     placeholder `t("dateinput.month")` in `--placeholder`, `chevron-down` 20 right; year `<input inputmode="numeric"
     maxlength="4">` 96 wide, centred, placeholder and label `t("dateinput.year")`. Below 760: `display: grid;
     grid-template-columns: 1fr 2fr 1.4fr`. Then 8px and the chips: `<div role="radiogroup"
     aria-label={t("dateinput.precision")}>`, wrapping, column gap 8, row gap 0, each a row-7 chip (40 visual in a 48
     hit box) with `role="radio"`: "Pasti", "Sekitar", "Sebelum", "Sesudah", "Hanya tahun", and "Tidak diketahui" when
     `allowUnknown` (keys `dateinput.p.*`); chosen = `--accent-tint` + `check` 16; arrow keys move and choose. Then
     one line 14/20: the error, else the note, else the preview.
   - **Typing:** the day accepts digits only; after two digits, or a typed space, "/", "-", ".", focus goes to the
     month button. The month button opens a `Popover` (below 760 a menu sheet) titled `t("dateinput.month")` with a 3
     x 4 grid of the long month names, cells 48 tall, the current one marked; arrows move in the grid, Enter chooses,
     Escape closes; on the closed button, letters and digits are collected for 800 ms and passed to `parseMonth` ("3",
     "mar", "maret"), Up/Down step the month. Choosing a month focuses the year. Backspace in an empty segment focuses
     the one before it. `onPaste` in any segment: `parseDateInput(text)`; a match fills the segments and the chip,
     anything else pastes as text. `autocomplete="off"`.
   - **What is emitted** (on every change), with `full = isoDate(y, m, d)`:
     | Chip | Emits | Line under the field |
     |---|---|---|
     | `exact`, full date | `{ date: full, precision: "exact" }` | preview `t("dateinput.preview", { date: day(full, "exact", locale), precision: "Pasti" })`: "3 Agustus 2011 · Pasti" |
     | `exact`, only a 4-digit year, focus leaves the control | the chip becomes `year`; `{ date: "YYYY-01-01", precision: "year" }` | note `dateinput.savedAsYear` |
     | `exact`, month and year, no day, focus left the control | nothing new; blocks | error `dateinput.needDay` |
     | `exact`, day or month without a year, focus left the control | blocks | error `dateinput.needYear` |
     | `about`, `before`, `after` | a full date as typed, else a year alone as `YYYY-01-01`; same precision. Month without day: blocks with `dateinput.needDay` | preview: the spoken date from `day()` + " · " + the chip |
     | `year` | `{ date: "YYYY-01-01", precision: "year" }`; day and month are `disabled`, text `--muted`, values kept | preview or the `savedAsYear` note |
     | `none` | `{ date: null, precision: "exact" }`; all segments disabled, values kept | none |
     | nothing typed | `{ date: null, precision: "exact" }` | none |
     A day that does not exist: error `dateinput.notReal`. A year of 1-3 digits when focus leaves: `dateinput.year4`.
     A date after today: the preview plus `dateinput.future` in `--pending` with `clock` 16; it never blocks. Choosing
     "Pasti" again after "Hanya tahun" or "Tidak diketahui" shows the kept day and month again. The `error` prop, when
     given, wins over every line. Errors: `circle-alert` 16 + text `--danger`, segments `aria-invalid` and the edge
     `--danger`, the line linked by `aria-describedby`; opacity in over `--dur-state`, no shake.
   - `hintYear` (default: this year − 40): the year the Up and Down keys start from in an empty year field. There is
     no year list.
3. CSS in `app/ui.css`: `.gender-choice`, `.gender-opt`, `.date-input`, `.date-segments`, `.month-grid`. Sizes, radii
   and colours only through tokens; widths 64, 152 and 96 px are literal.
4. `/qa`: a section "Editor controls" with `GenderChoice` in its three values and `DateInput` in eight states: empty;
   "3 Agustus 2011 · Pasti"; year only with its note; "± 1943"; "sebelum 1945"; "Tidak diketahui"; the `needDay` error
   (Juni 1995); the `notReal` error (31 Februari 2001).

### 9.4 Acceptance
- Type "1943", choose "Sekitar": the emitted value is `1943-01-01`, `about`. Type 12, Maret, 1965 under "Pasti",
  choose "Hanya tahun", then "Pasti": day 12 and Maret are back.
- Type 2011 only and Tab out: the chip reads "Hanya tahun" and the note shows. No way to emit `exact` without a day
  and a month typed.
- `QA_PHASE=04 npm run qa -- --only qa-gallery` passes (`targets`, `text-size`, `axe`).
- `grep -n 'selectedIndex\|<select' frontend/components/ui/DateInput.tsx` prints nothing.

### 9.5 Verify
```
cd frontend && npm test && npm run typecheck && QA_PHASE=04 npm run qa -- --only qa-gallery
```

## Task 10: `PersonPicker`, and `GenderSwitch` retired (Part B, commit 5)

### 10.1 What
The only person combobox (CONTRACTS §5.1): type a name, see who matches and why someone can't be chosen.

### 10.2 Where
`frontend/components/ui/PersonPicker.tsx` (new), `frontend/app/ui.css`, `frontend/app/qa/Gallery.tsx`;
`frontend/components/proposals/ProposalCard.tsx`, `frontend/components/person-form/PersonForm.tsx`;
`frontend/components/person-form/GenderSwitch.tsx` (deleted).

### 10.3 How
1. Props: `people`, `relationships`, `anchorId?: number | null`, `label: string`, `value: number | null`,
   `onChange(id: number | null)`, `exclude?: Map<number, string>` (CONTRACTS), plus `recent?: number[]`, `youId?:
   number | null`, `inline?: boolean` (the list is always open under the field: the "untuk siapa?" view),
   `placeholder?: string` (default `t("picker.placeholder")`), `hideLabel?: boolean`, `autoFocus?: boolean`,
   `emptyText?: (q: string) => ReactNode` (what "nothing found" says, default `t("picker.none", { q })`), `minText?:
   string` (with it, one typed letter shows this line instead of rows; phase 05 uses both), and
   `couples?: Couple[]` with `onCouple?(c: Couple): void` (Task 23; `type Couple = { ids: [number, number]; label:
   string; meta: string }`, exported). Named export `usePersonIndex(people, relationships)` = `useMemo(() =>
   buildPersonIndex(...))`, so a form with several pickers builds one index and passes it as `index?: PersonIndex`.
2. Closed with a value: a chip row 48 tall, 1.5px `--border-control`, `--r-md`, padding 0 4 0 12: `GenderGlyph` 24,
   the `fullName` 16/600 (ellipsis, full name in `title`), years 14 `--muted`, and `IconButton kind="close" size={40}`
   labelled `t("picker.clear", { name })` (below 760 size 48). Clearing focuses the input.
3. Open: `Input` 48/16 with `search` 20 at the left (padding-left 44), `role="combobox"`, `aria-expanded`,
   `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant`. From 760 the list is absolutely placed 4px
   under the field, as wide as the field, max-height 360 with its own scroll, `.float` surface, `--r-md`, padding 8,
   `role="listbox"` with `aria-label` = the label; `--z-popover`; it opens up when less than 200px is free below.
   Below 760, focusing the closed field opens a modal `BottomSheet detent="full"` titled with the label, the input at
   the top and the list under it; choosing closes it.
4. Rows: 56 tall (`min-height`), gap 12, padding 8 12, `--r-sm`, `role="option"` with id `{uid}-{personId}`:
   `GenderGlyph` 24; then 16/600 name, 14/400 " · " + years (`lifespan` of `lib/format.ts`; nothing for redacted
   living people); second line 14/20 `--muted` with the disambiguator: the nickname in “ ” first when it has one, then
   `t("picker.childOf", { names })` (names joined with " & ") or `t("picker.spouseOf.{gender}", { names })`; for
   `youId` `t("picker.you")`. Highlighted row: background `--surface-2`. A person in `exclude`:
   `aria-disabled="true"`, all text `--muted`, the second line is the reason (id referenced by `aria-describedby`),
   Enter and tap do nothing; excluded people sort after the others.
5. Groups (`role="group"` + a 14/20 600 `--muted` label by `aria-labelledby`). Empty query: `picker.you` (youId),
   `picker.recent` (`recent`, at most 5, without youId), `picker.family` (the anchor's parents, spouses, children).
   Typing: one group `picker.results`, at most 8 rows from `searchPeople(index, q, { anchorId })`. Nothing found:
   `emptyText(q)` as a 14/20 line, outside the `listbox` (it may hold a button). A visually hidden `aria-live="polite"` says `t("picker.count", { n })`
   300 ms after typing stops.
6. Keys: Down/Up move over every row (disabled rows can be highlighted, so their reason is read), Home/End first and
   last, Enter chooses, Escape closes the list first and the layer behind it only on the next press (`pushLayer` while
   the list is open), Tab closes. Motion: the list enters with opacity + translateY -4 (`--dur-state`), as menus do.
7. Replace `GenderSwitch` by `GenderChoice` in `ProposalCard.tsx` and `PersonForm.tsx`, delete
   `components/person-form/GenderSwitch.tsx` and its rules in `globals.css` (`grep -n 'gender-switch'
   app/globals.css`).
8. `/qa` "Editor controls": a closed picker with "Ahmad Rahman", an `inline` picker with "Anda" and "Terakhir
   dipilih", and one with the query "Bud" and Budi excluded as "Tidak bisa: keturunan Nadia". Build them from six
   Rahman people written in the page (no API).

### 10.4 Acceptance
- `grep -rn 'GenderSwitch' frontend/app frontend/components` prints nothing.
- Keyboard only: type "rin", Down, Enter chooses Rina; Escape with the list open closes only the list.
- `npm test` (the 600-person search test) passes and the `/qa` row passes the gate in light and dark.

### 10.5 Verify
```
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=04 npm run qa -- --only qa-gallery
```

## Task 11: Gate and screenshots (Part B, commit 6)

### 11.1 What
The part's gate run and its after-shots.

### 11.2 Where
`docs/redesign/shots/04/qa-gallery.{phone,desktop}.light.jpg`.

### 11.3 How
`QA_PHASE=04 npm run qa` (full), then `QA_PHASE=04 npm run qa -- --copy-shots --only qa-gallery`. The first screen of
`/qa` may not reach the new section: that is fine; look at the full-page shot in `frontend/qa/out/shots/` against
`docs/redesign/reference/boards/Composer.jpg`, frames 4, 6 and 7.

### 11.4 Acceptance
- The last line of the full run is `Gate passed.`; two JPEG files are new.

### 11.5 Verify
```
cd frontend && QA_PHASE=04 npm run qa
ls -la ../docs/redesign/shots/04/
```

---

## Part C: Composer logic (`lib/composer.ts`)

- **Depends on:** Part B merged.  - **Branch:** `redesign/04-composer-logic`.
- **Files touched:** new: `frontend/lib/composer.ts`, `frontend/lib/composer.test.mjs`; changed:
  `frontend/lib/types.ts` only if `marriage_rank` or `nonbio_kind` is missing there (it should not be).
- **Size:** S (half a day), 3 commits.
- **What does not change here:** no screen changes; nothing imports the module until Part D.

**Read (Part C):** CONTRACTS §4.2 (`lib/composer.ts`, `lib/gates.ts`); DECISIONS §9.2, §11.18, §12.8, §12.16;
spec-editor §4.0-§4.4, §5.5, §7.5; spec-kinship §1.6, §2.2; all of `docs/redesign/reference/editor/composer.ts` and
its test; BOARDS §1.2, §1.3.

**Rules that bite in Part C**
- The module is pure: no React, no DOM, no `@/`, no JSON. Every sentence comes through the `t` passed in.
- It decides nothing about the request's fate: `proposing` only changes the submit's label.
- Plan limits here are a courtesy before the tap; the server still answers 402.
- Order inside one bundle: people first, then links; the composer never unlinks (Task 23 does, unlinks first).

The whole module is in the reference folder. Three commits keep it reviewable: each adds the sections named below,
with the tests that exercise them.

## Task 12: The family model, add reasons and defaults (Part C, commit 1)

### 12.1 What
What the form knows about the anchor's family, the form's state, and the defaults that never guess between two
marriages (spec-editor §4.2 item 1).

### 12.2 Where
`frontend/lib/composer.ts`, `frontend/lib/composer.test.mjs`.

### 12.3 How
1. Copy from `reference/editor/composer.ts` the sections "form state" and "family" and the helper `type T`:
   `RelativeKind`, `LinkKind`, `MarriageStatus`, `DateValue`, `NO_DATE`, `PersonSlot`, `emptySlot`, `CoParent`,
   `ComposerState`, `ComposerFamily`, `familyOf`, `linkKindOf`, `sharedParents`, `kindReasons`, `defaultCoParent`,
   `initialState`.
2. Copy the test file's fixture and the tests "Ahmad already has both parents" and, from "three ongoing marriages",
   the two assertions on `defaultCoParent` and `initialState`.
3. Behaviour to keep in mind (the tests prove it): the co-parent is the one the form was opened from; else the only
   ongoing spouse; else the only spouse; else "Belum diketahui" when there is none, and **no choice** when there are
   several. `kindReasons` disables only "Orang tua", only with two biological parents ("Ayah dan ibu sudah ada").

### 12.4 Acceptance
- `npm test` passes with the copied tests; `npm run typecheck` passes.

### 12.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 13: `buildComposerChanges`, the ops of each kind (Part C, commit 2)

### 13.1 What
The form as one `ChangeSet`: one change request per action (spec-editor §4.0).

### 13.2 Where
The same two files.

### 13.3 How
1. Copy the sections "reading" and "ops": `parentSides`, `statusOf`, `marriageEndOf`, `orderPlan`, `siblingParents`,
   `buildComposerChanges`.
2. Copy the tests' assertions on `ops`. What each kind writes:
   | Kind | Ops |
   |---|---|
   | Orang tua | `create_person` per new side; `create_relationship` parent_child per side with the chosen kind (`is_biological`, `nonbio_kind`); one `spouse` link when two parents result, "Mereka menikah" is on and they are not married yet, with `end_reason: "death"` by default when one is wafat |
   | Anak | `create_person` for a new co-parent (and a `spouse` link only with "Tandai menikah"); `update_person {birth_order}` for children whose number changes; per name `create_person` (or the person already in the tree) and one parent link to the anchor and one to the co-parent |
   | Pasangan | the anchor's empty gender is filled by the opposite of the chosen role; `create_person`; one `spouse` link with dates, precisions and `end_reason`; `update_relationship {end_reason, …}` for every other ongoing marriage answered "Bercerai" or "Ditinggal wafat" |
   | Saudara | parents as the kind says (Kandung both, Seayah the father, Seibu the mother); for an anchor without parents the typed parents are created and linked to both; then as for Anak |

### 13.4 Acceptance
- The copied tests pass, among them: Rina with "Pak Darmo" and "Bu Darmi" = 2 people, 2 parent links, 1 marriage;
  "Seayah" for Citra = exactly one parent link; a third wife for Ahmad writes Rina's "divorce" in the same bundle.

### 13.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 14: `composerPreview` and who can be picked (Part C, commit 3)

### 14.1 What
The footer sentence, the submit's label and reason, the plan limits, the diagram model and the toast summary, all from
one function, so the preview and the toast can never disagree (spec-editor AC 5); and the reasons the picker shows.

### 14.2 Where
The same two files.

### 14.3 How
1. Copy the sections "preview" and "who can be picked": `PreviewBox`, `PreviewDiagram`, `ComposerPreview`,
   `PreviewContext`, `generationsAfter`, `composerPreview`, `excludedPeople`. The file now equals the reference.
2. Copy the rest of the test file. It now equals the reference.
3. Rulings inside it, so nobody "fixes" them: the preview says the name as it will be stored ("Alm. Harun akan menjadi
   ayah kandung Gita.", DECISIONS §11.18); at a plan limit the sentence is the plan sentence (§12.16); the diagram
   shows at most three children of the same pair (the new ones and the nearest) plus "+n"; a child already adopted
   carries the ring mark, as in the tree.

### 14.4 Acceptance
- `diff docs/redesign/reference/editor/composer.ts frontend/lib/composer.ts` and the same for the test print nothing.
- `npm test` runs all 13 composer tests and passes; the full gate says `Gate passed.`.

### 14.5 Verify
```
diff docs/redesign/reference/editor/composer.ts frontend/lib/composer.ts
cd frontend && npm test && npm run typecheck && QA_PHASE=04 npm run qa
```

---

## Part D: The relative composer in the workspace

- **Depends on:** Part C merged.  - **Branch:** `redesign/04-composer`.
- **Files touched:** new: `frontend/components/relative-composer/{RelativeComposer, KindSwitch, CoParentField,
  NamesField, BirthOrderField, NameOrPerson, FamilyPreview, ComposerFooter}.tsx`,
  `frontend/components/workspace/views/ViewHeader.tsx`, `frontend/lib/undo.ts`, `frontend/lib/undo.test.mjs`,
  `docs/redesign/shots/04/composer-child.*`; changed: `components/workspace/{Workspace, PersonPanel,
  PersonSheet}.tsx`, `components/workspace/workspace.css`, `frontend/qa/routes.mjs`; removed:
  `components/relationship-form/AddRelativeForm.tsx`.
- **Size:** L (1.5 days), 3 commits.
- **What does not change here:** the person view, the context bar and the sheet footer (phase 03) keep their look;
  they only open another form. "Ubah", marriage, birth-order, merge and archive dialogs stay today's until Parts E and
  F.

**Read (Part D):** CONTRACTS §2.3, §5.1 (rows 1-14, 17, 22, 23, 33), §5.2, §8.1, §9.5, §9.7; DECISIONS §3.5, §3.8,
§5.5, §7.2-§7.4, §9.2, §11.9-§11.11, §12.7, §12.8, §12.10, §12.12, §12.16, §12.17; spec-editor §4.0-§4.4, §5, §6.3,
§6.5, §7.5; `docs/redesign/reference/kit/RECIPES.md` section "Composer footer"; BOARDS §5.1 (S1, S2), §5.2 (P2, P3),
§6.1; `docs/redesign/03-workspace.md` "Hand-off notes" (the workspace's state, the save-status event, how the panel
and the sheet choose their content); Next `01-app/03-api-reference/04-functions/use-search-params.md`.

**Rules that bite in Part D**
- The composer is not modal on desktop: the canvas stays live. Choosing another card while the form is dirty asks
  first (`dirty.*`); a clean form closes at once.
- `TreeView` gets one data update per save: set people, relationships and pending requests in one state change, after
  the refetch. Two updates would play the arrival twice.
- The selection stays on the anchor after a save; only the camera may move, once, and only when the new card would be
  hidden (DECISIONS §12.17). `TreeView` does that by itself; the workspace never calls the camera after a save.
- On iOS a field opens the keyboard only when it is focused inside the tap's own handler: mount the sheet with
  `flushSync` in `openComposer`, then focus.
- `document.activeElement` inside the panel must survive a background refetch: never change a field's React `key` when
  new data arrives.

## Task 15: `components/relative-composer/*` (Part D, commit 1)

### 15.1 What
The one form for parents, spouse, children and siblings, as BOARDS Composer draws it.

### 15.2 Where
The eight files of `frontend/components/relative-composer/`; a block `/* Relative composer (phase 04) */` in
`frontend/components/workspace/workspace.css`.

### 15.3 How
1. **`RelativeComposer`** props:
   ```ts
   export interface RelativeComposerProps {
     treeId: number;
     anchorId: number;
     /** undefined: ask first ("Tambah keluarga untuk …" with four cards). */
     kind?: RelativeKind;
     context?: { coParentId?: number; side?: "father" | "mother"; position?: number };
     people: Person[];
     relationships: Relationship[];
     index: PersonIndex;
     writeMode: WriteMode;
     entitlements?: Entitlements | null;
     planName?: string;
     peopleCount: number;
     /** false while the family is still loading. */
     ready: boolean;
     phone: boolean;
     onSubmit(changes: ChangeSet, summary: string, note: string): Promise<void>; // Task 16 saveChanges; throws on refusal
     onDirty(dirty: boolean): void;
     onCancel(): void;
     onChangeParents(personId: number): void;
     onEditMarriage(relationshipId: number): void;
   }
   ```
   State: one `ComposerState` (`initialState`). `KindSwitch` sets `kind` only, and then `linkKind`, `coParent` and
   `position` from a fresh `initialState` of the new kind: typed names, dates and the note stay. Derived every render:
   `family = familyOf(...)` (memoised), `preview = composerPreview(state, family, ctx)`. The last kind is written to
   `sessionStorage["silsilah_composer_kind"]`. `data-testid="composer"` is on the root `<form>`.
2. **Chooser** (no `kind`): `RadioCardGroup`-like cards, min 72 tall, gap 12, each with its icon 20 left (`arrow-up`,
   `heart`, `arrow-down`, `arrow-left-right`), title `composer.tab.{kind}`, text `composer.choose.{kind}`; order
   parent, spouse, child, sibling. With a reason from `kindReasons` the card is `aria-disabled` and its text is the
   reason. Nothing chosen at first. Footer: outline "Batal", filled "Lanjut" (`composer.next`, `arrow-right` after the
   word), `disabled` until a card is chosen. If `RadioCardGroup` has no `icon` or disabled option, extend it here with
   `icon?: LucideIcon`, `disabled?: boolean`, `reason?: string` on its options (primitive row 33; add both to `/qa`).
3. **Layout, desktop and tablet** (inside the 400 px panel): `ViewHeader` (Task 16 step 2); then the scroll area,
   padding 24, column gap 16: h3 `composer.title` (the `.h3` class), the notice, `KindSwitch`, the kind's fields, the
   note field, the preview card; then `ComposerFooter`, outside the scroll area. Proposing: `NoticeRow`-style block
   (pending triple, `clock` 20, `--r-md`, padding 12 16, 14/20) `edit.reviewedTop` above the h3, and at the end of the
   fields "Catatan untuk admin (opsional)" (`proposals.noteLabel`, textarea 3 rows, placeholder
   `proposals.notePlaceholder`).
4. **Layout, phone:** `BottomSheet modal detent="full"`, header 56: `IconButton close` left, title
   `composer.titleShort` 18/600, right a chip 40 with the anchor's glyph and name (ellipsis, max 45 %); then
   `KindSwitch` (4 equal segments); then the collapsed preview row: a button 48 tall, `--surface-2`, `--r-md`, padding
   0 12, `preview.caption` 14/600 one line + `chevron-down` (`aria-expanded`, label
   `composer.expand`/`composer.collapse`) that shows `FamilyPreview` under it; then the fields (padding 0 20, gap 16).
   The sheet's height never changes while typing.
5. **`KindSwitch`**: `SegmentedControl` label `composer.kindLabel`, options `composer.tab.*`, full width, four equal
   columns, text 16/600, padding 0 4. Never disabled: with both biological parents recorded, "Orang tua" shows the
   sentence of step 6.
6. **Orang tua fields** (spec-editor §4.1; `parentSides`): a 14/20 `--muted` line `composer.parentCount` for bio, and
   a second one for adopted when its count is above 0; `SegmentedControl` `composer.linkLabel` with Kandung, Angkat,
   and Diasuh only when `GATES.asuh`; a recorded parent of this kind as a read-only row (glyph 24 +
   `composer.knownParent`); then one `NameOrPerson` per missing side. A recorded parent with no gender: one field
   `composer.otherParent` with a segmented `composer.father` / `composer.mother` (it decides which slot is filled).
   Under each field a toggle chip `composer.deceased.father|mother` (`aria-pressed`); pressed: `DateInput`
   `composer.deathDate`, default "Tidak diketahui". When two parents result: `Switch` `composer.married` (on) and,
   while on, the segmented `composer.marriageStatus` (`composer.status.*`, value `statusOf(...)`). Exactly one parent
   known, that parent has exactly one spouse, and the marriage did not start after the anchor's birth: an info card
   (info triple, `users` 20) `composer.askSpouse` with outline 40 "Ya" (fills the slot with that person) and text
   "Bukan" (hides the card). Kandung with two recorded: no fields; the sentence `composer.bothParents` and two outline
   buttons `composer.addAdoptive` (sets `linkKind` to `adopted`) and `composer.changeParents` (`onChangeParents`); the
   footer shows only "Batal".
7. **Anak fields** (spec-editor §4.2): `CoParentField`, then segmented `composer.relationTo` (Kandung, Angkat, gated
   Diasuh), then `NamesField`, then `BirthOrderField`.
   - **`CoParentField`**: `RadioGroup` `composer.co.label`, rows 56: per spouse in order `fullName` + " · " +
     `composer.co.ongoing` / `.ended` (years of the edge; `.ongoingNoYear`, `.endedNoYear` without dates; status word
     `composer.co.divorce` or `.death`); then `composer.co.other` (shows `NameOrPerson` labelled
     `composer.co.otherName` and the `Switch` `composer.co.marry`, off); then `composer.unknown` with a capital first
     letter. With no choice yet, a 14/20 line `composer.reason.coParent` under the group. `ready === false`: two
     `Skeleton` rows 56.
   - **`NamesField`**: `Field` `composer.names.child` with an auto-growing `Textarea` (1 to 8 rows: set `rows` from
     the line count; never animate it), placeholder `composer.names.placeholder`, help `composer.names.help`,
     `data-autofocus`. Each line is parsed with `parseQuickName`; a row keeps its edits (gender, wafat, dates, "Pakai
     orang ini") by line index while the text of other lines changes. **One name:** `GenderChoice`; toggle chip
     `composer.deceased` (pressed: `DateInput` `composer.deathDate`); text button `plus` `composer.birthDate` that
     reveals `DateInput` `composer.birthDate` (`hintYear` = the younger parent's birth year + 25, else this year −
     40). **Two or more:** the line `composer.names.count.{kind}`; then per name a block (1px `--border`, `--r-md`,
     padding 12, gap 8): first row "ke-{n}" 14 `--muted` (`orderPlan().plan.first + i`), the name 16/600, toggle chip
     `composer.deceasedShort`, `IconButton close` labelled `composer.names.remove` (removes the line); second row
     `GenderChoice hideLabel`.
   - **"Alm." chip:** when `parseQuickName(line).prefix` is set: the wafat toggle is on (until the reader turns it
     off) and an outline 40 button `composer.alm.remove` with the typed prefix replaces the line by its `bare` form.
     Never automatic. The same in `NameOrPerson`.
   - **Lookalike note** per name, 300 ms after typing stops, from `lookalikes(index, name, anchorId)` minus people
     excluded by `excludedPeople` and minus names dismissed with "Bukan": info triple, `users` 20, 14/20
     `composer.lookalike` with `years` = " (" + lifespan + ")" or "" and `who` = " · " + the disambiguator words or
     "", outline 40 `composer.lookalike.use` and text `composer.lookalike.no`. "Pakai orang ini" turns **that row**
     into the existing person (tag `composer.names.inTree`, no gender, wafat or date controls). In Saudara, a match
     who already has parents shows `composer.sib.hasParents` and the outline button `composer.changeParents` instead.
   - **`BirthOrderField`**: label `composer.order.label`, the line `composer.order.after` (or `.first` with nobody
     before; `.rangeAfter`, `.range` for several names) and a text button `composer.order.change` that replaces the
     line by a `Select`: `composer.order.eldest`, `composer.order.afterOne` per child of `orderPlan().existing`,
     `composer.order.youngest`; it sets `position` 0, i + 1, or the length. Hidden while no name is typed.
8. **Pasangan fields** (spec-editor §4.3): `NameOrPerson` `composer.spouseName`; segmented `composer.spouseRole`
   (Suami, Istri; nothing chosen when the anchor has no gender, and then picking one shows the 14/20 line
   `composer.anchorGender` with `gender.male|female` in lower case); toggle chip `composer.deceased`; `DateInput`
   `composer.marriedOn` (`hintYear` = anchor's birth year + 25); segmented `composer.status`. "Bercerai" shows
   `DateInput` `composer.divorcedOn`; "Ditinggal wafat" shows `DateInput` `composer.endedOn` with the value of
   `marriageEndOf` and, while untouched and dated, the help `composer.sameAsDeath`. Both dates exact and end before
   start: field error `marriage.endBeforeStart`. For every ongoing marriage of the anchor: the block `composer.others`
   (label 14/600), glyph + `composer.others.row`, the same three-way segmented **without a value** (preset "Ditinggal
   wafat" only when that spouse is wafat), help `composer.others.ask`. A person already married to the anchor is
   excluded with a reason. When the typed name equals the name of a current spouse (`normalizeName`), an info note
   under the field says `marriage.already` with a text button `marriage.open` → `onEditMarriage`.
9. **Saudara fields** (spec-editor §4.4; `sharedParents`): two parents → segmented `composer.sib.label` (Kandung,
   Seayah, Seibu); one → the text `composer.sib.from`, help `composer.sib.oneParent`, and an optional `NameOrPerson`
   for the missing side; none → an info block `composer.sib.noParents` and the two parent fields of step 6 with
   "Mereka menikah". Then `NamesField` (label `composer.names.sibling`), then `RadioGroup` `composer.sib.age` (rows
   48: older, younger, unknown; default unknown) and `BirthOrderField`.
10. **`NameOrPerson`**: props `label`, `slot: PersonSlot`, `onChange(slot)`, `index`, `anchorId`, `exclude:
    Map<number, string>`, `inputRef?`, `enterKeyHint?`. An `Input` 48/16 that is also a combobox with `PersonPicker`'s
    row markup (export the row as `PersonOption` from `PersonPicker.tsx`). From 2 letters the list opens, `aria-label`
    `picker.inTree`, that text as its 14/600 heading, at most 5 rows from `searchPeople` (excluded people last, with
    their reason) and always a last row with `plus` 20: `picker.addNew` (the typed text), **highlighted by default**,
    so Enter means a new person. Choosing somebody: the field becomes the chip of `PersonPicker` step 2 and
    `slot.personId` is set. No match at all: no list.
11. **`FamilyPreview`**: props `diagram: PreviewDiagram`, `label: string` (the sentence, as `aria-label` with
    `role="img"`). One inline `<svg viewBox="0 0 320 136" width="320" height="136">` (height 168 when any new box is
    in the bottom row, 136 otherwise; on phone `width="100%"`), boxes 88 x 44 r 6, names 14/600 centred, at most two
    lines of words (measure with `canvasMeasure()` of `lib/card-fit.ts`, 76 px of text; the second line ends in "…"),
    full name in `<title>`. Top row y 0, x 48 and 184; between them, when `married`, two lines 1.5px at y 20 and 24
    from x 136 to 184; not married: nothing, and the stem becomes a bracket: 1.5px from the two bottom centres (92,44)
    and (228,44) down to y 56 and across. Stem x 160 from y 22 (married) or 56 to the bar y 68; drops to y 92. Bottom
    row x: one box 116; two 58, 174; three 0, 116, 232; with a "+n" box (32 wide, `--surface-2`, 14/600) at x 0 and
    the others from 40 with 8px gaps. Existing: fill and edge `--surface-2`, text `--ink-soft`. New: fill `--surface`,
    1.5px `--accent`, and a tag "Baru" (`composer.new`, 14/600, `--accent-tint`, `--link`, r 6, 24 tall) centred 8px
    under a bottom box, or 8px above a top box (then shift the drawing down by 32). Unknown: dashed 4 4 1.5px
    `--border-control`, `composer.unknown` in `--muted`. `mark: "adopted"`: an open ring r 4.25 on the drop 7px under
    the bar, filled with `--surface`; `"raised"`: the drop dotted 1 5. `locked`: a `lock` 16 before the name in new
    boxes. Lines `--line`. New boxes fade in over `--dur-state`; nothing else moves. Parents kind: the new people are
    in the top row, the anchor below. Desktop wraps it in a card: 1px `--border`, `--r-md`, padding 16, gap 16,
    heading `composer.preview` 14/600 `--muted`, the drawing, then the sentence 16/24 (or `composer.hint` in
    `--muted`).
12. **`ComposerFooter`**: props `preview: ComposerPreview`, `proposing`, `phone`, `submitting`, `refusal: string |
    null`, `onCancel`, `onSeePlans`. Built as the kit's `composerFooter`: desktop min-height 72, padding 12 16 12 24,
    gap 8, border-top 1px `--border`, `--surface`; phone padding 12 20 8 (plus `env(safe-area-inset-bottom)`),
    `--float-surface`.
    - The line: `<p aria-live="polite">` 14/20 `--ink-soft`, 2-line clamp, its text updated 300 ms after typing stops
      (the visible text updates at once; only the live region waits). Text: `refusal`, else `preview.sentence`, else
      `composer.hint` in `--muted`. Proposing adds " · " + `composer.willReview`. No motion.
    - Buttons: outline "Batal" and filled submit with `data-testid="composer-submit"`, 48 (phone 56, each `flex: 1`).
      `preview.canSubmit` false: without a reason `disabled`; with `preview.reason` or `refusal` `aria-disabled` and,
      for `preview.reason`, the reason line under the buttons (14/20 `--muted`, right, `aria-hidden`, referenced by
      `aria-describedby`); for a `refusal` the description is the footer line itself.
    - `preview.limit`: the submit is replaced by outline "Lihat paket" (`composer.seePlans` → the tree's billing page
      for the owner; for others the `UpgradeSheet`), and a notice (info triple, `info` 20) with `preview.limit.notice`
      sits at the end of the fields. No filled button then.
    - Desktop hint at the left, 14/20 `--muted`, `composer.saveHint` broken after "Ctrl + Enter" (on macOS "⌘ +
      Enter"), only when the submit's label has at most 12 characters.
    - `submitting`: `Button loading`, fields `readOnly`/`disabled`, Escape and "Batal" do nothing.
13. **Submitting.** `<form onSubmit>`: Enter in a one-line field submits; in a textarea Enter adds a line; Ctrl/⌘ +
    Enter submits anywhere in the form. In Orang tua, Enter in "Ayah" moves to "Ibu" (`enterKeyHint="next"`), Enter in
    the last field submits. `buildComposerChanges(state, family)` → `onSubmit(changes, preview.summary, note)`. On an
    error thrown by it: 402 → nothing (the `UpgradeSheet` is already open); rule codes and other 400s → the form alert
    (danger triple, `circle-alert` 20, 14/20, `role="alert"`, `tabindex="-1"`, focused) directly above the footer with
    `humanizeError(err, t)`, and the same text as `refusal`, until any field changes; network and 5xx → Task 25 (until
    then the same alert).
14. **Focus on opening:** child and sibling: the names textarea, except when `coParent === null` (the first radio);
    parent: the empty side, or `context.side`; spouse: the name; chooser: the first enabled card.

### 15.4 Acceptance
- Every state of BOARDS §6.1 frames 1-15 can be reached by hand with the Rahman seed and reads exactly as drawn.
- `grep -rn 'fetch(\|api\.' frontend/components/relative-composer` prints nothing (the workspace saves).
- `grep -rn 'GATES' frontend/components/relative-composer` shows the asuh gate; "Diasuh" is nowhere on screen.
- `npm run typecheck` passes.

### 15.5 Verify
```
cd frontend && npm run typecheck && npm test
```

## Task 16: One save path, and the composer wired into the workspace (Part D, commit 2)

### 16.1 What
Every add entry opens the composer; every save of the editor goes through one function that refetches once, shows one
toast and can undo (spec-editor §4.0, §6.5).

### 16.2 Where
`frontend/lib/undo.ts`, `frontend/lib/undo.test.mjs`, `frontend/components/workspace/views/ViewHeader.tsx` (new);
`frontend/components/workspace/{Workspace, PersonPanel, PersonSheet}.tsx`, `workspace.css`;
`frontend/components/relationship-form/AddRelativeForm.tsx` (deleted).

### 16.3 How
1. **View state** in `Workspace`:
   ```ts
   export interface PanelViewState {
     view: PanelView;
     kind?: RelativeKind;                  // composer; undefined = chooser
     context?: RelativeComposerProps["context"];
     anchorId?: number | null;             // composer; null = "untuk siapa?"
     relationshipId?: number;              // marriage, link
     requestId?: number;                   // review
     mode?: "edit" | "suggest" | "wafat";  // edit
   }
   ```
   with `openView(next)`, `closeView()` (back to `person`) and `dirtyRef`. Every way out of a dirty view (`openView`,
   `closeView`, selecting another card, switching the tree view, Escape, system Back, the ✕, "Batal", dragging the
   sheet down) first awaits `confirm({ title: t("dirty.title"), body: t("dirty.body"), cancelLabel: t("dirty.keep"),
   confirmLabel: t("dirty.discard"), danger: true })`; "Lanjut mengisi" is focused and keeps everything. (If `confirm`
   has no `cancelLabel`, add it to its input.) While a view is open it is one layer: `pushLayer(closeView)`.
2. **`ViewHeader`**: props `backLabel?: string`, `title?: string`, `onBack`, `onClose`. 56 tall, padding 0 4 0 8,
   border bottom 1px `--border`: a text button 48 (`chevron-left` 20 + the person's `fullName`, ellipsis, `aria-label`
   `view.back`) and, at the right, `IconButton close` labelled "Tutup". Both call `closeView`; the ✕ in the "untuk
   siapa?" view too.
3. **`PersonPanel`** renders the view in place of the person view, content swap opacity over `calc(var(--dur-enter) /
   2)` (DECISIONS §7.3: 120 ms), no slide, width stays 400. **`PersonSheet`**: `composer`, `edit`, `marriage` and
   `link` are a modal `BottomSheet detent="full"` over the person sheet; `review` is the person sheet itself at
   `half`, not modal. After a save the modal sheet closes (exit) and the person sheet stands at `half` (BOARDS §5.2
   P3).
4. **`openComposer(anchorId, kind?)`**: `anchorId === null` → `{ view: "composer", anchorId: null }`: `ViewHeader`
   without a back label, h3 `composer.whoFor`, `PersonPicker inline` with `recent` (the people selected this session)
   and `youId` (`tree.my_person`), footer outline "Batal"; choosing somebody selects them in the tree and continues
   with the chooser. With a person and no kind → the chooser; with a kind → the form. The context bar and the sheet
   footer pass their kind; the top bar's "Tambah orang" passes none; the empty groups' "Tambah" pass their kind.
   Ghosts (`id < 0`) never open it. `openComposer` takes an optional third argument `context` (the two-argument calls
   of phase 03 stay valid): a panel row for a missing parent ("Ibu belum diisi" with "Tambah") passes `{ side:
   "mother" }`, the "Anak dengan Rina" group's "Tambah", where phase 03 shows one, `{ coParentId }`. Leluhur's dashed
   slots on the canvas are not interactive (phase 02).
5. **Disabled entries:** replace phase 03's own computation of the context bar's and footer's `disabled` by
   `kindReasons(familyOf(selectedId, people, relationships), t)`.
6. **While a view other than `person` is open:** "Tambah orang" in the top bar is `variant="outline"` and the context
   bar is not rendered. The camera does not move for it: the `insets` phase 03 passes to `TreeView` already cover the
   panel.
7. **`saveChanges`** in `Workspace`, the only caller of `commit` in the workspace:
   ```ts
   async function saveChanges(changes: ChangeSet, opts: { summary: string; note?: string; pending?: string; after?: (r: CommitResult) => void }): Promise<CommitResult | null>
   ```
   (1) one `newIdempotencyKey()` per user action, kept for retries of the same form content; (2) `commit(...)`; an
   error is rethrown to the form; (3) phase 03's `refresh()`, which loads `/graph/` and the pending requests in
   parallel and sets them in one go (its `setState` calls sit together after the `await`, so React renders once); (4)
   `closeView()` without the dirty question; (5) no camera call: `TreeView` itself reveals a hidden new card with one
   move (phase 02, DECISIONS §12.17); (6) the toast: applied `opts.summary`, tone success; pending `opts.pending ??
   t("undo.pending", { summary })`, tone default with `clock`; action "Urungkan" (`common.undo`) → `undo(entry)`; (7)
   `undoStack = pushUndo(undoStack, entry)`. The submit button keeps its spinner until step 4.
8. **`lib/undo.ts`** (pure; imports `UNDO_WINDOW_MS` from `./changes.ts`):
   ```ts
   export interface UndoEntry { request: ChangeRequest; summary: string; at: number }
   export function pushUndo(stack: UndoEntry[], entry: UndoEntry): UndoEntry[]   // newest last, at most 20
   export function newestUndoable(stack: UndoEntry[], now: number): UndoEntry | null // pending at any age; applied < UNDO_WINDOW_MS
   export function dropUndo(stack: UndoEntry[], requestId: number): UndoEntry[]
   ```
   `undo(entry)`: `undoCommit(treeId, entry.request)`, then `refresh()`, then the toast `undo.done` (or `undo.partial`
   when the answer has `skipped_ops`), without an action; on an error the toast is `humanizeError`. Only the newest
   toast carries "Urungkan": showing a new one removes the action of the one before. Test: order, the 20 cap, 14:59 vs
   15:01 minutes, a pending entry of two hours, `dropUndo`.
9. **`--vv-bottom`**: while the phone composer or edit sheet is open, a `visualViewport` `resize`/`scroll` listener,
   throttled by `requestAnimationFrame`, sets `--vv-bottom` on the sheet to `max(0, innerHeight - vv.height -
   vv.offsetTop)px`; the footer uses `margin-bottom: var(--vv-bottom)`; removed on close. No transition.
10. Delete `AddRelativeForm.tsx`, import `RelativeKind` from `lib/composer.ts` everywhere, and delete the `addrel.*`
    and `quick.*` keys and the CSS classes nothing uses any more (`grep` each before deleting).

### 16.4 Acceptance
- `grep -rn 'AddRelativeForm' frontend --include='*.ts*' --exclude-dir=node_modules` prints nothing; `grep -rn
  'commit(' frontend/components/workspace` shows `saveChanges` and no other caller (the older dialogs still call it
  themselves until Parts E and F).
- As `demo`: Ahmad → "Anak" → "Gilang", Laki-laki, Enter in the date or Ctrl/⌘ + Enter: one `POST /change-requests/`
  in the network panel; Gilang arrives beside Fajar; Ahmad's card does not move on screen; the toast reads "Gilang
  ditambahkan sebagai anak Ahmad Rahman & Rina"; "Urungkan" removes him and says "Dibatalkan: …".
- As `budi`: the submit says "Kirim usulan" before anything is typed; after it a dashed "Usulan" card shows and the
  toast starts "Diajukan untuk ditinjau:"; "Urungkan" withdraws it.
- As `citra`: no "Tambah" control anywhere.
- Rina → "Orang tua" → "Pak Darmo", Enter, "Bu Darmi", Enter: two people, one couple, one request.
- Gita → "Saudara" → "Sari" without a parent's name: submit disabled with "Tulis nama ayah atau ibu mereka, walau
  hanya nama panggilan."
- 390 x 844 with the keyboard open (a real phone or Chrome's device mode with a docked keyboard): the submit is
  visible.
- With `prefers-reduced-motion` the new card is simply there.

### 16.5 Verify
```
cd frontend && npm test && npm run typecheck && npm run build
QA_PHASE=04 npm run qa -- --only workspace-ahmad,workspace-budi,workspace-citra
```

## Task 17: Gate row `composer-child` and screenshots (Part D, commit 3)

### 17.1 What
The composer under the gate (CONTRACTS §9.5).

### 17.2 Where
`frontend/qa/routes.mjs`, `docs/redesign/shots/04/`.

### 17.3 How
1. Add the row `composer-child`: path of `workspace-ahmad`; step: click `[data-testid="context-bar"]`'s "Anak" on
   `desktop`; on `phone` set the sheet to half (tap its handle) and click "Anak" in
   `[data-testid="sheet-add-footer"]`; wait for `[data-testid="composer"]`; type "Gilang" in the names field; as
   `demo`, theme light, from 04.
2. Full gate, then `QA_PHASE=04 npm run qa -- --copy-shots --only composer-child`.

### 17.4 Acceptance
- `Gate passed.`; on the row: `one-filled` counts one (the submit), `targets`, `text-size` and `axe` pass.
- The desktop shot agrees with `docs/redesign/reference/boards/Composer.jpg` frame 3 and the phone shot with frame 17:
  field order, sizes, the footer line.

### 17.5 Verify
```
cd frontend && QA_PHASE=04 npm run qa
```

---

## Part E: Edit, marriage, link and review views; archive; keys

- **Depends on:** Part D merged.  - **Branch:** `redesign/04-editor-views`.
- **Files touched:** new: `frontend/components/workspace/views/{EditView, MarriageView, LinkView, ReviewView}.tsx`,
  `docs/redesign/shots/04/edit-person.*`; rewritten: `frontend/components/person-form/PersonForm.tsx`,
  `frontend/components/relationship-form/MarriageForm.tsx`, `frontend/components/proposals/ClaimStrip.tsx`; changed:
  `components/workspace/{Workspace, WorkspaceDialogs, PersonPanel, PersonSheet, KeyboardHelp}.tsx`, `workspace.css`,
  `lib/i18n.tsx`, `lib/i18n-collab.ts` (old keys removed), `app/trees/[treeId]/person/[id]/page.tsx` (props only),
  `frontend/qa/routes.mjs`.
- **Size:** L (1.5 days), 5 commits.
- **What does not change here:** the Usulan page and its `ProposalCard` layout (phase 07); Riwayat (phase 07); the
  dialogs of Part F.

**Read (Part E):** CONTRACTS §5.2, §8.2 (`?usul=1`), §9.5; DECISIONS §3.4, §3.6, §3.8, §4.7, §4.8, §7.2-§7.4, §9 rows
4, 13, 14, 18, 34, §10 #14 and #15, §11.3 item 1, §11.9, §11.10, §11.13, §11.16, §11.18, §11.27, §12.7; spec-editor
§4.0, §4.5-§4.7, §4.11, §4.12, §4.14, §4.15, §4.18, §6.3, §7.1-§7.4, §8.1; BOARDS §5.1 (S5, S6), §6.2 frames 1-8 and
12, §6.3 frames 4, 6, 7, 9, 11, 12, 14; Next `01-app/03-api-reference/04-functions/use-search-params.md`.

**Rules that bite in Part E**
- `PersonForm` is also used by the person page until phase 07: keep it a form with props, not a view. `EditView` is
  the panel's frame around it.
- A viewer's own claimed person is edited with "Ubah data saya" and applied at once (`classify`), even though
  `my_write_mode` is null.
- Redacted fields never reach the form as "empty": for a living person with `_private_redacted`, suggestion mode shows
  only fields the viewer may see, and unchanged fields are never sent (`ChangeSet.updatePerson` diffs).
- `is_living: true` must go together with `death_date: null` (backend rule `living_with_death_date`).
- BOARDS Ubah frame 5 wins over spec-editor §4.11's "no confirm": disconnecting asks once, and "Urungkan" still works.

## Task 18: `EditView`: Ubah, Sarankan koreksi, Ubah data saya, Tandai wafat (Part E, commit 1)

### 18.1 What
One person form (spec-editor §4.6, BOARDS Ubah frames 1, 2, 12 and Usulan frame 9) in the panel and the phone sheet,
in three modes: edit, suggest, wafat.

### 18.2 Where
`frontend/components/person-form/PersonForm.tsx`, `frontend/components/workspace/views/EditView.tsx`, `Workspace.tsx`,
`PersonPanel.tsx`, `workspace.css`, `lib/i18n.tsx`, `app/trees/[treeId]/person/[id]/page.tsx`.

### 18.3 How
1. **`PersonForm`** props: `initial`, `mode: "edit" | "suggest" | "wafat"` = `"edit"`, `proposing?`, `own?: boolean`,
   `family?: ComposerFamily | null` (for the soft warnings), `submitLabel?`, `treeId`, `onSubmit(values, note)`,
   `onCancel?`, `onDirty?(dirty)`, `footer?: boolean` = `true`. `PersonFormValues` is unchanged; the person page keeps
   working (update its call). Fields in this order, gap 16, all primitives:
   1. `edit.name`: `Input`, required, `data-autofocus`; empty on submit → `edit.nameRequired`. The stored name
      exactly; the "Alm." chip of Task 15 step 7 shows under it when the name starts with such a prefix.
   2. `GenderChoice`.
   3. `Switch` `edit.living`. Off: `DateInput` `composer.deathDate`, "Tidak diketahui" while there is no date.
   4. `DateInput` `composer.birthDate` (`hintYear`: the older parent's birth year + 25, else this year − 40); `Input`
      `edit.birthPlace`, placeholder `edit.birthPlacePh`.
   5. Disclosure "Nama, gelar, dan urutan lahir" (`pf.namesSection`), closed, with a summary at the right 14 `--muted`
      (`edit.nth` when numbered, then the nickname, joined " · "): `pf.nickname`, `pf.birthOrder` as a stepper
      (`Input` 64 wide centred between two `IconButton`s 48 `edit.stepDown` (minus), `edit.stepUp` (plus); 1 to 30, or
      empty), `pf.titlePrefix`, `pf.titleSuffix`, `pf.marga`, `pf.otherNames` (comma-separated). Their `pf.*Hint`
      texts are help lines.
   6. Disclosure "Tempat dan makam" (the existing section key): `pf.origin…` "Kampung asal"; living: `pf.domicile`
      with `pf.domicileHint`; deceased: `edit.deathPlace`, `pf.burialPlace`, `pf.burialPlot`, `pf.burialCoords` with
      `pf.coordsHint`; a wrong coordinate → `pf.coordsInvalid` on blur.
   7. Disclosure `pf.cultureSection` "Agama dan suku" with `pf.cultureHint`: `pf.religion`, `pf.ethnicity`.
   8. `edit.photo` (not in suggest mode): `Avatar` 64 + outline 40 `edit.changePhoto` (or `edit.addPhoto`), a visually
      hidden `<input type="file" accept="image/*">` behind a real `<label>`; with a photo also text danger
      `edit.removePhoto` (`api.removeProfilePhoto`). It uploads at once (`api.setProfilePhoto`), outside the form's
      save. Offline: `aria-disabled` with `edit.photoOffline`.
   9. `form.notes` `Textarea` 4 rows. 10. Proposing or suggesting: `proposals.noteLabel`.
   A disclosure is a 48 tall row (`<button aria-expanded>`, `chevron-down` 20 that turns by `transform`,
   `--dur-state`), 1px `--border` below; opening snaps the height and fades the content (`--dur-state`). **Suggest
   mode** (Usulan frame 9): Nama, Tanggal lahir, Tempat lahir, Catatan untuk admin; nothing else; the help line
   `view.suggestHelp` under the title. Submit `edit.suggest`. **Wafat mode** (spec-editor §4.5): only
   `composer.deathDate` (starting on "Tidak diketahui"), `edit.deathPlace`, `pf.burialPlace` (placeholder "mis. TPU
   Ngagel"), `pf.burialPlot` (placeholder "Blok C-14"), and for each ongoing marriage the 14/20 line
   `edit.deathMarriage`. Submit `common.save`.
2. **Soft warnings** (edit mode, 14/20 `--pending` with `info` 16, under the birth field, never blocking):
   `edit.warnDeathFirst` (years compared); `edit.warnYoungParent` for a biological parent younger than 12 at the
   birth; `edit.warnOldMother` for a biological mother over 55. Ages from the two years, only when both dates exist
   and neither is `before`/`after`.
3. **Footer** (sticky, as `ComposerFooter` without the preview line): the 14/20 `--muted` note `edit.logged`
   (proposing: `edit.reviewed`; suggest: none) at the left, outline "Batal", filled `edit.save` (proposing
   `composer.submit.propose`). Nothing changed: the submit is `aria-disabled` with the reason `edit.nothingChanged`.
   The phone footer: buttons 56, the note above them. Ctrl/⌘ + Enter submits.
4. **`EditView`**: `ViewHeader`; h3 `view.editPerson` / `view.suggest` / `view.death`; the form. Save through
   `saveChanges` with `new ChangeSet().updatePerson(person, values)`; living again clears `death_date`,
   `death_date_precision` ("exact"), `death_place`, `burial_place`, `burial_plot`, `burial_lat`, `burial_lng`. Toasts:
   `edit.done`; wafat `edit.deathDone`. A field error from the server (`fieldErrors`) goes under its field, opens the
   disclosure that holds it and focuses it.
5. **Entries:** panel "Ubah" (and key `U`) → `openView({ view: "edit" })`; Pembaca "Sarankan koreksi" → `mode:
   "suggest"` (it replaces phase 03's link to the person page); the claimed person of a member without edit rights:
   "Ubah data saya" → `mode: "edit"`, `own`; `⋯` "Tandai wafat" → `mode: "wafat"`. `⋯` "Tandai masih hidup" →
   `confirm` (`edit.livingTitle`, `edit.livingBody`, button `edit.markLiving`) → the same clearing change, toast
   `edit.livingDone`.
6. **`?usul=1`** with `?p=`: in the workspace's first-selection effect (phase 03 reads `location.search` there), when
   the person exists: `openView({ view: "edit", mode: canEdit ? "edit" : "suggest" })`, and `usul` is removed from the
   URL with the call of 03 Task A2.3 step 7: `window.history.replaceState({ silsilahDepth:
   window.history.state?.silsilahDepth ?? 0 }, "", "?p=" + id)`, never with `null` (`lib/layers.ts` keeps its count there).

### 18.4 Acceptance
- "Ubah" on Ahmad: the caret is in "Nama"; "Simpan perubahan" is disabled with "Belum ada yang diubah."; change the
  name: enabled; Escape asks "Buang perubahan?".
- H. Bapak Rahman: "Tempat dan makam" shows "TPU Karet Bivak" and, with two disclosures open, every field can be
  scrolled above the sticky footer.
- A death date before the birth date, both exact: the server's "Tanggal wafat tidak boleh sebelum tanggal lahir."
  stands under "Tanggal wafat"; nothing is lost.
- "Tandai wafat" on Rina without a date: her card gets the double frame and "wafat, tahun belum diisi"; the request's
  payload has no `death_date`. Undo brings her back.
- `/trees/{tree}?p={Dewi}&usul=1` as `citra` opens "Sarankan koreksi untuk Dewi Rahman, S.Pd."; sending it gives one
  pending request of kind `suggestion`.
- `grep -rn 'type="date"' frontend/components frontend/app` prints nothing new from this phase (reunions and staff
  keep theirs until 09).

### 18.5 Verify
```
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 19: `MarriageView` and `LinkView` (Part E, commit 2)

### 19.1 What
Editing a marriage, and what kind of parent-child link it is, from the panel's rows (spec-editor §4.11, §4.14, §4.15,
§4.18; BOARDS Ubah frames 3-6).

### 19.2 Where
`components/workspace/views/{MarriageView, LinkView}.tsx`, `components/relationship-form/MarriageForm.tsx` (the
fields), `PersonPanel.tsx`, `WorkspaceDialogs.tsx`.

### 19.3 How
1. **Entry:** in the person view, for members with a write mode (or `edit` rights), a `PersonRow` of "Orang tua",
   "Pasangan" and "Anak" gets `trailing` = `IconButton kind="more"` (40 on a fine pointer, 48 else), labelled "Pilihan
   untuk {name}", opening a `Menu`: spouse "Ubah pernikahan" (`marriage.open`), parent and child "Ubah hubungan"
   (`link.open`). Pending links (ghosts) have none. Saudara rows have none (their link is through the parents).
2. **`MarriageForm`** (fields only): props `start`, `end`, `status`, `a: Person`, `b: Person`, `onChange`, used by
   `MarriageView` and Task 24. `DateInput` `marriage.start`; segmented `composer.status`; not "Masih menikah":
   `DateInput` `marriage.end.divorce` or `marriage.end.death`. "Ditinggal wafat" with an empty end takes the wafat
   partner's death date and shows `composer.sameAsDeath`. Both partners living and "Ditinggal wafat": a line
   `marriage.who` with two toggle chips `marriage.whoDied` (one choice); it adds `update_person { is_living: false }`
   for that person to the bundle. Both dates exact, end first: `marriage.endBeforeStart`, save blocked.
3. **`MarriageView`**: `ViewHeader`; h3 `view.marriage` (names without titles: `person.name`); the form; footer: text
   danger `marriage.remove` at the left, outline "Batal", filled "Simpan" (`common.save`; "Kirim usulan" when
   proposing; disabled with `edit.nothingChanged`). On phone the danger button stands above the footer's two buttons,
   full width. Rujuk (DECISIONS §10 #15): setting "Masih menikah" clears `end_date`, its precision and `end_reason`.
   Save: `updateRelationship(rel, …)`; toast `marriage.done`. `marriage.remove` → `confirm` (`marriage.removeTitle`,
   `marriage.removeBody`, button `marriage.remove`, danger) → `unlink(rel.id)`; toast `marriage.removed`.
4. **`LinkView`**: h3 `view.link`; segmented `link.kind` (Kandung, Angkat, Diasuh gated); when the other recorded
   parent of the child has the same kind of link: `Checkbox` `link.both`, on; the line `link.nth` (from `orderPlan`'s
   display order); outline buttons `link.changeParents` (opens "Ganti orang tua", Task 23) and `link.order` (opens
   "Urutan lahir"); text danger `link.remove`; footer outline "Batal" + filled "Simpan", disabled with
   `edit.nothingChanged` until the kind changes. Leaving for another dialog closes this view first. Save:
   `updateRelationship(rel, { is_biological, nonbio_kind })` for one or two links; toast `link.done.{kind}` with `of`
   = the parents joined " & ". `link.remove` → `confirm` (`link.removeTitle`, `link.removeBody`, `link.removeYes`,
   danger) → `unlink`; toast `link.removed`, plus " " + `link.alone` when somebody is left without any link.
   `error.msg.relationship_gone` → refresh and close, with that text as the toast.
5. **Trusted Kontributor** (`my_write_mode === "trusted"`): under each remove button the 14/20 `--muted` line
   `link.needsReview`; the result toast is the pending one.
6. Undo is the revert of the request, which restores every data field (`DATA_FIELDS`), precision and reason included.
7. Remove the old `MarriageForm` modal and `disconnectRel`'s toast from `WorkspaceDialogs.tsx`/`Workspace.tsx`, and
   the keys `marriage.title|edit|end|status*|reason*` and `feedback.disconnected` if nothing else uses them.

### 19.4 Acceptance
- Ahmad → Nadia `⋯` "Ubah pernikahan": 1 Juni 1990, "Bercerai", 15 Maret 2001, as frame 3. H. Bapak Rahman → Hj. Ibu
  Siti: "Sama dengan tanggal wafat H. Bapak Rahman." as frame 4.
- Remove Ahmad and Nadia's marriage, "Urungkan": the link is back with `end_reason: "divorce"` and both dates.
- Uji 4: Putri → Nur `⋯` → "Angkat" with the checkbox on → two ops, one request.
- As `citra` no row has `⋯`.

### 19.5 Verify
```
cd frontend && npm test && npm run typecheck
cd ../backend && .venv/bin/python manage.py test proposals
```

## Task 20: `ReviewView` and "Ini saya" (Part E, commit 3)

### 20.1 What
Deciding on a proposal beside the person it is about (BOARDS Workspace S5 and S6, Usulan frames 4, 6, 7, 14), and
claiming your own profile (Usulan frames 11, 12).

### 20.2 Where
`components/workspace/views/ReviewView.tsx`, `components/proposals/ClaimStrip.tsx`, `Workspace.tsx`,
`PersonPanel.tsx`, `PersonSheet.tsx`, `workspace.css`.

### 20.3 How
1. **Which person, which view:** selecting a ghost, or "Tinjau"/"Lihat" in the notice row, the Kotak masuk or the
   pending strip, opens `{ view: "review", requestId }` (it replaces the `ProposalCard` phase 03 put there). On phone:
   the person sheet at `half`. The ghost stays selected and the top bar's "Tambah orang" is outline.
2. **Content**, gap 16: `StatusPill status="pending"` "Menunggu persetujuan"; h3 `proposalTitle(cr, t, people)`; 14/20
   `--muted` `review.from` (`author_name`, the role word of `role.*`, `relativeTime`) or, for one's own,
   `review.mine`; for a new person one 16/24 line with the relation and the missing parent ("Anak Citra · orang tua
   lainnya belum diisi", `review.parentMissing` with `side` = "orang tua lainnya"); the op rows: 14/20 label, 16/24
   value, new people `Nama: …`, `Jenis kelamin: …`, `Lahir: …` (`day` with its precision), edits as old value struck
   through on `--surface-2`, `arrow-right` 16, new value on `--success-tint` in `--success`, each with a visually
   hidden "dari" / "menjadi"; `review.note` in a box (`--surface-2`, `--r-md`, padding 12 16); the thread
   (`cr.comments`: author 14/600, text 16/24). Build the rows from the functions `ProposalCard.tsx` already has; move
   the shared ones into `components/proposals/op-rows.tsx` and let both import it.
3. **Reviewer** (`tree.my_can_review`, not the author of a pending one under approval): footer filled `check`
   `review.approve`, outline danger `review.reject`, `IconButton more` with `review.editApprove`, `review.keepAlt`
   (second line `review.keepAltHint`), `review.ask`. Phone: "Setujui" 56 full width; below it outline danger "Tolak",
   outline "Tanya dulu" and the `⋯` in one row.
   - Approve: `api.approveChangeRequest(treeId, cr.id)`; then one `refresh()`: `TreeView` recognises the ghost that
     became real and plays the approval itself (phase 02, nothing to pass); the real person becomes the selection,
     person view; toast `review.approved` + "Urungkan" (`undoCommit`; the reviewer may always revert).
   - Reject: `Dialog width={440}` `review.rejectTitle`, `Field` `review.rejectLabel` (textarea 3 rows, required:
     `error.msg.reject_reason`'s text when empty), outline "Batal", outline danger `review.rejectYes`; toast
     `review.rejected`, tone default; selection → the anchor person.
   - Edit, then approve: the values become fields (`Input`, `GenderChoice`, `DateInput`) in place, "Setujui" sends
     `edits` = `{ [op.id]: payload }`.
   - Keep as another version: `api.keepAsAlternative`; toast `review.keptAlt`. Offer it only for a request whose ops
     are all `update_person`.
   - Ask: a textarea `review.askLabel` (or `review.replyLabel` for the author) with outline `review.send`; it posts a
     comment and keeps the view open.
4. **Author:** outline `review.editMine` (the same in-place fields; saves with `PATCH /change-requests/{id}/`, the
   existing `services.replace_ops`; add `api.updateChangeRequest(treeId, id, ops)` if it is missing; button
   `review.saveMine`, toast `review.savedMine`), outline danger `review.withdraw` → `confirm` (`review.withdrawTitle`,
   `review.withdrawBody`, `review.withdraw`, danger) → toast `review.withdrawn`; text `review.remind`:
   `https://wa.me/?text=` + the encoded `review.remindText` with the URL `/trees/{id}/usulan`, opened in a new tab
   with `rel="noopener"`.
5. **Claim** (`ClaimStrip`, rewritten): shown under the panel's actions only when the person is living, unclaimed,
   real, and the member has no profile and no waiting claim: outline 48 `user-check` `claim.button` → `confirm`
   (`claim.title`, `claim.body`, `claim.yes`, not danger: filled) → `api.claimPerson`; toast `claim.doneFor` or
   `claim.sent`. Waiting: `clock` 16 + `claim.pending` 14/20 `--pending`. One's own: `Tag` with `user-check`
   `claim.you`, and in `⋯` `claim.release` → `confirm` (`claim.releaseTitle`, `claim.releaseBody`, `claim.releaseYes`)
   → `api.unclaimPerson`, toast `claim.released` with "Urungkan" (claims again). The notice "Yang mana Anda di pohon
   ini?" opens `PersonPicker` in a `Dialog width={440}` with living, unclaimed people only, then the same confirm.

### 20.4 Acceptance
- As `demo`: notice "Tinjau" → Kirana, reading exactly as S5; "Setujui" → her card turns solid in place, "Disetujui"
  chip, toast "Disetujui: Tambah anak Citra: Kirana"; "Urungkan" brings the request's effect back out.
- As `budi`: the same ghost shows "Diusulkan oleh Anda", "Ubah usulan", "Tarik usulan", and neither "Setujui" nor
  "Tolak".
- "Tolak" without a reason keeps the dialog open with the field's error.
- One filled button in every state of the view.
- `grep -rn 'Hourglass' frontend/components/proposals frontend/components/workspace` prints nothing (pending is
  `clock`).

### 20.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 21: Archive and restore, the panel menu, and the editing keys (Part E, commit 4)

### 21.1 What
`⋯` in its final order, archiving with undo, the archive list, and the keyboard for people who edit a lot (spec-editor
§2.5, §4.7, §8.1).

### 21.2 Where
`components/workspace/ArchivedDialog.tsx` (new), `Workspace.tsx`, `WorkspaceDialogs.tsx`, `PersonPanel.tsx`,
`KeyboardHelp.tsx`.

### 21.3 How
1. **`⋯` menu**, in this order (phone: the menu sheet). Pemilik and Kontributor with a write mode: "Tandai wafat" or
   "Tandai masih hidup"; "Ganti orang tua…"; "Urutan lahir…" (only with two or more children); "Gabungkan duplikat…";
   phase 03's "Ciutkan anak" and, for the owner, "Jadikan garis keturunan utama" / "Lepaskan sebagai garis utama";
   "Lepaskan profil saya" (own); separator; `archive.menu` (danger text); owner: `archive.delete` (danger text). Hints
   14/20: "trusted" on `archive.menu` and "Gabungkan duplikat…" `archive.needsReview`; "propose" on every item that
   writes `archive.proposes`. Pembaca: none of these.
2. **Archive** (`archive_person`, no question): `saveChanges(new ChangeSet().archive(id), { summary:
   t("archive.done"), pending: t("archive.pending") })`; the selection moves to the first parent, else the first
   spouse, else nobody, in the same state change as the refreshed graph. "Urungkan" restores and selects the person
   again.
3. **`ArchivedDialog`** (`Dialog` 560, opened by the top bar's `⋯` entry and `?panel=arsip`): `archive.title`, intro
   `archive.intro`; rows 64, 1px `--border` between: `GenderGlyph` 24, name 16/600 + " · " + years, second line
   `archive.when`, then outline 40 `archive.restore` and, for the owner, text danger `archive.delete`. "When" and
   "who" come from the newest approved request with an `archive_person` or `merge_person` op on that person
   (`api.listChangeRequests(treeId, { status: "approved", limit: 200 })`, loaded when the dialog opens;
   `relativeTime`, `author_name`); without one the second line is left out. Empty: `archive.empty`. Footer outline
   "Tutup". Phone: the two buttons go under the text. Restore: `new ChangeSet().restore(id)`; toast `archive.restored`
   with the action `archive.show` (select, centre, close); the row leaves the list. Delete: `confirm`
   (`archive.deleteTitle`, `archive.deleteBody`, `archive.delete`, danger; "Batal" focused) → `api.deletePerson`;
   toast `archive.deleted` without an action.
4. **Keys** in phase 03's `keydown` listener (same early returns: a text field, an open dialog or menu, a modifier),
   for members with a write mode and a real selected person: `T` chooser with the last kind preselected
   (`silsilah_composer_kind`), `O` `P` `A` `S` the composer's kinds (a disabled kind does nothing), `U` edit, `W`
   wafat, `Delete` and `Backspace` archive. `Ctrl/⌘ + Z` (not in a text field): `newestUndoable(undoStack,
   Date.now())` → `undo`, else the toast `undo.nothing`. Add their rows to `KeyboardHelp` under "Mengubah pohon" with
   the words of spec-editor §8.1 ("Tambah keluarga" for `T`), and "Ctrl/⌘ Enter · Simpan".

### 21.4 Acceptance
- With focus on Eka's card, Delete: she leaves with the leaving motion, Ahmad is selected, the toast says "Eka
  diarsipkan"; Ctrl/⌘ + Z brings her back with both parents.
- As `budi` the toast is the pending one and Eka stays.
- The archive list shows "diarsipkan … oleh Dewi"; "Pulihkan" works; nothing in it is filled.
- Typing "a" inside the composer's name field never opens another composer.

### 21.5 Verify
```
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 22: Gate row `edit-person` and screenshots (Part E, commit 5)

### 22.1 What
The edit view under the gate (CONTRACTS §9.5).

### 22.2 Where
`frontend/qa/routes.mjs`, `docs/redesign/shots/04/`.

### 22.3 How
1. Add `edit-person`: path of `workspace-ahmad`; step: click the button "Ubah" in `[data-testid="person-panel"]`
   (phone: `[data-testid="person-sheet"]`); wait for the field "Nama"; as `demo`, light, from 04.
2. Full gate; `QA_PHASE=04 npm run qa -- --copy-shots --only edit-person,workspace-ahmad,workspace-citra`.

### 22.4 Acceptance
- `Gate passed.`; the desktop shot agrees with `docs/redesign/reference/boards/Ubah.jpg` frame 1 and the phone shot
  with frame 12; `workspace-citra` shows "Sarankan koreksi" as Composer frame 16.

### 22.5 Verify
```
cd frontend && QA_PHASE=04 npm run qa
```

---

## Part F: Dialogs, retries and the guided start

- **Depends on:** Part E merged.  - **Branch:** `redesign/04-onboarding`.
- **Files touched:** new: `frontend/lib/{save-retry, form-draft, guided}.ts`, `frontend/lib/save-retry.test.mjs`,
  `frontend/lib/guided.test.mjs`, `docs/redesign/shots/04/onboarding.*`; rewritten:
  `components/relationship-form/{ChangeParentsForm, BirthOrderForm, RelationshipForm, MergeForm}.tsx`,
  `components/onboarding/GuidedStart.tsx`; changed: `components/workspace/{Workspace, WorkspaceDialogs,
  SaveStatus}.tsx`, `components/relative-composer/RelativeComposer.tsx`, `components/workspace/views/EditView.tsx`,
  `components/ui/Dialog.tsx` (width 640), `lib/{api, changes}.ts`, `lib/i18n.tsx`, `lib/i18n-collab.ts`,
  `workspace.css`, `app/globals.css`, `frontend/qa/{routes, fixture}.mjs`.
- **Size:** L (1.5 days), 5 commits.
- **What does not change here:** `DataPanel` ("Impor & ekspor"), `ShareLinksPanel`, rename and places dialogs; the
  "Buat pohon baru" dialog on `/trees` (phase 07 writes `?mulai=`).

**Read (Part F):** CONTRACTS §5.1 row 13, §8.1 (`silsilah_form_draft`), §8.2 (`?mulai=`), §9.5, §9.6; DECISIONS §7.2,
§7.3, §9 rows 5, 13, 29, 33, §11.9-§11.11; spec-editor §4.8, §4.9, §4.13, §4.16, §6.3, §6.6, §6.7, §9.1, §9.4; BOARDS
§6.2 frames 8, 9, §6.4 frames 2-7, 13, 14; Next `01-app/03-api-reference/04-functions/use-offline.md`.

**Rules that bite in Part F**
- In one bundle every unlink stands before any link ("Ganti orang tua").
- A retry sends the **same** bundle with the **same** key. A form that is retrying is read-only: changed content under
  an old key would be thrown away by the server, and under a new key could be saved twice.
- `sessionStorage["silsilah_form_draft"]` may hold private data: it is written only when a 401 sends the reader to the
  login, read once, and removed.
- The guided start never runs on a tree that already has people, and never shows while the tree is loading.

## Task 23: "Ganti orang tua" and "Urutan lahir" (Part F, commit 1)

### 23.1 What
Moving a child to other parents, and ordering children, in dialogs that work by mouse, finger and keyboard
(spec-editor §4.8, §4.9).

### 23.2 Where
`components/relationship-form/{ChangeParentsForm, BirthOrderForm}.tsx`, `WorkspaceDialogs.tsx`, `Workspace.tsx`.

### 23.3 How
1. **`ChangeParentsForm`** in `Dialog` 560, title `changeParents.titleFor`, body gap 16: one line per recorded kind
   (`changeParents.nowBio|nowAdopted|nowRaised`, names joined " & ") or `changeParents.none`; segmented
   `composer.linkLabel` (Kandung, Angkat, Diasuh gated; starts on the kind the child has, Kandung first);
   `PersonPicker` `changeParents.pick` with `couples`: every two people married in the tree or sharing a child, label
   "{a} & {b}", meta their children's count in words ("3 anak"), found by either name (search both people, keep the
   couple's best rank), group `picker.couples`, then `picker.singles` for single people; excluded: the child's
   descendants (`picker.no.descendant`) and spouses (`picker.no.already`), listed in a closed disclosure
   `picker.impossible` at the end of the list. A text button `changeParents.pickTwo` switches to two pickers
   `composer.father` and `composer.mother` and the `Switch` `composer.married` (only when they are not married yet;
   off), and back (`changeParents.pickCouple`). Help `changeParents.hint`. Footer outline "Batal", filled
   `changeParents.submit` (disabled until somebody is chosen; "Kirim usulan" when the mode proposes or is trusted,
   with `link.needsReview`). Ops: `unlink` every parent link of **that kind** whose parent is not chosen; then `link`
   each chosen parent not yet linked (`is_biological`, `nonbio_kind`); then the marriage if asked. A chosen parent
   already linked with another kind is updated (`updateRelationship`) instead. Toast `changeParents.doneFor`.
2. **`BirthOrderForm`** in `Dialog` 560, title `order.title`, under it `order.sub` (one parent, or "{a} & {b}") 14/20
   `--muted`; `order.intro`; an `<ol>` of rows 64, gap 4, 1px `--border`, `--r-md`, `--surface`: a grip button 48
   (`grip-vertical` 20, `touch-action: none`, `aria-label` `order.grip`), the number 16/600 tabular, `GenderGlyph` 24,
   name 16/600 with the birth year 14, `order.from` 14 `--muted` when the children have different other parents, then
   two `IconButton`-sized buttons 40/48 `chevron-up` `order.up`, `chevron-down` `order.down` (disabled at the ends).
   - Pointer: press on the grip lifts the row (`--shadow-float`, no scale); it follows the finger by `transform`; the
     others move by FLIP over `--dur-move` `--ease-move`; release drops. The list scrolls when the pointer is within
     48px of its edge.
   - Keyboard on the grip: Space lifts, Up/Down move, Space drops, Escape restores and does **not** close the dialog;
     each step is said in an `aria-live="assertive"` region (`order.lifted`, `order.at`, `order.dropped`).
     `order.up`/`order.down` keep the focus on the same button.
   - Start order: `displayOrder` of `lib/birth-order.ts`; first focus on the first grip. "Kembar" (twins) is phase 08:
     nothing is shown while `GATES.kembar` is false, but two children who share a number keep sharing it while they
     stay neighbours.
   - Footer: outline "Batal", filled `order.save`, enabled when the order changed or nobody has a number yet (then the
     help line `order.never`). Ops: `update_person { birth_order }` where it changes. Toast `order.doneFor`.
3. Both are dirty-guarded by `Dialog isDirty` and saved through `saveChanges` (which closes the dialog).

### 23.4 Acceptance
- Uji 4, Putri with two biological and two adoptive parents: changing "Angkat" keeps Tono and Sari as they are.
- Uji 9 (600 people): typing "putra 1" in the couple picker answers within 100 ms (Performance panel, 4x CPU
  slowdown).
- Ahmad's children: lift Eka with Space, Up twice, Space, "Simpan urutan": Eka is "anak ke-2"; the tree follows.
- Changing a parent and sending gives one request whose ops list every `delete_relationship` before the first
  `create_relationship`.
- `grep -n '<select' frontend/components/relationship-form/*.tsx` prints nothing.

### 23.5 Verify
```
cd frontend && npm test && npm run typecheck
```

## Task 24: "Hubungkan dua orang" and "Gabungkan data ganda" (Part F, commit 2)

### 24.1 What
Linking two people already in the tree as a sentence, and merging a duplicate with the choices side by side
(spec-editor §4.13, §4.16; BOARDS Ubah frame 9).

### 24.2 Where
`components/relationship-form/{RelationshipForm, MergeForm}.tsx`, `WorkspaceDialogs.tsx`, `components/ui/Dialog.tsx`,
`app/ui.css`.

### 24.3 How
1. **`RelationshipForm`** in `Dialog` 560, `connect.title`: `PersonPicker` `connect.first` (filled with the selected
   person); the word `connect.is`; segmented `connect.parent` · `connect.child` · `connect.spouse`; the word
   `connect.of`; `PersonPicker` `connect.second`. Then for parent and child the kind segmented (`composer.linkLabel`),
   for a spouse `MarriageForm`. A preview line 14/20 `--ink-soft`: `composer.s.parent` with the parent's name,
   "{ayah|ibu|orang tua} {kind}" and the child, or `connect.previewMarried`. Checked before sending, as the form alert
   with the server's own texts (`error.self_link`, `error.duplicate_link`, `error.cycle`, `error.too_many_parents`,
   `error.direct_line_spouse`, vars `a`, `b`, `child`, `kind_word`), using `buildPersonIndex` and `reach`. Footer
   outline "Batal", filled `connect.submit`; toast `connect.done`.
2. **`Dialog`** takes `width?: 640 | 560 | 440` (640 only for merging).
3. **`MergeForm`** in `Dialog` 640, `merge.title`. Keep today's logic (which copy stays, `COMPARED`, `CARRIED`, the
   ops: `updatePerson` on the kept person first, then `merge`), and change what is shown:
   - `PersonPicker` `merge.sameAs` (filled with `initialOther` or the likeliest duplicate); impossible people are
     excluded with a reason and gathered under `merge.impossible`: ancestors and descendants `merge.no.line`; spouses
     `merge.no.spouse`; both claimed by different accounts `merge.no.accounts`; siblings whose birth years are both
     known and differ and whose names share no word `merge.no.sibling`.
   - Two cards side by side (gap 16; below 760 stacked): heading `merge.this` / `merge.copy` 14/600; glyph 24, name
     16/600, `merge.childOf` or `merge.noParents`, `merge.links`, `merge.account` or `merge.noAccount`, and a
     `RadioCardGroup` option `merge.keep` in each (one group, the claimed one by default).
   - `merge.differ`, then per differing field a row: label 14/600 and two `RadioCard`s side by side (min 160 wide,
     value 16/24, wraps; below 760 stacked full width). Dates through `day()`, gender by word, the photo as two
     `Avatar` 64.
   - `merge.filled`, `merge.manyParents` (when the kept person ends with more than two biological parents), then
     `merge.summary` 16/24.
   - Footer outline "Batal", filled `merge.submit`; trusted and proposing: "Kirim usulan" + `link.needsReview`. Toast
     `merge.doneInto`; the kept person becomes the selection.
4. Delete the keys `relform.*`, and the old `merge.*` and `changeParents.*`, `order.*` keys no component uses (`grep`
   each).

### 24.4 Acceptance
- A duplicate "Citra Rahman" (child of Nadia only, born 1994): "Nama" shows "Citra" and "Citra Rahman" side by side at
  16 px, as frame 9; merging leaves one Citra with both parents; "Urungkan" brings the copy back.
- "Budi" stands under "Tidak bisa digabung" for Citra.
- Ahmad "adalah" Anak "dari" Budi: the alert says "Budi tidak bisa menjadi orang tua Ahmad Rahman, karena Ahmad Rahman
  sudah tercatat sebagai leluhur Budi." before any request.
- `grep -rn 'accent-color' frontend/components/relationship-form` prints nothing.

### 24.5 Verify
```
cd frontend && npm test && npm run typecheck
cd ../backend && .venv/bin/python manage.py test proposals
```

## Task 25: Retry, offline and the kept draft (Part F, commit 3)

### 25.1 What
A save that meets a dead connection waits and tries again without ever doubling; a session that ended does not eat
what was typed (spec-editor §6.6, §6.7, §9.4; BOARDS Mulai frames 13, 14).

### 25.2 Where
`frontend/lib/save-retry.ts`, `frontend/lib/save-retry.test.mjs`, `frontend/lib/form-draft.ts` (new);
`frontend/lib/{api, changes}.ts`, `components/workspace/{Workspace, SaveStatus}.tsx`, `RelativeComposer.tsx`,
`EditView.tsx`.

### 25.3 How
1. **`lib/save-retry.ts`** (pure):
   ```ts
   /** Wait before try n (1 = the first retry): 2, 4, 8, 16 s, then every 30 s. */
   export function retryDelay(n: number): number {
     return n <= 4 ? 2000 * 2 ** (n - 1) : 30000;
   }
   /** Only a request that may never have arrived is sent again: no answer, or a server error. */
   export function isRetryable(err: unknown): boolean {
     const status = (err as { status?: number } | null)?.status;
     return status === undefined ? err instanceof TypeError : status === 0 || status >= 500;
   }
   /** "Coba sekarang" in the top bar. */
   export const RETRY_EVENT = "silsilah:save-retry";
   ```
   Test: delays 2000, 4000, 8000, 16000, 30000, 30000; retryable: `new TypeError("Failed to fetch")`, `{status: 503}`,
   `{status: 0}`; not: `{status: 400}`, `{status: 402}`, `{status: 409}`, `new Error("x")`. (If phase 00's `ApiError`
   reports a network failure in another way, extend `isRetryable` and its test to that shape.)
2. **`saveChanges`** (Task 16): a retryable error starts a loop instead of rethrowing: wait `retryDelay(n)`, or until
   the window's `online` event or `RETRY_EVENT`, then `commit` with the same bundle, note and key. Success goes on
   exactly as a normal save. A non-retryable answer ends the loop and is rethrown to the form. While looping,
   `SaveEventDetail.phase` is `"retrying"` (add it in `lib/changes.ts`, exported `announceSave`), a `beforeunload`
   handler asks before leaving, and phase 03's 60-second refresh is paused. Only one loop at a time; a second save
   waits for the first.
3. **`SaveStatus`**: `"retrying"` shows `circle-alert` 16 in `--danger`, `save.retrying`, and a text button `save.now`
   that dispatches `RETRY_EVENT`; `navigator.onLine === false` keeps "Tidak ada koneksi". On a phone this chip has its
   words too.
4. **Forms** (composer, `EditView`, `MarriageView`, `LinkView`, the dialogs) get `saving: "idle" | "sending" |
   "retrying"`: while retrying, the fields are read-only, the submit shows its spinner, and the form alert reads
   `save.offlineForm` (when `!navigator.onLine`) or `save.serverForm`, with an outline 40 "Coba lagi" (`common.retry`)
   that dispatches `RETRY_EVENT`. "Batal" asks the dirty question; "Buang" stops the loop.
5. **`lib/form-draft.ts`**: `registerDraft(get: () => unknown | null): () => void` (the open form), `keepDraft(path:
   string)` (writes `{ path, at, view, values }` to `sessionStorage["silsilah_form_draft"]`), `takeDraft(path): {
   view; values } | null` (same path, younger than one hour; removes the key either way). `lib/api.ts` calls
   `keepDraft(location.pathname)` on a 401 just before it leaves for `/login`. `Workspace`, once ready: `takeDraft` →
   select its person, `openView(view)` with the values as the form's initial state, toast `save.draftBack`. Files and
   photos are not kept.

### 25.4 Acceptance
- Chrome offline, Ahmad → "Anak" → "Gilang", submit: the alert reads "Tidak ada koneksi. Isian Anda masih di sini.";
  back online: within a second Gilang is in the tree **once** and the form closes by itself.
- Stop the QA backend, submit, start it again: the top bar says "Belum tersimpan, mencoba lagi", then "Tersimpan"; one
  `ChangeRequest` row.
- Delete `localStorage.silsilah_token` with a half-filled composer and submit: after signing in again the composer is
  open with the same names, and `sessionStorage.silsilah_form_draft` is gone.
- `grep -rn 'useOffline' frontend/app frontend/components frontend/lib` prints nothing.

### 25.5 Verify
```
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 26: `GuidedStart`, the first family (Part F, commit 4)

### 26.1 What
The first minutes of an empty tree: a card asks one question at a time while the tree grows behind it (spec-editor
§9.1, BOARDS Mulai frames 2-7).

### 26.2 Where
`frontend/lib/guided.ts`, `frontend/lib/guided.test.mjs` (new); `components/onboarding/GuidedStart.tsx`,
`Workspace.tsx`, `WorkspaceDialogs.tsx`, `workspace.css`, `app/globals.css`, `lib/i18n.tsx`.

### 26.3 How
1. **`lib/guided.ts`** (pure, tested):
   ```ts
   export type GuidedMode = "me" | "other" | "elder";
   export type GuidedStep = "first" | "parents" | "fatherParents" | "motherParents" | "siblings" | "spouse" | "children";
   /** The steps still shown, given which parents were named (null = not asked yet: both are assumed). */
   export function guidedSteps(mode: GuidedMode, father: boolean | null, mother: boolean | null): GuidedStep[] {
     if (mode === "elder") return ["first", "spouse", "children"];
     const named = father !== false || mother !== false;
     return [
       "first",
       "parents",
       ...(father !== false ? (["fatherParents"] as const) : []),
       ...(mother !== false ? (["motherParents"] as const) : []),
       ...(named ? (["siblings"] as const) : []),
     ];
   }
   /** "Anda anak ke-{nth}" among siblings typed eldest first: their numbers, or null when nth is not given. */
   export function siblingNumbers(count: number, nth: number | null): number[] | null {
     if (nth === null) return null;
     return Array.from({ length: count }, (_, i) => (i + 1 < nth ? i + 1 : i + 2));
   }
   ```
   Tests: both parents → 5 steps; only a father → 4; none → 2; elder → 3; `siblingNumbers(1, 2)` = `[1]`;
   `siblingNumbers(3, 2)` = `[1, 3, 4]`; `siblingNumbers(2, null)` = `null`.
2. **When:** in `Workspace`, once the data is ready and `people.length === 0` and `my_write_mode` is not null: the
   mode comes from `?mulai=` (`saya` or none → `me`, `leluhur` → `elder`); `mulai` is then removed from the URL. The
   component stays until it finishes, though people now exist. Pembaca keep phase 03's empty state. The panel and the
   context bar are hidden, and "Tambah orang" is outline.
3. **The card:** 440 wide, `--surface`, 1px `--border`, `--r-lg`, padding 24, gap 16, `role="region"` labelled by its
   title; no scrim. In the first step centred on the canvas, from the second at the right edge of the canvas (24px in,
   vertically centred), so it never covers the new cards: it changes place between steps without animation; the
   content swaps with opacity. Phone: `BottomSheet detent="half"`, not modal. Behind the first step: `GarisKeluarga
   on="light" size="cover-desktop"` at the top right, at least 24px from the card, `aria-hidden` (not on the phone).
   First step only: `guided.title` (the page's h2, `.h2`) and `guided.body` (or `…Other`, `…Elder`). Then
   `guided.step` 14/20 `--muted`, the question as h3, the fields, the buttons: outline `guided.skip` (not in the first
   step) and filled `guided.next`, or `guided.finish` in the last step. A step with nothing typed: the filled button
   is `disabled`.
4. **Steps** (each "Lanjut" is one `saveChanges`, built with `buildComposerChanges` where a relation exists):
   | Step | Question | Fields | Saves |
   |---|---|---|---|
   | first | `guided.q.me`, `.other`, `.elder` | `edit.name` (`data-autofocus`), `GenderChoice`; elder: toggle chip `composer.deceased` on, help `guided.assumedDeceased`; mode `me` has the text button `guided.startOther` (→ mode `other`, name kept) | one person; toast `guided.done.me`; mode `me`: then `api.claimPerson` on the new id (an owner's claim applies at once) |
   | parents | `guided.q.parents` / `.parentsOf` | the two `NameOrPerson` fields of Orang tua with their wafat chips, `Switch` `composer.married` | kind `parent` of the first person |
   | fatherParents, motherParents | `guided.q.fatherParents`, `.motherParents` (mode `other`: `guided.q.parentsOf` with that parent's name) | labels `guided.grandfather`, `guided.grandmother`; both wafat chips **on**, help `guided.assumedDeceased` | kind `parent` of that parent |
   | siblings | `guided.q.siblings` / `.siblingsOf` | `NamesField` (label `composer.names.sibling`); `Input inputmode="numeric"` 96 wide `guided.nth` / `.nthOf`, 1-30, optional | kind `sibling`; when the number is given, `siblingNumbers` writes `birth_order` on every new sibling and on the first person |
   | spouse | `guided.q.spouseOf` | `NameOrPerson`, wafat chip on | kind `spouse` |
   | children | `guided.q.childrenOf` | `NamesField` (label `composer.names.child`) | kind `child`, the spouse as co-parent |
   "Lewati" saves nothing and goes on; a skipped or partly filled parents step drops the steps that have no parent. A
   claim refused or waiting is not an error here. The toasts of the steps keep "Urungkan"; undoing the latest step
   also returns the card to that step. A plan limit shows as in the composer; on 402 the card stays.
5. **Done:** h3 `guided.doneCount` with the tree's people and `generationIndex(...).total`, `guided.doneBody`, outline
   `guided.invite` (→ `/trees/{id}/anggota?tab=undangan`) and filled `guided.openTree` (closes the card and selects
   the first person). Escape or the sheet dragged down in any step asks nothing when nothing is typed and closes the
   card; the empty tree then shows phase 03's state with "Tambah orang".
6. Remove the old `.onboarding*` rules of `globals.css`, the old `guided.*` and `tree.onboard*`, `tree.step1-3`,
   `tree.startSelf` keys, and `GuidedStart` from `WorkspaceDialogs.tsx`.

### 26.4 Acceptance
- A new tree, "Dewi Rahman" · Perempuan → "H. Bapak Rahman" and "Hj. Ibu Siti", both wafat → skip → skip → "Ahmad
  Rahman L", anak ke- 2 → "4 orang, 2 generasi. Pohon Anda sudah berdiri."; Ahmad stands left of Dewi; Dewi's panel
  says "Ini Anda"; in her parents' panels the chips say wafat. At most 12 taps besides typing.
- The counter reads "Langkah 1 dari 5"; with only a father it continues "dari 4".
- `?mulai=leluhur` claims nobody.
- The card never covers a new person at 1440 x 900 and 1024 x 768; at 390 x 844 the newest card is above the sheet.
- `npm test` runs `guided.test.mjs`.

### 26.5 Verify
```
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 27: Gate row `onboarding`, the phase's screenshots (Part F, commit 5)

### 27.1 What
The guided start under the gate, and the last after-shots.

### 27.2 Where
`frontend/qa/fixture.mjs`, `frontend/qa/routes.mjs`, `docs/redesign/shots/04/`.

### 27.3 How
1. `fixture.mjs`: `{tree:Pohon QA kosong}` is created once per run as `demo` (`POST /api/trees/ {"name": "Pohon QA
   kosong"}`) when it does not exist yet; the QA database is new in every run.
2. `routes.mjs`: `onboarding` = `/trees/{tree:Pohon QA kosong}?mulai=saya`, as `demo`, light, from 04; wait for the
   field "Nama".
3. Full gate; `QA_PHASE=04 npm run qa -- --copy-shots --only onboarding,composer-child,edit-person`.

### 27.4 Acceptance
- `Gate passed.` on every row up to 04; the folder `docs/redesign/shots/04/` (with `before/`) is under 2 MB.
- The desktop shot agrees with `docs/redesign/reference/boards/Mulai.jpg` frame 2.

### 27.5 Verify
```
cd frontend && QA_PHASE=04 npm run qa
du -sh ../docs/redesign/shots/04
```

---

## Compare with the canvas

Open the render `docs/redesign/reference/boards/{Board}.jpg` (markup:
`docs/redesign/reference/canvas/{Board}.dc.html`) beside the running app. Desktop frames are the 400 px panel in a
1440 x 900 window; phone frames are 390 x 844.

| Board · frame | Shows | App state | Part |
|---|---|---|---|
| Composer 1, 2 | "untuk siapa?", "pilih hubungan" | `demo`, nobody selected / Ahmad Rahman → "Tambah orang" | D |
| Composer 3, 4, 6, 7 | one name, several names, dates | Ahmad Rahman → "Anak" | D |
| Composer 5, 8, 10 | someone already there, wafat, descendant refused | Rina, Gita, Nadia → "Orang tua" | D |
| Composer 9 | "Mungkin orang yang sama" | Dewi → "Anak" → "Fajar" | D |
| Composer 11, 12 | plan limit before and after the tap | Hana → "Anak" with the QA tree set to Gratis by hand (`billing.services`) | D |
| Composer 13, 14, 15 | proposing, third marriage, "Seayah" | `budi` on Citra; `demo` on Ahmad; on Citra | D |
| Composer 16 | Pembaca | `citra` on Ahmad Rahman | E |
| Composer 17-20 | phone: form, open preview, date, "Buang perubahan?" | `demo`, Ahmad Rahman, sheet footer "Anak" | D |
| Workspace S1, S2; Workspace-phone P2, P3 | composer open, saved with "Urungkan" | the Gilang flow | D |
| Workspace S5, S6; Usulan 4, 6, 7, 14 | review, approved, reject, author's view, phone | Kirana as `demo` and `budi` | E |
| Ubah 1, 2, 12 | edit view, its disclosures, phone | Ahmad Rahman; H. Bapak Rahman | E |
| Ubah 3-6 | marriage and link views, "Hapus hubungan ini?" | Ahmad–Nadia, H. Bapak Rahman–Hj. Ibu Siti, Nadia–Budi | E |
| Ubah 7, 8 | archived toast and list | an added "Citra Rahman" (child of Nadia, 1994) | E |
| Ubah 9 | merge | the same, before archiving | F |
| Usulan 9, 11, 12 | "Sarankan koreksi", "Apakah ini Anda?", waiting claim | `citra`; `gita` after approving her request | E |
| Mulai 2-7 | guided start | a new tree, `?mulai=saya` | F |
| Mulai 13, 14 | offline, retrying | DevTools offline; backend stopped | F |
| Gerak D2, D3, D7, D9, D12 | arriving and leaving, dialogs, approved ghost, save status | the same flows, with and without reduced motion | D-F |

Not built here although drawn: Ubah 10 and 11 (Riwayat, phase 07); Usulan 2, 3, 5, 13 (pages, phase 07); Mulai 1 (07),
8-12 and 17 (03), 15 (see "Values this phase chose"), 16 (03).

## Done when

- [ ] All six parts are merged in order, each PR with `Gate passed.`, its WARN lines and links to its screenshots.
- [ ] `people/0018`-`0020` and `proposals/0006` exist; `makemigrations --check --dry-run` is clean.
- [ ] `diff` of `lib/composer.ts`, `lib/person-search.ts`, `lib/birth-order.ts`, `lib/i18n-editor.ts` and their tests
  against
      `docs/redesign/reference/editor/` prints nothing.
- [ ] `AddRelativeForm.tsx` and `GenderSwitch.tsx` are gone, and no component but `Workspace.tsx` calls `commit(`.
- [ ] Every editor action makes exactly one `POST /change-requests/`, shows one toast, and can be undone (the claim of
  a
      profile and permanent deletion excepted).
- [ ] As `budi` every write says "Kirim usulan" first; as `citra` no structural control exists.
- [ ] No "Alm." or "Almh." appears that nobody typed; no raw key, English sentence or "Change 1:" on an Indonesian
  screen.
- [ ] Offline, retry and session-end tests of Task 25 pass by hand.
- [ ] Gate rows `composer-child`, `edit-person`, `onboarding` pass at `QA_PHASE=04`.
- [ ] `CLAUDE.md` changed only in the "Review rights" bullet.
- [ ] `docs/redesign/shots/04/` holds `before/` (6 files) and the after-shots, under 2 MB.

## Commits

Run the gate before each commit (`npm test`, `npm run typecheck` and the task's Verify block while working; the full
`QA_PHASE=04 npm run qa` before the last commit of a part), and end each message with the attribution lines your
session requires.

| Part | Commit | Subject | Task |
|---|---|---|---|
| A | 1 | `feat(links): marriage date precision` | 1 |
| A | 2 | `feat(links): adopted or raised` | 2 |
| A | 3 | `feat(proposals): authors can undo their own change for 15 minutes` | 3 |
| A | 4 | `feat(proposals): one request per action with an idempotency key` | 4 |
| A | 5 | `docs(redesign): phase 04 before-shots` | 5 |
| B | 1 | `feat(search): one matcher for people, and the editor's copy` | 6 |
| B | 2 | `feat(editor): birth order plan and the Alm. rule` | 7 |
| B | 3 | `feat(format): parse pasted dates with their precision` | 8 |
| B | 4 | `feat(ui): GenderChoice and DateInput` | 9 |
| B | 5 | `feat(ui): PersonPicker, one way to choose a person` | 10 |
| B | 6 | `docs(redesign): phase 04 part B screenshots` | 11 |
| C | 1 | `feat(composer): the family model and honest defaults` | 12 |
| C | 2 | `feat(composer): one bundle per action` | 13 |
| C | 3 | `feat(composer): preview sentences, limits and reasons` | 14 |
| D | 1 | `feat(composer): one form for parents, spouse, children and siblings` | 15 |
| D | 2 | `feat(workspace): composer beside the tree, one save path and undo` | 16 |
| D | 3 | `docs(redesign): phase 04 part D screenshots` | 17 |
| E | 1 | `feat(editor): edit, suggest and wafat in the panel` | 18 |
| E | 2 | `feat(editor): marriage and parent-child views` | 19 |
| E | 3 | `feat(proposals): review beside the tree, and Ini saya` | 20 |
| E | 4 | `feat(editor): archive list, panel menu and editing keys` | 21 |
| E | 5 | `docs(redesign): phase 04 part E screenshots` | 22 |
| F | 1 | `feat(editor): change parents and birth order dialogs` | 23 |
| F | 2 | `feat(editor): link two people, merge side by side` | 24 |
| F | 3 | `feat(editor): saves retry without doubling` | 25 |
| F | 4 | `feat(onboarding): the first family, one question at a time` | 26 |
| F | 5 | `docs(redesign): phase 04 screenshots` | 27 |

Rows for `frontend/qa/` go into the same commit as their screenshots (Tasks 17, 22, 27).

## Hand-off notes

- **05:** `PersonPicker`, `DateInput`, `GenderChoice` (props as CONTRACTS §5.1 plus the optional ones of Tasks 9 and
  10); `buildPersonIndex`, `searchPeople`, `disambiguator`; `start_date_precision`, `end_date_precision`,
  `nonbio_kind` in every relationship payload, nulled for redacted audiences; `?usul=1` with `?p=` opens the edit view
  or "Sarankan koreksi".
- **07:** `PersonForm` (`mode`, `proposing`, `own`, `onDirty`) for the person page; `components/proposals/op-rows.tsx`
  for the Usulan page and Riwayat; `undoCommit`, `UNDO_WINDOW_MS`; `ClaimStrip`; `?mulai=saya|leluhur` is read and
  removed by the workspace; `api.updateChangeRequest`.
- **08:** `GATES.asuh` shows "Diasuh" in the composer, `LinkView` and "Ganti orang tua" without other changes;
  `GATES.kembar`: add "Kembar dengan atas" in `NamesField` rows and the separator toggle in `BirthOrderForm`;
  `GATES.placeholderPerson`: in Saudara for an anchor without parents, offer "Belum diketahui" on both fields and drop
  the reason `composer.reason.siblingParents`. "Saran hubungan" belongs under the panel's groups and saves through
  `saveChanges`. K19's import preview replaces `DataPanel`'s upload step.
- **Everyone:** writes in the workspace go through `saveChanges(changes, { summary, note?, pending?, after? })`, views
  open with `openView(state)`; strings of the editor live in `lib/i18n-editor.ts`.

## Values this phase chose

Chosen with the design's logic where DECISIONS, the specs and the boards are silent or disagree:

1. Six parts; the pure logic ships as finished reference files.
2. Edit, marriage and link views keep the panel at 400 px (spec-editor §4.6 widened it to 480; DECISIONS §9.2 and
   BOARDS Ubah use 400).
3. On phones the composer, edit, marriage and link views are full modal sheets; review is the person sheet at half.
4. A new child lands where the tree will draw it: last, or by birth date when one is typed. Children who share a
   number (twins) keep sharing it.
5. Lookalikes leave out the anchor's own parents, spouses, children and siblings.
6. The preview and the toast show the name as stored, so a typed "Alm. Harun" stays in both.
7. At a plan limit the submit becomes outline "Lihat paket" (BOARDS Composer 11) with the plan sentence in the footer
   line; a server refusal keeps the submit, `aria-disabled`, until a field changes (DECISIONS §12.16).
8. The diagram shows at most three children of the same pair and "+n" (320 px fits no more at 88 px).
9. "Diasuh" is hidden until phase 08, because a raised link would be drawn as plain descent before its cue exists.
10. `⋯` on the panel's family rows opens the marriage and link views (the specs' ✎ chips are void, §9.2 names no
    entry).
11. Disconnecting asks once (BOARDS Ubah 5) and can still be undone; removing a marriage asks the same way.
12. The author's self-revert answers 403 after 15 minutes; the client stops offering it at the same moment.
13. "diarsipkan … oleh …" is read from the approved requests; older archives without one show no second line.
14. Merging uses a 640 px dialog (BOARDS Ubah 9); siblings are ruled out only when their recorded birth years differ
    and their names share no word, since a duplicate usually sits beside its original.
15. A retrying form is read-only; drafts live one hour.
16. Guided start from an ancestor: ancestor, spouse, children ("Langkah n dari 3"), nobody claimed.
17. The disclosure fades and the 120 ms panel swap use `calc()` on duration tokens; no new token.
18. BOARDS Mulai 15 ("Kirim sebagai usulan?" after a refused GEDCOM import) is not built: an import cannot be sent as
    a proposal today. `error.approval_required` shows as a toast; phase 08's K19 preview may revisit it.
