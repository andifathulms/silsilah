# Silsilah — data-model audit for the editor and tree redesign

Scope: what the Person/Relationship model (and everything that derives from it) can and cannot represent, checked against 20 family structures, so the editor and tree redesign starts from facts.

Repo: `the repo` (read only; `git status` before and after: only `?? frontend/AGENTS.md`).

Method: I read the code and then ran it.
- Backend probes run the real Django app on an in-memory SQLite DB, from scratch settings: `(the design session's scratch folder, not in the repo)/modelprobe/` (`probe_settings.py`, `boot.py`, `helpers.py`, `t0.py` to `t5.py`; run with `PYTHONDONTWRITEBYTECODE=1 python3 -B tN.py` inside that folder). Note: system Python has Django 4.2.30 and DRF 3.16.1, while the repo pins Django 5.0.6 and DRF 3.15.1 (`backend/requirements.txt`). The code paths I probed behave the same on both.
- Frontend layout probes run copies of `lib/tree-layout.ts`, `lib/lineage.ts` and `lib/share-family.ts` under Node 25 type-stripping: `(the design session's scratch folder, not in the repo)/layoutprobe/` (`probe.ts`, `probe2.ts`, `probe3.ts`, `probe4.ts`; run `node probeN.ts`).

Proposal IDs used throughout:
- **B#**: bug fixes that need no schema change.
- **V#**: new validations.
- **D#**: new derivations (computed, never stored).
- **S#**: stored fields.
- **L#**: layout and rendering requirements.

Section 3 consolidates them.

---

## 0. Headline (read this first)

1. **P0: the member tree canvas only ever loads 100 people and 100 relationships.**
   - DRF paginates every list (`backend/silsilah/settings.py:180-181`: `"DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination", "PAGE_SIZE": 100`).
   - The frontend `unwrap()` keeps `data.results` only and never follows `next` (`frontend/lib/api.ts:139-142`).
   - The tree page loads with `api.listPeople(treeId)` and `api.listRelationships(treeId)` (`frontend/app/trees/[treeId]/page.tsx:138-144`). So do the print page (`app/trees/[treeId]/print/page.tsx:41-42`), the person page (`person/[id]/page.tsx:131`) and the relationship calculator picker (`components/relationship-calculator/RelationshipCalculator.tsx:27`).
   - People come back alphabetical (`Person.Meta.ordering = ["name"]`, `people/models.py:79`). Relationships have no ordering at all, so page 1 is in arbitrary DB order.
   - Probe (`t0.py`, `t4.py`): `count 150 … len(results) 100 next …?page=2`. In a 600-person tree, the first-page view holds 100 people and 100 relationships, and only **46 of those 100 relationships connect two loaded people** (`layoutprobe/probe.ts`).
   - A typical family has more than 100 edges at around 50 to 60 people (each child has 2 parent edges plus spouse edges), so even a full Gratis tree (50 people) can lose links.
   - The public share page is not affected: `PublicShareView` is an unpaginated `APIView` (`people/views.py:645-693`). The owner's editor is truncated while the public showcase is complete.
   - Nothing else in this report matters for "flawless" until this is fixed (B1).
2. **P0: the editor creates wrong parents in exactly the structures the user cares about.**
   - Adding a child pre-ticks **every** spouse as a co-parent (`components/relationship-form/AddRelativeForm.tsx:70`). A polygamous husband's new child becomes a child of all his wives.
   - The panel's "Saran hubungan" box offers "Tambahkan {istri lain} sebagai orang tua (menikah dengan orang tua)" for every child whose parent has another spouse, even when the child already has two parents. One tap writes a **biological** parent edge (`app/trees/[treeId]/page.tsx:216-231, 298-305`; `components/person-detail/PersonDetailPanel.tsx:294-317`).
   - This turns every step-parent into a false biological parent (B9, B10).
3. **P0: the backend guards cycles only.**
   - It accepts any number of parents (probe: 6 parents accepted).
   - It accepts a reversed duplicate spouse edge (probe: 2 rows for one couple), and any duplicate through `POST /relationships/` (probe: 3 rows).
   - It accepts a marriage to one's own child or grandparent, `end_date < start_date`, `end_reason` on a parent-child edge, and `is_biological=False` on a spouse edge (`t3.py`) (V1 to V5).
4. **P0: `end_reason` ("cerai" / "cerai mati") is silently dropped** when a marriage is created through a proposal (`proposals/services.py:372-380`) and when an unlink is reverted (`services.py:792-800`). Probe: `create spouse w/ end_reason=death -> 201 stored end_reason=''`. The frontend `ChangeSet.link()` cannot even send it (`lib/changes.ts:112-129`) (B2).
5. **Rendering breaks for four structures.**
   - Polygamy with 3 or more concurrent spouses: the couple line runs through another wife's card, and that wife's children appear to hang from the wrong wife.
   - A child with biological and adoptive parents both in the tree: one 4-parent family, and the pedigree silently drops two parents.
   - Cousin marriage in the Leluhur pedigree: a stem dangles where no card is.
   - Deep lineages entered bottom-up with a cross-generation marriage: a child is drawn not below its parent.
   - Probe outputs are in section 2. These are B16 to B20.
6. **Derived relations stop at blood.**
   - No step relations (ayah/ibu/anak/saudara tiri), no in-laws (mertua, menantu, ipar, besan, biras), no half-sibling side (seayah/seibu), no adoption qualifier, and no elder/younger information.
   - That last one is needed for "kakak/adik", Pakde vs Paklik, and Tulang vs Amangtua.
   - The Indonesian UI calls **half**-siblings "Saudara tiri" / "tiri" (`lib/i18n.tsx:1019, 1026`). "Tiri" is the word for **step** relations.
   - All of this is derivable (D1 to D3); none of it needs storage.
7. **Few schema additions are needed.**
   - Needed: S1 (date precision on marriages) and S2 (kind of non-biological parent: angkat vs diasuh).
   - Optional: S3 (placeholder person), S4 (twin marker) and S5 (manual marriage order), each only if user testing shows the derivation is not enough.
   - Deferred: S6 (milk kinship).
   - No father/mother fields, no stored siblings, steps or generations (CLAUDE.md:41-42, 105-109).

---

## 1. The current schema, exactly

### 1.1 `Person` (`backend/people/models.py:23-198`)

| Field (line) | Type, default | What Viewers and anonymous visitors see | `PERSON_FIELDS` (`proposals/services.py:35-64`) | `TRACKED_FIELDS` (`people/signals.py:16-43`) | Frontend `PERSON_FIELDS` (`lib/changes.ts:15-40`) | `PublicPersonSerializer` (`serializers.py:280-304`) |
|---|---|---|---|---|---|---|
| `tree` (34) | FK Tree CASCADE | – | – | – | – | – |
| `name` (35) | CharField(200), required, not blank | visible | ✓ | ✓ | ✓ | ✓ |
| `gender` (36) | CharField(20) blank. Normalised to `"male"`, `"female"` or `""` by `people/genders.py:9-17` in `PersonSerializer.validate_gender` (`serializers.py:41-42`) and `_check_gender` (`services.py:24-32`). | visible | ✓ | ✓ | ✓ | ✓ |
| `birth_date` (37) | DateField null | **null if living** (`PRIVATE_LIVING_FIELDS`, `serializers.py:21`) | ✓ | ✓ | ✓ | ✓ (redacted) |
| `death_date` (38) | DateField null | visible | ✓ | ✓ | ✓ | ✓ |
| `birth_date_precision` / `death_date_precision` (39-40) | CharField(8), choices `exact`/`year`/`about`/`before`/`after` (25-32), default `"exact"`. "Year-only dates are stored as 1 January" (24). | visible | ✓ | ✓ | ✓ | ✓ |
| `birth_order` (42) | PositiveSmallIntegerField null, "Anak ke-". Not unique among siblings. | visible | ✓ | ✓ | ✓ | ✓ |
| `is_living` (43) | Boolean, default True | visible | ✓ | ✓ | ✓ | ✓ |
| `photo` (44) | ImageField null. Set only through `PersonPhotoView` (`views.py:414-460`). | **null if living** | ✗ | ✓ | ✗ | ✓ (redacted) |
| `notes` (45) | TextField | **null if living** | ✓ | ✓ | ✓ | ✓ |
| `nickname` (47), `title_prefix` (48), `title_suffix` (49) | CharField 100 / 60 / 60 | visible | ✓ | ✓ | ✓ | ✓ |
| `marga` (50) | CharField(100), "marga / fam" | visible | ✓ | ✓ | ✓ | ✓ |
| `other_names` (51) | JSON list, at most 12 strings of at most 120 characters (validator 14-20) | visible | ✓ | ✓ | ✓ | ✗ |
| `birth_place` (53) | CharField(200) | **null if living** | ✓ | ✓ | ✓ | ✓ (redacted) |
| `death_place` (54), `origin_place` (55, "kampung asal") | CharField(200) | visible | ✓ | ✓ | ✓ | ✓ |
| `domicile` (56) | CharField(200) | **null if living** | ✓ | ✓ | ✓ | ✗ |
| `burial_place` (58), `burial_plot` (59), `burial_lat` / `burial_lng` (60-61) | CharField 200 / 100, Decimal(9,6) | visible | ✓ | ✓ | ✓ | ✓ |
| `phone` (64), `contact_email` (65), `contact_visibility` (63, 66; `admin`/`members`/`nobody`, default `members`) | Claimant only, through `PersonContactView` (`views.py:395-411`) | follows `_contact_visible` (`serializers.py:112-123`) | ✗ | ✗ | ✗ | ✗ |
| `religion` (68), `ethnicity` (69, "suku") | CharField(60) | **always null** for non-editors (`PRIVATE_ALWAYS_FIELDS`, `serializers.py:24`) | ✓ | ✓ | ✓ | ✗ |
| `is_archived` (70) | Boolean. Changed by archive/restore ops. | – | ✗ (ops) | ✓ | ✗ | – |
| `claimed_by` (74-76) | FK User SET_NULL ("Ini saya") | hidden from anonymous visitors (`serializers.py:99-102`) | claim op | ✗ | ✗ | ✗ |

Other `Person` details:
- `Meta.ordering = ["name"]` (79).
- `UniqueConstraint(fields=["tree", "claimed_by"], condition=claimed_by not null, name="one_claimed_person_per_user_per_tree")` (80-86).
- Derived methods, none of which filter `is_archived`:
  - `parents()` (95-99), `children()` (101-105), `spouses()` (107-114).
  - `siblings()` (116-146): returns `(full, half)`. "Full" means `len(shared) >= 2 and len(my_parent_ids) >= 2`; otherwise "half" (139-142).
  - `grandparents()` (148-152).
  - `branch_ids(include_ancestors)` (154-197): descendants, optional ancestors, plus the spouses of all of them.

### 1.2 `Relationship` (`people/models.py:200-299`)

| Field (line) | Type | Meaning |
|---|---|---|
| `tree` (207-209) | FK Tree CASCADE | |
| `type` (201-206, 210) | CharField(20), choices `parent_child` and `spouse` **only** | |
| `person_a`, `person_b` (213-218) | FK Person CASCADE | For `parent_child`, a = parent and b = child. For `spouse`, "order doesn't matter". |
| `start_date`, `end_date` (219-220) | DateField null | "marriage date, etc." and "divorce/death". **No precision fields.** |
| `is_biological` (221) | Boolean, default True | "parent_child only" (comment only, not enforced) |
| `end_reason` (222-224) | CharField(8), choices `""` ("—"), `"divorce"`, `"death"`, blank | "spouse only: why the marriage ended" (comment only, not enforced). Added in migration `0014_relationship_end_reason.py`. |

Constraints and validation:
- `CheckConstraint(check=~Q(person_a=F("person_b")), name="no_self_relationship")` (226-232). That is the only DB constraint.
- **No unique constraint and no `Meta.ordering`.**
- `clean()` (237-248) refuses three things: self links ("A person cannot relate to themselves."), people from different trees ("Both people must belong to the same tree."), and a relationship whose tree differs from the people's tree. For `parent_child` it then calls `_validate_no_cycle()`.
- `_validate_no_cycle()` (250-280) walks upward from the proposed parent. If the proposed child is in that ancestor set, it refuses with: "{A} can't be a parent of {B}, because {B} is already {A}'s parent or ancestor (this would create a cycle)."
- `save()` (282-287) calls `full_clean(exclude=None, validate_unique=False)` on **every** save, so `clean()` runs on every write path that saves a row.
- On creating a spouse edge, `_match_spouse_gender()` (289-299) sets the unknown spouse's gender to the opposite of the known one, via `other.save(update_fields=["gender"])`. This happens outside any ChangeOp.

### 1.3 Validation matrix (what is enforced where; probe evidence in `modelprobe/t3.py`)

| Rule | DB | `Relationship.clean()` | `apply_ops` (proposals) | `POST /relationships/` | merge | revert | GEDCOM import | Frontend | Probe |
|---|---|---|---|---|---|---|---|---|---|
| No self link | ✓ check | ✓ | ✓ | ✓ | ✓ (`merge.py:86-91` drops copy↔keep links) | ✓ | ✓ | `relform.selfError` "Seseorang tidak bisa berhubungan dengan dirinya sendiri." | – |
| Same tree | – | ✓ | ✓ plus `normalize_ops` (`services.py:259-269`) | ✓ | ✓ | ✓ | ✓ | – | – |
| No cycle (parent_child) | – | ✓ | ✓ (validated on submit by `dry_run`, again on approve) | ✓ | ✓ (`rel.save()` in `merge.py:93`) | ✓ (DjangoValidationError caught, marked skipped) | ✓ (exception counted as `skipped`) | – | tests `proposals/tests.py:145-170`, `test_review_fixes.py:143-152`, `test_merge.py:110-117` |
| Exact duplicate (type, a, b) | ✗ | ✗ | ✓ only here (`services.py:381-384`: "These two people are already connected this way.") | **✗** (probe: second `A→K` row created) | ✓ (`_same_link_exists`, `merge.py:64-72`) | ✓ (`services.py:789-790`) | ✗ | – | – |
| Reversed spouse duplicate (B, A) | ✗ | ✗ | **✗** | ✗ | ✓ (merge only: `person_a__in/person_b__in`) | ✗ | ✗ | – | `dup spouse REVERSED order: 201 -> rows: 2` |
| At most 2 parents | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | 2 by construction | panel hides "+" at 2 (`PersonDetailPanel.tsx:352`) | `5th parent: 201`, `6th parent via /relationships/: 201` |
| No spouse between ancestor and descendant | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | `spouse with own child: 201`, `spouse with own grandparent: 201` |
| Spouse and parent_child on the same pair | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | (same as above) |
| `end_date ≥ start_date` | ✗ | ✗ | ✗ | ✗ | – | – | – | ✗ | `end before start: 201` |
| `end_reason` only on spouse | ✗ | ✗ | ✗ (drops it on create; **accepts** it on update) | ✗ | – | – | – | – | `update parent_child with end_reason=divorce: 201 stored: divorce` |
| `is_biological` only on parent_child | ✗ | ✗ | ✗ | ✗ | – | – | – | `RelationshipForm.tsx:64` forces True for spouse | `update spouse is_biological=False: 201` |
| `end_reason` value in choices | – | ✓ (choices, via full_clean) | ✓ | ✓ | – | – | – | – | `"separated" is not a valid choice` |
| Change type or people of an edge | – | – | impossible: `update_relationship` only takes `RELATIONSHIP_EDIT_FIELDS = start_date, end_date, end_reason, is_biological` (`services.py:67`) | PATCH route exists (`urls.py:32-34`) | – | – | – | – | – |
| Person: death before birth, or `is_living=True` with a death date | ✗ | – | ✗ (`PersonWriteSerializer` has no `validate`, `services.py:93-96`) | ✗ | – | – | sets `is_living = death is None` | `PersonForm.tsx:116` clears the death date when the person is marked living | `person death before birth + is_living True: 201` |
| Child born before parent | ✗ | ✗ | ✗ | ✗ | – | – | – | ✗ | `child born before parent: 201` |
| Gender with no third value | – | – | ✓ | ✓ | – | – | maps M/F, else `""` | `GenderSwitch` | `joining.clean_new_person` passes `"other"` through (`trees/joining.py:146-147`), and the create op then fails with 400 |
| Plan: people and generations | – | – | ✓ `check_people` / `check_generations` (`services.py:317-324, 429-430`; `billing/entitlements.py:89-128`) | ✓ (`views.py:98-113, 214-219`) | ✓ (GROWS_DEPTH includes merge, `services.py:309`) | partly | ✓ (`views.py:555-562`) | `addBlockedBy` pre-check (`page.tsx:245-255`, `lib/generations.ts`) | – |

### 1.4 Write paths (every way an edge or person gets written)

1. **`POST /api/trees/{id}/change-requests/`**: `submit()`, then `normalize_ops()`, then `classify()`, then either `apply_ops()` or `dry_run()` (`services.py:475-507`).
   - All UI flows use this, through `ChangeSet` and `commit()` (`lib/changes.ts:64-170`).
   - At most 50 ops per bundle (`services.py:195-196`).
   - `temp_ref` must look like `"new:N"` (218-223).
   - A relationship op may reference a `new:` person only if that person is created earlier in the same bundle (261-267).
2. **Plain endpoints.**
   - `PersonViewSet` and `RelationshipViewSet` (`views.py:84-121, 203-219`) are `approval_gated` (editors in approval mode get 403).
   - Writes here are not ChangeRequests, so they are not revertable, and there is no duplicate check.
   - The frontend `api.createRelationship` (`api.ts:351`) has no callers.
   - `api.deletePerson` (hard delete, cascading the edges) is used by the owner's "Hapus permanen".
3. **GEDCOM import** (`people/gedcom.py:218-269`): direct ORM.
   - It creates a spouse edge for **every** FAM that has HUSB and WIFE (241-250).
   - It ignores `ABT`/`BEF`/`AFT` (`_parse_date` 144-160 returns an exact date), `PEDI`, `MARR` and `DIV`.
4. **Merge and unmerge** (`proposals/merge.py:75-191`): moves edges with `rel.save()`, so clean() runs.
5. **Revert** (`services.py:704-808`).
   - Reverting a `delete_relationship` recreates the edge **without `end_reason`** (792-800).
   - Reverting a `create_person` archives the person but leaves their edges (714-720).
6. **Joining "add me"** (`trees/joining.py:131-158`): at most 2 parent edges (`[:2]`, line 148), through `submit_for_author`.
7. **Seed** (`people/management/commands/seed_demo.py`).
   - Covers one remarriage, where the divorce has an `end_date` but no `end_reason` (line 129), one adopted child, and one married-in person with no parents.
   - It has **no** polygamy, cousin marriage, child with bio plus adoptive parents, twins, unmarried parents or single parent. CLAUDE.md:285-288 asks for these edge cases to be "exercised in dev, not discovered in production".
8. **Side effect:** `_match_spouse_gender` (models.py:286-299) writes a gender change outside the op.
   - It is not shown in the proposal and not reverted on revert.
   - Its `PersonChangeLog` row has `changed_by=None`, because `_changed_by` is not set (`signals.py:92-101`).

### 1.5 Related models that matter to structures

- `PersonFact` (`models.py:380-422`): `FIELD_CHOICES` includes **`"parents"`** (399). The family can already attach a source or an "alternative version" to disputed parentage, as text. Keep this, and surface it in the editor for "siapa ayahnya sebenarnya?".
- `LifeEvent` (342-377): types include `"marriage"`, which is free-floating and not tied to a spouse edge.
- `ShareLink.root_person` + `include_ancestors` (487-522): branch links include the spouses of everyone in the branch (186-196), but not the spouses' parents.
- `Tree` (`trees/models.py:46-163`):
  - `kinship_style`: `umum`, `jawa`, `sunda`, `batak`, `minang`, `bugis` (85-94).
  - `main_root` (95-99): "Garis keturunan utama".
  - `approval_mode`: `off` or `contributors` (49-54, 75-77).
- `Invitation.person` (232-235) and `JoinRequest.person` / `new_person` (288-292, `{"name", "gender", "parents": [ids]}`).
- `ChangeRequest` / `ChangeOp` (`proposals/models.py:20-123`):
  - Actions: `create_person`, `update_person`, `archive_person`, `restore_person`, `create_relationship`, `delete_relationship`, `update_relationship`, `claim_person`, `merge_person`.
  - `DESTRUCTIVE = {archive_person, delete_relationship, merge_person}` (98).
- FKs to Person: Relationship a/b, PersonChangeLog, MediaItem, LifeEvent, PersonFact, HeritageItem, Comment, ShareLink.root_person, Tree.main_root, Invitation.person, JoinRequest.person and ChangeOp.target_person.
  - `merge.MOVABLE` (`merge.py:21-30`) covers every content model.
  - Change log and ChangeOp are history and correctly stay with the archived copy.

### 1.6 Plan rule on depth

- `generation_count(tree)` (`people/graph.py:36-45`) is the longest parent→child chain among non-archived people. Spouses never add a generation.
- Gratis: `max_people=50`, `max_editors=0`, `max_generations=4`, `gallery=False` (`billing/plans.py:52-53`).
- A write that makes the tree deeper than allowed is rolled back with 402 `{"code":"plan_limit","limit":"generations",…}` (`entitlements.py:111-128`). A tree that is already over the limit can still be edited (`after > before`).
- The client pre-checks with `depthAfterAdding` (`lib/generations.ts:49-53`). This uses the truncated relationships list, but the server decides.

---

## 2. Family structures (the shared list)

### 2.0 Summary matrix

| # | Structure | Data model can hold it | Derived correctly | Editor can enter it safely | Tree draws it right | Key fixes |
|---|---|---|---|---|---|---|
| 1 | Monogamous couple and children | ✓ | ✓ | ✓ | ✓ | D3 (kakak/adik) |
| 2 | Remarriage after death | ✓ (`end_reason` only through a later edit) | half-siblings ✓; step ✗ | ⚠ co-parent pre-tick, suggestion trap | ✓, but an ended marriage looks the same as a current one | B2, B9, B10, D1, L3 |
| 3 | Divorce, both remarry (blended) | ✓ | half ✓ but no side; step ✗ | ⚠ | ✓ | D1, D3, B9, B10, L3 |
| 4 | Polygamy (2 to 4 wives, plus a wife's earlier husband) | ✓ (order of wives only by `start_date`) | half ✓, no side | ⚠ a child gets **all** wives | **✗** 3rd+ wife | B18, B9, B10, D4, S1 (S3, S5) |
| 5 | Turun ranjang | ✓ | partly (bibi ✓, ibu tiri ✗) | ✓ | mostly (bar over the widower) | D2 alternatives, L1 |
| 6 | Two brothers marry two sisters | ✓ | partly (no ipar, biras or double cousins) | ✓ | ✓ (two lanes) | D1, D2 |
| 7 | Unmarried parents | ✓ | ✓ | **✗** (quick add marries them) | ✓ (no couple line) | B11, B14 |
| 8 | Single known parent | ✓ | **✗** (siblings become "half"/"tiri") | ✓ | ✓ plus placeholder in pedigree | B6, B7 (S3) |
| 9 | No parents (root or married in) | ✓ | ✓ | ✓ | ✓ | – |
| 10 | Adopted child whose bio parents are in the tree | ✓ (4 edges, no limits) | **✗** (everyone "full", kinship ignores adoption) | **✗** | **✗** | V3, S2, D9, B16, B22, B15 |
| 11 | Foster / raised child | only as "adopted" | – | ✗ | as adoption | S2 (`raised`), D9 |
| 12 | Step-child | derivation only | **✗** (not derived) | ⚠ suggestion writes a false bio edge | ✓ readable | D1, B10 |
| 13 | Twins and triplets, birth order | partly (same date) | ✗ (no marker) | partly | equal `birth_order` splits twins | D5, B20 (S4) |
| 14 | Child died in infancy | ✓ | label missing | needs a name | ✓ | D6 (S3) |
| 15 | Cousin marriage (pedigree collapse) | ✓ | shortest path only | ✓ | main ✓; **pedigree ✗** | B17, D2 |
| 16 | Married-in spouse with own family in the tree | ✓ | in-laws ✗ | ✓ | ✓ ("+N" badge) | D1 |
| 17 | Very wide (12 children, each with spouse and kids) | ✓ | ✓ | ✓ (multi-line add) | generation-1 row is about 5,054 px and never folds; truncation | B1, L5 |
| 18 | Deep (8+ generations) | ✓ (paid plan) | labels stop at 3 generations | ✓ | 10-pass alignment bug | B19, D8 |
| 19 | Unknown gender | ✓ | neutral labels, but depth 3 falls back to male | ✓ | ✓ | B13, B23 |
| 20 | ~600 people | ✓ | ✓ | ✓ | **✗** (100-row truncation) | B1, L6 |

### 2.1 Monogamous couple with children

- **Representable: yes.** Rows:
  - Two `Person` rows.
  - `Relationship(type="spouse", a=Ayah, b=Ibu, start_date?)`.
  - For each child, `parent_child(Ayah→K)` and `parent_child(Ibu→K)`.
  - Optional `birth_order` on each child.
- **Derived (probe `t1.py`):** `K1 siblings {'full': ['K2'], 'half': []}`; `K1→K2: sibling up=1 down=1 → "sibling"`; `K1→Ayah: ancestor up=1 → "father"`.
- **Editor today:**
  - "Tambah anak" accepts one name per line, with shorthand ("Ahmad L", "Almh. Siti"; `lib/quick-names.ts:19-47`).
  - The lines become `birth_order` start+1, start+2, … (`AddRelativeForm.tsx:204-219`), with the hint "{n} orang, ditambahkan sesuai urutan ini sebagai urutan lahir." (`i18n-collab.ts:851`).
  - Co-parent checkbox "Juga anak dari" (`i18n.tsx:1090`). "Tambah orang tua" creates "Ayah" and "Ibu" and marries them (`AddRelativeForm.tsx:193-201`).
- **Tree:**
  - A couple line between adjacent cards.
  - A stem from the couple line's midpoint (`stemY = parentY + NODE_H/2`).
  - A bar over only these children, and one drop per child (`tree-layout.ts:516-541`, `TreeView.tsx:878-925`).
- **Gaps:** the calculator says "saudara laki-laki"/"saudara perempuan" (`i18n.tsx:1206-1208`), never "kakak"/"adik", although this is derivable from `birth_order` or `birth_date` (D3).

### 2.2 Remarriage after a spouse died (widow or widower)

- **Representable: yes, with a caveat.** Rows:
  - `spouse(H, W1, end_date=W1.death_date?, end_reason="death")` and `spouse(H, W2)`.
  - Each child gets both of its real parents.
  - W1 has `is_living=False` and `death_date`.
- **Bugs:**
  - `end_reason` in a `create_relationship` payload passes `normalize_ops` (it is in `RELATIONSHIP_FIELDS`, `services.py:65`) but is **not passed** to `Relationship(...)` in `apply_ops` (`services.py:372-380`). Probe: `create spouse w/ end_reason=death -> 201 stored end_reason=''`.
  - It can only be set afterwards with `update_relationship` (MarriageForm).
  - The frontend `ChangeSet.link(type, a, b, extra)` types `extra` as `start_date | end_date | is_biological` only (`changes.ts:116`). `relink()`, used by Undo, drops it (`changes.ts:123-129`).
  - Reverting an unlink drops it (`services.py:792-800`). Probe: `restored end_reason='' end_date=1990-01-01`.
  - Ghost (pending) edges drop it (`lib/proposals.ts:66-76`).
- **Derivable:** "death" as an end reason follows from a spouse with `death_date` and no divorce. The MarriageForm could pre-select "Pasangan wafat" when a spouse is deceased. Keep the stored value: it is harmless and already used.
- **Derived today:**
  - `K1 siblings {'full': [], 'half': ['K2 (Sri)']}`.
  - `K1→Sri (stepmother): unrelated → "not directly related by blood"`, shown in Indonesian as "tidak berhubungan darah langsung" (`i18n.tsx:1183`). Step-parents are invisible (D1, D2).
- **Editor hazards:**
  - (a) Adding a child to H pre-ticks **both** W1 and W2 under "Juga anak dari" (`AddRelativeForm.tsx:70`: `setCoParentIds(new Set(r.spouses.map((s) => s.id)))`). The child gets three parents unless the user unticks one.
  - (b) For every child of W1, the panel's "Saran hubungan" offers "Tambahkan **Sri** sebagai orang tua (menikah dengan orang tua)" (`page.tsx:216-231`, `PersonDetailPanel.tsx:294-317`). One tap runs `ChangeSet().link("parent_child", parentId, selected.id)`, a biological edge with no confirmation (`page.tsx:298-305`).
- **Tree (probe `probe3.ts`, "2 widower remarries"):** row `W1 (alm)@123 H@321 W2@519`; each marriage's children hang under their own couple line ✓. An ended marriage is drawn **identically** to a current one: couples get only `hi`/`sel`/`pending` classes (`TreeView.tsx:855-874`) (L3).
- **Panel marriage order:** spouses are sorted by `start_date`, with unknown dates as `"9999"`. Ties keep the API order, which is **alphabetical**, because `relatives.spouses` comes from `Person.objects.filter(...)` with `ordering=["name"]` (`PersonDetailPanel.tsx:180-186`). The label "ke-{n}" (`i18n-collab.ts:917`) is therefore alphabetical when marriage dates are unknown (B21).

### 2.3 Divorce and remarriage where both ex-spouses remarry (blended)

- **Representable: yes.** Probe rows:
  - `spouse(A,B, 1980–1985)`, `spouse(A,C)`, `spouse(B,D)`, `spouse(D,E, end 1984)`.
  - K1 is the child of A+B, K2 of A+C, K3 of B+D, K4 of D+E.
- **Derived (probe `t1.py`):**
  - `K1 siblings {'full': [], 'half': ['K2 (A+C)', 'K3 (B+D)']}`. Two different kinds of half-sibling (through the father and through the mother) come back in one undifferentiated list.
  - `K2→K3: unrelated`. That is correct, since they share no parent.
  - `K1→C (stepmother): unrelated`; `K1→D (stepfather): unrelated`.
  - `K3→K4: sibling up=1 down=1 → "sibling"`. The calculator has **no half qualifier**.
- **Missing:**
  - Step-siblings: the children of a parent's spouse who share no parent. Example: K1 vs K4 (D's child with E), where D is K1's stepfather.
  - Step-parents, and the side of a half-sibling ("seayah" vs "seibu").
  - All derivable (D1, D3).
- **Editor:** the same hazards as in 2.2. A has two spouses, so adding a child pre-ticks B and C. K1 gets suggestions "Tambahkan Citra…" and "Tambahkan Dodi…".
- **Tree (probe `probe.ts`, "3 blended"):** chain `E D B A C`, every couple adjacent ✓, children under their own couples ✓. The divorce is not visible (L3).

### 2.4 Polygamy: one husband with 2 to 4 concurrent wives, children per wife, and a wife with a child from an earlier husband

- **Representable: yes for the data.**
  - Rows: `spouse(H,W1)`, `spouse(H,W2)`, `spouse(H,W3)` with no `end_date` or `end_reason`; `spouse(X,W2, end_reason="divorce")`.
  - Each child has its two real parents.
  - Concurrency is **derivable**: marriages that have not ended while both spouses live.
  - Ambiguous parts:
    - (a) The order of the wives ("istri ke-2"). The only source is `start_date`, and there is no precision ("sekitar 1965" cannot be stored, S1). With no dates, the order falls back to the DB id.
    - (b) **Which wife** when the mother of a child is unknown: the child hangs from H alone.
- **Derived (probe `t1.py`):**
  - `a1 sib {'full': ['a2'], 'half': ['b1', 'c1']}`.
  - `b1 sib {'full': [], 'half': ['a1', 'a2', 'c1', 'x1 (X+W2)']}`. Paternal and maternal half-siblings are mixed.
  - `x1→a1: unrelated`; `a1→W2 (father's other wife): unrelated`.
  - `H relatives spouses order: ['W1','W2','W3']` (alphabetical).
- **Editor hazards:**
  - Adding a child to H pre-ticks **all three wives**, so the child gets 4 parents. The backend accepts it.
  - Every child of W1 gets "Saran hubungan" chips for W2 and W3.
  - `BirthOrderForm` for `[H]` numbers all of H's children across wives, 1..n ("Children of every marriage are counted together, as families count them", `BirthOrderForm.tsx:24-26`).
  - The share and panel position counts **full siblings only** (`share-family.ts:80-91`). Probe: b2, the 4th child of H and the 2nd of W2, shows `{"n":4,"of":4}`, i.e. "Anak ke-4 dari 4 bersaudara" (`i18n-share.ts:89`), while b1 shows `{"n":3,"of":3}`. This is inconsistent (B8).
- **Tree: broken for the third and later wives.**
  - Probe `probe.ts`, "4 polygamy" (dated 1960/1965/1970; X–W2 1955):
    ```
    y=48: X@86  W2@284  H@482  W1@680  W3@878
    couple H–W3 line 666..878  CROSSES CARD(S): W1
    family [H+W3] -> [c1] stemX=772 stemY=112 lane=0  STEM LEAVES FROM UNDER CARD: W1
    ```
  - Undated ("4b"): `W1 H W3 W2` and `couple H–W2 … CROSSES CARD(S): W3`; `family [H+W2] … STEM LEAVES FROM UNDER CARD: W3`.
  - Cause 1, member order: `orderMembers` walks a chain from the end whose marriage began first (`tree-layout.ts:172-195`). A hub with three or more spouses is a star, not a chain, so the walk takes the first unseen neighbour in insertion order (186-192). The rest are appended non-adjacent, and the intent "first spouse on the left and the latest on the right" (179-181) is not met.
  - Cause 2, drawing: the couple line is drawn straight from the right edge of the left card to the left edge of the right card at mid-height, through any card between them (`TreeView.tsx:855-874`).
  - Cause 3, the stem: when the parents are not adjacent, the stem starts at the **bottom of the cards** at their average x (`tree-layout.ts:527-533`). That x falls under the in-between wife's card, so her co-wife's children read as hers.
  - L2 has the rendering requirement.
- **The wife's earlier husband** (X–W2): the chain X–W2–H works ✓ (W2 sits between her two husbands).

### 2.5 Turun ranjang (a widower marries his late wife's sister)

- **Representable: yes.** Rows:
  - W1 and S are both children of GP+GM.
  - `spouse(H,W1, end_reason="death")`, `spouse(H,S)`.
  - k1 is the child of H+W1 and k2 of H+S.
- **Derived (probe `t2.py`):**
  - `k1 sib half ['k2 (Sari)']`; `k1→k2: sibling "sibling"`.
  - `k1→Sari: pibling up=2 down=1 F → "aunt"`. Sari is **also** the stepmother; the calculator returns only the closest blood path.
  - `k1→Pak Tua: grandfather` ✓.
  - The double relationship (bibi **and** ibu tiri; for k1 and k2, saudara seayah **and** sepupu) is lost (D2 `alternatives`).
- **Tree (probe `probe3.ts`, "5 turun ranjang"):**
  - Row `W1 (alm)@48 H@246 S@444 Br@662`. The family bar of GP+GM spans `140..754` straight over H's card position, but H is not their child. That suggests H is a sibling of W1 and S.
  - The sisters' birth order is broken: Br (`birth_order` 2) stands after S (`birth_order` 3), because the couple block W1–H–S must stay together.
  - L1: draw the bar so it does not pass over an in-law, or lift the in-law visibly out of the sibling row.

### 2.6 Two brothers marry two sisters (double in-laws)

- **Representable: yes.**
- **Derived (probe `t2.py`):**
  - `c1→c2: cousin up=2 down=2 → "1st cousin"`. They are double first cousins (sepupu dari dua pihak), and only one path is reported.
  - `B1→S2 (wife's sister, ipar): unrelated`; `B1→Q1 (father-in-law, mertua): unrelated`. B1 and B2 are both brothers and biras.
- **Tree (probe `probe.ts`, "6"):** `P1 P2 Q1 Q2 / B1 S1 B2 S2 / c1 c2`. The two parents' bars overlap, so they get two lanes (`[Q1+Q2] lane=1`), 14 px apart (`LANE_GAP`, `tree-layout.ts:10`). This is readable, but it is the hardest case to follow on a phone.
- **Needs:** in-law derivation (D1) and an `alternatives` list (D2).

### 2.7 Unmarried parents (two parents, no spouse edge)

- **Representable: yes:** two `parent_child` edges and no spouse edge.
- **Ambiguity:** a missing spouse edge means either "not married" or "marriage not entered yet". The model cannot tell the two apart. I recommend accepting this (absence means not recorded) and not storing a "not married" flag. The UI can phrase it neutrally ("Tidak tercatat menikah").
- **Derived:** `k1 sib {'full': ['k2']}` ✓; `F spouses []`.
- **Tree (probe):** no couple line; the stem leaves the gap between the two cards at the card bottom (`family [F+M] … stemX=264 stemY=112`) ✓.
- **Editor: cannot be entered with the quick flow.**
  - "Tambah orang tua" always links the two new parents as spouses (`AddRelativeForm.tsx:200`: `if (refs.length === 2) changes.link("spouse", refs[0], refs[1])`).
  - Adding the second parent to a lone parent always marries them (201).
  - The only fix is to unlink afterwards, which is a DESTRUCTIVE op and needs the owner in approval mode (B11).
- **GEDCOM:** export writes a FAM for the parent set, and import marries every HUSB+WIFE (`gedcom.py:241-250`). The round trip turns unmarried parents into a married couple (B14).

### 2.8 A single known parent (father unknown)

- **Representable: yes:** one `parent_child` edge.
- **Derived: wrong.**
  - Two children of the same mother with no recorded father are classified **half**: `shared = 1` fails `len(shared) >= 2 and len(my_parent_ids) >= 2` (`models.py:139-142`; same rule in `share-family.ts:66-67`).
  - Probe: `k1 sib {'full': [], 'half': ['k2']}`. In Indonesian they show as "Saudara tiri" with the chip note "tiri".
  - `birthPosition` returns `null`, because it counts full siblings only.
- **Fix (B6):** classify "the same single recorded parent, other parent unknown for both" as `sibling_one_parent_known`, labelled plain "saudara", with no full or half claim.
- **If the family knows** the two share the same unknown father, only a stand-in person can say so (S3, optional).
- **Tree:** the drop comes from the parent's card bottom (`fromCouple=false`).
  - Pedigree draws dashed "Ayah belum diisi" / "Ibu belum diisi" boxes with "+ Tambah" (`i18n.tsx:740-741`; `TreeView.tsx:983-1000`; `tree-layout.ts:729-737, 808-811`). Keep this.

### 2.9 A person with no parents in the tree (married-in or root)

- **Representable: yes:** no `parent_child` edge with them as `person_b`.
- **Derived:** a founder is anyone with no parents.
  - `defaultRoot` picks the founder heading the most descendants, counting the spouse's descendants. Ties go to the earliest `birth_date` (as a string), then the lowest id (`lineage.ts:57-80`).
  - A married-in spouse ties with the blood founder, so the "main line" founder can be the wife. The owner can pin it (`Tree.main_root`, "Jadikan garis keturunan utama").
- **Tree:** the in-law aligns to the partner's row (`tree-layout.ts:129-143`). In the Keturunan view, people with no parents whose every spouse is hidden are hidden too (`TreeView.tsx:92-121`).
- **Gap:** none. "Married in" vs "root" is derivable (has a spouse whose parents are in the tree).

### 2.10 Adopted child (non-biological edges) whose biological parents are also in the tree

- **Representable: yes, but nothing constrains it.** Rows:
  - `parent_child(BioF→C)` and `(BioM→C)` with `is_biological=True`.
  - `parent_child(AdoF→C)` and `(AdoM→C)` with `is_biological=False`.
  - Probe: `3rd/4th parent accepted? 201 201`, `5th parent: 201`, `6th parent via /relationships/: 201`.
  - PRD #14 says "zero, one, or two `parent_child` edges pointing to them as child" (`PRD.md:116-117`). That conflicts with real adoption, which needs two bio and two adoptive parents. V3 proposes "at most 2 biological and at most 2 non-biological".
- **Derived: wrong.**
  - `Child parents ['AdoF','AdoM','BioF','BioM'] | sib {'full': ['AdoSib','BioSib']}`: both kinds of sibling come back as "full", with no adoptive flag.
  - `Child→AdoF: ancestor → "father"`, `Child→AdoSib: sibling`. `relationship_structure` ignores `is_biological` when it builds `parent_map` (`relationship_utils.py:71-75`).
  - In Islamic custom, an "anak angkat" does not take the adoptive father's nasab. A "garis nasab" view must be able to follow biological edges only.
- **Tree (probe `probe.ts`, "10"):**
  ```
  family [BioF+BioM+AdoF+AdoM] -> [Child] stemX=462 stemY=112 lane=0 adopted=Child
  pedigree of Child shows: Child, BioF, BioM | placeholders: 0
  ```
  - The family key is the exact sorted parent set (`tree-layout.ts:215-219`), so the child gets a 4-parent "family". Its stem rises from the gap between the two couples, with a single dashed drop. Nothing says which couple is the biological one.
  - The pedigree keeps the **first two parent edges** in relationship order (`sides()`: `(parentsOf.get(id) ?? []).slice(0, 2)`, `tree-layout.ts:769`). The adoptive parents (or the bio parents, depending on insertion order) vanish from Leluhur (B16).
- **Editor: cannot be entered or maintained.**
  - The panel hides "+ Tambah orang tua" once there are 2 parents (`PersonDetailPanel.tsx:352`).
  - `AddRelativeForm` never sets `is_biological=False`.
  - The only way to mark adoption is the "Hubungkan" dialog's checkbox "Kandung (hapus centang untuk adopsi)" (`RelationshipForm.tsx:117-128`; `i18n.tsx:1075`).
  - "Ganti orang tua" offers only couples or single people (at most 2) and copies the **first** edge's `is_biological` to every new edge (`ChangeParentsForm.tsx:37-54, 69-72`). Using it on a 4-parent child deletes the other two edges (B22).
  - The panel's parent chips show no "angkat" marker. Only proposals render "angkat" / "kandung" (`ProposalCard.tsx:75-76, 408`; `i18n-collab.ts:569, 924`).
- **Privacy:** `is_biological` is sent unredacted to Viewers (`/relationships/`) and to anonymous share visitors. Probe `t5.py`: `('parent_child', None, None, '', False)`. The public tree draws the adopted child's dashed drop. Adoption is often not disclosed in Indonesian families, so this needs a product decision (B15).
- **GEDCOM:** export puts all 4 parents into one FAM key but writes only HUSB and WIFE. The other two parents are **silently dropped** (`gedcom.py:114-133`). `PEDI` is neither written nor read.

### 2.11 Foster or raised child (anak asuh, diasuh)

- **Representable only as adoption** (`is_biological=False`). Adopted (angkat) and raised (diasuh, for example a niece raised by her aunt, or a step-parent who raised the child) cannot be told apart.
- **Typical data:** the bio parents are **also** in the tree, and the raising parent is often a blood relative (an aunt). The calculator then says "ibu" for the aunt via the non-bio edge, instead of "bibi".
- **Proposal S2:** `nonbio_kind ∈ {"" (legacy = adopted), "adopted", "raised"}`.
  - Placement rule D9: a raised child stays under the bio parents and shows "Diasuh oleh …"; an adopted child goes under the adoptive parents with "Anak kandung dari …".
  - "Raised" edges are excluded from full/half sibling classes and reported as "saudara asuh".

### 2.12 Step-child (spouse's child, no parent edge)

- **Representable by derivation only, and not derived today.** Probe: `StepF relatives {'parents': [], 'children': [], 'spouses': ['Mama'], …}`; `StepF→k: unrelated`.
- **Tree:** k hangs under Ex+Mama, and StepF stands beside Mama in the chain Ex–Mama–StepF. This is readable.
- **Editor trap:** "Saran hubungan" offers StepF as k's **parent** (B10).
- **Proposal D1:** derive step-children, step-parents and step-siblings. Never store them.

### 2.13 Twins and triplets (same birth date) and birth order

- **Representable partly:** the same exact `birth_date`, and distinct `birth_order` values. There is no twin marker.
- Equal `birth_order` values are accepted (no uniqueness; probe `same birth_order accepted: 2`), but the layout **splits** them. Probe `probe3.ts`, "13": `k1 twinA k4 twinB`. `inMarriage` splices numbered siblings one by one (`tree-layout.ts:279-293`) (B20).
- **Derivable (D5):** the same parent set plus an equal exact `birth_date` (precision `exact`) means "kembar" (two) or "kembar tiga" (three).
- **Not derivable:** twins whose dates are unknown, which is common for older generations. If needed, add S4 `twin_group`.
- **Keep:** distinct `birth_order` for twins ("anak ke-2" and "ke-3"), which matches how families count.

### 2.14 A child who died in infancy

- **Representable: yes:** `is_living=False` plus `death_date` with precision.
  - Card class `deceased`: `background: var(--surface-2); border-style: dashed;` and avatar `saturate(0.35)` (`globals.css:709-710`).
  - Remembrance days (`lib/remembrance.ts`) work.
- **Gaps:**
  - (a) Such children are often unnamed ("bayi laki-laki"), but `name` is required. S3 would let a stand-in exist with an auto-label.
  - (b) "Wafat saat bayi" is not shown. It is derivable when both dates are exact (D6). Otherwise use `death_date_precision="about"` plus the year.
- **Keep:** these children still occupy their birth-order slot.

### 2.15 Cousin marriage (pedigree collapse)

- **Representable: yes**, and it must stay allowed. There is no rule against it, and none should be added.
- **Derived (probe `t2.py`):**
  - `Kid→Mbah K: ancestor up=3 → "great-grandfather"` ✓, by the shortest path.
  - `CousinA→CousinB: spouse → "wife"`: the spouse check returns first (`relationship_utils.py:63-69`), so the cousin relation is hidden.
  - `Kid→Daughter: ancestor up=2 → "grandmother"`: she is **also** the great-aunt through the father, and that is lost.
  - `Kid grandparents` lists 4 people ✓.
- **Main tree (probe `probe.ts`, "15"):** correct, with all 4 families placed cleanly.
- **Pedigree (Leluhur): broken.**
  ```
  pedigree of Kid nodes: Kid@717,456 CousA@271,320 Son@48,184 G1@1287,48 G2@1485,48 …
  pedigree families: … [1+2]->3 stemX=140 … [1+2]->4 stemX=1478
  ```
  - The shared grandparents are placed only once, on the right, because the `used` set and the `pos` map overwrite the left copy (`tree-layout.ts:800-833`).
  - The stem to Son is still drawn at x=140, where no card is: a dangling line (B17).
  - Requirement L4: draw the repeated ancestor as a linked mini-card ("lihat di sisi ibu") or route both lines to one node.

### 2.16 A married-in spouse whose own parents and siblings are in the tree

- **Representable: yes.**
- **"Semua" view (probe `probe3.ts`, "16"):** `SonSib Son Wife WifeSib1 WifeSib2`. The couple stands at the edge of each sibling set ✓ (`tree-layout.ts:222-232, 362-394`).
- **Keturunan view:** `lineageSet` excludes the spouse's parents and siblings (`lineage.ts:88-100`). The spouse's card gets a "+N" badge (`TreeView.tsx:1326-1339`), and the footer reads "{n} belum terhubung · lihat semua" (`i18n-collab.ts:1043`). Keep this.
- **Gaps:** in-law terms (mertua, ipar) come back "unrelated" (D1, D2).

### 2.17 A very wide family (12 children, each with a spouse and children)

- **Representable: yes.**
- **Width:** a 12-couple sibling row is `12×(2×184+14) + 11×34 + 2×48 = 5,054 px`.
  - Auto-fold never folds levels 0 and 1: `.filter((lv) => lv >= 2)` (`TreeView.tsx:319`), and folding only starts when the base width is over `viewW × 1.5` (283, 328).
  - On a 390 px phone the generation-1 row is about 13 screens wide.
  - At `MIN_K = 0.15` (`TreeView.tsx:123`) a card is 27.6 px wide and unreadable.
  - The 600-person probe tree is 86,421 px wide when unfolded.
- **Data loading:** a family like this passes 100 relationships at around 50 people, so the canvas misses links (B1).
- **Requirement L5:** a mobile alternative for wide rows, such as a "one family at a time" card view or allowing generation 1 to fold on small screens.

### 2.18 A deep lineage (8+ generations)

- **Representable:** yes on paid plans. Gratis returns 402 `generations` past 4.
- **Kinship labels** beyond 3 generations become "leluhur generasi ke-{n}" and "keturunan generasi ke-{n}" (`i18n.tsx:1197, 1205`). Regional terms stop at buyut/cicit (`kinship.ts:161-166`) (D8).
- **Layout bug:** spouse-row alignment and child push-down run for at most **10 passes** (`tree-layout.ts:129-143`).
  - When ids are not in topological order, each pass moves the push-down only one generation. Ancestors added after descendants, which is the normal "add my grandparents later" flow, produce exactly that.
  - Probe `probe2.ts` (a line entered bottom-up whose oldest member marries someone with 3 recorded ancestor generations): `N=8: … 0`, `N=12: child-not-below-parent edges=1`, `N=16: … 1`. A child is drawn on or above its parent's row (B19).

### 2.19 A person with unknown gender (empty)

- **Representable: yes** (`""`).
- **Effects:**
  - Avatar class `genderless` (`lib/people.ts:13-18`).
  - The pedigree puts unknown-gender parents in whichever side is free (`tree-layout.ts:778-782`).
  - Labels are neutral: "saudara", "orang tua", "pasangan", "anak".
  - `regionalTerm` joins the male and female terms with " · " (`kinship.ts:177`).
- **Bugs:**
  - At depth 3 the neutral case falls back to the **male** term: `byg("rel.granduncle", "rel.grandaunt", "rel.granduncle")` (`kinship.ts:54, 57`) and `byg("rel.grandnephew", "rel.grandniece", "rel.grandnephew")` (61, 64). An unknown-gender great-uncle-level relative shows "paman buyut" and a grand-niece-level one "keponakan buyut laki-laki" (B23).
  - Adding a spouse to a known-gender person auto-sets this person's gender (`models.py:286-299`; probe `spouse auto-gender: 'male'`). This happens outside the op, so it is not revertable and has no author (B13).

### 2.20 A large tree (~600 people) for performance

- **Correctness:** fails because of B1 (100-row truncation). The dashboard card shows the true count, because `TreeSerializer._stats` reads every non-archived person (`trees/serializers.py:303-363`), while the canvas shows 100.
- **Backend speed:** probe `t4.py` on SQLite with 600 people and 898 edges:
  - `relatives(leaf): 23 queries 21 ms`.
  - `siblings(G1 of 12): 23 queries 16 ms`: an N+1 query in `siblings()`, one `parents()` query per candidate.
  - `relationship-to: 10 queries 8 ms`; `add child: 35 queries 21 ms`.
  - This is fine.
- **Frontend layout speed:**
  - `computeTreeLayout` (forest): 8 ms for 600 people.
  - Non-forest, with 40 cross-family marriages: **69 ms for 600** and **364 ms for 2,404 people** (`probe4.ts`, M-series laptop).
  - `TreeView` runs the full layout at least 3 times per input change: `baseWidth` (`TreeView.tsx:271-277`), once per auto-fold level (318-329), and the final layout (377-384). On low-end Android expect several hundred milliseconds of jank per change.
  - The Paguyuban 2000 plan allows 2,000 people and Paguyuban Plus is unlimited (`plans.py`).
- **Requirement L6:** load the whole graph through a compact endpoint, memoise or worker-ise the layout, and do not re-layout for every fold level.

---

## 3. Proposed changes, consolidated

### 3.1 P0 and P1 fixes needing no schema change (B#)

| ID | What | Where (file:line) | Fix |
|---|---|---|---|
| **B1** | Lists truncated at 100 | `backend/silsilah/settings.py:180-181`; `frontend/lib/api.ts:139-142, 298-301, 346-349`; callers `page.tsx:138-144`, `print/page.tsx:41-42`, `person/[id]/page.tsx:131`, `RelationshipCalculator.tsx:27` | Recommended: a compact `GET /api/trees/{id}/graph/` (people with card fields only, already redacted by role; all edges; unpaginated; `order_by("id")`). At minimum, set `pagination_class = None` on the `list` of `PersonViewSet` and `RelationshipViewSet`, or follow `next` in the client. Add `ordering = ["id"]` to Relationship lists. CLAUDE.md:196-198 asks for lazy loading, but every algorithm (lineage, folding, kinship-to-me, duplicates, birth position, plan pre-check) needs the whole graph; the layout is fast enough (8 to 69 ms for 600). |
| **B2** | `end_reason` dropped | `services.py:372-380` (create), `792-800` (revert); `lib/changes.ts:116, 123-129`; `lib/proposals.ts:66-76`; `serializers.py:163-171` (transient instance, harmless) | Pass `end_reason` everywhere `start_date`/`end_date` go. |
| **B3** | Duplicates: reversed spouse; none checked on the plain endpoint | `services.py:381-384`; `views.py:214-219` | Move the duplicate check into `Relationship.clean()` (both orientations for spouse) (V1). |
| **B4** | Join "add me" keeps gender `"other"` | `trees/joining.py:146-147` | Use `normalize_gender`. |
| **B5** | Derived queries include archived people; the canvas excludes them | `models.py:95-152` (no `is_archived` filter); `relationship_utils.py:71-75`; probe: archived mother listed in `/relatives/` | Filter `is_archived=False` in derived queries. This answers PRD open question 3 (`PRD.md:170-171`): exclude. |
| **B6** | Siblings with a single recorded parent become "half" | `models.py:139-142`; `share-family.ts:66-67` | New class `sibling_one_parent_known` (D3). |
| **B7** | "tiri" used for half-siblings | `lib/i18n.tsx:1019` ("tiri"), `1026` ("Saudara tiri"); the EN keys `panel.halfShort` "half" and `panel.halfSiblings` "Half siblings" (391, 398) are fine | ID: "seayah" or "seibu" (from the shared parent's gender; "saudara sebapak/seibu" are also acceptable), and "tiri" only for step relations. |
| **B8** | Birth position mixes family-wide `birth_order` with a full-sibling count | `share-family.ts:80-91` | Count positions within the same numbering scope as `BirthOrderForm`: all children of the parent(s) the order was set from (D3). |
| **B9** | New child defaults to every spouse as co-parent | `AddRelativeForm.tsx:70, 234-245` | With 2+ spouses, require choosing one marriage (radio, with "Belum diketahui"). With one spouse, pre-select only an ongoing marriage. |
| **B10** | "Saran hubungan" turns step-parents into bio parents | `page.tsx:216-231, 298-305`; `PersonDetailPanel.tsx:294-317` | Show it only when the child has fewer than 2 parents **and** the suggested person is the only spouse of that parent at the time of the birth. Word it as a question ("Apakah {X} juga orang tua {anak}?"), offer "Ibu/Ayah tiri" (no edge) or "Orang tua angkat" (non-bio) options, and never one-tap a bio edge. |
| **B11** | Quick "Tambah orang tua" always marries the parents | `AddRelativeForm.tsx:200-201` | A "Menikah" toggle, default on. |
| **B12** | Anniversaries for divorced or widowed marriages | `views.py:626-639` (`end_date__isnull=True` only) | Also exclude rows with `end_reason`, and rows where a spouse is dead (or show those as memorials). |
| **B13** | Spouse gender auto-fill outside the op | `models.py:286-299` | Do it client-side or in `normalize_ops` as an explicit `update_person` op in the same bundle, so it is visible and revertable. Keep the behaviour itself. |
| **B14** | GEDCOM lossy | export `gedcom.py:42-138` (drops parents beyond 2, `PEDI`, `MARR`/`DIV`); import `218-269` (ignores `ABT`/`BEF`/`AFT`, `PEDI`, `MARR`/`DIV`; marries all pairs) | Write and read `PEDI adopted`/`foster`, `MARR DATE` and `DIV`, keep date precision, and only create a spouse edge when the FAM has `MARR` or no children (configurable). |
| **B15** | Relationship-level privacy | `RelationshipSerializer` has no role redaction (`serializers.py:143-178`); probe: a Viewer sees `('spouse','2015-02-03','2020-01-01','divorce',…)`. The share link nulls dates but keeps `end_reason` and `is_biological` (`views.py:664-670`). | Decide: for living people, redact marriage dates for Viewers as the share link does, and consider hiding `end_reason`/adoption from anonymous visitors. Any new edge field (S1, S2) needs the same decision, and so does a redesigned canvas that styles divorced or adopted links. |
| **B16** | Pedigree uses the first two parent edges | `tree-layout.ts:768-787` | Bio first, with a toggle for adoptive parents. |
| **B17** | Pedigree collapse leaves dangling stems | `tree-layout.ts:800-833` | L4. |
| **B18** | Polygamy layout | `tree-layout.ts:172-195, 527-533`; `TreeView.tsx:855-874` | L2. |
| **B19** | Generation alignment capped at 10 passes | `tree-layout.ts:129-143` | Iterate to a fixpoint (with an n-pass guard) or process in topological order. |
| **B20** | Equal `birth_order` splits twins | `tree-layout.ts:279-293` | Keep twins adjacent (twin key from D5). |
| **B21** | Marriage order falls back to alphabetical | `PersonDetailPanel.tsx:180-186` | D4 order. |
| **B22** | "Ganti orang tua" destroys 3- and 4-parent data and copies `is_biological` | `ChangeParentsForm.tsx:34-72` | Operate per parent kind (bio set vs non-bio set). |
| **B23** | Depth-3 neutral kinship falls back to the male term | `kinship.ts:54, 57, 61, 64` | Neutral keys "paman/bibi buyut" style. |

### 3.2 Validations to add (V#)

Put them in `Relationship.clean()` / `PersonWriteSerializer.validate`. `Relationship.save()` calls `full_clean` (`models.py:282-283`), so V1 to V5 then cover every write path: proposals, plain endpoint, merge, revert, GEDCOM and seed.

- **V1, duplicates:** refuse the same `(type, a, b)`, and for `spouse` also `(type, b, a)`. Exclude `self.pk`, so updates and merges work. Message: "Kedua orang ini sudah terhubung dengan cara ini."
- **V2, direct line:** refuse a `spouse` edge where one person is an ancestor of the other (reuse the upward walk), and a `spouse` edge on a pair that already has a `parent_child` edge (and the reverse).
- **V3, parent counts:** at most 2 parents with `is_biological=True` and at most 2 with `is_biological=False` per child. This keeps PRD #14's spirit for each kind, and the UI can then show "Orang tua kandung (2/2)" and "Orang tua angkat (0/2)".
- **V4, type-specific fields:**
  - `end_reason` must be `""` on `parent_child`.
  - `is_biological` must be `True` on `spouse`.
  - After S2: `nonbio_kind` must be `""` unless `type="parent_child"` and `is_biological=False`.
  - `RelationshipEditSerializer` (`services.py:87-90`) should reject edits that break these.
- **V5, dates:** `end_date ≥ start_date` when both are present and **exact** (precision-aware after S1). A Person `death_date ≥ birth_date` when both are exact. A Person with `death_date` set means `is_living = False`; normalise this server-side.
- **Soft warnings (UI only, never refuse):** a child born before a parent, or less than 12 years after; a marriage before age 12. Genealogy data is messy, and the families should be told, not blocked.
- **Rollout:** existing production rows may already break V1 to V4. First add a report-only management command (for example `manage.py audit_relationships`) listing duplicates, children with more than 2 parents of a kind, direct-line spouses, `end_reason` on parent edges and `is_biological=False` on spouse edges. Clean those up, then enforce.
- A DB uniqueness constraint is optional later: `UniqueConstraint(F("tree"), F("type"), Least("person_a","person_b"), Greatest("person_a","person_b"), name=…)` with functional constraints (Django ≥ 4.0, PostgreSQL). Add it only after deduplication, in its own migration (CLAUDE.md:281-283 "one migration per logical schema change").

### 3.3 Derivations to add (D#): computed on read, never stored

**D1. A "family" endpoint:** `GET /api/trees/{id}/people/{pid}/family/`, a superset of `/relatives/` (keep `/relatives/` for compatibility). Proposed shape:

```json
{
  "parents":      [{"person": {...}, "rel": 12, "kind": "bio|adopted|raised"}],
  "step_parents": [{"person": {...}, "via_parent": 34, "marriage_rel": 56}],
  "spouses":      [{"person": {...}, "rel": 56, "order": 1, "status": "ongoing|divorced|widowed",
                    "concurrent": true, "start": "1965-01-01", "start_precision": "about"}],
  "children":     [{"person": {...}, "rel": 78, "kind": "bio|adopted|raised", "other_parent": 9}],
  "step_children":[{"person": {...}, "via_spouse": 9}],
  "siblings":     [{"person": {...}, "kind": "full|paternal_half|maternal_half|one_parent_known|adoptive|raised|step",
                    "elder": true, "twin": false}],
  "grandparents": [{"person": {...}, "side": "paternal|maternal"}],
  "grandchildren":[{"person": {...}}],
  "piblings":     [{"person": {...}, "side": "paternal|maternal", "elder_than_parent": true, "by_marriage": false}],
  "niblings":     [...], "cousins": [{"person": {...}, "side": "...", "degree": 1}],
  "in_laws": {"parents": [...] /* mertua */, "children": [...] /* menantu */,
              "siblings": [...] /* ipar: spouse's siblings + siblings' spouses */,
              "co_parents": [...] /* besan */, "co_siblings": [...] /* biras */}
}
```

Rules, all derivable from parent_child and spouse edges plus `birth_order`, `birth_date`, `gender` and `is_biological`:
- **Step-parent:** a spouse of one of my parents who is not my parent.
- **Step-child:** a child of my spouse who is not my child.
- **Step-sibling:** a child of a step-parent who shares no parent with me.
- **Half side:** the gender of the single shared parent.
- **elder:** compare `birth_order` when both are set and in the same scope, else exact `birth_date`, else `null`.
- **twin:** see D5.
- **in-law:** one spouse hop at the start or end of a blood path.
- Archived people excluded (B5).
- Same privacy as `PersonSerializer`.

The frontend's `share-family.relativesOf` should mirror it for share pages, as `kinStruct` mirrors the calculator today (`share-family.ts:198-237`).

**D2. Kinship descriptor v2** (`/relationship-to/` and `share-family.kinStruct`). Keep `{kind, up, down, gender}` and add optional keys:
- `side`: `"paternal" | "maternal" | null`, from the first parent on the person's path.
- `elder`: `true | false | null`. For siblings, the other vs the person. For piblings, the uncle vs the person's parent. For cousins, the two junction siblings.
- `half`: the junction siblings share only one parent.
- `adoptive`: any edge on the path has `is_biological=False`.
- `step`: `"parent" | "child" | "sibling"`.
- `in_law`: `{"via": "spouse_blood|blood_spouse", "base": {kind, up, down}}`, which gives mertua, menantu, ipar, besan and biras.
- `alternatives`: other relations through other common ancestors or other paths, for turun ranjang, cousin marriage and double cousins.

The regional terms already written in `kinship.ts:113-159` need exactly `side` and `elder` to resolve their combined strings:
- Jawa: "Pakde" vs "Paklik", "Bude" vs "Bulik".
- Sunda: "Uwa" vs "Mamang" / "Bibi".
- Batak: "Amangtua" / "Amanguda" (father's side) vs "Tulang" (mother's side), "Namboru" vs "Inangtua" / "Inanguda".
- Minang: "Mamak" vs "Pak Tuo" / "Pak Etek", "Etek" vs "Mak Tuo".

**D3. Sibling classes and order:**
- Classes: `full`, `paternal_half` (seayah), `maternal_half` (seibu), `one_parent_known` (saudara), `adoptive` (saudara angkat), `raised` (saudara asuh), `step` (saudara tiri), plus `twin`.
- Words: "kakak"/"adik" from `elder`, and "sulung"/"bungsu" for the eldest and youngest.
- Birth position "Anak ke-N dari M bersaudara" uses the same scope as the stored numbering (B8).

**D4. Marriage facts per person:**
- `order`: by `start_date` (precision-aware after S1); else the earliest child's `birth_order` (family-wide numbering) or `birth_date`; else ended marriages before ongoing ones; else id.
- `status`: ongoing / cerai (`end_reason="divorce"`) / cerai mati (`end_reason="death"`, or a spouse died and there is no divorce).
- `concurrent`: the person has more than one marriage that has not ended while both spouses were alive. A lone open marriage after a death is sequential.

**D5. Twins:** the same exact parent set and the same `birth_date` with `birth_date_precision == "exact"` means `twin` (2) or "kembar tiga" (3).

**D6. Infant or child death:** with both dates exact, under 1 year means "wafat saat bayi" and under 12 means "wafat saat kecil". Otherwise nothing.

**D7. Marga, suku and trah, by `Tree.kinship_style`:**
- Display the inherited marga when a person's own `marga` is empty.
  - Patrilineal: walk the father line (batak, and "umum" with fam).
  - Matrilineal: walk the mother line (minang suku).
  - Married-in women keep their own (boru).
  - Show it as "(dari ayah)" or "(dari ibu)".
- Trah or bani name: "Trah {main_root.name}" / "Bani {…}", from `Tree.main_root` or the lineage root. Tree names already use these words: `make_code` skips "BANI" and "TRAH" (`trees/models.py:30`).
- No new field. Note `ethnicity` (suku, as ethnic group) is private (`serializers.py:24`). A Minang clan "suku" belongs in `marga` (public), and the label could adapt per style: "Marga" (Batak), "Fam" (Maluku/Minahasa), "Suku" (Minang).

**D8. Generation words beyond 3**, as a lookup per `kinship_style`. Candidates to verify with native speakers:
- Javanese ascending and descending ladder: buyut (3), canggah (4), wareng (5), udheg-udheg (6), gantung siwur (7).
- Indonesian descending: cicit (3), piut (4).
- Keep the current "leluhur/keturunan generasi ke-{n}" as the fallback.

**D9. Primary placement for a child with bio and non-bio parents:**
- `adopted`: draw under the adoptive parents, with a secondary dotted link or badge "Anak kandung dari {bio}".
- `raised`: draw under the bio parents, with "Diasuh oleh {x}".
- The layout's `familyKey` (`tree-layout.ts:215-219`) must use the primary parent set only, not all parents.

### 3.4 Stored additions (S#): minimal and backward compatible, only where derivation cannot work

Each item below gives the field, its type, default and migration, why it cannot be derived, and every place it must touch.

**S1. `Relationship.start_date_precision`, `Relationship.end_date_precision` (needed).**
- Type: `CharField(max_length=8, choices=Person.PRECISION_CHOICES, default="exact")`.
- Migration `people/0016_relationship_date_precision.py`: two `AddField`s, no backfill.
- Why it cannot be derived: "menikah sekitar 1960" and "cerai sebelum 1980" are the norm for older generations. Today the year is forced into a fake exact 1 January, and the order of polygamous or sequential marriages (D4) needs approximate dates.
- Touch list:
  - Backend models and serializers: `people/models.py` Relationship; `RelationshipSerializer.fields` (`serializers.py:146-156`) and its transient instance in `validate` (163-171); `RelationshipEditSerializer.fields` (`services.py:87-90`).
  - Proposal ops: `RELATIONSHIP_FIELDS` and `RELATIONSHIP_EDIT_FIELDS` (`services.py:65-67`); the `apply_ops` create (370-380); revert recreate (792-800).
  - Merge: `merge._snapshot` (`merge.py:52-61`) and the unmerge create (184-188).
  - Other backend: `OnThisDay` (only exact dates make anniversaries, `views.py:626-639`); `PublicShareView` redaction (664-670); GEDCOM `MARR DATE ABT`.
  - Frontend data: `lib/types.ts` Relationship (110-123); `lib/changes.ts` `link`/`relink`/`updateRelationship` (112-146); `lib/proposals.ts` ghosts (62-77).
  - Frontend UI: `ProposalCard.tsx:374` field list and the `fmt` formatter at 75-76; `MarriageForm.tsx` (reuse PersonForm's date-with-precision control); `PersonDetailPanel.tsx:187-194` `spouseYears` (use `preciseYear`); i18n.

**S2. `Relationship.nonbio_kind` (needed, for 2.10 and 2.11).**
- Type: `CharField(max_length=10, blank=True, default="", choices=[("", "—"), ("adopted", "Anak angkat"), ("raised", "Diasuh / anak asuh")])`.
- Meaningful only when `type="parent_child"` and `is_biological=False` (V4). `""` on a non-bio edge means "adopted" (legacy rows).
- Migration `people/0017_relationship_nonbio_kind.py`: `AddField` only. A data migration is optional (set `"adopted"` where `is_biological=False`).
- Keep `is_biological` as the stored source of truth. This field refines `False` and does not duplicate it.
- Why it cannot be derived: whether a non-bio parent adopted the child or only raised them is a fact the family knows. Placement (D9), sibling classes and the nasab view depend on it.
- Touch list: the same relationship places as S1. Also:
  - Rendering: `tree-layout.ts` (`adoptedEdge` 509-513, pedigree 755-760, `familyKey` via D9); `TreeView.tsx:920` class names; `globals.css:2197`.
  - Editing: `ChangeParentsForm`, `RelationshipForm` (replace the checkbox with "Kandung / Angkat / Diasuh").
  - Proposals: `ProposalCard.tsx:76, 408`.
  - GEDCOM `PEDI adopted|foster`.
  - The privacy decision in B15.

**S3. `Person.is_placeholder` (optional, phase 2).**
- Type: `BooleanField(default=False)`. It marks a real but unidentified person: "Ayah (belum diketahui)", "Istri ke-2 (nama belum diketahui)", "Bayi laki-laki".
- Why it cannot be derived: "this person exists but we don't know who" is information, and a name string is not a reliable signal. It is the only model-level way to say that two children share the same unknown father (2.8), or which unknown wife a child came from (2.4).
- UI behaviour: dashed card with auto-label; excluded from search, the join picker "Yang mana Anda?" (`trees/joining.py` `people_matching`), claims, `likelyDuplicates` (`lib/duplicates.ts`) and the founder pick (`lineage.ts:77-80`).
- Billing decision: should placeholders count toward the 50-person Gratis limit (`billing/entitlements.py:59-62`)? Owner's call; I suggest they don't.
- Touch list: all of 3.6a. No new FK, so `merge.MOVABLE` is unaffected.

**S4. `Person.twin_group` (optional).**
- Type: `PositiveSmallIntegerField(null=True, blank=True)`. Siblings with the same parent set and the same non-null value were born together. The UI sets the value to the elder twin's `birth_order`.
- Why: twins whose dates are unknown (D5 cannot see them). A self-FK `twin_of` was rejected because it would need merge handling.
- Touch list: all of 3.6a, plus `tree-layout.ts` `inMarriage` adjacency and `BirthOrderForm` (a "kembar" toggle between neighbouring rows).

**S5. `Relationship.rank_a`, `Relationship.rank_b` (optional).**
- Type: `PositiveSmallIntegerField(null=True)`. "Istri ke-N" from person_a's and from person_b's side, needed only when a person has 2 or more marriages with no dates and no children to order them (D4 exhausted).
- There must be two fields, because each side counts its own marriages (W2 had X before H, and H had W1 before W2).
- Touch list: the relationship places listed for S1.

**S6. Milk kinship (anak susuan, saudara sepersusuan) (deferred).**
- It cannot be a `parent_child` edge, because every walk would treat the milk mother as a parent: `graph.generation_depths`, `Person.parents/children/siblings/grandparents/branch_ids`, `relationship_utils`, `lineage.ts`, `tree-layout.ts`, `share-family.ts`, `generations.ts`, `TreeView` maps and GEDCOM.
- If needed, add a third `Relationship.type` `"milk"` (a = the woman who nursed, b = the child), shown only in the panel.
  - **Prerequisite:** `lineage.ts:33-36` and `share-family.ts:32-35` treat **any** non-`parent_child` type as spouse (`} else {`). Make them explicit first.
  - `TreeView` and `tree-layout` already check `r.type === "spouse"` explicitly.
  - Changing `type` choices is a state-only migration.
- Until then, record it as a `PersonFact` (`field="other"`) or in notes.

### 3.5 Explicitly not proposed

- `father` / `mother` fields on Person (CLAUDE.md:41-42).
- Stored siblings, step relations or generation numbers (CLAUDE.md:105-109; `graph.py:1`).
- A stored "married" flag for unmarried parents: absence of a spouse edge is enough (2.7).
- A stored infant-death flag (D6).
- Storing `concurrent` / polygamy (D4).
- New end reasons: `""`/`divorce`/`death` covers "cerai hidup" and "cerai mati".
- Storing inherited marga (D7).

### 3.6 Checklists when adding fields

**(a) New Person field.** CLAUDE.md:129-132 names `PERSON_FIELDS`, `TRACKED_FIELDS` and `lib/changes.ts`. The real list is longer:
1. `backend/people/models.py`, plus one migration.
2. `proposals/services.py` `PERSON_FIELDS` (35-64). This list also drives `PersonWriteSerializer` (93-96), conflicts (861-866), revert (722-741) and approve-with-edits (634-638).
3. `people/signals.py` `TRACKED_FIELDS` (16-43). Mind the creation-diff skip list `(None, "", False, [], "exact")` at line 72.
4. `people/serializers.py` `PersonSerializer.Meta.fields` (46-81), the privacy lists (21-24), and `PublicPersonSerializer.fields` (280-304) if it should be public.
5. `PersonFact.FIELD_CHOICES` (`models.py:392-401`) and `FACT_FIELDS` (`services.py:812`) only if the value can be disputed.
6. `people/gedcom.py` export and import.
7. `trees/joining.py` only if part of "add me".
8. Frontend: `lib/types.ts` Person (60-104); `lib/changes.ts` `PERSON_FIELDS` (15-40) and the null-coercion list in `clean()` (49-53) for numbers and dates; `components/person-form/PersonForm.tsx`; `components/relationship-form/MergeForm.tsx` `COMPARED` / `CARRIED` (13-37); `components/proposals/ProposalCard.tsx` `FIELD_ORDER` (26-51) plus the value renderer and editor (~470-495); i18n `cr.field.<name>` in both locales (`lib/i18n-collab.ts`, around line 40 for EN and the ID block); `lib/proposals.ts` ghost person (38-55) if it is shown on ghosts.
9. `proposals/merge.py` `MOVABLE` only for a new **FK to Person** (CLAUDE.md:137-138).

**(b) New Relationship field:**
1. `people/models.py`, plus one migration.
2. `RelationshipSerializer` (146-156) and its transient instance in `validate` (163-171).
3. `RELATIONSHIP_FIELDS` / `RELATIONSHIP_EDIT_FIELDS` / `RelationshipEditSerializer` (`services.py:65-67, 87-90`).
4. The `apply_ops` create (370-380) and revert recreate (792-800).
5. `merge._snapshot` and unmerge (`merge.py:52-61, 184-188`).
6. `PublicShareView` redaction (`views.py:664-670`) and OnThisDay (626-639).
7. GEDCOM.
8. Frontend: `lib/types.ts` (110-123); `lib/changes.ts` (112-146); `lib/proposals.ts` (62-77); `ProposalCard.tsx:75-76, 374`; MarriageForm and RelationshipForm; `tree-layout.ts` and `TreeView.tsx` if it changes drawing; i18n.

---

## 4. Derived relations today, and the gaps

### 4.1 Backend

| What | Where | Output |
|---|---|---|
| `/people/{id}/siblings/` | `views.py:123-133`, `models.py:116-146` | `{"full": [...], "half": [...]}` |
| `/people/{id}/relatives/` | `views.py:135-154` | `parents`, `children`, `spouses`, `siblings_full`, `siblings_half`, `grandparents`. Name-ordered; includes archived people. |
| `/people/{id}/relationship-to/{other}/` | `views.py:156-188`, `relationship_utils.py:52-150` | `{person, other, other_name, kind, up, down, gender, label, sentence}`. `kind` is one of `self`, `spouse`, `ancestor`, `descendant`, `sibling`, `pibling`, `nibling`, `cousin`, `unrelated`. |
| Generation count / depths | `graph.py:4-45` | longest chain, non-archived |
| Share preview outline | `graph.py:48-103`, `views.py:696-776` | `{tree_name, scope, people, generations, since, shared_by, shape}` |
| Tree card stats | `trees/serializers.py:303-363` | `people_count`, `generation_count`, `preview_people` |
| On this day | `views.py:566-642` | birthdays (editors only, living), memorials, anniversaries |
| Places | `views.py:463-510` | places grouped from events and person fields |

**There are no endpoints for cousins, aunts/uncles, nieces/nephews, grandchildren, in-laws or step relations**, despite CLAUDE.md:213-215 ("`/siblings/` (and equivalent grandparent/cousin) derived endpoints"). Only grandparents exist, inside `/relatives/`.

**The calculator algorithm** (`relationship_utils.py:52-98`):
1. A spouse check comes first (63-69).
2. It then builds `parent_map` from **all** `parent_child` edges, ignoring `is_biological` and `is_archived` (71-75).
3. It runs an upward BFS from both people (35-49) and picks the common ancestor `c` minimising `(da+db, max(da,db))` (83).
4. The kind follows from the depths: `dp==0` descendant, `do==0` ancestor, both 1 sibling, `do==1` pibling, `dp==1` nibling, otherwise cousin (86-97).
5. In-laws and step relations come back `unrelated`. Half-siblings and full siblings are indistinguishable.

### 4.2 Frontend (all whole-graph, so all affected by B1)

- `lib/lineage.ts`: `familyGraph`, `defaultRoot`, `rootFor`, `lineageSet`, `foldedFamilies`.
- `lib/share-family.ts`:
  - `relativesOf`: full/half with the same rule as the backend.
  - `birthPosition`.
  - `lifeMoments`: born, married (earliest `start_date`), firstChild, died.
  - `generationOf`: a married-in spouse takes the partner's generation (138-141).
  - `treeStats`.
  - `kinStruct`, a mirror of the server calculator.
- `lib/generations.ts`: plan-limit pre-check.
- `lib/duplicates.ts` `likelyDuplicates`: same normalised name plus a shared linked relative ("Mungkin orang yang sama dengan", `i18n-collab.ts:905`).
- `lib/tree-layout.ts`: blocks, families, lanes and pedigree.
- `PersonDetailPanel.tsx:154-167`: "{label} Anda" (`i18n.tsx:1025`) is computed **client-side** with `kinStruct` on the loaded graph, not from the backend as the component's comment (96-101) claims. If the relation is unrelated, nothing is shown, so a spouse never sees "mertua Anda".
- `page.tsx:216-231`: `coParentSuggestions` (B10).
- `lib/remembrance.ts`: 7th, 40th, 100th and 1000th day, and the Hijri haul.

### 4.3 Kinship labels

From `lib/kinship.ts:20-86` and `lib/i18n.tsx` (EN 554-597, ID 1182-1225):

| kind (up/down) | EN (M / F / neutral) | ID (M / F / neutral) |
|---|---|---|
| self | "the same person" | "orang yang sama" |
| unrelated | "not directly related by blood" | "tidak berhubungan darah langsung"; the sentence is "{other} {label} dengan {person}." |
| spouse | husband / wife / spouse | suami / istri / pasangan |
| descendant 1 | son / daughter / child | anak laki-laki / anak perempuan / anak |
| descendant 2 | grandson / granddaughter / grandchild | cucu laki-laki / cucu perempuan / cucu |
| descendant 3 | great-grandson … | "cicit" |
| descendant ≥4 | great-…-grandson | "keturunan generasi ke-{n}" |
| ancestor 1 | father / mother / parent | ayah / ibu / orang tua |
| ancestor 2 | grandfather / grandmother / grandparent | kakek / nenek / kakek-nenek |
| ancestor 3 | great-grandfather … | "buyut" |
| ancestor ≥4 | great-…-grandfather | "leluhur generasi ke-{n}" |
| sibling | brother / sister / sibling | saudara laki-laki / saudara perempuan / saudara |
| pibling up 2 | uncle / aunt / aunt or uncle | paman / bibi / paman atau bibi |
| pibling up 3 | granduncle / grandaunt / **granduncle** | paman buyut / bibi buyut / **paman buyut** |
| pibling ≥4 | great-granduncle … | "paman/bibi jauh" |
| nibling down 2 | nephew / niece / niece or nephew | keponakan laki-laki / keponakan perempuan / keponakan |
| nibling down 3 | grandnephew / grandniece / **grandnephew** | keponakan buyut laki-laki / … perempuan / **… laki-laki** |
| nibling ≥4 | … | "keponakan jauh" |
| cousin | "cousin", "{ord} cousin", plus "once removed", "twice removed", "{n} times removed" | "sepupu", "sepupu ke-{ord}", plus "beda satu generasi", "beda dua generasi", "beda {n} generasi" |

Sentence templates: ID "{other} adalah {label} {person}."; "{label} Anda" in the panel; "{other} adalah {label} Anda." on the share card (`i18n-share.ts:130`).

**Regional terms** (`kinship.ts:113-159`; the tree setting is "Panggilan keluarga", `i18n-collab.ts:790`). Only these slots exist: `parent` (up 1), `grandparent` (up 2), `greatGrandparent` (up 3), `pibling` (up 2 only), `grandchild` (down 2) and `greatGrandchild` (down 3) (`slot()` 161-166):

| style | parent | grandparent | great-grandparent | pibling | grandchild | great-grandchild |
|---|---|---|---|---|---|---|
| umum | M "Ayah / Bapak", F "Ibu" | "Kakek" / "Nenek" | "Buyut" | "Om / Paman" / "Tante / Bibi" | "Cucu" | "Cicit" |
| jawa | "Bapak / Rama" / "Ibu / Simbok" | "Mbah Kakung / Eyang Kakung" / "Mbah Putri / Eyang Putri" | "Mbah Buyut" | "Pakde (lebih tua dari orang tua) / Paklik (lebih muda)" / "Bude / Bulik" | "Putu" | "Buyut" |
| sunda | "Bapa" / "Ema" | "Aki" / "Nini" | "Buyut" | "Uwa (lebih tua dari orang tua) / Mamang (lebih muda)" / "Uwa / Bibi" | "Incu" | "Buyut" |
| batak | "Amang" / "Inang" | "Ompung Doli" / "Ompung Boru" | – | "Amangtua / Amanguda (pihak ayah) · Tulang (pihak ibu)" / "Namboru (pihak ayah) · Inangtua / Inanguda (pihak ibu)" | "Pahompu" | – |
| minang | "Abak / Apak" / "Amak / Ande" | "Inyiak / Angku" / "Nenek / Uci" | – | "Mamak (pihak ibu) · Pak Tuo / Pak Etek (pihak ayah)" / "Etek / Mak Tuo" | "Cucu" | – |
| bugis | "Ambo'" / "Indo'" | "Lato'" / "Nene'" | – | N "Amure" | "Eppo" | – |

The panel appends the term only when it adds something: `!term.toLowerCase().includes(label.toLowerCase())` (`PersonDetailPanel.tsx:165-166`).

### 4.4 Gaps

1. No **step** relations and no **in-laws**: mertua, menantu, ipar (kakak/adik ipar), besan and biras all come back "tidak berhubungan darah langsung".
2. No **half qualifier** in the calculator, and no **side** (seayah/seibu) anywhere.
3. No **elder/younger** information, so no "kakak/adik", no Pakde vs Paklik, no Amangtua vs Amanguda. The regional strings show both options joined (D2).
4. Adoption is ignored, both for labels ("ayah angkat") and for a nasab-only view.
5. Only the **single closest** relation is reported, so double relations (turun ranjang, cousin marriage, double cousins) are lost.
6. Deep generations are generic (D8). Copy to verify with native speakers:
   - "paman buyut" for a grandparent's sibling is unusual; families say "kakek/nenek" or "Mbah".
   - "sepupu ke-2": the common Indonesian form is "sepupu dua kali" (Javanese "misan", to verify).
   - "beda satu generasi" for "once removed".
7. Archived people still count (B5).
8. Siblings with one recorded parent are misclassified (B6).

---

## 5. Invariants the frontend relies on

- **I1. Exactly two relationship types.** `parent_child` runs a→b, parent→child; `spouse` is unordered.
  - `lineage.ts:30-36` and `share-family.ts:29-35` treat **any non-`parent_child` type as spouse**.
  - Explicit checks are in `tree-layout.ts:87-95`, the `TreeView.tsx` memo (178-191), `generations.ts:20` and `ChangeParentsForm.tsx:40`.
  - `duplicates.ts:14-22` counts all types.
- **I2. The whole tree is in memory.** Layout, lineage, folding, `kinStruct`, `birthPosition`, duplicates, `generationIndex`, `coParentSuggestions` and ChangeParentsForm's options all assume it. This is violated today (B1).
- **I3. Archived people are absent from `people`**, while edges to them can still appear in `relationships`. Every graph builder must skip edges whose ends are not loaded (`lineage.ts:29`, `share-family.ts:27`, `tree-layout.ts:88, 92, 757`). `/relatives/` does return archived people (B5).
- **I4. Ids:** real ids are greater than 0. Pending ghosts are negative: `ghostId = -(requestId*1000 + opIndex + 1)` (`lib/proposals.ts:17-21`; at most 50 ops, so no collision). Code checks `id > 0` in `lineage.ts:78`, `BirthOrderForm.tsx:51`, `duplicates.ts:32, 35` and `PersonDetailPanel.tsx:151`.
- **I5. Gender is `"male"`, `"female"` or `""`.**
  - `genderClass` uses `startsWith("m" | "f" | "w")` (`people.ts:13-18`).
  - The pedigree compares exact `"male"` / `"female"` (`tree-layout.ts:774-776`), and so does `AddRelativeForm` `knownFather` / `knownMother` (127-128).
  - Spouse auto-fill applies (B13).
- **I6. A "family" is the exact set of a child's recorded parents** (`tree-layout.ts:215-219, 521`; GEDCOM `gedcom.py:58-60`). Children share a bar only if their parent sets are identical.
- **I7. At most 2 parents** is assumed by `PersonDetailPanel.tsx:352`, AddRelativeForm (Ayah and Ibu), the pedigree `slice(0, 2)` (`tree-layout.ts:769`), GEDCOM HUSB/WIFE (`gedcom.py:114-133`) and joining `[:2]` (`joining.py:148`). The backend allows any number.
- **I8. Spouses share a generation row:** the shallower spouse moves down, and descendants are pushed, in at most 10 passes (`tree-layout.ts:129-143`; B19).
- **I9. Marriage order:**
  - Inside a layout block: `start_date` ascending ("~" when unknown), then id (`tree-layout.ts:160-163, 179-183`).
  - In the panel: `start_date` ("9999" when unknown), then the API's alphabetical order (`PersonDetailPanel.tsx:180-186`).
- **I10. Birth order:**
  - `birth_order` is a 1-based position counted across all marriages of the parent(s) it was set from (`BirthOrderForm.tsx:24-26, 97`; multi-add continues `max + 1`, `AddRelativeForm.tsx:206-215`).
  - The layout splices each numbered child into slot `birth_order − 1 − before` inside its marriage group (`tree-layout.ts:277-293`).
  - Unnumbered children sort by ISO `birth_date` string ("~" when unknown), then id.
  - Equal values are allowed but are not kept adjacent (B20).
- **I11. Dates** are ISO `YYYY-MM-DD` strings, compared lexicographically. Year-only means 1 January with `precision="year"` (`models.py:24`). For Viewers and share visitors, living people's `birth_date`, `birth_place`, `domicile`, `notes` and `photo` are null and `_private_redacted: true` is set (`serializers.py:106-109`, 309-313), so ordering, age and twin derivations must tolerate null.
- **I12. Adoption display:** `is_biological === false` on a parent edge means "adopted", drawn as a dashed drop (`TreeView.tsx:920`, `globals.css:2197`) and labelled "angkat" in proposals. The panel shows no marker.
- **I13. Marriage endings:** `end_reason` is `""`, `"divorce"` or `"death"` (`types.ts:119`). It is shown only as panel text ("cerai" / "cerai mati", `i18n-collab.ts:915-916`), never on the canvas.
- **I14. Derived relatives:** the panel reads `/relatives/`. "Relation to me" and birth position are computed client-side from the loaded graph. The share page computes everything client-side from its payload (`share-family.ts`).
- **I15. Kinship descriptor:** `{kind, up, down, gender}` is identical between `relationship_utils.relationship_structure` and `share-family.kinStruct`. `kinLabel` and `regionalTerm` read only those four keys, so D2 can add keys without breaking anything.
- **I16. Every structural write** goes through `ChangeSet` and `POST /change-requests/`, with `new:N` refs and at most 50 ops. The server may apply a bundle at once or leave it pending (`commit()` returns `applied`). Additive evidence (photos, events, facts, heritage) is written directly.
- **I17. Pending proposals never touch real rows:** the canvas overlays ghosts and dashed pending links, and shows a pending-edit count badge (`TreeView.tsx:1342-1344`).
- **I18. The server may write more than the op says** (the spouse gender fill). The client reloads after every commit (`page.tsx` `reload()`).
- **I19. Living-person redaction is per Person.** Relationships are **not** redacted for Viewers. Share links null only the dates (B15).

---

## 6. Rendering facts tied to the model (for designers)

- **The renderer is custom.** `frontend/lib/tree-layout.ts` (904 lines) and `frontend/components/tree-view/TreeView.tsx` (1,386 lines; its docstring at 128 reads "Silsilah's own family-tree renderer — no third-party charting"). `family-chart` is **not** a dependency (`frontend/package.json`), contrary to CLAUDE.md:10-12, 34, 193.
- **Geometry** (`tree-layout.ts:4-12`): `NODE_W 184`, `NODE_H 64`, `COUPLE_GAP 14`, `BLOCK_GAP 34` (siblings), `FAMILY_GAP 64`, `ROW_GAP 72`, `LANE_GAP 14`, `BAR_CLEARANCE 24`, `PAD 48`.
- **Zoom:** `MIN_K 0.15`, `MAX_K 2.4` (`TreeView.tsx:123-124`).
- **Motion:** recentre uses `transform 0.45s cubic-bezier(0.16,1,0.3,1)` (`TreeView.tsx:846`). The share reveal lasts 1600 ms (444): `genIn 0.42s` with `110ms × row` delay, and `linkDraw 0.4s` (`globals.css:2588-2600`, `prefers-reduced-motion: no-preference`). During the reveal, `stroke-dasharray: 1` temporarily overrides the adopted and pending dashes.
- **Line tokens:**

  | Token | Light | Dark |
  |---|---|---|
  | `--link-parent` | `#c4bca9` (`globals.css:66`) | `#45534a` (166) |
  | `--link-couple` | `#c19a45` (67) | `#b8954a` (167) |
  | `--link-hi` | `#1d7150` (68) | `#7cc6a1` (168) |
  | `--pending` | `#9a5a00` (43) | `#f0b45a` (146) |

  Couple stroke 2px, parent stroke 1.5px, selected or hover 2.25px (`globals.css:679-686`).
- **Dashes carry five meanings today** (a collision to resolve in the redesign):

  | Meaning | Style | Where |
  |---|---|---|
  | Adopted drop | `4 4` | `globals.css:2197` |
  | Pending link | `5 4` in `--pending` | 2195 |
  | Pedigree ghost link | `4 4` at opacity 0.7 | 2397 |
  | Deceased card | dashed border | 709 |
  | Pending card | `1.5px dashed var(--pending)` | 2182-2184 |
  | "Belum diisi" placeholder card | `1.5px dashed` | 2392 |
  | Fold-pill connector | dashed | 2695 |
- **Couple line:** a straight segment at card mid-height between the facing card edges. Nothing stops it crossing other cards (B18).
- **Family stem:** from the couple line's middle when the two parents are adjacent in a block, otherwise from the bottom of the cards at their average x (`tree-layout.ts:527-533`).
- **Fold pill text** "{n} anak" / "1 anak" (`i18n.tsx:738-739`), placed under the couple line (`TreeView.tsx:386-411`).
- **View modes** (`TreeView.tsx:58`): `"lineage"` (Keturunan line of a founder), `"all"`, `"ancestors"` (Leluhur pedigree; nothing folds) and `"descendants"`.
- **Layout requirements:**
  - **L1:** a sibling bar must not pass over an in-law standing inside the sibling row (2.5).
  - **L2:** polygamy needs a hub layout that never routes a couple line through a card. For example, small "marriage nodes" on a line below the cards with one stem each, or a bracketed spouse stack with "istri ke-N" labels.
  - **L3:** ended marriages need a visual state (cerai vs cerai mati), subject to the privacy decision in B15.
  - **L4:** pedigree collapse needs a repeat-reference card.
  - **L5:** a mobile view for very wide rows.
  - **L6:** a performance budget: one layout per change, memoised, and a web worker for trees over about 1,000 people.

---

## 7. Probe log (raw outputs quoted above)

- `modelprobe/t0.py`: the pagination proof.
- `modelprobe/t1.py`: structures 1 to 4, `end_reason` drop on create and on revert.
- `modelprobe/t2.py`: structures 5 to 15.
- `modelprobe/t3.py`: the validation matrix, the archived-relatives leak and the joining gender.
- `modelprobe/t4.py`: the 600-person timing; it also writes `modelprobe/big_tree.json`.
- `modelprobe/t5.py`: relationship privacy for Viewers and share links.
- `layoutprobe/probe.ts`: structures 3, 4, 6, 7, 8, 10 and 15, birth position, `kinStruct`, big-tree timing and the page-1 coverage.
- `layoutprobe/probe2.ts`: the deep bottom-up lineage alignment bug.
- `layoutprobe/probe3.ts`: structures 2, 5, 13 and 16.
- `layoutprobe/probe4.ts`: non-forest timing (600 and 2,404 people).

All paths are under `(the design session's scratch folder, not in the repo)/`.
