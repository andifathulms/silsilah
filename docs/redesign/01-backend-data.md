# Phase 01: Backend data safety: link rules, privacy audiences and ranks, and the whole-tree graph

**Goal.** Make the family data safe before any surface is redesigned. Every refused link answers with a stable
code and an Indonesian message; duplicate links, marriages on a direct line, too many parents, fields that do not
fit the link type and impossible dates are refused on every write path; every link field (`end_reason` included)
survives create, update, revert, merge and unmerge; Pembaca, public share links and the support view see links
redacted by one rule set, with marriage and sibling ranks computed before redaction so the new engine can order a
redacted tree exactly like the full one; and the editor loads the whole tree from one unpaginated `/graph/`
endpoint with an ETag instead of the first 100 rows. This is DECISIONS §11.31 step 1: spec-kinship commits K0,
K1, K2, K5 (with the ranks of §11.13), K6, K7 to K13 (spec-kinship §7), renumbered as CONTRACTS.md §6.5 says,
plus the fictional Uji fixtures (`seed_structures`) that later phases use for structure and performance checks.

The phase is three parts. Each part is one fresh session, one branch and one PR; merge them in order.

| Part | Builds | K commits | Branch | Size |
|---|---|---|---|---|
| A | Uji fixtures, test package and dev seed; the error contract; one list of link fields | K0, K1, K2 | `redesign/01-backend-data` | S, 3 commits |
| B | privacy audiences and ranks; `GET /api/trees/{id}/graph/` with an ETag; the frontend data layer; the report-only audit | K5, K6, K7 | `redesign/01-privacy-graph` | M, 4 commits |
| C | the link rules V1 to V5; joining gender, the visible gender fill, anniversaries, archived relatives | K8 to K13 | `redesign/01-link-rules` | M, 6 commits |

The audit (K7) is in Part B, not C, on purpose: it has to be live in production before the deploy that carries
Part C's data migration (Task 6.5).

Every commit of this phase exists as a tested patch in `docs/redesign/reference/backend/patches/01-K{n}.patch`,
made against the `main` this plan was written on. Each task says what the patch does, how to apply it, and what to
check. "How to use the patches" below gives the one procedure.

- **Depends on:** phase 00 Parts A and B merged (`lib/errors.ts` with every §6.4 key, the QA kit and gate, and the
  QA seed `seed_demo` with "Keluarga Besar Rahman" and the accounts of CONTRACTS.md §9.4). Part B needs Part A on
  `main`; Part C needs Part B on `main`.
- **Branch:** per part, in the table above (one PR per part, against `main`).
- **Files touched:** listed in each part's header block below.
- **Size:** M overall, three sessions, 13 commits.

**What does not change here:**
- No visual redesign. The old tree renderer, workspace, share page and person page stay as they are; only the data
  they receive changes. Two effects are visible and expected:
  - Pembaca and public share links get the §11.13 redaction. On the seeded tree the ended marriage of Ahmad
    Rahman and Nadia (both living) is no longer sent to them, so Budi and Citra hang from Ahmad and Nadia as
    co-parents. Today's `lib/lineage.ts` `lineageSet` follows spouse edges only, so in the "Garis keturunan" view
    of a share link or of Citra's tree Nadia drops out and Budi and Citra hang from Ahmad alone (§12.11). Phase 02
    fixes `lineageSet`; do not touch `lib/lineage.ts` here. The owner may deploy this phase together with
    phase 02.
  - The side panel and the person page of a Pembaca still list an ended marriage (Nadia under "Pasangan" of Ahmad Rahman), because
    `/relatives/`, `/siblings/` and `relationship-to` are not redacted by audience until phase 08 (K15, K16). Phase 03's new
    panel stops calling them; phase 08 redacts them. Do not change them here, beyond Task 13's archived people.
  - The editor shows every person of a large tree (Uji 9: 600 people), not the first 100 by name.
- Error messages of refused links become the Indonesian texts of CONTRACTS.md §6.4 (shown through phase 00's
  `humanizeError`). No i18n key is added: phase 00 created every `error.*` key.
- Not in this phase: marriage date precision and `nonbio_kind` (K3, K4: phase 04), `/family/`, kinship v2,
  `twin_group`, `is_placeholder` and GEDCOM changes (K14 to K19: phase 08), any `CLAUDE.md` edit (§11.26: the
  phase 02 docs commit carries `/graph/`, the privacy audiences, `people/rules.py` and `DATA_FIELDS`), the content
  of `seed_demo` (phase 00 owns it), new routes, and new QA route rows (none has `from` 01).

## Before you start

Read, in this order, before editing (each part's header adds what that part needs most):
1. `CLAUDE.md` whole, above all "Data model", "Key business logic" (cycle prevention, privacy filtering, gender,
   proposals, merging, joining), "Billing rules" and "Dev conventions" (one migration per logical change, the seed
   edge cases).
2. `frontend/AGENTS.md`; `docs/redesign/README.md`; `docs/redesign/CONTRACTS.md` §1, §4 (the `lib/` rules and the
   rows owned by 01 in §4.2), §6.1, §6.2, §6.4, §6.5, §9.3, §9.4, §11.1, §11.2.
3. `docs/redesign/DECISIONS.md` §8.7 (spouse order key), §11.1 (precedence; the rows that amend spec-kinship
   §4.2 to §4.4), §11.4 (rule M, A9, A10), §11.13, §11.26, §11.27, §11.30, §11.31, §12.6 (first bullet), §12.11.
4. `docs/redesign/specs/spec-kinship.md` §0, §1.1 to §1.12, §2.5, §4, §6.1, §6.2, §7 (DECISIONS wins where they
   differ; this file says where), and `spec-structures.md` §3.3 L10 and L11 (rule P, the primary parents).
5. The references this phase ships: the patches of `docs/redesign/reference/backend/patches/` (read each one whole
   before applying it); `docs/redesign/reference/backend/structures.py` and
   `docs/redesign/reference/backend/privacy.py` (both verified against spec-kinship §6.1 counts and the §4.4
   expectations); in `docs/redesign/reference/engine/tree-layout.ts` the functions `choosePrimary`, `birthSort`,
   `twinGroups` and, inside `computeTreeLayout`, the union order key and `unionsInOrder` (privacy.py ports them;
   read them, do not copy them); `docs/redesign/reference/engine/harness/scenarios.mjs` `rahman()` and
   `rahmanRedacted()` (the ranks the backend must produce); BOARDS §1.2 to §1.5.
6. Part B only: `frontend/node_modules/next/dist/docs/01-app/01-getting-started/06-fetching-data.md`, section
   "Client Components". The tree, print and person pages stay `"use client"` pages that fetch in effects through
   `lib/api.ts`; this phase adds no Next API.

Branch from an up-to-date `main` that contains phase 00 (and, for Parts B and C, the earlier parts):

```
git switch main && git pull --ff-only
git switch -c redesign/01-backend-data        # Part B: redesign/01-privacy-graph · Part C: redesign/01-link-rules
```

Baseline, before any change (all must pass; stop and report if one fails on `main`):

```
cd backend
env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run    # "No changes detected"
.venv/bin/python manage.py test                                 # OK
cd ../frontend
npm run typecheck
npm test
QA_PHASE=01 npm run qa                                          # last line "Gate passed."
```

(`backend/.venv` is created once as CONTRACTS.md §9.3 says; every `manage.py` command except `test` takes the same environment as
the first line. The gate runs the backend tests on SQLite; CI runs
them on PostgreSQL 16, so the PR's CI run is the PostgreSQL check. Never point a command at the dev database:
it holds real families.)

Before-screenshots: Parts A and C change nothing on screen, so they take none. Part B takes its before-shots on
`main` (with Part A merged) as Task 7.3 step 1 says, before its first edit.

### How to use the patches

From the repo root, one patch per task, in task order:

```
git apply --check docs/redesign/reference/backend/patches/01-K1.patch   # says nothing when it fits
git apply docs/redesign/reference/backend/patches/01-K1.patch
```

- If `--check` complains, phase 00 changed a line nearby. Apply with `git apply --reject`, open each `.rej` file and
  make that hunk's change by hand around phase 00's code (phase 00 wins on everything the hunk does not change),
  then delete the `.rej` files (`git status --short | grep '\.rej$'` must print nothing). The files where this can
  happen: `frontend/components/proposals/ProposalCard.tsx` (`01-K2.patch`: one import hunk; add
  `import { RELATIONSHIP_DATA_FIELDS } from "@/lib/types";` above the file's type import from `@/lib/types`) and
  `frontend/app/trees/[treeId]/page.tsx` (`01-K6.patch`: one import hunk; add `byName` to the import from
  `@/lib/people`). Every other hunk of the series applies cleanly on the end of phase 00, in order; if another one does not,
  `main` has moved since.
- The files under `docs/redesign/reference/backend/people/` and `docs/redesign/reference/backend/proposals/` with the
  names used below are the **final** state after Part C (`rules.py`, `test_rules.py` and `test_audit_command.py` grow
  across commits), for reading. Do not copy them over an earlier commit. `structures.py` and `privacy.py` never change
  inside this phase, so their patches carry them whole.
- A patch is the design, not a shortcut around it: read the diff after applying it and check it against the task
  text. If the two disagree, stop and describe it in the PR.
- The whole series was run on the end of phase 00: each commit passes `manage.py test`, `makemigrations --check`,
  `npm test` and the type check (K6 with the line of Task 5 step 4), and the finished phase passes the gate. It was
  **not** run on PostgreSQL; the PR's CI run is that check.

**Rules that bite in this phase:**
- **Dev data is real.** Never run `migrate`, `seed_demo`, `seed_structures`, `audit_relationships` or the test
  suite against the dev database. Only the QA stack (`backend/qa.sqlite3`) and Django's test database are used.
  Tests, fixtures and examples use only the Uji plans, the seeded Keluarga Besar Rahman and names you invent.
- **`RuleError` never passes `params` to Django.** The message is formatted first; a "%" in a name would break
  Django's `%`-formatting of `ValidationError` params.
- **DRF rewrites errors raised inside `Serializer.validate()`**: values become lists and ints become strings
  (`run_validation` → `as_serializer_error`, `ErrorDetail`). Every rule refusal therefore leaves as
  `people.rules.Refused`, an `APIException` whose body is the payload exactly. It is raised from `validate()`
  methods and from `proposals/services.py` `_raise_op_error`; `apply_ops` catches it like the two
  `ValidationError` kinds.
- **`Relationship.save()` runs `full_clean(validate_unique=False)`, which still validates constraints.** After
  K8 the `one_link_per_pair` constraint and `_check_duplicate` both fire on a duplicate; `first_error` prefers the
  `RuleError`, so the code is the same either way.
- **Rules that read other rows run only when their inputs change** (the `changed` gate, spec-kinship §1.4 and
  §1.11), so a legacy bad row can still be edited toward valid. Do not drop the gate to simplify.
- **Never weaken a rule to make data pass.** The Uji plans and the Rahman seed satisfy every rule (checked for
  this plan, the trees phase 00 generates included: `audit_relationships` reports 0 everywhere on all 13 seeded trees). If a fixture, `seed_demo` or an existing test breaks on a rule, stop and describe it in the PR.
- **Phase 04 adds `start_date_precision`, `end_date_precision` and `nonbio_kind`.** Do not add them. Code that
  copies or hides link fields iterates `Relationship.DATA_FIELDS`, so they flow in when phase 04 extends the list.
- **Ranks are computed before redaction and on the whole tree** (before a share link's branch filter), so a
  redacted or branch payload orders people exactly as the full tree does.
- **`/graph/` makes at most 8 queries whatever the tree size.** No per-person query in a serializer path it uses.
- **Cross-origin in dev and QA.** The frontend (3000, QA 3200) and the API (8000, QA 8200) are different
  origins: `If-None-Match` must be allowed by CORS and `ETag` exposed, or the second load fails. Production is
  same-origin (`/api`).
- **Phase 02 owns the tree code.** Do not touch `frontend/lib/lineage.ts`, `frontend/lib/tree-layout.ts` or
  `frontend/components/tree-view/*`.
- **Gate before every commit.** Run `QA_PHASE=01 npm run qa` (in `frontend/`) before each commit and at the end of
  each part; never change a threshold, `ENFORCE_FROM`, a route's `from` or an exemption to pass it.

## Part A: fixtures, error contract, link fields (K0, K1, K2)

- **Branch:** `redesign/01-backend-data`, from `main` with phase 00 merged. **Commits:** 1 to 3.
- **New:** `backend/people/structures.py`, `backend/people/tests/__init__.py`, `backend/people/tests/factory.py`,
  `backend/people/tests/test_structures.py`, `backend/people/tests/test_rules.py`,
  `backend/people/management/commands/seed_structures.py`, `backend/people/rules.py`,
  `backend/proposals/test_relationship_fields.py`.
- **Moved:** `backend/people/tests.py` to `backend/people/tests/test_profile.py` (content unchanged).
- **Changed:** `backend/people/models.py`, `backend/people/serializers.py`, `backend/proposals/services.py`,
  `backend/proposals/merge.py`, `backend/proposals/tests.py`, `backend/proposals/test_merge.py`,
  `backend/proposals/test_review_fixes.py`, `frontend/lib/types.ts`, `frontend/lib/changes.ts`,
  `frontend/lib/proposals.ts`, `frontend/components/proposals/ProposalCard.tsx`.
- **What you see at the end:** nothing new, except that a refused family link answers in Indonesian.

## Task 1: Family-structure fixtures, test package and dev seed (commit 1, K0)

### 1.1 What
Nine fictional "Uji" trees as pure data, one test factory that saves them, and a development command that seeds them
for `demo`. Every later phase tests against these shapes: polygamy, remarriage, sisters as co-wives, adoption and
fostering, twins and birth order, cousin marriage, missing parents, twelve children, 600 people. They cover the edge
cases `CLAUDE.md` asks for (two marriages, an adopted child, an unknown parent).

### 1.2 Where
`01-K0.patch`: the new and moved files of the Part A header that belong to fixtures (`structures.py`, the test
package, `factory.py`, `test_structures.py`, `seed_structures.py`).

### 1.3 How
1. Apply `01-K0.patch`. It moves `people/tests.py` with `git mv` semantics; check that the old file is gone
   (a `tests.py` next to a `tests/` package breaks discovery).
2. What it contains:
   - `people/structures.py`: `Plan` with `person()`, `marry()`, `kids(parents, children, bio=True, kind="")`,
     `summary()`; `uji1()` to `uji9()`; `PLANS`; `generation_count(plan)`. No Django import. `kind` ("adopted",
     "raised") is recorded in the plan but not stored until phase 04 adds `nonbio_kind`.
   - `people/tests/factory.py`: `persist(plan, tree, *, bulk=False) -> {name: Person}`;
     `build(plan, owner=None, plan_code=None, *, bulk=False)` returning a namespace with `tree`, `owner`, `p`
     (name to Person) and `id` (name to pk); `member(tree, username, role)`; `link(tree, a, b, type_)`. Rows go through
     `save()`, so each hand-made fixture is also a test of the rules; `bulk=True` is for Uji 8 and Uji 9.
   - `seed_structures [--fresh]`: raises `CommandError("Hanya untuk pengembangan.")` unless `settings.DEBUG`; creates
     `demo` only when missing (`dewi@example.com`, "Dewi", `demopass123`, as `seed_demo` does); never touches another
     tree. Uji 7 stays on Gratis; the others get `grant_plan(tree, "keluarga_year", by=demo, reason="Pohon uji")`.
3. Names and sizes (people, parent links, marriages): "Uji 1 · Poligami" 15/18/5; Uji 2 10/10/4; Uji 3 13/18/5;
   "Uji 4 · Anak angkat" 9/10/2; "Uji 5 · Kembar & urutan lahir" 9/14/1; "Uji 6 · Pernikahan sepupu" 11/12/5;
   "Uji 7 · Orang tua tidak lengkap" 16/18/5; "Uji 8 · Dua belas anak" 34/52/7; "Uji 9 · 600 orang" 600/950/161, eight
   generations.

### 1.4 Acceptance
- `backend/people/tests.py` does not exist; the tests that were in it still run, as `people.tests.test_profile`.
- `people.tests.test_structures` passes: exact sizes, 600 people in 8 generations, refusal outside DEBUG, a second run
  of the command changes nothing.
- From now on the gate's QA stack runs `seed_structures` by itself (CONTRACTS §9.3).

### 1.5 Verify
```
cd backend
python3 people/structures.py                         # nine lines with the sizes above
.venv/bin/python manage.py test people
```

## Task 2: Stable error codes for refused links (commit 2, K1)

### 2.1 What
One module owns what makes a family link impossible, and every refusal answers with a stable `code`, `params` and the
Indonesian text of CONTRACTS §6.4. This commit moves the three checks that exist today (same person, two trees,
cycle); Part C adds the others.

### 2.2 Where
`01-K1.patch`: new `people/rules.py`, `people/tests/test_rules.py`; `people/models.py` (`Relationship.clean`),
`people/serializers.py` (`RelationshipSerializer.validate`), `proposals/services.py` (`_raise_op_error`,
`apply_ops`), and three existing tests.

### 2.3 How
1. Apply `01-K1.patch`.
2. The load-bearing parts:
   - `RuleError(code, message, **params)` subclasses Django's `ValidationError`. The message is already formatted and
     `params` are kept on `rule_params`, never given to Django.
   - `Refused(APIException)`, status 400, whose `detail` is the payload itself:
     ```python
     class Refused(APIException):
         status_code = status.HTTP_400_BAD_REQUEST
         default_code = "refused"

         def __init__(self, payload):
             self.detail = payload
     ```
   - `error_payload(exc)` gives `{"detail", "code", "params"}` for a `Refused`, a Django error (the first `RuleError`
     wins, `first_error`) or a DRF error (its first field and code; params `{"field": name}`).
   - `Relationship.clean()` is now `rules.check_relationship(self)`; `_validate_no_cycle` is gone. `save()` still runs
     `full_clean(exclude=None, validate_unique=False)`.
   - `services._raise_op_error(index, exc)`:
     ```python
     payload = rules.error_payload(exc)
     raise rules.Refused({**payload, "detail": f"Change {index + 1}: {payload['detail']}", "op": index})
     ```
     and `apply_ops` catches `(DjangoValidationError, serializers.ValidationError, rules.Refused)`.
   - The ancestor walk (`_walk`) is one query per generation and includes archived people: a link through an archived
     person is still a fact.
3. Existing tests that change: the submit-a-cycle test of `proposals/tests.py` checks `code == "cycle"`; the cycle test
   of `proposals/test_review_fixes.py` checks the new sentence; the merge test also checks the code.

### 2.4 Acceptance
- `people.tests.test_rules` passes: `self_link`, `other_tree`, `cycle` through both write paths, with exact text and
  params; ids in `params` are numbers; `op` is the index of the failing change and nothing is half-written; an unknown
  type answers `invalid_choice`; a missing name answers `required` with `{"field": "name"}`; a "%" in a name is safe.
- 402 plan answers and 403 answers are unchanged (their existing tests pass).
- `grep -rn "can't be a parent of\|cannot relate to themselves" backend --include='*.py'` prints nothing.

### 2.5 Verify
`cd backend && .venv/bin/python manage.py test people proposals`, then `cd ../frontend && npm test` (phase 00's
`lib/errors.test.mjs` proves the codes have their texts).

## Task 3: Every link field survives create, revert and merge (commit 3, K2)

### 3.1 What
`Relationship.DATA_FIELDS` becomes the single list of what a link records. Today `end_reason` is lost when a link is
created through a proposal or brought back by a revert (a widower comes back as simply married); after this commit
every field survives every path, and a field added later cannot be forgotten in one of them.

### 3.2 Where
`01-K2.patch`: `people/models.py`, `people/serializers.py`, `proposals/services.py`, `proposals/merge.py`, new
`proposals/test_relationship_fields.py`; `frontend/lib/types.ts`, `lib/changes.ts`, `lib/proposals.ts`,
`components/proposals/ProposalCard.tsx`.

### 3.3 How
1. Apply `01-K2.patch`.
2. Backend:
   - on `Relationship`:
     ```python
     DATA_DEFAULTS = {"start_date": None, "end_date": None, "end_reason": "", "is_biological": True}
     DATA_FIELDS = list(DATA_DEFAULTS)
     ```
   - `RELATIONSHIP_FIELDS`, `RELATIONSHIP_EDIT_FIELDS`, `RelationshipEditSerializer.Meta.fields` and
     `RelationshipSerializer.Meta.fields` are built from `DATA_FIELDS`.
   - `apply_ops` create validates the data fields with `RelationshipEditSerializer(data=…, partial=True)` (an empty
     date string means no date) and writes `{**DATA_DEFAULTS, **validated_data}`; revert and unmerge read their
     snapshots with `snap.get(field, default)`, so old snapshots without a field still work.
   - `RelationshipSerializer.validate` builds its trial row from the stored row plus the incoming values, with the
     row's `pk`; before, a PATCH was checked as if it had no dates.
3. Frontend (`lib/types.ts`):
   - `RelationshipDataField`, `RELATIONSHIP_DATA_DEFAULTS` (typed `{ [K in RelationshipDataField]: Relationship[K] }`,
     so a missing field is a type error) and `RELATIONSHIP_DATA_FIELDS`;
   - `Relationship.end_reason` may be `null` and `is_biological` is `boolean | null` (hidden values, Part B).
   - `ChangeSet.link`, `relink` and `updateRelationship`, the ghost links of `lib/proposals.ts` and the proposal card
     iterate the list. `relink` turns a hidden `null` into the default.

### 3.4 Acceptance
- `proposals.test_relationship_fields` passes: for every field of `DATA_FIELDS`, create, update and revert, delete and
  revert, merge and unmerge (a moved link and a dropped one), and the plain endpoint.
- `grep -rn '"start_date", "end_date"' frontend/lib frontend/components` prints nothing.
- Undo of "Hapus hubungan" on a marriage that ended by death keeps "wafat" (read the `create_relationship` payload in
  the Network panel: it carries `end_reason`).

### 3.5 Verify
`cd backend && .venv/bin/python manage.py test proposals`; `cd ../frontend && npm run typecheck && npm test`; then the
gate and the Part A PR.

## Part B: privacy audiences, ranks, the graph endpoint and the audit (K5, K6, K7)

- **Branch:** `redesign/01-privacy-graph`, from `main` with Part A merged. **Commits:** 4 to 7.
- **New:** `backend/people/privacy.py`, `backend/people/tests/test_privacy.py`,
  `backend/people/tests/test_share_privacy.py`, `backend/people/tests/test_graph.py`,
  `backend/people/kinship/__init__.py`, `backend/people/kinship/dates.py`,
  `backend/people/management/commands/audit_relationships.py`, `backend/people/tests/test_audit_command.py`,
  `docs/redesign/shots/01/**`.
- **Changed:** `backend/people/views.py`, `backend/people/urls.py`, `backend/people/rules.py` (two constants),
  `backend/backoffice/views.py`, `backend/silsilah/settings.py`, `frontend/lib/types.ts`, `frontend/lib/api.ts`,
  `frontend/lib/people.ts`, `frontend/app/trees/[treeId]/page.tsx`, `frontend/app/trees/[treeId]/print/page.tsx`,
  `frontend/app/trees/[treeId]/person/[id]/page.tsx`,
  `frontend/components/relationship-calculator/RelationshipCalculator.tsx`.
- **Before the first edit:** take the before-shots (Task 7.3 step 1).

## Task 4: Hide what Pembaca and public links must not see, with ranks (commit 4, K5)

### 4.1 What
On `/relationships/`, the share payload and the support view (and `/graph/` in Task 5), Pembaca, public links and staff get
family links through one rule set (DECISIONS §11.13): no dates on a
living person's marriage, no trace of an ended marriage between two living people, no adoption wording for a living
child. The order of siblings and marriages is computed first, on the full data, and sent along, so the redacted tree
looks like the full one.

### 4.2 Where
`01-K5.patch`: new `people/privacy.py` (equal to `docs/redesign/reference/backend/privacy.py`), `test_privacy.py`,
`test_share_privacy.py`; `people/views.py` (`RelationshipViewSet`, `PublicShareView`), `backoffice/views.py`
(`SupportTreeView`), `frontend/lib/types.ts`.

### 4.3 How
1. Apply `01-K5.patch`.
2. The rules, as `redact_edges` applies them (spec-kinship §4.2, the **Public** column for Pembaca too):

   | Rule | Link | Pembaca and public |
   |---|---|---|
   | R1, R3 | marriage with at least one living partner | dates and `end_reason` null, `"_redacted": true` |
   | R2 | ended marriage, both living | left out; a `coparents` entry keeps its place |
   | R4 | parent link of a living child | only the parents the child is drawn from (`primary`); `is_biological` and dates null |
   | R5 | parent link of a deceased child, marriage of two deceased | unchanged |
   | R6 | Pembaca only: their own parent links and marriages | unchanged |

   Owner and editors (`FULL`) see everything. Hidden fields are "every `DATA_FIELDS` name except …", so a field added
   in phase 04 is hidden by default.
3. Two helpers in `people/views.py`, used by the share, support and graph views: `tree_links(tree)` (every link, by id,
   serialized) and `with_sibling_ranks(rows, ranks)`.
4. `RelationshipViewSet`: for a redacted audience, `list` pages over the visible rows and `retrieve` answers 404 for a
   hidden link; `get_queryset` orders by id.
5. `PublicShareView` and `SupportTreeView` call `privacy.ranked_view(...)` and add `sibling_rank` to each person,
   `marriage_rank` to each marriage and the top-level `coparents`. The share view computes everything on the whole tree
   and only then keeps the link's branch (`keep_ids`).
6. `lib/types.ts`: `Relationship._redacted`, `Relationship.marriage_rank`, `Person.sibling_rank`, `Coparent`,
   `PublicShare.coparents`. Nothing on screen reads the ranks yet; phase 02 does.

### 4.4 Acceptance
- `people.tests.test_privacy` and `people.tests.test_share_privacy` pass. They include the DECISIONS §11.13 test on the
  canvas family: no Ahmad–Nadia marriage in the share payload, `coparents` with rank 1 for both, Ahmad–Rina rank 2 for
  Ahmad and 1 for Rina, siblings Ahmad 1, Dewi 2, Budi 1, Citra 2, Eka 1, Fajar 2, Hana 1; the word "divorce" nowhere in
  the body; a branch link keeps whole-tree ranks.
- `diff backend/people/privacy.py docs/redesign/reference/backend/privacy.py` prints nothing.

### 4.5 Verify
`cd backend && .venv/bin/python manage.py test people backoffice`; `cd ../frontend && npm run typecheck`. Then with
`npm run qa:stack` running, against the QA seed:

```
curl -s http://127.0.0.1:8200/api/share/contoh-rahman/ | python3 -c '
import json, sys
d = json.load(sys.stdin); n = {p["id"]: p["name"] for p in d["people"]}
print([(n[c["person_a"]], n[c["person_b"]]) for c in d["coparents"]], "divorce" in json.dumps(d))'
```

prints the Ahmad and Nadia pair once and `False`.

## Task 5: The whole-tree graph endpoint with an ETag (commit 5, K6)

### 5.1 What
`GET /api/trees/{id}/graph/` returns the whole tree (people, archived people, links, ranks) in one response with an
ETag, and the app uses it wherever it needs a whole tree. Today the list endpoints stop at 100 rows and the app shows
only the first page, so a tree of 600 loses 500 people.

### 5.2 Where
`01-K6.patch`: `people/views.py` (`TreeGraphView`), `people/urls.py` (name `tree-graph`), `silsilah/settings.py`, new
`people/tests/test_graph.py`; `frontend/lib/api.ts`, `lib/types.ts`, `lib/people.ts`, the three tree pages and the
relationship calculator.

### 5.3 How
1. Apply `01-K6.patch`. Check one line of `lib/api.ts` by hand even when the patch applies without a word; see step 4.
2. Backend:
   - Body exactly as CONTRACTS §6.2 gives it; `permission_classes = [AllowAny, IsTreeMember]`; no pagination. A person
     here equals the same person from `/people/{id}/`, plus `sibling_rank`.
   - `ETag: W/"<first 20 hex of sha1(body)>"`; a matching `If-None-Match` answers 304 with no body; both carry
     `Cache-Control: private, no-cache` and vary on `Authorization` and `Cookie` (DRF and CORS add their own names).
   - At most eight queries for any tree size.
   - `people` and the plain people list are ordered by id, so pages never overlap.
3. `silsilah/settings.py`, for dev and QA where the app and the API have different origins:
   ```python
   CORS_ALLOW_HEADERS = (*default_headers, "if-none-match")
   CORS_EXPOSE_HEADERS = ["ETag"]
   ```
   with `from corsheaders.defaults import default_headers`.
4. `lib/api.ts`: today's `request()` splits in two. `send(path, options)` adds the token and calls `fetch`;
   `read<T>(res)` is **everything after the fetch exactly as phase 00 left it** (204, JSON, `ApiError` fields, the 401
   redirect, the plan-limit event), with one line changed: `token` now lives in `send()`, so the 401 line reads
   `if (res.status === 401) endSession(!!getToken());`. If the patch left `!!token` there, change it by hand (the type check
   fails otherwise: "Cannot find name 'token'"). `request()` is `read(await send(path, options))`. Then:
   - `listAll<T>(path)` replaces `unwrap()` at all ten call sites: follows `next` to the end, at most 50 pages, and
     keeps only the path and query of `next`, because it may name an internal host;
   - `getGraph(treeId)` sends `If-None-Match` from an in-memory `Map<treeId, { etag, data }>`, with
     `cache: "no-store"`, and returns the kept data on 304.
5. Callers: the tree page (one `getGraph` instead of three list calls; `setArchived(graph.archived)`), the print page,
   the person page and the calculator. `byName(people)` in `lib/people.ts` restores name order where a list is shown.
   `listPeople` and `listRelationships` stay, without callers.

### 5.4 Acceptance
- `people.tests.test_graph` passes: 150 people in one response, people equal to the detail endpoint for owner and
  Pembaca, archived people only for the full audience, redacted links with `coparents`, the ETag round trip, the CORS
  headers, the query limit on Uji 1 and Uji 9.
- `grep -rn 'unwrap\|api\.listPeople\|api\.listRelationships' frontend/app frontend/components frontend/lib` prints
  nothing.
- `grep -n 'endSession(!!' frontend/lib/api.ts` prints one line, with `getToken()`; `npm run typecheck` passes.
- In the QA stack as `demo`, on "Uji 9 · 600 orang": the Network panel shows one `/graph/` request whose
  `counts.people` is 600 and no request to `/people/?…` or `/relationships/`; the tree search finds someone called
  "Agus" and someone called "Wulan" (before, only the first 100 names were there); going back to "Pohon saya" by its
  link and opening the tree again gives a 304.

### 5.5 Verify
`cd backend && .venv/bin/python manage.py test people`; `cd ../frontend && npm run typecheck && npm test`; the manual
check above with `npm run qa:stack`.

## Task 6: Report-only audit of existing links (commit 6, K7)

### 6.1 What
A command that lists, by id, the links and dates Part C's rules would refuse. It changes nothing. The owner runs it on
production before Part C is deployed, so the data migration holds no surprise.

### 6.2 Where
`01-K7.patch`: new `people/kinship/__init__.py`, `people/kinship/dates.py`,
`people/management/commands/audit_relationships.py`, `people/tests/test_audit_command.py`; `people/rules.py` gains
`LIMITS` and `parent_bucket(is_biological, nonbio_kind="")`.

### 6.3 How
1. Apply `01-K7.patch`.
2. `people/kinship/dates.py`: `bounds(d, precision)` gives the earliest and latest day a date can mean ("about" is ten
   years either way) and `certainly_before(a, b)` is true only when every reading agrees. Part C's date rules and
   phase 08's family engine use them.
3. `audit_relationships [--tree ID] [--json]` exits 0 and reports: `duplicate_links`, `reversed_spouses`,
   `too_many_bio`, `too_many_adopted`, `too_many_raised`, `direct_line_spouses`, `end_reason_on_parent`,
   `dates_on_parent`, `non_biological_spouse`, `link_dates`, `living_with_death_date`, `person_dates`. The output has
   tree ids and row ids, never a name. spec-kinship §1.11 item 7 (`nonbio_kind`) waits for phase 04.

### 6.4 Acceptance
- `people.tests.test_audit_command` passes: all nine Uji trees are clean; a tree with one bad row of each kind lists
  exactly those ids; the rows are unchanged afterwards; no name is printed.

### 6.5 Verify
`cd backend && .venv/bin/python manage.py test people.tests.test_audit_command`. Do not run the command on the dev
database.

**Owner steps, for the PR description's "For the owner" (copy both in).** (1) The tree and the public links hide an
ended marriage between two living people from now on, but a Pembaca still finds it in the side panel (until phase 03) and on the
person page (until phase 08). (2) After this part is deployed and before Part C is merged, run on
the server, in the app's folder, `RELEASE=$(cat .deploy/current) docker compose -f docker-compose.prod.yml exec -T
fl-api python manage.py audit_relationships` (the form `deploy/SHARED-VPS.md` uses) and paste only the "Totals" lines
into the Part C PR. You do not run it yourself.

## Task 7: Part B screenshots (commit 7)

### 7.1 What
Before and after pictures of what Part B changes on screen. No QA route row has `from` 01, so `--copy-shots` has nothing
to copy; a small local script takes them.

### 7.2 Where
`docs/redesign/shots/01/` and `docs/redesign/shots/01/before/`. The script is `frontend/qa/out/shoot-01.mjs`
(gitignored, never committed).

### 7.3 How
1. **Before the first edit of Part B**, on `main` with Part A merged: save the script, start `npm run qa:stack` in
   `frontend/`, wait until it says both servers are up, run `node qa/out/shoot-01.mjs before`, stop the stack.
2. After commit 6, on the branch: start the stack again, run `node qa/out/shoot-01.mjs after`, stop it, commit.

```js
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const WEB = "http://127.0.0.1:3200", API = "http://127.0.0.1:8200/api";
const before = process.argv[2] === "before";
const OUT = `../docs/redesign/shots/01${before ? "/before" : ""}`;
mkdirSync(OUT, { recursive: true });

const call = async (path, token, body) => {
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Token ${token}` }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};
const login = async (username) => (await call("/auth/login/", null, { username, password: "demopass123" })).token;
const tree = async (token, name) => {
  const data = await call("/trees/", token);
  return (data.results ?? data).find((t) => t.name.startsWith(name)).id;
};

const demo = await login("demo"), citra = await login("citra");
const shots = [
  ["share", "/share/contoh-rahman", null],
  ["tree-pembaca", `/trees/${await tree(citra, "Keluarga Besar Rahman")}`, citra],
  ["tree-uji9", `/trees/${await tree(demo, "Uji 9")}`, demo],
];
const browser = await chromium.launch();
for (const [viewport, width, height, touch] of [["phone", 390, 844, true], ["desktop", 1440, 900, false]])
  for (const [id, path, token] of shots) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
    if (token) await context.addInitScript((t) => localStorage.setItem("silsilah_token", t), token);
    if (id === "share") await context.addInitScript(() => localStorage.setItem("silsilah_share_seen_contoh-rahman", "1")); // past the cover
    const page = await context.newPage();
    await page.goto(`${WEB}${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/${id}.${viewport}.light.jpg`, type: "jpeg", quality: 75 });
    await context.close();
  }
await browser.close();
```

### 7.4 Acceptance
- Six JPEGs in each folder, together under 2 MB (`du -sh docs/redesign/shots/01`).
- Open them: `share` shows the tree, not the green cover. In the tree canvas of `share` and `tree-pembaca` there is no line
  between Ahmad Rahman and Nadia and no "cerai"; living people's dates are hidden as before. The side panel of
  `tree-pembaca` still lists Nadia under "Pasangan": that is expected until phase 03 replaces the panel ("What does not
  change here"). `tree-uji9` draws a wider or more folded tree than its before-shot. If a login overlay or a
  loading state is in a picture, take it again.

### 7.5 Verify
`git status --short` lists only files under `docs/redesign/shots/01/`.

## Part C: link rules and smaller fixes (K8 to K13)

- **Branch:** `redesign/01-link-rules`, from `main` with Part B merged **and deployed**, and with the audit totals of
  Task 6.5 in hand. If the owner has not supplied them, build the part and open the PR as a draft that says so.
- **Commits:** 8 to 13.
- **New:** `backend/people/migrations/0016_dedupe_relationships.py`, `0017_relationship_unique_pair.py`,
  `backend/people/tests/test_migrations.py`, `test_dates.py`, `test_derived.py`, `test_on_this_day.py`,
  `backend/proposals/test_spouse_gender.py`.
- **Changed:** `backend/people/rules.py`, `models.py`, `serializers.py`, `views.py`, `backend/proposals/services.py`,
  `merge.py`, `backend/trees/joining.py` and the tests next to them. No frontend file.
- **What changes for a user:** some links are now refused with a sentence. Two existing forms run into this until
  phase 04 replaces them, and that is expected: "Tambah anak" with two or more wives ticked, and "Tambah saudara" for a
  person with both birth and adoptive parents, answer "… sudah punya dua orang tua kandung." Do not change the forms.

## Task 8: Refuse duplicate links in either order (commit 8, K8)

### 8.1 What
Two people have at most one link of a kind, whichever way round it was written: a rule with a clear message, a database
constraint behind it, and a migration that folds the duplicates already stored.

### 8.2 Where
`01-K8.patch`: `people/rules.py`, `people/models.py` (constraint), migrations 0016 and 0017, `proposals/services.py`,
`proposals/merge.py`, `test_rules.py`, `test_migrations.py`, `test_audit_command.py`.

### 8.3 How
1. Apply `01-K8.patch`.
2. `check_relationship` gets its final shape: it loads the stored row once (`_original`) and runs a rule only when a value
   the rule reads is new or changed. This gate is what lets an owner repair an old bad row; keep it.
3. `pair_q(a, b, type)` matches a marriage in either order and a parent link in one order. `_check_duplicate`, the revert
   of a deleted link, `merge._same_link_exists` and `unmerge` all use it. The English duplicate check in `apply_ops` is
   gone. A parent link the other way round is a `cycle`, not a duplicate.
4. `0016_dedupe_relationships` (data only, reverse is a no-op): the oldest row of each pair stays and takes any detail
   only a newer row knew; the others are deleted. Its field list is frozen in the file, not read from the model.
5. `0017_relationship_unique_pair`: `UniqueConstraint(F("tree"), F("type"), Least("person_a", "person_b"),
   Greatest("person_a", "person_b"), name="one_link_per_pair")` with `violation_error_code="duplicate_link"`. Two
   migrations, one change each (CLAUDE.md).
6. The audit's `test_duplicate_links` goes away: the database now refuses such rows.

### 8.4 Acceptance
- `DuplicateRuleTests` and `DedupeRelationshipsTests` pass: both orders of a marriage are refused on both write paths;
  editing a link is not a duplicate of itself; three rows for one couple become one with its start date, end date and
  "divorce" kept; the constraint refuses a reversed row written past the model.
- `makemigrations --check --dry-run` (with the environment of "Before you start") prints "No changes detected".
- CI (PostgreSQL 16) is green. Read its log for the migration step: this constraint was developed on SQLite.

### 8.5 Verify
`cd backend && .venv/bin/python manage.py test people proposals`

## Task 9: No marriage between an ancestor and a descendant (commit 9, K9)

### 9.1 What
Nobody can be recorded as married to their own ancestor or descendant, and no parent link can put an existing couple on
one line. Cousins, uncle and niece, siblings and in-laws are not refused: families record real marriages.

### 9.2 Where
`01-K9.patch`: `people/rules.py`, `test_rules.py`, `proposals/test_merge.py`, `proposals/test_review_fixes.py`.

### 9.3 How
1. Apply `01-K9.patch`.
2. `_check_direct_line(rel, above)`: for a marriage, neither partner may be in the other's ancestors; for a parent link,
   no marriage may exist between (parent and everyone above) and (child and everyone below), and the message names that
   couple. The walks follow every parent link, adoptive ones and archived people included. The ancestors of `person_a`
   are read once and shared with the cycle check, which runs first.
3. Two existing tests change because their setup was itself impossible: the cycle test of `test_review_fixes.py` first
   removes the marriage between its two people; the merge-cycle test accepts `cycle` or `direct_line_spouse`, whichever
   moved link is refused first.

### 9.4 Acceptance
`DirectLineRuleTests` and `AdoptiveLineRuleTests` pass: Dimas–Anton and Fikri–Mbah Sastro refused; a parent link Eka to
Dimas (a married couple) refused; the same through an archived parent; adoption counts; the cousins Dimas and Eka may
marry.

### 9.5 Verify
`cd backend && .venv/bin/python manage.py test people proposals`

## Task 10: At most two birth, two adoptive and four raising parents (commit 10, K10)

### 10.1 What
A child has at most two birth parents, two adoptive parents and (from phase 04) four raising parents.

### 10.2 Where
`01-K10.patch`: `people/rules.py`, `people/views.py` (`PersonViewSet.perform_update`), `proposals/services.py`
(restore and revert), `test_rules.py`.

### 10.3 How
1. Apply `01-K10.patch`.
2. `_check_parent_caps` counts the child's other parents of the same kind (`parent_bucket`). Archived parents do not
   count, so a wrong parent can be archived and replaced. Until phase 04 stores `nonbio_kind`, every non-biological
   parent counts as adoptive.
3. `check_restore(person)` refuses to bring back an archived parent whose child would go over a cap. It runs for the
   `restore_person` op, the plain restore, and the revert of an archive; the revert reports the op in `skipped_ops` and
   leaves the person archived.
4. Reverting an edited link whose old values no longer fit is also reported in `skipped_ops`; before, it would have been
   a server error.
5. In one bundle, unlinking must come before linking (`ChangeParentsForm` already does this).

### 10.4 Acceptance
`ParentCapTests`, `CoParentTests` and `MergeCapTests` pass: a third parent of either kind refused; a child of Abdullah
and all three wives refused at op 3 (the child is op 0, Abdullah op 1) with nothing written; a merge that would give
three birth parents moves nothing; a row already over the cap can still be changed to an allowed kind.

### 10.5 Verify
`cd backend && .venv/bin/python manage.py test people proposals`

## Task 11: Link fields that fit the link type (commit 11, K11)

### 11.1 What
A link carries only the fields that make sense for it, and the plain endpoint can no longer move a link to other people.

### 11.2 Where
`01-K11.patch`: `people/rules.py`, `people/serializers.py`, `test_rules.py`.

### 11.3 How
1. Apply `01-K11.patch`.
2. `_check_fields_for_type`: a marriage has no parent kind (`is_biological` stays true); a parent link has no
   `end_reason` and no `end_date`; a birth parent has no `start_date` either (an adoption may have one, "diangkat
   sejak"). Code `field_not_for_type`; `params` hold `field`, `field_word`, `type` and `type_word`, where `type` is the
   kind of link the field belongs to.
3. `check_same_link(rel, attrs)`, called by `RelationshipSerializer.validate` for an existing row: another `type`,
   `person_a` or `person_b` answers `immutable_link`; sending the same value is fine. A merge moves links through the
   model and is not affected.

### 11.4 Acceptance
`LinkFieldRuleTests` passes: each field refused with its words ("Alasan berakhir hanya berlaku untuk pernikahan."), an
adoption date accepted, a moved link refused.

### 11.5 Verify
`cd backend && .venv/bin/python manage.py test people proposals`

## Task 12: Refuse impossible dates (commit 12, K12)

### 12.1 What
Dates that cannot be true are refused, and only those: an approximate date gets the benefit of the doubt. Recording a
death date makes the person deceased.

### 12.2 Where
`01-K12.patch`: `people/rules.py`, `people/serializers.py` (`PersonSerializer.validate`), `proposals/services.py`,
`test_rules.py`, new `test_dates.py`.

### 12.3 How
1. Apply `01-K12.patch`.
2. Links: an end certainly before the start answers `date_order` (`field` `end_date`). Marriage dates are read as exact
   until phase 04 stores their precision.
3. People: `check_person_dates(attrs, instance=None)` returns the values to write. It
   - does nothing when no life field (birth, death, their precisions, living) changes, so a person whose stored data
     already contradicts itself can still get a new nickname;
   - sets `is_living` to false when a death date arrives without it;
   - refuses living with a death date (`living_with_death_date`), and a death certainly before the birth (`date_order`,
     `field` `death_date`).
   `PersonSerializer` and `PersonWriteSerializer` call it and raise `Refused`.
4. `normalize_ops` writes that `is_living: false` into the op itself (`_death_means_deceased`), so the proposal shows it
   and a revert undoes both values together.
5. Not refused, by design: a child older than a parent, a very early marriage, "wafat" as the end of a marriage between
   two living people. GEDCOM import does not run the person rules.

### 12.4 Acceptance
`DateRuleTests` and `DateRangeTests` pass, among them: died "1990" (year only) and born 1 June 1990 is accepted; died 31
December 1989 and born "1990" is refused; "living again" must also clear the death date.

### 12.5 Verify
`cd backend && .venv/bin/python manage.py test people proposals`

## Task 13: Joining gender, visible spouse gender fill, anniversaries, archived relatives (commit 13, K13)

### 13.1 What
Four small corrections of spec-kinship §1.12.

### 13.2 Where
`01-K13.patch`: `trees/joining.py`, `people/models.py`, `people/views.py` (`OnThisDayView`), `proposals/services.py`,
new `test_derived.py`, `test_on_this_day.py`, `proposals/test_spouse_gender.py`, `trees/tests/test_join_requests.py`.

### 13.3 How
1. Apply `01-K13.patch`.
2. **Joining:** `clean_new_person` uses `normalize_gender`; a value that is neither male nor female is stored as empty
   instead of failing the join.
3. **Spouse gender:** `Relationship.save()` no longer changes a person silently (`_match_spouse_gender` is gone).
   `normalize_ops` does it visibly: when exactly one partner's gender is known, a new person's `create_person` op gets the
   other gender, and an existing person gets an extra `update_person` op. The extra ops go at the **end** of the bundle,
   so the "Change N" and `op` of an error still count what the client sent. The 50-op limit is checked on the client's
   ops only.
4. **Anniversaries:** only ongoing marriages (`end_date` empty and `end_reason` empty) of two living, non-archived people,
   and only for the owner and editors, like birthdays.
5. **Archived relatives:** `parents()`, `children()`, `spouses()`, `siblings()` and `grandparents()` leave out archived
   people, so `/relatives/` and `/siblings/` do too. An archived parent also stops counting as a shared parent. The
   branch walk of share links is unchanged.

### 13.4 Acceptance
- `people.tests.test_derived`, `people.tests.test_on_this_day`, `proposals.test_spouse_gender` and
  `trees.tests.test_join_requests` pass, and `SpouseGenderTests` in `people/tests/test_profile.py` passes unchanged.
- `grep -rn '_match_spouse_gender' backend` prints nothing.

### 13.5 Verify
`cd backend && .venv/bin/python manage.py test`, then the gate, then the Part C PR with the audit totals.

## Compare with the canvas

This phase draws nothing new, so no screen matches a board yet. Use the boards as the source of the rules:

- `docs/redesign/reference/boards/Struktur.jpg`, frame 13 "Pernikahan berakhir, tampilan Pembaca": what the redacted
  payload of Task 4 must allow phase 02 to draw (Ahmad between Nadia and Rina, no wording for Nadia).
- `docs/redesign/reference/boards/Usulan.jpg`, frame 10 "Pembaca (Citra) · desktop · tanpa usulan terlihat", and
  `docs/redesign/reference/boards/Share-phone.jpg`: the same data for Citra and for a share link.
- `docs/redesign/reference/canvas/BOARDS.md` §1.4: the audience table. Compare the six shots of Task 7 (390 x 844 and
  1440 x 900) with its Pembaca and public rows for content (who and what is shown), not for looks.

## Done when

Part A
- [ ] Commits 1 to 3 on `redesign/01-backend-data`, each with a green gate; "Gate passed." at the end; PR open, CI green.
- [ ] `people.tests.test_structures`, `people.tests.test_rules` and `proposals.test_relationship_fields` pass.

Part B
- [ ] Commits 4 to 7 on `redesign/01-privacy-graph`; "Gate passed."; PR open, CI green.
- [ ] `backend/people/privacy.py` equals the reference file; no `unwrap` left in `frontend/`.
- [ ] Uji 9's `/graph/` counts 600 people, and its second load is one 304.
- [ ] The before and after shots are in `docs/redesign/shots/01/`, under 2 MB.
- [ ] The PR description has the two owner steps of Task 6.5.

Part C
- [ ] Commits 8 to 13 on `redesign/01-link-rules`; "Gate passed."; PR open, CI green on PostgreSQL.
- [ ] The audit totals from production are in the PR description (numbers only), or the PR is a draft that asks for them.
- [ ] Every rule code of CONTRACTS §6.4 marked "01" answers with its exact text (`people.tests.test_rules`).

All parts
- [ ] No `.rej` file, no change to `CLAUDE.md`, `frontend/lib/lineage.ts`, `frontend/lib/tree-layout.ts` or
  `frontend/components/tree-view/`; `WARN` lines of the gate copied into the PR description.
- [ ] No command was run against the dev database.

## Commits

Run the gate before each commit, and end each message with the attribution lines your session requires. One task per
commit.

Part A, `redesign/01-backend-data`
1. `test(people): family-structure fixtures, test package and dev seed` (Task 1)
2. `feat(rules): stable error codes for refused links` (Task 2)
3. `fix(links): end_reason and every link field survive create, revert and merge` (Task 3)

Part B, `redesign/01-privacy-graph`
4. `feat(privacy): hide what viewers and public links must not see in family links` (Task 4)
5. `feat(api): whole-tree graph endpoint` (Task 5)
6. `chore(links): report-only audit of existing links` (Task 6)
7. `docs(redesign): phase 01 screenshots` (Task 7)

Part C, `redesign/01-link-rules`
8. `feat(rules): refuse duplicate links in either order` (Task 8)
9. `feat(rules): no marriage between an ancestor and a descendant` (Task 9)
10. `feat(rules): at most two birth, two adoptive and four raising parents` (Task 10)
11. `feat(rules): link fields that fit the link type` (Task 11)
12. `feat(rules): refuse impossible dates` (Task 12)
13. `fix: joining gender, visible spouse gender fill, anniversaries, archived relatives` (Task 13)

## Hand-off notes

- **Phase 02** may use `api.getGraph(treeId)` (people by id, `relationships`, `coparents`, `archived`, `counts`),
  `Relationship.marriage_rank`, `Person.sibling_rank`, `PublicShare.coparents`, `_redacted`. The ranks are on every
  audience's payload; `coparents` is empty for the full audience. Until phase 02 changes `lineageSet`, "Garis
  keturunan" of a redacted tree misses co-parents such as Nadia.
- **Phase 03** builds its panel from `/graph/` alone: `/relatives/`, `/siblings/` and `relationship-to` stay unredacted until
  **phase 08** (K15, K16).
- **Phase 04** adds `start_date_precision`, `end_date_precision` and `nonbio_kind`:
  - add each to `Relationship.DATA_DEFAULTS` (`DATA_FIELDS` follows) and to `RelationshipDataField` with its default in
    `RELATIONSHIP_DATA_DEFAULTS` (the compiler insists); copies, ghosts, the proposal card and redaction follow;
  - `SAMPLES` in `proposals/test_relationship_fields.py` takes `(link type, value)` pairs;
  - stand-ins to replace in `people/rules.py`: `"exact"` in `_check_dates`; `parent_bucket(bio)` without a kind in
    `_parent_kinds`, `_check_parent_caps` and `check_restore`; the missing `"nonbio_kind"` in the `changed(...)` gate of
    the parent caps; the fostering case of `_check_fields_for_type` and `FIELD_WORDS["nonbio_kind"]`; `"raised"` in
    `_too_many_parents` already has its words;
  - there is no `_normalise` yet: phase 04 adds it, first in `check_relationship`;
  - also `audit_relationships.audit` (precisions, kind) and `OnThisDayView` (`start_date_precision="exact"`);
    `factory.persist` drops each plan's `kind`;
  - do not edit `0016_dedupe_relationships`: its field list is frozen.
- **Phase 08** may use `people/kinship/dates.py`, `people/privacy.py` (`primary`, `marriage_ranks`, `sibling_ranks`,
  `person_facts`), `rules.RuleError`, `rules.Refused` and `rules.error_payload`, `structures.PLANS` and the factory. A view
  that raises a `RuleError` itself must turn it into `Refused(error_payload(exc))`.
- **Every later phase:** a refused write answers 400 with `detail`, `code` and `params` (and `op` through
  `/change-requests/`); `skipped_ops` of a revert can now also name archive and link-edit ops. A new foreign key to `Person`
  still goes into `merge.MOVABLE`; this phase added none.
