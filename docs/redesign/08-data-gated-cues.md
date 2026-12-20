# Phase 08: Data-gated cues: twins, unknown relatives, the kinship engine and the family views

**Goal.** Ship the data the round-2 audit found missing, then switch on the cues that were drawn but held back
until that data existed (DECISIONS §11.31 step 8, §11.3 item 7, §10 #5). The backend gains `Person.twin_group`
(K14) and `Person.is_placeholder` (K17), a GEDCOM round trip that loses nothing (K18, K19), the derived family
endpoint `/family/` (K15) and kinship v2 with step, in-law, adoptive, asuh and double relations (K16), kept
identical to the TypeScript engine by the golden file `people/kinship/cases.json`. The frontend then reads
`/family/` in the workspace panel and in a new structured Keluarga tab on the person page, deletes
`lib/kinship.ts` and the other old relation code, and turns on the four gates in `lib/gates.ts`: in-law and step words (`kinAffinal`), the dotted "asuh" drop, the "kembar" fork and the stored
"Belum diketahui" person. The phase ends with the `CLAUDE.md` docs commit (§11.26, CLAUDE-SECTION Part 2).

The phase is four parts. Each part is one session, one branch and one PR against `main`; a part starts only
when the part before it is merged (the same rule as phases 00 and 04).

| Part | Name | Branch | Tasks | Size | Commits |
|---|---|---|---|---|---|
| A | Backend fields and GEDCOM | `redesign/08-data-gated-cues` | 1-6 | M, 1 day | 6 |
| B | The kinship engine | `redesign/08-kinship-engine` | 7-9 | L, 1.5 days | 3 |
| C | The family views | `redesign/08-family-views` | 10-12 | L, 1.5 days | 3 |
| D | The cues and the docs | `redesign/08-cues` | 13-18 | M, 1 day | 6 |

- **Depends on:** phases 00 to 07 merged. From them this phase uses: the QA kit and gate, the error keys
  `error.placeholder_claim` and `error.merge_keep_placeholder` (00); `people/rules.py`, `people/privacy.py`,
  `people/kinship/dates.py`, `people/structures.py`, `people/tests/factory.py`, `seed_structures`, `/graph/` and
  `api.getGraph` (01); the renderer, `lib/gates.ts`, `lib/lineage.ts`, `lib/tree-words.ts`, `Legend` (02);
  `Workspace`, `PersonPanel`, `PersonSheet` (03); the composer, the panel views, K3, K4 (`nonbio_kind`),
  `PersonPicker`, `lib/person-search.ts`, `lib/birth-order.ts` (04); `lib/kin-path.ts`, `lib/kin-words.ts`,
  `GATES.kinAffinal` (05); route groups (06); `FIELD_LABELS`, the person page tabs, `CompareCard`, `lib/history.ts`,
  `lib/products.ts` (07).
- **Branch:** the table above (CONTRACTS §1). Every part branches from an up-to-date `main`.
- **Files touched:** (each part's header block lists its own)
  - New (backend): `backend/people/migrations/{0022_person_twin_group, 0023_person_is_placeholder}.py`,
    `backend/people/kinship/{graph, family, relate}.py`, `backend/people/kinship/cases.json` (generated),
    `backend/people/management/commands/export_kin_cases.py`,
    `backend/people/tests/{test_twin_group, test_placeholder, test_gedcom, test_family, test_kinship}.py`.
  - New (frontend): `frontend/lib/{family-tab, family-rules, useFamily, gedcom, i18n-family}.ts`,
    `frontend/lib/{family-tab, family-rules, composer-cues, gedcom}.test.mjs`, `frontend/lib/share-panel.ts` and
    `share-panel.test.mjs` (phase 03's `panel-family` under a new name, Task 10),
    `frontend/lib/test-fixtures/{rahman-family.json, rahman-people.mjs}`,
    `frontend/components/person-page/FamilyTab.tsx`, `frontend/components/workspace/CoParentQuestion.tsx`;
    `docs/redesign/shots/08/**`.
  - Changed (backend): `backend/people/{models, serializers, signals, privacy, views, urls, relationship_utils,
    gedcom}.py`, `backend/people/tests/{test_privacy, test_derived}.py`, `backend/proposals/{services, merge}.py`,
    `backend/trees/joining.py`, `.github/workflows/ci.yml`.
  - Changed (frontend): `frontend/lib/{types, api, errors, changes, proposals, history, gates, panel-family,
    tree-layout, lineage, tree-lines, composer, duplicates, person-search, share-family, i18n-collab, i18n-editor,
    i18n-workspace}.ts`, `frontend/lib/i18n.tsx`, `frontend/lib/{panel-family, kin-path, kin-words, errors}.test.mjs`;
    `frontend/components/tree-view/{TreeScene, TreeLines}.tsx`, `tree.css`;
    `frontend/components/workspace/{Workspace, WorkspaceDialogs, PersonView}.tsx`; `frontend/components/relative-composer/{RelativeComposer,
    NamesField, NameOrPerson}.tsx`; `frontend/components/relationship-form/{BirthOrderForm, MergeForm}.tsx`;
    `frontend/components/person-form/PersonForm.tsx`; `frontend/components/proposals/{ProposalCard, op-rows, ClaimStrip}.tsx`;
    `frontend/components/data/DataPanel.tsx`; `frontend/components/person-page/{PersonHero, OverviewTab}.tsx`,
    `frontend/components/pages.css`, `frontend/app/(app)/trees/[treeId]/person/[id]/page.tsx`;
    `frontend/components/share/{PublicProfile, SearchSheet, PickerSheet}.tsx`; `frontend/qa/{routes, fixture}.mjs`.
  - Changed (docs): `CLAUDE.md`, `PRD.md`.
  - Removed: `frontend/lib/kinship.ts`, `frontend/components/person-page/RelativesTab.tsx`, `api.getRelatives`,
    `api.getRelationship`, the client-side `coParentSuggestions`.
- **Size:** L, about 5 working days in four sessions, 18 commits (the table above).

**What does not change here:** no new token, colour, size or motion value (every cue uses names already in
`tokens.css`: `--line`, `--muted`, `--border`, the line chip); no change to `billing/` (a placeholder counts as a
person, §10 #11); no regional call terms (only `umum` ships, §10 #17); the share page keeps computing its family
rows on the client, from the payload it already has (`lib/share-panel.ts` over `lib/share-family.ts`: the module phase
03 wrote as `lib/panel-family.ts`, renamed in Task 10); only its kinship words change when `GATES.kinAffinal` turns on;
`/siblings/` and `/relatives/` keep their URLs and keys (re-implemented, marked deprecated); no new storage key
besides `silsilah_coparent_no_{treeId}_{childId}_{suggestedId}` (CONTRACTS §8.1); no new route besides the four
QA rows. What looks unfinished at the end and is expected: blog, staff and reunions keep their old look (phase
09); the legacy alias block stays (phase 10); the Kekerabatan board's crop of Gita answering "belum terhubung"
no longer matches the share sheet, because the gate it showed is now on (§10 #10's "wait for engine work" is
this phase).

## Before you start

**Read, every part:** `CLAUDE.md`, `frontend/AGENTS.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md`
(all of it; it wins on every shared name), this file (all of it), and DECISIONS §10 (#3, #5, #10, #11, #17),
§11.1, §11.3, §11.13, §11.15, §11.16, §11.25, §11.26, §11.31 and §12.12 to §12.18 (the newest rulings).

**Read, per part** (DECISIONS wins where a spec differs; spec headings marked VOID are replaced):

| Part | DECISIONS | Specs and references |
|---|---|---|
| A | §10 #11 | `docs/redesign/reference/backend/people/gedcom.py`; spec-kinship §2.3, §2.4 (its "dashed" drawing is void, §11.25), §2.6, §5 (all), §6.1, §6.2; spec-editor §4.19 |
| B | §11.13, §11.15 | `docs/redesign/reference/backend/people/{kinship/*, relationship_utils.py}`, `docs/redesign/reference/share/lib/{kin-path, kin-words}.ts`; spec-kinship §3 (all), §4.1-§4.4, §6.3, §6.4, §8 items 2, 3, 5; spec-share §1.8.2-§1.8.5 (steps 2-3 of §1.8.2 are void, §11.15; the slash call-term form is void, §11.16); BOARDS §1.5 ("Kinship from Citra") and §12 G7; CONTRACTS §4.2 (`lib/kin-path.ts`, `lib/kin-words.ts`, `lib/gates.ts`), §9.6 (`kin-path`) |
| C | §4.7, §8.7, §11.3 items 1, 2, 4, 6, §11.17, §12.7 | `docs/redesign/reference/family/README.md` and its files; `docs/redesign/reference/boards/Profil.jpg`; spec-pages §1.2 (brass is void, §11.20); spec-editor §2.5 (family rows, "Saran hubungan"); spec-kinship §1.9, §1.10, §3.3; BOARDS §5.1 (the panel table), §7.1 tiles 9-13, §7.3, §9.2 frames 1, 2, 5; CONTRACTS §5.1 rows 5, 6, 8, 15-18, 29 |
| D | §8.2 (placeholder person row), §8.3 (raised and twins rows), §8.4, §8.5, §8.7, §8.9, §11.3 item 7, §11.25, §12.12 (folding follows drawn families) | `docs/redesign/reference/family/frontend/{tree-cues, composer-cues}.patch`, `docs/redesign/reference/boards/{Struktur, Keterangan}.jpg`; spec-editor §4.2 item 5, §4.4, §4.9, §4.10; spec-structures S22 and S24 (drawings void where DECISIONS §8 differs); spec-kinship §2.3 value rule, §2.4 behaviour table; BOARDS §7.1 tiles 7, 8, 18 and §7.2; `docs/redesign/reference/kit/tree-draw.mjs` (`nodeModel` state `placeholderPerson`, `strokeOf` kinds `raisedDrop` and `twinFork`, `segModel` diagonal fork); `docs/redesign/reference/engine/ENGINE.md` "Options" (`primaryParents`) and "Additive fields" (`LayoutNode.twin`); `docs/redesign/CLAUDE-SECTION.md` `## Part 2 · Data and cues (phase 08 docs commit)` |

Next.js 16 docs (read before the code that uses them): `frontend/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`
("Prerendering": wrap a reader in `<Suspense>`) and `use-router.md` (`router.replace(href, { scroll: false })`)
for Task 11's workspace links; `01-app/03-api-reference/02-components/link.md` for the row links of Tasks 10
and 11.

**Branch.** Each part: `git switch main && git pull --ff-only && git switch -c <the part's branch>`. Part B
starts only after Part A's PR is merged, and so on.

**Baseline** (before the first edit of each part; it must end with `Gate passed.`):

```
cd frontend
QA_PHASE=08 npm run qa
```

At the start of Part A, `main` holds phase 07 and no phase-08 row exists yet, so this is phase 07's gate.

**Before-screenshots** (Part A only, on `main`, before the branch has any commit):

```
cd frontend
QA_PHASE=08 npm run qa -- --before --only workspace-ahmad,workspace-budi,workspace-citra,person,person-citra
```

These are the routes whose screens this phase changes. The four rows this phase adds (`cue-asuh`,
`cue-kembar`, `cue-placeholder`, `person-family`) have no before-shots; the Part D PR says so. Task 6 commits
the before-shots, so they survive until Part D.

**Rules that bite in this phase:**

- Migration numbers are CONTRACTS §6.5's: `people/0022_person_twin_group` and `people/0023_person_is_placeholder`
  (spec-kinship §2's 0021 and 0022 are renumbered). `main` ends at `people/0021_sharelink_allow_join_requests`
  (phase 05); check with `ls backend/people/migrations/` before `makemigrations`. One change per migration.
- A new `Person` field goes into every list in the same commit: `PERSON_FIELDS` (backend
  `proposals/services.py` and frontend `lib/changes.ts`), `TRACKED_FIELDS` (`people/signals.py`), both person
  serializers, `FIELD_LABELS`, `FIELD_ORDER` (in `components/proposals/`: `ProposalCard.tsx`, or `op-rows.tsx` if
  phase 04 moved it there; `grep -rn "FIELD_ORDER =" frontend/components` names the file), `COMPARED` (`MergeForm.tsx`) and the ghost
  builder (`lib/proposals.ts` `buildGhosts`). A list that misses it drops the value silently.
- `twin_group` and `is_placeholder` are not private: every audience sees them, public links included
  (`PublicPersonSerializer`). Nothing else about privacy changes.
- `/family/`, `relationship-to`, `/siblings/` and `/relatives/` read the tree only through
  `TreeGraph.load(tree, audience, self_person_id)`, which runs `people.privacy.redact_edges` (the function the
  other endpoints use). Never build a graph from raw `Relationship.objects` in a view. Every new endpoint test
  runs as owner, as a Pembaca and, where a public payload exists, as the public audience.
- `people/kinship/cases.json` is generated (`python manage.py export_kin_cases`), never edited by hand. Any change
  to `family()`, `relate()`, `TreeGraph` or `people/structures.py` regenerates it in the same commit; CI runs
  `export_kin_cases --check`.
- When Python and TypeScript disagree on a case, the reference `relate.py` decides (Part B says where it settles a
  contradiction in spec-kinship). Fix `kin-path.ts`; never relax the deep equality and never skip a case.
- Gates flip only in the commits named here: `kinAffinal` in Task 9, `asuh` in Task 14, `kembar` in Task 15,
  `placeholderPerson` in Task 16. `Legend` already hides a row while its gate is off (CONTRACTS §5.1 row 26), so
  the drawing and its legend row switch on together.
- Redacted audiences never see "asuh", "angkat" or "cerai": the raised drop and its chip need `privateMarks`
  (CONTRACTS §5.3) as well as `GATES.asuh`. The "kembar" fork and the placeholder cue show to every audience
  (§8.3).
- "kembar" means the backend rule (spec-kinship §3.2): the same non-empty biological parent set and either the
  same non-null `twin_group` or two exact, equal birth dates. The engine also keeps siblings with an equal
  `birth_order` together as one layout unit (harness scenario `13b-birth-order-twins`); such siblings stand
  together but get no fork and no chip (Task 15).
- Dashed means "not real yet" (§8.3). A stored placeholder person is a solid card with `circle-help` and
  "Belum diketahui" (§11.25); never reuse the empty-slot style for it.
- No frontend graph walk for the panel's or the person page's family (CLAUDE.md "Person detail panel calls the
  derived endpoints"): both read `/family/`. The share page keeps its client-side family (public payload, no
  `/family/` for anonymous visitors in this plan).
- `useSearchParams` in a prerendered route renders the tree up to the nearest `<Suspense>` on the client
  (`use-search-params.md`, "Prerendering"). The workspace already reads `?p=`; read `?tambah=` in the same
  component and the same way.
- Privacy of data: only the fictional fixtures (BOARDS §1, `seed_demo`, `seed_structures` Uji 1-9, the engine
  harness). The dev database holds real families: run no command against it. Tests use the test database; the
  QA stack uses `backend/qa.sqlite3`.
- Copy is Indonesian exactly as written here, in the "Anda" register, with the role words Pemilik, Kontributor,
  Pembaca (§11.16). Half siblings are never "tiri". Call terms use commas ("Tante, Bibi").

## Part A: Backend fields and GEDCOM (session 1)

- **Goal:** the two new person fields (K14, K17) travel through every path a person field travels, a GEDCOM
  file goes out and comes back without losing a parent, an adoption, a marriage or a divorce (K18, K19), and
  "Impor & ekspor" shows a dry-run preview before anything is written (spec-editor §4.19). The before-shots
  are committed.
- **Depends on:** phase 07 merged.
- **Branch:** `redesign/08-data-gated-cues`.
- **Files touched:** the backend models, migrations, serializers, signals, proposals, merge, joining and
  GEDCOM files of the list above; `frontend/lib/{types, changes, proposals, history, api}.ts`,
  `frontend/lib/i18n-collab.ts`, `frontend/lib/i18n.tsx`, `ProposalCard.tsx`, `MergeForm.tsx`, `ClaimStrip.tsx`,
  `op-rows.tsx`, `PersonHero.tsx`, `DataPanel.tsx`, `WorkspaceDialogs.tsx`, `Workspace.tsx`, `lib/{errors, gedcom}.ts` with
  their tests; tests `test_twin_group.py`, `test_placeholder.py`, `test_gedcom.py`;
  `docs/redesign/shots/08/before/`.
- **Size:** M, 1 day, 6 commits. Gate before each commit: `QA_PHASE=08 npm run qa` (in `frontend/`).

## Task 1: `Person.twin_group` (commit 1)

### 1.1 What

K14 (spec-kinship §2.3): twins whose birth dates are unknown can be recorded. `twin_group` is an opaque small
number shared by the members of one twin set; it is not a position, so renumbering birth order never changes
who the twins are. No UI writes it yet (Task 15 adds the toggles); this commit makes the field travel.

### 1.2 Where

`backend/people/models.py`, `backend/people/migrations/0022_person_twin_group.py` (new),
`backend/proposals/services.py`, `backend/people/signals.py`, `backend/people/serializers.py`,
`backend/people/privacy.py`, `backend/people/tests/test_twin_group.py` (new); `frontend/lib/types.ts`, `frontend/lib/changes.ts`,
`frontend/lib/proposals.ts`, `frontend/lib/history.ts`, `frontend/lib/i18n-collab.ts`,
`frontend/components/proposals/{ProposalCard, op-rows}.tsx` (the one that holds `FIELD_ORDER`),
`frontend/components/relationship-form/MergeForm.tsx`.

### 1.3 How

1. `Person` in `people/models.py`, directly after `birth_order` (add
   `from django.core.validators import MaxValueValidator, MinValueValidator`):

   ```python
   # Siblings with the same biological parents and the same twin_group were born
   # together (kembar). An opaque small number shared by the group, not a position.
   twin_group = models.PositiveSmallIntegerField(
       null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(99)]
   )
   ```

2. `cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations people --name person_twin_group`. The
   file must be `0022_person_twin_group.py` with one `AddField` and no other operation.
3. Add `"twin_group"` directly after `"birth_order"` in: `PERSON_FIELDS` (`proposals/services.py`, so
   `PersonWriteSerializer` validates it with the model's validators: 0 or 100 in an op answers 400 and writes
   nothing); `TRACKED_FIELDS` (`people/signals.py`); `PersonSerializer.Meta.fields` and
   `PublicPersonSerializer.Meta.fields` (`people/serializers.py`). It is in neither `PRIVATE_LIVING_FIELDS` nor
   `PRIVATE_ALWAYS_FIELDS`: every audience sees it.
4. Frontend: `Person.twin_group?: number | null` in `lib/types.ts`; `"twin_group"` after `"birth_order"` in
   `PERSON_FIELDS` of `lib/changes.ts`, and in `clean()`'s list of fields that turn `""` or `undefined` into
   `null`; `FIELD_LABELS.twin_group = "cr.field.twin_group"`; `"twin_group"` after `"birth_order"` in
   `FIELD_ORDER` (`ProposalCard.tsx` or `op-rows.tsx`, see the rules above) and in `COMPARED` (`MergeForm.tsx`; the merge keeps whichever side has a
   value, as it does for every compared field); in `buildGhosts` (`lib/proposals.ts`) the ghost person gets
   `twin_group: (p.twin_group as number | null | undefined) ?? null`.
5. Twins stand together on the server too, so its `sibling_rank` agrees with the engine (Task 13). `people/privacy.py`:
   `person_facts()` gains `"twin_group": p.twin_group`, and `_twins()` gets a third key in its `keys` list:
   `f"t{p['twin_group']}" if p.get("twin_group") is not None else ""`.
6. Value words: the number is never shown. Wherever a change shows a `twin_group` value (`ProposalCard`'s field
   rows, the Riwayat sentences of `lib/history.ts`, the merge comparison), a number reads `t("cr.yes")` ("Ya")
   and `null` reads `t("cr.no")` ("Tidak").
7. i18n (`lib/i18n-collab.ts`, both dictionaries): `cr.field.twin_group`: id "Kembar", en "Twin".
8. `people/tests/test_twin_group.py` (use `people.tests.factory.build(structures.uji5())` as owner; post change
   requests as the existing proposal tests do, `{"ops": [...], "note": ""}` with `format="json"`):
   - `test_round_trip`: one request with two `update_person` ops setting `twin_group: 1` on Rama and Shinta is
     applied; `GET /api/trees/{id}/people/{rama}/` returns `"twin_group": 1`; reverting the request returns both
     to `null`.
   - `test_changelog`: after that request, Rama's newest `PersonChangeLog.diff` contains
     `{"twin_group": [null, 1]}`.
   - `test_range`: `twin_group: 0` and `twin_group: 100` each answer 400 and leave the person unchanged; `1` and
     `99` are accepted.
   - `test_rank`: three undated children, the first and third with `twin_group=1`: `sibling_ranks` puts those two next to
     each other.
   - `test_public`: `PublicPersonSerializer(rama).data["twin_group"]` equals the stored value for a living
     person, and `PersonSerializer` with `context={"role": "viewer"}` keeps it too.

### 1.4 Acceptance

- `ls backend/people/migrations/ | grep -c "^0022_person_twin_group.py$"` prints `1`.
- `grep -c '"twin_group"' backend/proposals/services.py backend/people/signals.py backend/people/serializers.py`
  prints at least `1` for each file (serializers: `2`).
- `grep -n "twin_group" frontend/lib/changes.ts frontend/lib/types.ts frontend/lib/proposals.ts frontend/components/relationship-form/MergeForm.tsx`
  prints a line for each file, and `grep -rn "twin_group" frontend/components/proposals` at least one.
- Phase 07's `FIELD_LABELS` test (every `PERSON_FIELDS` and `TRACKED_FIELDS` key has a label; `npm test` runs
  it) passes with the new key.
- The five tests of `test_twin_group.py` pass.

### 1.5 Verify

```
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test people.tests.test_twin_group
cd ../frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 2: `Person.is_placeholder` (commit 2)

### 2.1 What

K17 (spec-kinship §2.4, DECISIONS §11.25): a stored person whose identity is not known yet ("Ayah Rizal").
It is a normal node for kinship and `/family/`, counts toward the plan's people and generation limits (§10 #11:
no change to `billing/`), can never be claimed, is never offered in the join picker, and a merge must keep the
known person. Its cue on the tree, in the panel and in the composer is Task 16.

### 2.2 Where

`backend/people/models.py`, `backend/people/migrations/0023_person_is_placeholder.py` (new),
`backend/proposals/services.py` (`PERSON_FIELDS`, `_validate_claim`, the `CLAIM_PERSON` branch of
`apply_ops`), `backend/people/signals.py`, `backend/people/serializers.py`, `backend/trees/joining.py`
(`people_matching`, `_usable_person`), `backend/proposals/merge.py` (`check`),
`backend/people/tests/test_placeholder.py` (new); `frontend/lib/types.ts`, `frontend/lib/changes.ts`,
`frontend/lib/proposals.ts`, `frontend/lib/history.ts`, `frontend/lib/i18n-collab.ts`, `ProposalCard.tsx`,
`op-rows.tsx`, `MergeForm.tsx`, `components/proposals/ClaimStrip.tsx`, `components/person-page/PersonHero.tsx`,
`components/workspace/{Workspace, WorkspaceDialogs}.tsx` (the claim picker).

### 2.3 How

1. `Person`, directly after `twin_group`:

   ```python
   # A real person whose identity isn't known yet ("Ayah Rizal", "Istri ke-2").
   # Lets two children share an unknown father, or a child hang from the right
   # unknown wife. The name holds a label the family can edit.
   is_placeholder = models.BooleanField(default=False)
   ```

2. `makemigrations people --name person_is_placeholder` gives `0023_person_is_placeholder.py` (one
   `AddField`).
3. `"is_placeholder"` directly after `"twin_group"` in `PERSON_FIELDS`, `TRACKED_FIELDS`, both serializers'
   `Meta.fields`, the frontend `PERSON_FIELDS` and `FIELD_ORDER`, but not in `COMPARED` (a merge must never turn the
   known person into an unknown one); `FIELD_LABELS.is_placeholder =
   "cr.field.is_placeholder"`; `Person.is_placeholder?: boolean` in `lib/types.ts`; the ghost person in
   `buildGhosts` gets `is_placeholder: p.is_placeholder === true`. Value words as in Task 1: `true` reads
   `t("cr.yes")`, `false` reads `t("cr.no")`. i18n `cr.field.is_placeholder`: id "Belum diketahui", en "Not yet
   identified".
4. Claims, in `proposals/services.py`, with `from people.rules import Refused, RuleError, error_payload`
   (`Refused` is phase 01's `APIException`: 400 with the payload exactly as given, CONTRACTS §6.2):

   ```python
   def _refuse_placeholder_claim(person):
       """Someone nobody has identified yet can't be "me"."""
       if person.is_placeholder:
           raise Refused(error_payload(RuleError(
               "placeholder_claim", 'Profil "belum diketahui" tidak bisa diakui. Isi dulu siapa orangnya.'
           )))
   ```

   Call it first in `_validate_claim(tree, user, person)` and directly after `person = _live_target(op)` in the
   `CLAIM_PERSON` branch of `apply_ops` (a placeholder flag set after the claim was sent). From `classify` the
   answer is `{"detail", "code": "placeholder_claim", "params": {}}`; from `apply_ops` phase 01 adds `"op"` and
   the "Change N: " prefix.
5. Merge, first line of `merge.check(tree, drop, keep)` after the existing "not in this tree" check:

   ```python
   if keep.is_placeholder and not drop.is_placeholder:
       raise Refused(error_payload(RuleError(
           "merge_keep_placeholder",
           'Pertahankan orang yang sudah dikenal, lalu gabungkan "belum diketahui" ke dalamnya.',
       )))
   ```

   The merge never copies `is_placeholder` from the dropped person (it is not a compared field on the
   backend; the kept person's value stays).
6. Joining: `people_matching` filters `is_placeholder=False`; `_usable_person` adds `is_placeholder=False` to
   its `Person.objects.filter(...)`, so a join request or an invite that names a placeholder links nobody.
7. Frontend: `ClaimStrip` renders nothing when `person.is_placeholder`; the person page hero's "Ini saya?" link
   (`PersonHero.tsx`) is hidden for a placeholder. The picker that the notice "Yang mana Anda di pohon ini?" opens
   (phase 04 Task 20 step 5: a `PersonPicker` over the living, unclaimed people, in `Workspace.tsx` or
   `WorkspaceDialogs.tsx`) also leaves out people with `is_placeholder`. In `MergeForm.tsx`, when exactly one of the two people is a
   placeholder, the kept person is the known one and the control that swaps them is disabled with the visible
   reason line 'Pertahankan orang yang sudah dikenal, lalu gabungkan "belum diketahui" ke dalamnya.'
   (`aria-disabled="true"` plus `aria-describedby`, CONTRACTS §5).
8. `people/tests/test_placeholder.py` (fixture: `factory.build(structures.uji7())` plus, created in `setUp`, a
   placeholder "Ayah Ilham", male, `is_placeholder=True`, linked bio parent → Ilham):
   - `test_claim_refused`: `POST /api/trees/{id}/people/{ayah_ilham}/claim/` as a member answers 400 with
     `code == "placeholder_claim"`; no request is created and `claimed_by` stays empty.
   - `test_merge_keep_placeholder_refused`: a `merge_person` op keeping "Ayah Ilham" and dropping a known
     person answers 400 with `code == "merge_keep_placeholder"`.
   - `test_merge_into_known_moves_links`: create "Pak Harun" (male); a `merge_person` op dropping "Ayah Ilham"
     into "Pak Harun" applies; Ilham's father edge now points to Pak Harun; "Ayah Ilham" is archived; Pak
     Harun's `is_placeholder` is `False`.
   - `test_join_picker_excludes`: `people_matching(invitation, "Ayah")` returns no entry for "Ayah Ilham"; an
     invite whose `person` is "Ayah Ilham" leaves the joined member without a claimed person.
   - `test_counts_toward_plan`: on the Gratis Uji 7 tree, `billing.entitlements.check_people` counts the
     placeholder (the people count is 17 with it).

### 2.4 Acceptance

- `ls backend/people/migrations/ | grep -c "^0023_person_is_placeholder.py$"` prints `1`.
- `grep -c "_refuse_placeholder_claim(" backend/proposals/services.py` prints `3` (the function and its two
  calls); `grep -n "merge_keep_placeholder" backend/proposals/merge.py` prints one line.
- `grep -n "is_placeholder=False" backend/trees/joining.py` prints two lines.
- `grep -rn "is_placeholder" backend/billing/` prints nothing; `grep -rn "is_placeholder" frontend/components/workspace`
  prints the claim picker's filter.
- The five tests of `test_placeholder.py` pass; `lib/errors.test.mjs` (phase 00) still maps both codes.

### 2.5 Verify

```
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test people.tests.test_placeholder proposals
cd ../frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 3: GEDCOM keeps every parent, adoption, marriage and divorce (commit 3)

### 3.1 What

K18 and the library half of K19 (spec-kinship §5.1 to §5.3). Today a file that leaves Jejak Silsilah and comes back
loses adoption, divorces, marriage dates, undated deaths and a third parent. The new `gedcom.py` writes and reads all
of them, and reads files from other apps.

### 3.2 Where

`backend/people/gedcom.py` (rewritten), `backend/people/tests/test_gedcom.py` (new).

### 3.3 How

1. Copy `docs/redesign/reference/backend/people/gedcom.py` to `backend/people/gedcom.py`, byte for byte. It uses
   `people.kinship.dates` (phase 01), `people.rules.error_payload` (phase 01), `Relationship.nonbio_kind` and the two
   marriage precisions (phase 04) and `Person.is_placeholder` (Task 2). What it does, for review:
   - Export: one family per kind of parent link (`2 PEDI birth | adopted | foster`), `MARR`, `DIV`, `_END`
     (`death` or `Y`) with their dates and precision, `_UNMARRIED Y` for two parents who never married, `DEAT Y` for an
     undated death, `_PLACEHOLDER Y`. Extra parents of one kind (old data) get a family of their own.
   - Import: `import_gedcom(tree, text, user=None, dry_run=False)` returns `{people_imported,
     relationships_imported, skipped, warnings, dry_run}` (plus `warnings_truncated: true` past 200 warnings). Each
     link is created in its own savepoint; a refused link becomes a warning `{code, params, people: [a, b]}` with the
     rule code of CONTRACTS §6.4. A file without a name for someone stores "Tanpa nama".
   - `count_people(text)` counts the people of a file; Task 4 uses it for the plan check.
2. Copy `docs/redesign/reference/backend/people/tests/test_gedcom.py` to `backend/people/tests/test_gedcom.py`, without the
   class `EndpointTests` (Task 4 adds it).
3. `backend/people/tests/test_profile.py` keeps its `test_gedcom_keeps_precision_and_name_parts`; it must still pass.

### 3.4 Acceptance

- `diff docs/redesign/reference/backend/people/gedcom.py backend/people/gedcom.py` prints nothing.
- `RoundTripTests` (7 tests) and `ImportTests` (4 tests) pass: Uji 4 keeps 2 adoptive and 2 birth parents for Putri and
  2 raising parents for Rudi, with no marriage between Tono and Sari; all 16 date forms of spec-kinship §5.3 parse as
  its table says.

### 3.5 Verify

```
cd backend && .venv/bin/python manage.py test people.tests.test_gedcom people.tests.test_profile
cd ../frontend && QA_PHASE=08 npm run qa
```

## Task 4: A GEDCOM dry run that writes nothing (commit 4)

### 4.1 What

The endpoint half of K19: `POST /api/trees/{id}/gedcom/?dry_run=1` does the whole import, counts it, and takes it
back. `&target=new` tries the file in a new Gratis tree instead of this one, for the "Ke pohon baru" choice of Task 5.

### 4.2 Where

`backend/people/views.py` (`GedcomView`), `backend/people/tests/test_gedcom.py`, `frontend/lib/{errors.ts, errors.test.mjs}`,
`frontend/lib/i18n.tsx`.

### 4.3 How

1. In `people/views.py`, directly above `class GedcomView`:

   ```python
   class _DryRun(Exception):
       """Rolls an import back after it has been counted."""
   ```

2. Replace `GedcomView.post` (keep `get`, `permission_classes` and `approval_gated`):

   ```python
   MAX_IMPORT_BYTES = 10 * 1024 * 1024

   def post(self, request, tree_id=None):
       """Import a file. `?dry_run=1` does everything and takes it back, so the
       app can show what would happen; with `&target=new` it is tried in a new
       Gratis tree instead of this one."""
       from .gedcom import count_people, import_gedcom

       tree = get_object_or_404(Tree, pk=tree_id)
       if tree.role_for(request.user) not in EDITOR_ROLES:
           return Response(
               {"detail": "Only editors and owners can import."},
               status=status.HTTP_403_FORBIDDEN,
           )
       upload = request.FILES.get("file")
       raw = upload.read(self.MAX_IMPORT_BYTES + 1) if upload else str(request.data.get("text", "")).encode()
       if len(raw) > self.MAX_IMPORT_BYTES:
           return Response(
               {
                   "code": "file_too_large",
                   "detail": "Berkas GEDCOM terlalu besar (paling besar 10 MB).",
                   "params": {"n": 10},
               },
               status=status.HTTP_400_BAD_REQUEST,
           )
       text = raw.decode("utf-8", errors="replace")
       if not count_people(text):
           return Response(
               {"code": "not_gedcom", "detail": "Berkas ini bukan GEDCOM, atau tidak berisi orang.", "params": {}},
               status=status.HTTP_400_BAD_REQUEST,
           )
       dry_run = request.query_params.get("dry_run") == "1"
       try:
           with transaction.atomic():
               if dry_run and request.query_params.get("target") == "new":
                   tree = Tree.objects.create(name="Impor", owner=request.user)
               # Checked up front, so an import never half-completes.
               entitlements.check_people(tree, adding=count_people(text))
               before = entitlements.generations_before(tree)
               result = import_gedcom(tree, text, user=request.user, dry_run=dry_run)
               entitlements.check_generations(tree, before)
               if dry_run:
                   raise _DryRun
       except _DryRun:
           return Response(result)
       return Response(result, status=status.HTTP_201_CREATED)
   ```

   Plan limits answer 402 in both modes. The throwaway tree needs no membership: the plan checks read the tree only.
3. `lib/errors.ts` `ERROR_KEYS`: `file_too_large: "error.tooLarge"` (phase 00's text with `{n}`) and `not_gedcom:
   "error.not_gedcom"`. New key `error.not_gedcom`: id "Berkas ini bukan GEDCOM, atau tidak berisi orang.", en "This
   isn't a GEDCOM file, or it holds no people."
4. Add the class `EndpointTests` from `docs/redesign/reference/backend/people/tests/test_gedcom.py`.

### 4.4 Acceptance

- `diff docs/redesign/reference/backend/people/tests/test_gedcom.py backend/people/tests/test_gedcom.py` prints nothing; all 14
  tests pass (a dry run leaves the number of people, links and trees unchanged; 51 people answer 402 on a Gratis tree
  and for `target=new`).
- `lib/errors.test.mjs` passes after two edits: the expected number of `ERROR_KEYS` goes up by two (30 → 32), and `PARAMS`
  gains `file_too_large: { n: 10 }` (`not_gedcom` has no placeholder).

### 4.5 Verify

```
cd backend && .venv/bin/python manage.py test people.tests.test_gedcom
cd ../frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 5: "Impor & ekspor" with a preview (commit 5)

### 5.1 What

spec-editor §4.19: the dialog "Impor & ekspor" shows what a file holds before anything is written, lets the user choose
a new tree or this one, and says what was skipped. No board draws it; it is built only from primitives.

### 5.2 Where

`frontend/components/data/DataPanel.tsx` (rewritten; it renders its own `Dialog`),
`frontend/components/workspace/WorkspaceDialogs.tsx` (its caller since phase 03), `frontend/lib/gedcom.ts` and
`frontend/lib/gedcom.test.mjs` (new), `frontend/lib/api.ts`, `frontend/lib/i18n.tsx`, `frontend/lib/i18n-collab.ts`.

### 5.3 How

1. `lib/gedcom.ts` (pure):

   ```ts
   /** How many people a GEDCOM file holds (records "0 @I1@ INDI"). */
   export function countGedcomPeople(text: string): number {
     return (text.match(/^\s*0 @[^@]+@ INDI\s*$/gm) ?? []).length;
   }

   /** "keluarga_rahman-2024.ged" -> "keluarga rahman 2024"; "" when nothing is left. */
   export function treeNameFromFile(fileName: string): string {
     return fileName.replace(/\.[^.]*$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
   }
   ```

   `lib/gedcom.test.mjs`: 3 people with CRLF line ends count as 3; "halo" counts 0; the file name above; ".ged" gives "".
2. `lib/api.ts`: `request()` accepts `quietPlanLimit?: boolean` in its options (not passed to `fetch`); when true, a 402
   throws but does not fire `PLAN_LIMIT_EVENT`. Then:

   ```ts
   export interface GedcomResult {
     people_imported: number;
     relationships_imported: number;
     skipped: number;
     warnings: { code: string; params: Record<string, unknown>; people: string[] }[];
     warnings_truncated?: true;
     dry_run: boolean;
   }
   previewGedcom: (treeId: number, file: File, target: "this" | "new") => …   // POST …/gedcom/?dry_run=1[&target=new], quietPlanLimit
   importGedcom: (treeId: number, file: File) => …                            // POST …/gedcom/, returns GedcomResult
   ```

3. `DataPanel` props: `{ open: boolean; onClose(): void; tree: Pick<Tree, "id" | "name">; canImport: boolean;
   onImported(): void }`. It renders `Dialog` (title "Impor & ekspor", width 560). `WorkspaceDialogs` renders it
   where it rendered the old panel, with `canImport` computed as today (`isOwner || tree.approval_mode === "off"`). Remove the
   old wrapper and the keys `tree.dataTitle`, `tree.dataSub` if nothing else uses them.
4. Body, two `<section>`s 32 px apart, each an `h3` (`--t-h3`) and 12 px between its parts:
   - "Ekspor": `Button` outline, icon `Download`, "Unduh berkas GEDCOM" (`downloadGedcom` as today; errors as a section
     error line through `humanizeError`), then the helper "Berkas standar silsilah. Bisa dibuka di aplikasi silsilah
     lain." in `--t-small` `--muted`. Never gated by the plan.
   - "Impor", when `canImport` is false: only the sentence "Impor hanya bisa dilakukan admin pohon." in `--ink-soft`.
   - "Impor", otherwise, by state:

| State | Shows | Footer (one filled button) |
|---|---|---|
| `empty` | helper "Impor menambah orang dan hubungan dari berkas GEDCOM."; `RadioGroup` "Impor ke mana?" (below); `Button` outline, icon `Upload`, "Pilih berkas .ged" that clicks a visually hidden `<input type="file" accept=".ged,text/plain">` labelled the same | none |
| `checking` | the file row (icon `FileText` 20, file name, text button "Ganti berkas"); a `Skeleton` 24 px line; `role="status"` "Memeriksa berkas…" | filled "Impor" disabled |
| `preview` | file row; the counts in `--t-body` 600: "{n} orang · {m} hubungan", plus " · {k} dilewati" when `k > 0`; "Tanggal ‘sekitar’ dan ‘sebelum’ tetap dicatat apa adanya." in `--t-small` `--muted`; the warnings block; the plan line when the dry run answered 402 | filled "Impor {n} orang", disabled with the plan line |
| `importing` | a 20 px spinner and, `role="status"`, "Mengimpor… jangan tutup halaman ini."; the dialog stays open (below) | filled, `loading` |
| `done` | `StatusPill` success "Selesai", then "{n} orang dan {m} hubungan diimpor." plus " {k} baris dilewati." when `k > 0` | filled "Lihat di pohon" |
| `failed` | file row and `ErrorState level="section"`; retry runs the step that failed | none |

   - While `importing`, the dialog stays open: the `onClose` that `DataPanel` gives `Dialog` is
     `() => { if (state !== "importing") onClose(); }`, so the close button (still visible), Escape, Back and the scrim do
     nothing. No `isDirty`, in any state, and no new `Dialog` prop.
   - `RadioGroup` options: `new` "Ke pohon baru" (default; help "Membuat pohon bernama “{name}”." once a file is chosen,
     `{name}` = `treeNameFromFile(file.name) || "Pohon impor"`), `this` "Ke pohon ini" (help "Orang di berkas ditambahkan
     ke pohon ini. Orang yang sama tidak otomatis digabung; Anda bisa menggabungkannya nanti. Impor tidak bisa
     diurungkan otomatis."). Changing it with a file chosen runs the preview again.
   - Warnings block, when there are warnings: a `<details>` whose `<summary>` (48 px high) reads "{k} catatan"; inside, a
     list, at most 20 rows: "{people joined with " dan "}: {sentence}", the sentence from `humanizeError(new
     ApiError(code, 400, { code, params }), t)`; a 21st row "dan {rest} lagi".
   - Plan line (`--danger` text, icon `circle-alert` 16): for `limit === "people"` "Paket {plan} memuat {max} orang.
     Berkas ini berisi {n} orang."; for `"generations"` "Paket {plan} memuat {max} generasi. Berkas ini lebih dalam dari
     itu." `{plan}` = `productLabel(data.plan, locale)` (`lib/products.ts`), `{max}` = `data.allowed`, `{n}` =
     `countGedcomPeople(text)`. For target `this`, a text link "Lihat paket" to `/trees/{id}/billing`; for `new`, the
     sentence "Pohon baru memakai paket Gratis." instead.
5. Import. `this`: `api.importGedcom(tree.id, file)`, then `onImported()`; "Lihat di pohon" closes the dialog. `new`:
   `const created = await api.createTree(name)`, then `api.importGedcom(created.id, file)`; if the import throws, delete
   the empty tree (`api.deleteTree(created.id)`) before showing the error; "Lihat di pohon" goes to
   `/trees/{created.id}`. A 402 here is shown as the plan line too.
6. i18n: replace the `data.*` keys in both dictionaries with the strings above, named `data.title`, `data.export`,
   `data.download`, `data.exportHelp`, `data.import`, `data.importHelp`, `data.adminOnly`, `data.target`,
   `data.targetNew`, `data.targetNewHelp`, `data.targetThis`, `data.targetThisHelp`, `data.choose`, `data.change`,
   `data.checking`, `data.counts`, `data.countsSkipped`, `data.datesKept`, `data.notes`, `data.more`, `data.submit`,
   `data.importing`, `data.done`, `data.doneSkipped`, `data.seeInTree`, `data.planPeople`, `data.planGenerations`,
   `data.planNewTree`, `data.seePlans`, `data.fallbackName`. English is a literal translation.

### 5.4 Acceptance

- `grep -rn "data\.importOwnerOnly\|data\.downloadGedcom\|data\.imported" frontend/lib frontend/components` prints nothing.
- `lib/gedcom.test.mjs` passes; `npm run typecheck` passes.
- Manual, on the QA stack as `demo`: export Keluarga Besar Rahman, choose the file, see "12 orang" in the preview, import
  "Ke pohon baru", and land in a tree with 12 people in which Fajar hangs by the adoption ring and Nadia's marriage is
  divorced. As `budi` (approval mode) the "Impor" section shows only "Impor hanya bisa dilakukan admin pohon."
- While an import runs, Escape and the close button leave the dialog open.
- At 390 x 844 every control is at least 48 px high and the footer stays visible.

### 5.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
npm run qa:stack            # then the manual check at http://127.0.0.1:3200
```

## Task 6: Before-shots (commit 6)

### 6.1 What

The "before" half of this phase's comparison, taken on `main` before the first commit (see "Before you start") and
committed now, because `frontend/qa/out/` is ignored by git and Part D runs in a later session.

### 6.2 Where

`docs/redesign/shots/08/before/`.

### 6.3 How

`cd frontend && QA_PHASE=08 npm run qa -- --copy-shots --before --only workspace-ahmad,workspace-budi,workspace-citra,person,person-citra`
writes `docs/redesign/shots/08/before/{row}.{phone|desktop}.light.jpg` (CONTRACTS §9.3). If `qa/out/before/` was
deleted meanwhile, take the shots again from a separate checkout of the `main` commit this branch started from
(`git worktree add ../fl-before <commit>`, run there, copy the files, then `git worktree remove ../fl-before`).

### 6.4 Acceptance

- `ls docs/redesign/shots/08/before | wc -l` prints `10`; the command's last line reports less than 2 MB.

### 6.5 Verify

Open two of the files: they show the workspace and the person page as phase 07 left them.

## Part B: The kinship engine (session 2)

- **Goal:** one backend engine says who is whose father, half-sister, step-mother or cousin, for each audience, from the
  redacted links (K15, K16); the TypeScript engine of phase 05 gives the same answer for every pair of the fixture
  families; in-law, step and asuh words switch on.
- **Depends on:** Part A merged.
- **Branch:** `redesign/08-kinship-engine`.
- **Files touched:** new `backend/people/kinship/{graph, family, relate}.py`, `backend/people/kinship/cases.json`,
  `backend/people/management/commands/export_kin_cases.py`, `backend/people/tests/{test_family, test_kinship}.py`;
  changed `backend/people/{privacy, views, urls, relationship_utils, models}.py`,
  `backend/people/tests/{test_privacy, test_derived}.py`, `.github/workflows/ci.yml`, `frontend/lib/{types, api, gates, kin-path,
  kin-words}.ts`, `frontend/lib/{kin-path, kin-words}.test.mjs`.
- **Size:** L, 1.5 days, 3 commits. Gate before each commit: `QA_PHASE=08 npm run qa` (in `frontend/`).
- **The reference code is the design.** `docs/redesign/reference/backend/people/kinship/` was written and tested against
  every row of spec-kinship §6.3 and §6.4. Copy it; do not write a second version from the spec text. Where the two
  differ, the reference is right, in these points:
  - `overlap_known` (`"S S"`) does not need both marriages to be `ongoing`, only both start dates and marriages that
    certainly overlapped, so Siti Aminah and Fatimah (Uji 1) are "madu" as §6.4 says;
  - `primary()` is rule P of the tree engine (spec-structures L10), not §3.2's shorter `A, else B, else R`, and stays in
    `people/privacy.py` (a move to `kinship/graph.py` would import in a circle);
  - aunts and uncles are ordered by birth inside one side (Uji 1 Farhan: Ahmad 1944 before Yusuf 1947);
  - my own children are never listed as nieces or nephews by marriage.

## Task 7: `/family/` (commit 7)

### 7.1 What

K15: `GET /api/trees/{id}/people/{pid}/family/`, every relative of one person by category, as ids, computed from what
this requester may see. `/siblings/` and `/relatives/` answer from the same engine, so they are redacted too (today they
are not).

### 7.2 Where

`backend/people/kinship/graph.py` and `family.py` (new), `backend/people/privacy.py`, `backend/people/views.py`,
`backend/people/urls.py`, `backend/people/models.py`, `backend/people/management/commands/export_kin_cases.py` (new; its
output is committed in Task 8), `backend/people/kinship/relate.py` (new; the command imports it),
`backend/people/tests/test_family.py` (new), `backend/people/tests/{test_privacy, test_derived}.py`, `frontend/lib/types.ts`,
`frontend/lib/api.ts`.

### 7.3 How

1. Copy from `docs/redesign/reference/backend/people/` to `backend/people/`, byte for byte: `kinship/graph.py`,
   `kinship/family.py`, `kinship/relate.py`, `management/commands/export_kin_cases.py`, `tests/test_family.py`.
2. `people/privacy.py` `_graph()`: a raising parent counts only when nobody else is recorded (spec-structures L10 item
   3); today every non-biological parent wins over the birth parents. Three edits:

   ```python
   parents, children, nonbio, rows, raised = {}, {}, set(), {}, set()
   …
               if e.get("is_biological") is False:
                   nonbio.add((a, b))
                   if e.get("nonbio_kind") == "raised":
                       raised.add((a, b))
   …
   for child, ids in parents.items():
       # Raising parents count only when nobody else is recorded (L10 item 3).
       parents[child] = sorted([p for p in ids if (p, child) not in raised] or ids)
   ```

   The last loop replaces `for ids in parents.values(): ids.sort()`. Add to `test_privacy.py`
   `test_raised_child_keeps_birth_parents`: a living child with two birth parents and one raising parent: for `PUBLIC`,
   `redact_edges` keeps the two birth edges and drops the raising one; `primary()` gives the two birth parents.
3. `people/views.py`: add `from django.http import Http404`, `from . import privacy`, `from .kinship.family import
   family`, `from .kinship.graph import TreeGraph`. In `PersonViewSet`, replace the actions `siblings` and `relatives`
   with:

   ```python
   # --- Derived relatives: never stored, always what this requester may see ---

   def tree_graph(self):
       tree = self.get_tree()
       audience = privacy.audience_for(tree, self.request.user)
       own = privacy.self_person_id(tree, self.request.user) if audience == privacy.VIEWER else None
       return TreeGraph.load(tree, audience, own)

   def known(self, graph, pk):
       """The person's id, or 404 when archived or not in this tree."""
       if int(pk) not in graph.nodes:
           raise Http404
       return int(pk)

   @action(detail=True, methods=["get"])
   def family(self, request, tree_id=None, pk=None):
       """Every relative of one person, by category, as ids (the people
       themselves come from /graph/)."""
       graph = self.tree_graph()
       return Response(family(graph, self.known(graph, pk)))

   def _people(self, groups):
       """{name: [ids]} -> {name: [PersonSerializer data]} in the same order."""
       wanted = {pid for ids in groups.values() for pid in ids}
       rows = {p.id: p for p in Person.objects.filter(tree_id=self.kwargs["tree_id"], id__in=wanted)}
       ctx = self.get_serializer_context()
       return {
           name: PersonSerializer([rows[pid] for pid in ids], many=True, context=ctx).data
           for name, ids in groups.items()
       }

   @staticmethod
   def _sibling_ids(relatives, *classes):
       return [row["id"] for row in relatives["siblings"] if row["class"] in classes]

   @action(detail=True, methods=["get"])
   def siblings(self, request, tree_id=None, pk=None):
       """Deprecated: use /family/. `full` and `half` hold only siblings known
       to be so; `classified` has everyone, with the class."""
       graph = self.tree_graph()
       relatives = family(graph, self.known(graph, pk))
       return Response({
           **self._people({
               "full": self._sibling_ids(relatives, "full"),
               "half": self._sibling_ids(relatives, "half_paternal", "half_maternal", "half"),
           }),
           "classified": relatives["siblings"],
       })

   @action(detail=True, methods=["get"])
   def relatives(self, request, tree_id=None, pk=None):
       """Deprecated: use /family/ with /graph/."""
       graph = self.tree_graph()
       relatives = family(graph, self.known(graph, pk))
       return Response(self._people({
           "parents": [row["id"] for row in relatives["parents"]],
           "children": [item["id"] for group in relatives["children"] for item in group["items"]],
           "spouses": [row["id"] for row in relatives["spouses"]],
           "siblings_full": self._sibling_ids(relatives, "full"),
           "siblings_half": self._sibling_ids(relatives, "half_paternal", "half_maternal", "half"),
           "grandparents": [row["id"] for row in relatives["grandparents"]],
       }))
   ```

   Inside the class the action `family` does not shadow the module function: a method body looks names up in the module.

   `/siblings/` now also answers `classified`, so in `people/tests/test_derived.py` (phase 01) the last assertion of
   `test_relatives_and_siblings` becomes `self.assertEqual(res.data, {"full": [], "half": [], "classified": []})`.
4. `people/urls.py`: `person_family = PersonViewSet.as_view({"get": "family"})` and, before `person-siblings`,
   `path("trees/<int:tree_id>/people/<int:pk>/family/", person_family, name="person-family")`.
5. `people/models.py`: delete the methods `children`, `spouses`, `siblings` and `grandparents` of `Person` (no caller is
   left; `parents()` stays, tests use it). `branch_ids` stays.
6. `lib/types.ts`: `PersonFamily`, the JSON of spec-kinship §3.3:

   ```ts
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
   ```

7. `lib/api.ts`: `getFamily: (treeId: number, personId: number) =>
   request<PersonFamily>(`/trees/${treeId}/people/${personId}/family/`)`. Task 10 makes the first screen use it.

### 7.4 Acceptance

- `diff -r docs/redesign/reference/backend/people/kinship backend/people/kinship | grep -v "__\|Only in"` prints nothing
  (`dates.py` is phase 01's copy of the same reference).
- `people.tests.test_family` (16 tests), `people.tests.test_privacy` and `people.tests.test_derived` pass. The endpoint makes the same number of
  queries for Uji 4 (9 people) and Uji 8 (34 people), 8 at most. (Spec-kinship's "4 queries" does not count the
  permission and role lookups.)
- `grep -rnE "\.(siblings|grandparents|children|spouses)\(\)" backend --include='*.py'` prints nothing.
- `proposals.test_merge` still passes unchanged (it reads `/siblings/`).

### 7.5 Verify

```
cd backend && .venv/bin/python manage.py test people proposals trees
cd ../frontend && npm run typecheck && QA_PHASE=08 npm run qa
```

## Task 8: Kinship v2 and `cases.json` (commit 8)

### 8.1 What

K16: `relationship-to` adds the `kin` object (spec-kinship §3.4): type, path, side, seniority, half, step, adoption,
asuh, double and a second relation. The old keys stay for other clients. `cases.json` records the engine's answers so
that the TypeScript engine can be held to them.

### 8.2 Where

`backend/people/relationship_utils.py` (rewritten), `backend/people/views.py`, `backend/people/kinship/cases.json`
(generated), `backend/people/tests/test_kinship.py` (new), `.github/workflows/ci.yml`.

### 8.3 How

1. Copy `docs/redesign/reference/backend/people/relationship_utils.py` and `tests/test_kinship.py` to `backend/people/`.
2. `people/views.py`: add `from .kinship.relate import relate` and `from .relationship_utils import
   legacy_relationship`; replace the body of `relationship_to` (the decorator stays):

   ```python
   def relationship_to(self, request, tree_id=None, pk=None, other_id=None):
       graph = self.tree_graph()
       me, other = self.known(graph, pk), self.known(graph, other_id)
       kin = relate(graph, me, other)
       return Response({
           "person": me,
           "other": other,
           "other_name": graph.nodes[other].name,
           **legacy_relationship(kin, graph.nodes[me].name, graph.nodes[other].name),
           "kin": kin,
       })
   ```

   Two results change on purpose: a raising parent is no longer an `ancestor` in the old keys (it is `unrelated` there
   and `asuh` in `kin`), and a Pembaca gets the answer of the redacted tree.
3. `cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py export_kin_cases` writes `people/kinship/cases.json` (about 540 KB): for Uji
   1 to 7 and the audiences `full` and `public`, the rows the app receives (`graph`), `family()` of every person and
   `relate()` of every ordered pair. One case per line; `kin` holds only the keys that differ from `blank` at the top.
   Phase 04 gave `structures.py` no new content, so the file equals
   `docs/redesign/reference/backend/people/kinship/cases.json`. If it does not, find out why before going on.
4. `.github/workflows/ci.yml`, backend job, after `- run: python manage.py test`: `- run: python manage.py
   export_kin_cases --check`.

The app itself does not call this endpoint: phases 05 and 07 compute the same `kin` from the loaded graph with
`kinPath` (equal by Task 9's test, and without a request per question). It is for other clients of the API.

### 8.4 Acceptance

- `test_kinship.py` (5 tests): all 48 rows of its table, the redacted pair, self, the current `cases.json`, the old keys.
- `cmp docs/redesign/reference/backend/people/kinship/cases.json backend/people/kinship/cases.json` prints nothing.
- Changing one character of `cases.json` makes `export_kin_cases --check` exit 1 (try it, then restore the file).

### 8.5 Verify

```
cd backend && .venv/bin/python manage.py test people.tests.test_kinship && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py export_kin_cases --check
cd ../frontend && npm run typecheck && QA_PHASE=08 npm run qa
```

## Task 9: TypeScript parity; in-law, step and asuh words switched on (commit 9)

### 9.1 What

`lib/kin-path.ts` (phase 05) must answer exactly like `relate.py` for every pair in `cases.json`, as an editor and as a
public visitor. Only then does `GATES.kinAffinal` turn on, and the share sheet, the share cards and the landing hero say
"kakak ipar" and "ibu tiri" instead of "belum terhubung" (DECISIONS §10 #10, §11.15).

### 9.2 Where

`frontend/lib/kin-path.ts`, `frontend/lib/kin-path.test.mjs`, `frontend/lib/kin-words.ts`,
`frontend/lib/kin-words.test.mjs`, `frontend/lib/gates.ts`.

### 9.3 How

1. Append to `lib/kin-path.test.mjs` (it already imports `test`, `assert` and the engine; add `readFileSync`):

   ```js
   const golden = JSON.parse(
     readFileSync(new URL("../../backend/people/kinship/cases.json", import.meta.url), "utf8")
   );
   const whole = (kin) => ({ ...golden.blank, ...kin, also: kin.also ? whole(kin.also) : null });

   for (const { name, audience, graph, kin: rows } of golden.cases)
     test(`the backend agrees: ${name}, ${audience}`, () => {
       const g = kinGraph(graph.people, graph.relationships);
       const called = new Map(graph.people.map((p) => [p.id, p.name]));
       const wrong = [];
       for (const { me, other, kin } of rows) {
         const got = kinPath(g, me, other);
         try {
           assert.deepEqual(got, whole(kin));
         } catch {
           wrong.push({ pair: `${called.get(me)} -> ${called.get(other)}`, got, want: whole(kin) });
         }
       }
       assert.deepEqual(wrong.slice(0, 3), [], `${wrong.length} of ${rows.length} pairs differ`);
     });
   ```

2. Run `npm test`. With phase 05's engine as `docs/redesign/reference/share/lib/kin-path.ts` gives it, all 2,066 pairs
   agree (checked for this plan). If a pair differs, read the same step in `backend/people/kinship/relate.py` and correct
   `kin-path.ts`. Do not change `relate.py` or `cases.json` to make a test pass.
3. `lib/gates.ts`: `kinAffinal: true`.
4. `lib/kin-words.test.mjs`:
   - "card words": the expected list becomes `["Ayah Anda", "Ibu Anda", "Bibi Anda", "Kakak Anda", "Adik Anda",
     "Keponakan Anda", "Kakak ipar Anda", "Ibu tiri Anda", ""]` (a card leaves out "seayah", 05 Task 9; only the two
     empty words before the last change);
   - replace the test "in-law, step and asuh words stay off while GATES.kinAffinal is false" with
     "in-law, step and asuh words are on": for the same three pairs `kinShown(kin)` is `true` and `kinTerm(kin, other,
     "id")` gives "kakak ipar", "ibu tiri", "ibu asuh"; and with `{ affinal: false }` `kinAnswer` still gives the "belum
     terhubung" sentence;
   - the other tests pass `{ affinal: true }` themselves and stay as they are.
5. Phase 06's landing test reads `GATES.kinAffinal`: with the gate on, the hero's Gita line is the board's own ("… kakak
   ipar …", BOARDS §4). Run `npm test`; change no landing copy.

### 9.4 Acceptance

- `npm test` runs 14 "the backend agrees" tests (7 fixtures, 2 audiences) and all pass.
- `grep -n "kinAffinal" frontend/lib/gates.ts` shows `true`.
- QA stack, `/share/contoh-rahman` (no login), "Saya yang mana?" = Citra: Rina reads "ibu tiri", Gita "kakak ipar" or
  "ipar" (on a public link the birth dates of living people are hidden, so the order can be unknown; both are right).

### 9.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Part C: The family views (session 3)

- **Goal:** the workspace panel and the person page read `/family/` instead of walking the graph in the browser. The
  panel gains in-law and step words, "Anak tiri", "Kembar dengan", "Diasuh oleh" and the server's "Saran hubungan"; the
  person page gets the structured Keluarga tab of board Profil, frame 2.
- **Depends on:** Part B merged.
- **Branch:** `redesign/08-family-views`.
- **Files touched:** new `frontend/lib/{family-tab, i18n-family, useFamily, share-panel}.ts`,
  `frontend/lib/{family-tab, share-panel}.test.mjs`,
  `frontend/lib/test-fixtures/{rahman-family.json, rahman-people.mjs}`, `frontend/components/person-page/FamilyTab.tsx`,
  `frontend/components/workspace/CoParentQuestion.tsx`; changed `frontend/lib/{panel-family.ts, panel-family.test.mjs,
  i18n.tsx, i18n-workspace.ts, api.ts, types.ts, share-family.ts}`, `frontend/components/workspace/{PersonView,
  Workspace}.tsx`, `frontend/components/share/PublicProfile.tsx`, `frontend/components/person-page/OverviewTab.tsx`,
  `frontend/components/pages.css`, `frontend/app/(app)/trees/[treeId]/person/[id]/page.tsx`,
  `frontend/qa/routes.mjs`; removed `frontend/lib/kinship.ts`, `frontend/components/person-page/RelativesTab.tsx`.
- **Size:** L, 1.5 days, 3 commits. Gate before each commit: `QA_PHASE=08 npm run qa` (in `frontend/`).
- **The words are settled in code.** `docs/redesign/reference/family/frontend/lib/` holds the two pure modules, their
  tests (12, all pass) and both dictionaries. Copy them; the components only draw what they return. If a test fails after
  copying, the cause is a changed helper (`lib/format.ts`, `lib/kin-words.ts`): fix that, never an expected string.
- The gates govern the canvas, the legend and the editor's controls only. "Kembar dengan …", "Diasuh oleh …" and "Belum
  diketahui siapa" in the panel come with `/family/` and need no gate.

## Task 10: The panel reads `/family/` (commit 10)

### 10.1 What

`lib/panel-family.ts` keeps the output phase 03 gave it and takes its facts from `/family/` (BOARDS §5.1 table,
DECISIONS §8.7). "Saran hubungan" uses the server's suggestion instead of offering every spouse of a parent
(spec-kinship §1.10). The share page has no `/family/` (the link is anonymous), so it keeps phase 03's module, renamed
`lib/share-panel.ts`.

### 10.2 Where

`frontend/lib/{panel-family.ts, panel-family.test.mjs, i18n-family.ts, i18n-workspace.ts, i18n.tsx, useFamily.ts}`,
`frontend/lib/{share-panel.ts, share-panel.test.mjs}` (renamed), `frontend/components/share/PublicProfile.tsx`,
`frontend/lib/test-fixtures/{rahman-family.json, rahman-people.mjs}`, `frontend/components/workspace/{PersonView,
CoParentQuestion}.tsx`, `frontend/components/workspace/Workspace.tsx`.

### 10.3 How

1. **The share page's copy, before anything else.** `components/share/PublicProfile.tsx` (phase 05 Task 17) builds its groups
   with today's `panelFamily`, for visitors and for staff's full support view.

   ```
   cd frontend
   git mv lib/panel-family.ts lib/share-panel.ts
   git mv lib/panel-family.test.mjs lib/share-panel.test.mjs
   ```

   In `share-panel.ts`:
   - `panelFamily` → `sharePanelFamily`, `PanelFamilyInput` → `SharePanelInput`, `PanelFamily` → `SharePanel`;
   - delete `relationLine` and the import of `kinStruct`; delete `centredId` from the input and `centred` and `relation` from
     the output (the share page always passed `centredId: null`; its relation line is `kinCardWord`);
   - `adoptedBy` becomes `edge(p, c)?.is_biological === false && edge(p, c)?.nonbio_kind !== "raised"`, so the full support
     view never calls a raised child "angkat";
   - the comment on top: "The share page's family groups. A share link has no /family/; the panel of the workspace uses
     lib/panel-family.ts."

   In `share-panel.test.mjs`: import `sharePanelFamily` from `./share-panel.ts` and call it; drop `centredId` from every
   call; delete the test "relation words down the line, and no guess for in-laws" and the assertions on `.relation` and
   `.centred`. Six tests stay, with their expected strings unchanged. In `PublicProfile.tsx` change the import and the call
   (`sharePanelFamily({ person, people, relationships, coparents, editor: !!support?.full, … })`, without `centredId`).
   `grep -rln "panel-family" frontend/app frontend/components` must now name only workspace files.
2. Copy from `docs/redesign/reference/family/frontend/lib/` to `frontend/lib/`: `panel-family.ts`,
   `panel-family.test.mjs`, `i18n-family.ts`, `test-fixtures/rahman-family.json`, `test-fixtures/rahman-people.mjs`.
   Merge `familyEn` and `familyId` into `DICTS` after `workspaceEn` / `workspaceId`. In `i18n-workspace.ts` delete
   every `panel.rel.*` key except `panel.rel.line`, in both dictionaries; `panel.adoptedBy1`, `panel.adoptedBy2` and
   `panel.sib.*` stay, `share-panel.ts` reads them. If phase 04 or 05 changed `panel-family.ts` since phase 03 (compare
   `share-panel.ts` with `docs/redesign/reference/workspace/frontend/lib/panel-family.ts`), make the same change in the new
   `panel-family.ts`.
   What differs for the caller: the input gains `family: PersonFamily | null` and `kin: Kin | null`; `adopted` is
   replaced by `notes: { kind, text }[]`; each group has `step: string[]`.
3. `lib/useFamily.ts`:

   ```ts
   "use client";

   import { useCallback, useEffect, useState } from "react";
   import { api } from "./api";
   import type { PersonFamily } from "./types";

   const known = new Map<string, PersonFamily>();
   // Login and logout (lib/auth.ts): never show one account the answers of another.
   if (typeof window !== "undefined") window.addEventListener("silsilah:auth", () => known.clear());

   /** /family/ of one person. `graph` is the object api.getGraph returned: it is a new one only when the tree changed
    * (a 304 gives the same object back), and then the family is asked again. Until the answer arrives the last known
    * one stays, so a refresh never blinks; `family` is null only the first time. */
   export function useFamily(treeId: number, personId: number | null, graph: unknown) {
     const key = personId != null && personId > 0 ? `${treeId}:${personId}` : null;
     const [, redraw] = useState(0);
     const [failed, setFailed] = useState<{ key: string; error: unknown } | null>(null);
     const [attempt, setAttempt] = useState(0);
     useEffect(() => {
       if (!key || personId == null || !graph) return;
       let live = true;
       api.getFamily(treeId, personId).then(
         (family) => {
           known.set(key, family);
           if (live) { setFailed(null); redraw((n) => n + 1); }
         },
         (error) => { if (live) setFailed({ key, error }); }
       );
       return () => { live = false; };
     }, [key, treeId, personId, graph, attempt]);
     const retry = useCallback(() => setAttempt((n) => n + 1), []);
     const family = key ? known.get(key) ?? null : null;
     return { family, error: !family && failed?.key === key ? failed?.error : null, retry };
   }
   ```

   `lib/auth.ts` is not changed: `setToken` and `clearToken` dispatch `silsilah:auth` since phase 07 Task 8 (`grep -n
   "silsilah:auth" frontend/lib/auth.ts` prints a line). Importing this file there would close a circle.
4. `PersonView.tsx`:
   - `const { family, error, retry } = useFamily(tree.id, selected.id, graph)`, with `graph` the object `Workspace` holds
     from `api.getGraph`; `const kinG = useMemo(() => kinGraph(people, relationships), [people, relationships])` over the
     saved people and links only (no ghosts); `kin = centredId == null ? null : kinPath(kinG, centredId, selected.id)`.
     Pass `family` and `kin` to `panelFamily`; the rest of its input stays.
   - The `.pv-line` of `f.adopted` becomes one `.pv-line` per `f.notes`, each with a 16 px icon: `placeholder`
     `circle-help`, the other kinds the icon `f.adopted` had.
   - Under the rows of the child group, each `step` line as `.pv-empty` (14/20 `--muted`, no button). A group with only
     `step` lines is drawn.
   - While `family` is null and there is no error: under the head, three `Skeleton`s 56 px high, 8 px apart, in a
     container with `aria-busy="true"`; no group headings, no "Belum ada". With an error: `ErrorState level="section"`
     with the title "Keluarga belum bisa dimuat." (`family.loadError`) and `onRetry={retry}`.
   - The head (name, facts, actions) never waits for `/family/`. "Anak ke-1 dari 2" appears with it; reserve nothing.
5. "Saran hubungan". Delete `coParentSuggestions` and everything only it used (`grep -rn "coParentSuggestions"
   frontend`). New `components/workspace/CoParentQuestion.tsx`, drawn in the same `Card` (heading `panel.suggested`) for
   editors when `family.suggestions.co_parents[0]` exists and `localStorage["silsilah_coparent_no_{treeId}_{childId}_{suggestedId}"]`
   is not `"1"` (read after mount, in a `try`): the question `family.askBirthParent{Female|Male|None}` by the suggested
   person's gender ("Apakah Yuni juga ibu kandung Rizal?", 16/24), then three buttons in a wrapping row, gap 8:
   - outline `family.yes{…}` ("Ya, ibu kandung"): phase 04's `saveChanges(new ChangeSet().link("parent_child", suggested,
     child, { is_biological: true }), { summary: t("link.done.bio", { child: fullName(childPerson), of:
     fullName(suggestedPerson) }) })`, with ids in `link` and the two `Person`s in the toast. The key exists since phase 04:
     "Rizal sekarang tercatat sebagai anak kandung Yuni"; `saveChanges` adds "Urungkan";
   - outline `family.step{…}` ("Ibu tiri"): writes the storage key `"1"`, sends nothing (a step-parent is derived);
   - text `family.no` ("Bukan"): the same as "Ibu tiri".
   The likely-duplicates part of the card stays as it is.

### 10.4 Acceptance

- `npm test`: `panel-family.test.mjs` (8 tests) passes, among them "Mantan menantu H. Bapak Rahman", "Cucu menantu H.
  Bapak Rahman", "Istri Ahmad Rahman · juga sepupu", "Anak tiri: Budi, Citra (anak Nadia)".
- `grep -rn "coParentSuggestions\|kinStruct\|relativesOf" frontend/components/workspace frontend/lib/panel-family.ts`
  prints nothing.
- QA stack as `demo`: the panel of each person of Keluarga Besar Rahman reads as the BOARDS §5.1 table, Nadia, Rina and
  Gita included. As `citra` on Ahmad Rahman: no "mantan", "cerai", "angkat" or "belum diisi". In Uji 7, Rizal's panel
  shows no suggestion.
- Changing a name and returning to the panel does not flash a skeleton.
- `share-panel.test.mjs` (6 tests) passes; `grep -n "kinStruct\|centredId" frontend/lib/share-panel.ts` prints nothing;
  `grep -n "sharePanelFamily" frontend/components/share/PublicProfile.tsx` prints the import and the call.
- Rows `share-person` and `share-list` pass; on `/share/contoh-rahman` Ahmad Rahman's sheet still lists "Anak dari Nadia (2)"
  before "Anak dari Rina (2)".

### 10.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 11: The person page's Keluarga tab (commit 11)

### 11.1 What

`FamilyTab` replaces phase 07's flat `RelativesTab`: parents with their kind, one card per marriage in order with that
marriage's children inside, siblings with "seayah" and "seibu", grandchildren, and in-laws folded away (spec-pages §1.2,
board Profil frame 2).

### 11.2 Where

`frontend/components/person-page/FamilyTab.tsx` (new), `RelativesTab.tsx` (removed), `frontend/lib/family-tab.ts` and
`family-tab.test.mjs` (new), `frontend/components/person-page/OverviewTab.tsx`, `frontend/lib/i18n-family.ts`,
`frontend/components/pages.css`, `frontend/app/(app)/trees/[treeId]/person/[id]/page.tsx`,
`frontend/components/workspace/Workspace.tsx` (one parameter), `frontend/qa/routes.mjs`.

### 11.3 How

1. Copy `family-tab.ts` and `family-tab.test.mjs` from `docs/redesign/reference/family/frontend/lib/`.
2. `FamilyTab` props: `{ tree: Tree; person: Person; people: Person[]; relationships: Relationship[]; family:
   PersonFamily | null; error: unknown; onRetry(): void; relation: ReactNode; compare: ReactNode }`. The page calls
   `useFamily(tree.id, person.id, graph)`, passes phase 07's relation card as `relation` and its `CompareCard` as
   `compare`, and uses `familyCount(family, editor)` as the count of the "Keluarga" tab (no count while it is null).
   `editor` = the same test the page uses for writers (`my_write_mode != null`).
3. `const m = familyTab({ … })`. Column max 680, gap 32; every section `<section aria-labelledby>` with an `h2` 20/26/700
   and gap 12. In this order, each left out when it has nothing to show:

| Section | `h2` | Content |
|---|---|---|
| relation | | `relation` (phase 07's card "Hubungan dengan Anda") |
| parents | "Orang tua" | `m.parents` as rows; `m.missingParents` as lines 16/24 `--muted`, 48 high; then the button "Tambah orang tua" (`arrow-up`) |
| spouses | "Pasangan · urutan pernikahan" with two or more, else "Pasangan" | one card per `m.marriages`; then each `m.otherChildren` as a block; then, side by side, "Tambah pasangan" (`heart`) and "Tambah anak" (`arrow-down`). With no marriage and one `otherChildren` group, the `h2` is "Anak" and the group has no label of its own |
| siblings | "Saudara" | `m.siblings` as rows; "Tambah saudara" (`arrow-left-right`) |
| grandparents | "Kakek-nenek" | `m.grandparents` as rows |
| grandchildren | "Cucu ({n})" | `m.grandchildren` as chips |
| in-laws | | a closed `<details>` card, `<summary>` 48 high, 16/600 "Keluarga karena pernikahan ({n})" and `chevron-down` 20 that turns in `--dur-state`; inside, `m.inLaws` as rows |
| compare | | `compare` |

   - Row: `PersonRow` with `href="/trees/{id}/person/{pid}"`, `meta={row.meta}`, `trailing` = the label, 14/20 600
     `--ink-soft`. 56 high; the row reaches 12 px past the column on both sides (`margin: 0 -12px`), as on the board.
     Under 760 a label longer than 18 characters moves under the name as a second meta line.
   - Marriage card (`Card`, `<section aria-label="{order} · {label}: {name}">`, padding `12px 16px 8px`, gap 8): with an
     order, a 24 px circle (1.5 px `--border-control`, `--r-pill`, 14/600 `--ink-soft`) and the label 14/20 600 `--muted`;
     without one, only the label. Then the spouse's row, `line` 14/20 `--ink-soft` (left out when null), `childrenLabel`
     14/20 600 `--muted`, and the children as chips (gap `0 8px`, 4 px under the label).
   - Child chip: a link, 48 high hit area around a `.chip` 40 high: `GenderGlyph size={16}`, the name 14/600, the year 14/400
     `--muted`, then one neutral `Tag` per tag. `otherChildren` block: label 14/20 600 `--muted`, `note` 14/20 `--muted`
     beside it after " · ", then chips.
   - Add buttons (writers only): `Button variant="text"` with the icon 20, `href="/trees/{id}?p={personId}&tambah={kind}"`,
     `kind` = `parent`, `spouse`, `child` or `sibling`. "Tambah orang tua" has `reason={m.parentsFull}` ("Ayah dan ibu
     sudah ada") when that is set; a button with a reason takes no `href`. "Tambah saudara" never has a reason: for
     someone without parents the composer asks for them in the same form (spec-editor §4.4). Delete the unused key `family.siblingNeedsParent` from
     `lib/i18n-family.ts`, in both dictionaries, if the copied file has it.
   - Nobody at all and not a writer: section empty "Belum ada keluarga yang tercatat." (`EmptyState align="start"`).
   - `family === null`: two skeleton sections (heading 120 x 26, three rows 56); error: `ErrorState level="section"` with
     `family.loadError` and retry. `relation` and `compare` show in every state.
4. `OverviewTab`'s "Keluarga" chips (phase 07 Task 23 item 7) take their ids from the same `family`, passed down by the page
   (one `useFamily` for both tabs): `family.parents`, `family.spouses`, then the `items` of every `family.children` group, in
   the server's order, at most 12. While `family` is null: three `Skeleton`s 40 high in the chip row; with an error: the
   same `ErrorState` as the tab. Any `api.getRelatives` call or graph walk phase 07 left there goes.
5. `Workspace`: phase 07 reads `?tambah=1` once. Extend the same effect: `tambah` ∈ `parent | spouse | child | sibling`
   together with `?p=` calls `openComposer(p, tambah)`; the parameter is then removed with `router.replace(…, { scroll:
   false })`, `?p=` stays.
6. `qa/routes.mjs`: `{ id: "person-family", path: "/trees/{tree}/person/{person:Ahmad Rahman}#keluarga", as: "demo",
   themes: ["light"], from: 8 }`, in the form the other rows have.

### 11.4 Acceptance

- `family-tab.test.mjs` (4 tests) passes: the board's frame 2 word for word, count 9 included.
- `QA_PHASE=08 npm run qa -- --only person-family,person,person-citra` ends with no `FAIL`.
- `demo`, Uji 1, Hasan: step-parents Siti Aminah and Khadijah "Ibu tiri"; siblings "Kakak seayah", "Adik seayah", and
  Yusuf "Kakak seibu" with "ayah Umar"; Abdullah's page has three marriage cards, each with its own children. Uji 4,
  Putri: "Ayah angkat", "Ibu angkat", "Ayah", "Ibu". Uji 2, Budi Santoso: "Cerai 20 Maret 1995".
- `citra` on Ahmad Rahman: "Istri" Rina without dates, "Anak dengan Nadia (2)", no "cerai", "angkat", "Tambah".
- "Tambah anak" on the page opens the composer for that person in the workspace; Back returns to the tab.
- `grep -rn --exclude-dir=node_modules --exclude-dir=.next "RelativesTab" frontend` prints nothing; `grep -rn "getRelatives"
  frontend/components frontend/app` prints nothing.
- "Tambah saudara" of Gita (no parents) opens the composer on "Saudara".

### 11.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 12: The old kinship code goes (commit 12)

### 12.1 What

One engine on each side is left: `relate.py` and `kin-path.ts`. Everything that guessed relations another way is deleted.

### 12.2 Where

`frontend/lib/{kinship.ts, api.ts, types.ts, share-family.ts, i18n.tsx, i18n-workspace.ts}` and whatever the greps below
still name.

### 12.3 How

1. `grep -rln "lib/kinship\|from \"./kinship" frontend/app frontend/components frontend/lib`: phases 05 and 07 moved every
   caller to `lib/kin-path.ts` and `lib/kin-words.ts`. Move a caller that is left the same way: `kinLabel` → `kinTerm`,
   `kinSentence` → `kinAnswer`, `regionalTerm` → `kinCallTerms`. Then delete `lib/kinship.ts`.
2. Delete `api.getRelatives`, `api.getRelationship` and the types only they used (`Relatives`, `RelationshipTo`). The
   endpoints stay (CLAUDE.md "API shape").
3. `lib/share-family.ts`: delete `kinStruct` if it is still there, and any export no file imports any more. `shareGraph` and
   `relativesOf` stay for `lib/share-panel.ts`, `birthPosition` and `lifeMoments` for the share profile (it has no
   `/family/`: the link is anonymous and its payload is already redacted).
4. i18n: delete the keys no code reads any more among `panel.relToYou`, `panel.isYou`, `panel.half*`, `relcalc.*`
   and `rel.half*` (check each with `grep -rn "<key>" frontend/app frontend/components frontend/lib`). Keep `panel.sib.*`:
   both panel modules build some of those names (`panel.sib.half.${sex}`), which a search for the whole key does not find.

### 12.4 Acceptance

- `grep -rnE "lib/kinship|kinStruct|getRelatives|getRelationship|kinLabel|kinSentence|regionalTerm" frontend/app frontend/components frontend/lib`
  prints nothing.
- `ls frontend/lib/kinship.ts` fails.
- `npm test`, `npm run typecheck` and the full gate pass.

### 12.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Part D: The cues and the docs (session 4)

- **Goal:** the tree draws what the data now says: a dotted drop and "asuh" for a raised child, a fork and "kembar" for
  twins, `circle-help` and "Belum diketahui" for a stored person nobody has identified. The composer, "Urutan lahir" and
  the edit form can record them. `CLAUDE.md` and `PRD.md` follow, and the after-shots are taken.
- **Depends on:** Part C merged.
- **Branch:** `redesign/08-cues`.
- **Files touched:** new `frontend/lib/{family-rules.ts, family-rules.test.mjs, composer-cues.test.mjs}`,
  `docs/redesign/shots/08/*.jpg`; changed `frontend/lib/{tree-layout, lineage, tree-lines, gates, composer, person-search,
  duplicates, i18n-editor}.ts`, `frontend/components/tree-view/{TreeScene, TreeLines}.tsx`, `tree.css`,
  `frontend/components/relative-composer/*.tsx`, `frontend/components/relationship-form/BirthOrderForm.tsx`,
  `frontend/components/person-form/PersonForm.tsx`, `frontend/components/share/{SearchSheet, PickerSheet}.tsx`,
  `backend/people/tests/test_privacy.py`, `frontend/qa/{routes, fixture}.mjs`, `CLAUDE.md`, `PRD.md`.
- **Size:** M, 1 day, 6 commits. Gate before each commit: `QA_PHASE=08 npm run qa` (in `frontend/`).

## Task 13: Who is raised, who are twins (commit 13)

### 13.1 What

The rules behind the two line cues, in one pure module, and their place in the engine, the lineage and the line builder.
All gates are still off, so nothing on screen changes except one correction: a child with birth parents and a raising
parent hangs from the birth parents (spec-structures L10 item 3), as the server's ranks do since Task 7.

### 13.2 Where

`frontend/lib/family-rules.ts`, `frontend/lib/family-rules.test.mjs` (new); `frontend/lib/{tree-layout, lineage,
tree-lines}.ts`.

### 13.3 How

1. Copy `family-rules.ts` and `family-rules.test.mjs` from `docs/redesign/reference/family/frontend/lib/`.
2. `git apply docs/redesign/reference/family/frontend/tree-cues.patch`. If a hunk no longer applies because a later phase
   touched the file, make the same edit by hand. What it does:
   - `tree-layout.ts`: raising parents are left out of `choosePrimary` when the child has any other parent; `twinGroups`
     also joins children with the same `twin_group`, so twins without dates stand side by side.
   - `lineage.ts`: `FamilyGraph.raised`, and the same rule in `drawnParents` (the line, folding and Keturunan agree with
     the layout).
   - `tree-lines.ts`: `SegmentOptions` gains `raised?: Set<string>` and `twins?: number[][]`. A raised child's drop is
     `raisedDrop` (members only); when every child of a family is raised, its stem is too. Twins' drops are `twinFork`:
     straight lines from one point on the bar, the middle of their cards, to each card's top centre; the bar ends at that
     point. `markPath` follows the fork. Chips: "asuh" where "angkat" would stand; one "kembar" per fork, centred under
     its point, 14 px below the bar, 6 px when the row gap is short (compact).

### 13.4 Acceptance

- `npm test`: the 7 tests of `family-rules.test.mjs` and every existing tree test (`tree-layout`, `lineage`, `tree-lines`,
  `card-fit.kit`) pass unchanged.
- `QA_PHASE=08 npm run qa -- --only qa-tree-full,qa-tree-compact,qa-tree-public,qa-tree-leluhur` passes; the shots look as
  before.

### 13.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 14: The "asuh" cue (commit 14)

### 14.1 What

A raised child's drop is round dots, with the chip "asuh" (DECISIONS §8.3). Owner and Kontributor see it; Pembaca and
public links see plain descent. "Diasuh" becomes a choice in the editor.

### 14.2 Where

`frontend/lib/gates.ts`, `frontend/components/tree-view/{TreeScene, TreeLines}.tsx`, `frontend/components/tree-view/tree.css`,
`frontend/qa/routes.mjs`.

### 14.3 How

1. `TreeScene.tsx`, the call of `layoutSegments`: add `raised: GATES.asuh ? raisedLinks(relationships) : undefined`.
2. `TreeLines.tsx`: `raisedDrop` draws `<path className={"line-foster" + (seg.onPath ? " is-path" : "")}
   d={segmentPath(seg).d}>` (2.5 px round dots every 6 px, from `tokens.css`). `tree.css`: `.line-foster.is-path { stroke:
   var(--path); stroke-width: 2.5; }`. Its patch at a crossing uses the same classes.
3. `GATES.asuh = true`. With it, without another change: the legend row "Anak asuh" (members), and "Diasuh" in the
   composer, `LinkView` and "Ganti orang tua" (phase 04 built them behind the gate).
4. `routes.mjs`: `cue-asuh`, `/qa/tree?tree=uji4&audience=member&preset=full&view=all&folds=none&selected=Rudi`, as `demo`,
   light, from 8.

### 14.4 Acceptance

- `cue-asuh`: Rudi hangs from Rahmat and Nur by a dotted line in `--path` (he is selected), with the chip "asuh"; Putri's
  drop has the ring and "angkat". The panel of the workspace says "Diasuh oleh Rahmat Hidayat dan Nur Fadilah" for Rudi.
- `getComputedStyle(document.querySelector(".line-foster")).strokeDasharray` is `0px, 6px`.
- The legend lists "Anak asuh" for `demo` and not for `citra`.
- In the composer, "Anak" + "Diasuh" + a name saves a link with `nonbio_kind: "raised"`, and the new child's drop is dotted.

### 14.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 15: The "kembar" cue and the twin toggles (commit 15)

### 15.1 What

Twins hang from one point of the bar, with one chip "kembar" (§8.3, everyone sees it). "Kembar dengan atas" in the names
list and "Kembar" in "Urutan lahir" record twins whose dates nobody knows (spec-editor §4.2 item 5, §4.9).

### 15.2 Where

`frontend/lib/{gates, composer, i18n-editor}.ts`, `frontend/lib/composer-cues.test.mjs`,
`frontend/components/tree-view/{TreeScene, TreeLines}.tsx`, `frontend/components/relative-composer/{RelativeComposer,
NamesField}.tsx`, `frontend/components/relationship-form/BirthOrderForm.tsx`, `frontend/qa/routes.mjs`.

### 15.3 How

1. `TreeScene.tsx`: `twins: GATES.kembar ? twinSets(people.values(), relationships) : undefined`. `TreeLines.tsx`:
   `twinFork` draws as `descent` (`line-descent`, + ` is-path`).
2. `git apply docs/redesign/reference/family/frontend/composer-cues.patch` and copy `composer-cues.test.mjs`. The patch
   also carries Task 16's composer logic (`unknown`), which stays inactive until `initialState` receives
   `unknownParents`.
3. `i18n-editor.ts`, both dictionaries:

   | Key | id | en |
   |---|---|---|
   | `composer.names.twin` | Kembar dengan atas | Twin of the one above |
   | `order.twin` | Kembar | Twins |
   | `order.twinPair` | {a} dan {b} kembar | {a} and {b} are twins |
   | `order.twinByDate` | Tanggal lahirnya sama | Their birth dates are the same |
   | `composer.s.siblingUnknown` | {a} dan {b} akan menjadi anak dari orang tua yang belum diketahui. | {a} and {b} will become children of parents who are not known yet. |
   | `composer.sib.count` | {count} saudara | {count} siblings |
   | `composer.sib.unknown` | Belum diketahui | Not known |
   | `edit.unknownPerson` | Belum diketahui siapa | Not yet identified |
   | `edit.unknownPersonHelp` | Matikan setelah nama aslinya ditulis. | Turn this off once the real name is written. |

4. `NamesField`, two names or more, rows from the second on, when `GATES.kembar` and the link is "Kandung": in the second
   line of the row block, after `GenderChoice`, a toggle `Chip` (`selected={row.twin}`) `composer.names.twin`. Pressing it
   sets `twin`, and copies the birth date of the row above when this row has none. The row's "ke-{n}" then shows the number
   of the first twin. Changing the link to Angkat or Diasuh hides the chip (the patch ignores `twin` there).
5. `BirthOrderForm`:
   - State `tokens: Map<number, number>`, from `twinTokens(children)` at the start order. A child is moved with its own
     token; nothing else changes while dragging.
   - Between two neighbouring rows, when `GATES.kembar`: a toggle `Chip` `order.twin` centred on the 4 px gap (40 px high
     with a fine pointer, 48 on touch; the gap grows to fit it: 48/56 px), `aria-label` `order.twinPair` with both names,
     `aria-pressed` when both have the same token. Pressing joins the two rows' sets (every member gets the smaller token)
     or takes the lower row, and those of its set below it, out into a set of their own (a set of one has no token). When
     the two share an exact birth date the chip is pressed and disabled with `reason` `order.twinByDate`.
   - A row's number is the number `numberWithTwins` gives it: twins side by side read "2 · 2" with the next child "4".
   - "Simpan urutan" sends one `update_person` with `birth_order` and `twin_group` per entry of `numberWithTwins(order,
     tokens)`; it is enabled when that list is not empty (or nobody has a number yet).
6. `GATES.kembar = true` (the legend row "Kembar" appears for everyone).
7. `routes.mjs`: `cue-kembar`, `/qa/tree?tree=uji5&audience=member&preset=full&view=all&folds=none&selected=Aqil`, as
   `demo`, light, from 8.

### 15.4 Acceptance

- `composer-cues.test.mjs` (3 tests), `composer.test.mjs` and `i18n-editor.test.mjs` pass.
- `cue-kembar`: Rama and Shinta share one fork, Aqila, Aqil and Aqsa another with the middle line straight; two "kembar"
  chips; Aqil's line and the bar from the stem to the fork are `--path`, the other two are not. No chip touches a card, at
  1440 and at 390.
- "Urutan lahir" of Ahmad Rahman: press "Kembar" between Budi and Citra, save: both are "anak ke-1", the tree draws the
  fork, "Urungkan" removes it. The same for Eka and Fajar changes their numbers but draws no fork (Fajar is adopted).
- Harness case "same birth order, no mark" (`13b-birth-order-twins`): siblings with an equal number and no mark stand
  together without a fork (covered by `bornTogether` in `family-rules.test.mjs`).

### 15.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 16: The placeholder person (commit 16)

### 16.1 What

"Belum diketahui" for a stored person (DECISIONS §8.2, §11.25), the way to create one (siblings of someone without
parents, spec-editor §4.4) and the way to resolve it (the edit form). Such a person never turns up as a suggestion.

### 16.2 Where

`frontend/lib/{gates, lineage, duplicates, person-search}.ts`, `frontend/components/tree-view/TreeScene.tsx`,
`frontend/components/relative-composer/{RelativeComposer, NameOrPerson}.tsx`,
`frontend/components/person-form/PersonForm.tsx`, `frontend/components/share/{SearchSheet, PickerSheet}.tsx`,
`frontend/qa/{routes, fixture}.mjs`.

### 16.3 How

1. `TreeScene.tsx`, card states: add `"placeholderPerson"` when `GATES.placeholderPerson && p.is_placeholder`. `cardModel`
   (phase 02) then draws it: an ordinary solid card, the name as stored, `circle-help` 16 and "Belum diketahui" in
   `--muted` on the years line, `aria-label` "{name}, belum diketahui". Never the dashed frame of an empty slot.
2. `GATES.placeholderPerson = true` (legend row "Belum diketahui siapa", everyone).
3. Composer, Saudara, for an anchor without parents: `RelativeComposer` passes `unknownParents: GATES.placeholderPerson` to
   `initialState`. In the two parent fields, beside the label, a toggle `Chip` `composer.sib.unknown` ("Belum diketahui"),
   pressed while `slot.unknown` and the field is empty. Typing a name turns it off; clearing the field leaves it off;
   pressing it clears the field and sets `unknown`. With both pressed (the default) the form can be sent as soon as a
   sibling is named, and the preview says "Rina dan Rizal akan menjadi anak dari orang tua yang belum diketahui." The
   `Switch` "Mereka menikah" is hidden while either is unknown. Stored names: "Ayah {anchor}", "Ibu {anchor}", with
   `is_placeholder: true` (they are the family's to rename, also in an English session).
4. `PersonForm`, only for a person with `is_placeholder`: a `Switch` under the name, `edit.unknownPerson`, on, help
   `edit.unknownPersonHelp`. Changing the name turns it off; the reader can turn it on again. It is saved as
   `is_placeholder` with the rest of the form.
5. Left out of suggestions:
   - `lib/duplicates.ts` `likelyDuplicates`: `if (person.is_placeholder) return [];` and skip `p.is_placeholder`;
   - `lib/person-search.ts` `lookalikes`: skip `e.person.is_placeholder` (the search itself still finds them for members);
   - `lib/lineage.ts` `defaultRoot`: `const named = tops.filter((id) => !g.byId.get(id)?.is_placeholder); const best =
     pickRoot(g, named.length ? named : tops);`
   - the share page's people search and "Saya yang mana?" (`SearchSheet`, `PickerSheet`): people with `is_placeholder` are
     not in the list they search.
6. QA: `fixture.mjs` creates, once per run as `demo`, the tree "Pohon QA belum diketahui" (BOARDS §1.7 `placeholder`) with
   one change request: Wati (female, 1960, year), "Ayah Rizal" (male, `is_placeholder`), Rizal (male, 1985, year), both
   parents linked. A `{person:…}` in a path that names a tree is looked up in that tree. `routes.mjs`: `cue-placeholder`,
   `/trees/{tree:Pohon QA belum diketahui}?p={person:Ayah Rizal}`, as `demo`, light, from 8.

### 16.4 Acceptance

- `cue-placeholder`: the card "Ayah Rizal" has a solid 1.5 px edge, `circle-help` and "Belum diketahui"; the panel says
  "Belum diketahui siapa"; there is no "Ini saya" and Rizal's panel lists Ayah Rizal as a parent with no "Ayah belum diisi".
- As `demo` in that tree: Wati, "Tambah saudara", "Sari", send: three people appear (Sari, Ayah Wati, Ibu Wati), Sari and
  Wati are full siblings. Opening "Ayah Wati", writing "Pak Harun" and saving turns the cue off.
- `grep -rn "is_placeholder" frontend/lib/duplicates.ts frontend/lib/person-search.ts frontend/lib/lineage.ts
  frontend/components/share` prints a line for each.
- `grep -n "false" frontend/lib/gates.ts` prints nothing.

### 16.5 Verify

```
cd frontend && npm test && npm run typecheck
QA_PHASE=08 npm run qa
```

## Task 17: `CLAUDE.md` and `PRD.md` (commit 17)

### 17.1 What

DECISIONS §11.26: the docs commit of phase 08.

### 17.2 Where

`CLAUDE.md`, `PRD.md`.

### 17.3 How

Apply `docs/redesign/CLAUDE-SECTION.md`, `## Part 2 · Data and cues (phase 08 docs commit)`: eight edits in `CLAUDE.md` and
one in `PRD.md`, each given as "Current" and "New". Where the current text differs because phase 04 edited it, keep that
phase's words and make the same change. Nothing else in either file.

### 17.4 Acceptance

- The four commands of that part's "Check" block print what it says.
- `grep -n "kinship.ts" CLAUDE.md` prints nothing.

### 17.5 Verify

```
git diff --stat          # CLAUDE.md and PRD.md only
cd frontend && QA_PHASE=08 npm run qa
```

## Task 18: Screenshots (commit 18)

### 18.1 What

The after-shots of every screen this phase changed, small, in git.

### 18.2 Where

`docs/redesign/shots/08/`.

### 18.3 How

After a full gate run:

```
cd frontend
QA_PHASE=08 npm run qa
QA_PHASE=08 npm run qa -- --copy-shots --only workspace-ahmad,workspace-budi,workspace-citra,person,person-citra,person-family,cue-asuh,cue-kembar,cue-placeholder
```

Put them beside the before-shots of Task 6 and the boards (next section); fix what departs from the boards before
committing.

### 18.4 Acceptance

- `ls docs/redesign/shots/08/*.jpg | wc -l` prints `18`; the command's last line says the folder is under 2 MB.
- The PR description links the shots, pastes `qa/out/report.md`, and says that `person-family` and the three `cue-*` rows
  have no before-shots.

### 18.5 Verify

```
cd frontend && QA_PHASE=08 npm run qa      # Gate passed.
```

## Compare with the canvas

Renders are in `docs/redesign/reference/boards/`, markup in `docs/redesign/reference/canvas/`.

| Board · frame | Compare with | At |
|---|---|---|
| `Struktur.jpg` tile 7 "Anak asuh" | row `cue-asuh` | 1440 x 900 |
| `Struktur.jpg` tile 8 "Kembar" | row `cue-kembar` (the board's twins are other people; compare fork, chip, path) | 1440 x 900, 390 x 844 |
| `Struktur.jpg` tile 18 "Belum diketahui siapa" | row `cue-placeholder` | 1440 x 900 |
| `Struktur.jpg` tile 10 "Anak tiri (hanya di panel)" | `/trees/{tree}?p={Rina}`: the panel line; no line on the tree | 1440 x 900 |
| `Struktur.jpg` tile 17 "Leluhur yang sama dua kali" | Uji 6, Eka selected with Dimas as the centre: "Istri Dimas · juga sepupu" | 1440 x 900 |
| `Keterangan.jpg` frames 1 and 3, with the rows tagged "Menyusul (tahap 8)" | the legend as `demo`: 15 rows; as `citra`: 10 | 390 x 844, 1440 x 900 |
| `Kekerabatan.jpg` sections 1 and 5 | first lines of the panel for all 12 people; "tiri", "ipar", "mertua" | 1440 x 900 |
| `Profil.jpg` frame 2 | row `person-family` (as `budi` the filled button reads "Usulkan perubahan") | 1440 x 900 |
| `Profil.jpg` frame 5 | row `person-citra` | 390 x 844 |
| `Workspace.jpg` | row `workspace-ahmad`: unchanged except where `/family/` is more exact | 1440 x 900 |

Known differences, all intended: `Kekerabatan.jpg` section 3's second crop and section 7's Gita ("belum terhubung", "Masih
hidup") show the state before this phase; the frames tagged "Menyusul (tahap 8)" no longer need the tag; on public links and
for a Pembaca, "kakak" or "adik" can read "saudara" when the dates of living people are hidden; twins known only by equal
birth dates of living people show no fork there for the same reason (twins marked with "Kembar" do).

## Done when

**Part A**
- [ ] Migrations 0022 and 0023 exist, each with one `AddField`; `makemigrations --check` is clean.
- [ ] `twin_group` and `is_placeholder` survive proposal, changelog, revert, merge, ghost and public payload.
- [ ] A placeholder cannot be claimed, picked when joining, or kept in a merge over a known person.
- [ ] The 14 GEDCOM tests pass; "Impor & ekspor" previews a file and can import into a new tree.
- [ ] Ten before-shots are committed.

**Part B**
- [ ] `/family/`, `/siblings/`, `/relatives/` and `relationship-to` answer from `TreeGraph`, redacted by audience.
- [ ] `test_family` (16) and `test_kinship` (5) pass; `export_kin_cases --check` runs in CI.
- [ ] `lib/kin-path.ts` agrees with all 2,066 pairs of `cases.json`; `GATES.kinAffinal` is true.

**Part C**
- [ ] The panel and the Keluarga tab read `/family/`; `panel-family` (8) and `family-tab` (4) tests pass;
  the share page's groups read as before (`share-panel`, 6).
- [ ] "Saran hubungan" follows the server and remembers "Bukan" and "Ibu tiri" on this device.
- [ ] `lib/kinship.ts`, `RelativesTab`, `api.getRelatives` and `api.getRelationship` are gone.

**Part D**
- [ ] The asuh, kembar and placeholder cues match Struktur tiles 7, 8 and 18; every gate in `lib/gates.ts` is true.
- [ ] No "asuh", "angkat", "cerai", "mantan" for a Pembaca or on a public link.
- [ ] `CLAUDE.md` and `PRD.md` carry CLAUDE-SECTION Part 2.
- [ ] 18 after-shots are committed; the folder is under 2 MB.

**Each part**
- [ ] `QA_PHASE=08 npm run qa` ends with `Gate passed.`; `WARN` lines are in the PR description; nothing was pushed to `main`.

## Commits

Run the gate before each commit and end each message with the attribution lines your session requires.

| Part | Commit | Subject | Task |
|---|---|---|---|
| A | 1 | `feat(people): twin_group for twins without dates` | 1 |
| A | 2 | `feat(people): placeholder for a relative not yet identified` | 2 |
| A | 3 | `feat(gedcom): keep every parent, adoption, marriage and divorce` | 3 |
| A | 4 | `feat(gedcom): a dry run that writes nothing` | 4 |
| A | 5 | `feat(data): preview a GEDCOM file before importing it` | 5 |
| A | 6 | `docs(redesign): phase 08 before-shots` | 6 |
| B | 7 | `feat(kinship): family endpoint with step, half, adoptive and in-law relatives` | 7 |
| B | 8 | `feat(kinship): kinship v2 with step, in-law, adoptive and double relations` | 8 |
| B | 9 | `feat(kinship): the app's engine matches the server; in-law and step words on` | 9 |
| C | 10 | `feat(workspace): the panel reads the family endpoint` | 10 |
| C | 11 | `feat(person): structured Keluarga tab` | 11 |
| C | 12 | `chore(kinship): remove the old relation code` | 12 |
| D | 13 | `feat(tree): rules for raised children and twins` | 13 |
| D | 14 | `feat(tree): dotted line and "asuh" for raised children` | 14 |
| D | 15 | `feat(tree): fork and "kembar" for twins, and the toggles that record them` | 15 |
| D | 16 | `feat(tree): show and record people not yet identified` | 16 |
| D | 17 | `docs: kinship engine, family endpoint and new person fields in CLAUDE.md and PRD` | 17 |
| D | 18 | `docs(redesign): phase 08 screenshots` | 18 |

## Hand-off notes

- **Backend:** `people.kinship.graph.TreeGraph.load(tree, audience, self_person_id)`, `family(graph, id)`, `relate(graph, me,
  other)`; `PersonViewSet.tree_graph()` builds the graph for the requester. `people.gedcom.{export_gedcom, import_gedcom,
  count_people}`. Any change to the engine or to `people/structures.py` regenerates `cases.json` in the same commit.
- **Frontend:** `useFamily(treeId, personId, graph)`; `panelFamily`, `familyTab`, `familyCount`; `sharePanelFamily` (share page and
  support view, no request); `lib/family-rules.ts`
  (`raisedLinks`, `twinSets`, `bornTogether`, `twinGroupFor`, `twinTokens`, `numberWithTwins`); `lib/i18n-family.ts`;
  `?tambah=parent|spouse|child|sibling` with `?p=` on `/trees/{id}`.
- **09:** staff's support view (`/staf/bantuan/{id}`) uses the share components and gets the new words through them.
- **10:** every gate is on; `lib/gates.ts` may stay for the next data-dependent mark. `/siblings/` and `/relatives/` have no
  caller in the app. The rows `cue-asuh`, `cue-kembar`, `cue-placeholder` and `person-family` join the final run.

---

## Appendix 1: Values this file chose

| Item | Choice | Why |
|---|---|---|
| Four parts, four PRs | A fields and GEDCOM, B engine, C views, D cues | one session each; the data must be merged before its cue |
| `primary()` stays in `people/privacy.py` | not moved to `kinship/graph.py` | `graph.py` imports `redact_edges`; the move would import in a circle |
| Raising parents and the drawn family | left out whenever another parent is recorded, in the server, the engine and `drawnParents` | spec-structures L10 item 3; before, a raising parent won over the birth parents |
| `overlap_known` ("madu") | both marriages dated, neither ended by date or reason, certainly overlapping; a later death does not matter | spec-kinship §6.4's Uji 1 row and spec-share §1.8.3 over §3.4's "both `ongoing`" |
| A second blood relation | never through myself: my child is not also my nephew | found by comparing the two engines |
| Nieces by marriage | my own children are left out | turun ranjang (Uji 3) made Agung his father's nephew |
| `cases.json` | two audiences, answers as differences from `blank`, one case per line | 531 KB instead of several MB, readable diffs |
| Query test of `/family/` | same count for 9 and 34 people, 8 at most | spec's "4" leaves out the permission lookups |
| Kinship words in the app | from `kinPath` over the loaded graph, not from `relationship-to` | no request per question; equality is tested |
| "Saudara" order when the server cannot tell | full siblings follow `sibling_rank` | the cards stand in that order already (§11.13) |
| Panel: second relation | "Istri Ali · juga sepupu" on the first line; on the Keluarga tab after the label | BOARDS tile 17, §11.15 |
| Panel: words for kinds | "orang tua asuh", "orang tua kandung" (only beside adoptive parents), "anak asuh", "saudara asuh", "saudara tiri" | the pattern of phase 03's "orang tua angkat" |
| Keluarga tab: groups without a board | "Kakek-nenek", children outside a marriage, step-children as chips, "dari ayah" | spec-pages §1.2, in the board's forms |
| Keluarga tab: no row menu | editing links stays in the workspace; the tab only adds | the board shows none |
| `?tambah={kind}` | extends phase 07's `?tambah=1` | the tab's buttons open the composer for that person |
| "Saran hubungan" wording by gender | ibu, ayah, orang tua | spec-editor gives the mother's case only |
| Twins share one birth number | the first twin's; the next child keeps its own place ("2 · 2 · 4") | spec-editor §4.9, phase 04's `planBirthOrder` |
| "kembar" chip on compact cards | 6 px below the bar | 14 px would touch the cards (row gap 36) |
| Fork and adoption | no fork for adopted, raised or pending children | "kembar" needs birth parents; one cue per line |
| Placeholder names | "Ayah {anchor}", "Ibu {anchor}" in every language | stored data, the family edits it |
| The share page's family groups | phase 03's module kept as `lib/share-panel.ts` | no `/family/` for an anonymous link, and the workspace's new module needs it |
| GEDCOM: import in progress | closing does nothing until the import answers | a half-seen import cannot be undone in one step |
| Overview's family chips | all recorded parents, spouses, children from `/family/` | 07's order, one request for both tabs |
| GEDCOM: unnamed people | "Tanpa nama" | today "Unknown" |
| GEDCOM: `&target=new` | dry run in a throwaway Gratis tree | "Ke pohon baru" must check the new tree's limits, not this one's |
| GEDCOM: own tags | `_END`, `_UNMARRIED`, `_PLACEHOLDER` | spec-kinship §5.1 |
| `not_gedcom` | 400 with its own text | today an unrelated file "imports" nothing without a word |

## Appendix 2: Names this file adds to CONTRACTS.md

1. §4.1 `lib/api.ts`: option `quietPlanLimit` of `request()`; `previewGedcom(treeId, file, target)`, `GedcomResult`. §4.2:
   `getRelatives`, `getRelationship`, `Relatives` and `RelationshipTo` are deleted in 08, so `RelationshipTo.kin?` is not
   added; member surfaces use `kinPath` over the graph instead of the backend `kin` object (last paragraph of §4).
2. §4.2 new modules (08): `lib/panel-family.ts` (new inputs `family`, `kin`; `notes`, `step`), `lib/family-tab.ts`
   (`familyTab`, `familyCount`), `lib/useFamily.ts` (`useFamily`; clears on `silsilah:auth`), `lib/share-panel.ts` (03's `panel-family.ts`
   renamed: `sharePanelFamily`, `SharePanelInput`, `SharePanel`), `lib/family-rules.ts` (`linkKey`,
   `raisedLinks`, `bornTogether`, `twinSets`, `twinGroupFor`, `twinTokens`, `numberWithTwins`), `lib/gedcom.ts`
   (`countGedcomPeople`, `treeNameFromFile`), `lib/i18n-family.ts` (`familyEn`, `familyId`; `family.*` and new `panel.*`).
3. §4.2 `lib/lineage.ts`: `FamilyGraph.raised`. `lib/tree-lines.ts`: `SegmentOptions.raised`, `.twins`. `lib/composer.ts`:
   `PersonSlot.unknown`, `.twin`, `twinRows`, `initialState` context `unknownParents`.
4. §5.2 `components/workspace/CoParentQuestion.tsx`. §5.4 `FamilyTab` props as in Task 11; `RelativesTab.tsx` (07) is
   deleted in 08. `DataPanel` renders its own `Dialog`.
5. §6.1: `primary()` stays in `people/privacy.py`; `TreeGraph.from_rows(people, links, audience, self_person_id)`;
   `people/gedcom.py` `count_people`; `people/relationship_utils.py` `legacy_relationship(kin, name, other_name)`.
6. §6.2 K19: also `&target=new`. §6.4 codes `file_too_large` (400, `error.tooLarge`, n = 10) and `not_gedcom` (400,
   `error.not_gedcom`, "Berkas ini bukan GEDCOM, atau tidak berisi orang.").
7. §8.2: `?tambah=parent|spouse|child|sibling` with `?p=` (08; `?tambah=1` is 07's).
8. §9.1 fixtures `lib/test-fixtures/{rahman-people.mjs, rahman-family.json}`; §9.4 the kit's tree "Pohon QA belum
   diketahui"; §9.5 the exact paths of `cue-asuh`, `cue-kembar`, `cue-placeholder`; `{person:…}` is looked up in the tree the
   path names.
9. Reference code of this phase: `docs/redesign/reference/family/` and `docs/redesign/reference/backend/people/`.

