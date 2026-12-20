# spec-kinship.md: data model, validation and kinship (backend)

> Binding order: DECISIONS.md (including §11) wins over this file. Headings marked [VOID → DECISIONS §x] are replaced.

Round 2 (decide). Owner: data model and kinship lead. Consumers: the round-4 plan (an Opus 5.5 medium agent executes it without design judgement), `spec-editor.md` (BE-1 to BE-11), `spec-share.md` (§1.8 kin engine, §1.11 privacy), the tree spec (layout rules D9, L2, L3).

Ground truth: `docs/redesign/audit/model.md` (cited as **model §n / Bn / Vn / Dn / Sn**), `docs/redesign/audit/tree.md` §2.1, `docs/redesign/audit/editor.md` §8, and the code at `backend` (Django 5.0, DRF 3.15, PostgreSQL in CI and prod, SQLite allowed in dev). `S` = `(the design session's scratch folder, not in the repo)`, `REPO` = `the repo`.

Every behaviour below was checked against the real code paths named. The derivation and kinship algorithms in §3 were prototyped in Python over the seven fictional "Uji" structures from `S/stack/seed_structures.py` (pure-data part, no Django), and the expected values in §6 are the prototype's output after the corrections described in §3.

Visual values are not set here. Where data drives a visual, this spec names a placeholder token (`--line-descent`, `--line-adopted`, `--line-raised`, `--line-couple`, `--line-couple-ended`, `--dur-move`, `--ease-enter`). `docs/redesign/DECISIONS.md` fixes the values.

---

## 0. Decisions at a glance

| # | Question | Decision | Section |
|---|---|---|---|
| 1 | 100-item truncation (B1) | New unpaginated `GET /api/trees/{id}/graph/` with a weak ETag (hash of the body), `304` on `If-None-Match`. The canvas, print page, person page and calculator use it. All other list calls follow `next` (`listAll`). No client paging of the graph. | 1.1 |
| 2 | Error contract | Every refused structural write returns `{"detail", "code", "params", "op"}`. The codes are stable. `detail` is Indonesian. | 1.2 |
| 3 | `end_reason` dropped (B2) | One list, `RELATIONSHIP_DATA_FIELDS`, drives create, update, revert, merge and unmerge. Field-parity test. | 1.3 |
| 4 | Duplicates (V1) | Refused in `Relationship.clean()` in both orientations for spouses. Existing duplicates are folded by a data migration, then a functional unique constraint `one_link_per_pair` is added. | 1.4 |
| 5 | Marriage on a direct line (V2) | Refused (`direct_line_spouse`) over all parent edges, including adoptive and raised. Cousin, uncle-niece and in-law marriages stay allowed. | 1.5 |
| 6 | Parent caps (V3) | Per child, at most 2 biological, at most 2 adoptive (`angkat`) and at most 4 raising (`asuh`) parents, counting non-archived parents only. | 1.6 |
| 7 | Field validity (V4) | Per type. `type`, `person_a` and `person_b` are immutable after creation. | 1.7 |
| 8 | Dates (V5) | Refuse only what is impossible under the stated precision: an end before the start, or a death before the birth. "about" means ±10 years. A living person with a death date is refused. | 1.8 |
| 9 | Co-parent pre-tick (B9) | Frontend: no spouse is pre-ticked when there are 2 or more. Server guard: V3 (a third biological parent is impossible). | 1.9 |
| 10 | "Saran hubungan" (B10) | Computed by the server in `/family/` (`suggestions.co_parents`), only when exactly one marriage of the single known parent could include the birth. It is never a one-tap biological edge. | 1.10, 3.3 |
| 11 | Legacy bad rows | Report-only `manage.py audit_relationships` first. Rules that look at other rows run only when a row is new or the fields they depend on change, so legacy rows can still be edited toward valid. | 1.11 |
| 12 | Marriage date precision (S1) | Yes: `start_date_precision`, `end_date_precision` (migration 0016). | 2.1 |
| 13 | Non-biological parent kind (S2) | Yes: `nonbio_kind` ∈ `adopted` (angkat) / `raised` (asuh) (0017), with legacy rows backfilled to `adopted` (0018). Step relations are **derived from marriages, never stored** (confirmed). | 2.2 |
| 14 | Twins (S4) | Yes: `Person.twin_group` (0021), for twins whose dates are unknown. | 2.3 |
| 15 | Placeholder person (S3) | Yes: `Person.is_placeholder` (0022). It counts toward the plan's people limit. | 2.4 |
| 16 | Manual marriage rank (S5), milk kinship (S6), "not married" flag, stored marga | No | 2.5 |
| 17 | Family endpoint | New `GET …/people/{id}/family/`. `/siblings/` and `/relatives/` are kept, re-implemented on the same engine. | 3.3, 3.5 |
| 18 | Kinship | `relationship-to` gains a `kin` v2 object mirroring `spec-share.md` §1.8.2. Python and TS are kept identical by a committed golden file (`people/kinship/cases.json`). | 3.4, 3.6 |
| 19 | Relationship privacy (B15) | One helper, `people/privacy.py`, with three audiences (`full`, `viewer`, `public`). For a living child, Viewers and the public see only the primary parent set, with the kind unstated. Living couples' dates are hidden. The divorce reason is hidden from the public only. | 4 |
| 20 | GEDCOM | PEDI, MARR/DIV with dates, ABT/BEF/AFT/EST/CAL/BET, `DEAT Y`, more than two parents as several FAMs, a dry-run mode and warnings. | 5 |

---

## 1. P0 data-safety fixes

### 1.1 The 100-item truncation (model B1, tree §2.1)

**Problem.** `REST_FRAMEWORK.DEFAULT_PAGINATION_CLASS = PageNumberPagination`, `PAGE_SIZE = 100` (`backend/silsilah/settings.py:180-181`). `frontend/lib/api.ts:139-142` `unwrap()` keeps `data.results`, which is page 1 only. People are ordered by name. Relationships have no ordering, so page 1 is in arbitrary database order. In a 600-person tree the editor holds 100 people and 100 edges, and only 46 of those edges join two loaded people. A 50-person Gratis tree already has more than 100 edges.

**Decision: a dedicated graph endpoint, not client paging.** Reasons:
- Every client algorithm needs the whole graph: layout, lineage, folding, kinship-to-me, duplicates, birth position, plan pre-check and ghosts (model §5 I2).
- Paging would mean 2 × ⌈n/100⌉ round trips. On a mid-range phone on 4G that is 12 requests for 600 people and 40 for 2,000.
- A single response can be revalidated with one ETag.

CLAUDE.md's "lazy-load" note is withdrawn for the editor: the layout costs 8 to 69 ms for 600 people (model §2.20).

**Endpoint.** `GET /api/trees/{tree_id}/graph/`
- View: `people/views.py` `TreeGraphView(APIView)`, `permission_classes = [AllowAny, IsTreeMember]` (the same read rule as the people list: members, or anonymous when `is_public_link_enabled`).
- URL: `people/urls.py`, `path("trees/<int:tree_id>/graph/", TreeGraphView.as_view(), name="tree-graph")`.
- Not paginated. No query parameters.
- Audience = `privacy.audience_for(tree, request.user)` (§4.1).

Response `200`:
```json
{
  "tree": 12,
  "audience": "full",
  "people": [ /* PersonSerializer(context={role, tree, request}) for every non-archived person, order_by("id") */ ],
  "archived": [ /* PersonSerializer for archived people, order_by("name"); [] unless audience == "full" */ ],
  "relationships": [ /* RelationshipOut (§4.3), only edges whose two ends are both in "people", order_by("id"), after privacy.redact_edges */ ],
  "counts": {"people": 600, "relationships": 898, "archived": 3}
}
```
- `people` items are byte-for-byte what `GET /people/{id}/` returns for the same requester, so the panel can keep using them.
- Edges to archived people are left out here. Today they leak into the list (model §5 I3).

**Caching.**
1. Build the body with `rest_framework.renderers.JSONRenderer().render(data)`.
2. `etag = 'W/"' + hashlib.sha1(body).hexdigest()[:20] + '"'`.
3. If `request.headers.get("If-None-Match") == etag`, return `HttpResponse(status=304)` with the same `ETag` header.
4. Otherwise return `HttpResponse(body, content_type="application/json")`.
5. Headers on both: `ETag`, `Cache-Control: private, no-cache`, `Vary: Authorization, Cookie`.

The hash covers the redacted body, so two audiences never share a validator. No schema change and no "tree version" counter are needed. The server still serialises on every call; the saving is the transfer, which is what matters on phones.
- The frontend `request()` must pass `If-None-Match` from an in-memory `Map<treeId, {etag, data}>` and treat `304` as "use the cached data". Put this in `api.getGraph`. Do not rely on the browser HTTP cache: `fetch` with an `Authorization` header is not cached reliably in Android in-app browsers.
- Compression: confirm that the shared nginx has `gzip on; gzip_types application/json;` for `/api/` (read `deploy/SHARED-VPS.md`; change it only through that document's process). Do **not** add `GZipMiddleware`: it is site-wide and has BREACH concerns for token-bearing responses.

**Query and time budget.**
- People: `Person.objects.filter(tree=tree, is_archived=False).select_related("claimed_by").order_by("id")`.
- Relationships: `Relationship.objects.filter(tree=tree).order_by("id")`, then filtered in Python to ids in the people set.
- Archived people: 1 query.
- At most 8 queries in total, whatever the size. Test this with `assertNumQueries(8)` on Uji 9 (600 people).
- At most 400 ms server time for 2,000 people and 3,000 edges on the CI runner. This is a soft check printed by the test, not asserted.

**Frontend switch** (data layer only; UI owned by spec-editor):
- `frontend/lib/api.ts`: add `getGraph(treeId): Promise<TreeGraph>`. Add `type TreeGraph = {tree: number; audience: "full"|"viewer"|"public"; people: Person[]; archived: Person[]; relationships: Relationship[]; counts: {...}}` to `lib/types.ts`.
- `frontend/app/trees/[treeId]/page.tsx:138-144`: replace `listPeople`, `listRelationships` and `listPeople(includeArchived)` with one `getGraph`. Keep `getTree` and `listChangeRequests` in the same `Promise.all`.
- `frontend/app/trees/[treeId]/print/page.tsx:41-42`, `frontend/app/trees/[treeId]/person/[id]/page.tsx:131` and `frontend/components/relationship-calculator/RelationshipCalculator.tsx:27` use `getGraph` too.
- `unwrap()` is replaced by `async function listAll<T>(path): Promise<T[]>`. It follows `next` until it is null, at most 50 pages, and strips the origin from `next` so the call stays on `API_BASE`. Every remaining `.then(unwrap)` call site (`api.ts:176, 226, 407, 423, 483, 511, 528, 556`) uses `listAll`. `listPeople` and `listRelationships` stay for API compatibility, but switch to `listAll` and have no callers in the app.
- `RelationshipViewSet.get_queryset` and `PersonViewSet.get_queryset` add `.order_by("id")`, so pages are stable for `listAll`. This is query-level only, with no `Meta.ordering` change and so no migration.

**Acceptance.**
- On Uji 9 (600 people, 8 generations), the editor canvas shows 600 cards, and every relationship of the payload connects two loaded cards. Check on the local stack: `GET /api/trees/{id}/graph/` returns `counts.people` equal to the dashboard's `people_count` (`TreeSerializer._stats`). Then count `.card` elements on `/trees/{id}` with the screenshot tool (`S/stack/tools/shot.cjs`), with every fold opened.
- A second load with no change answers `304` with an empty body.
- A Viewer's graph equals the share-link shape after §4 redaction, plus members-only fields.

**Tests** (`people/tests/test_graph.py`):
1. A 150-person tree: `len(people) == 150`, `len(relationships) ==` all edges, and no `next` key.
2. Archived people are excluded from `people` and from edges. `archived` is non-empty for the owner and `[]` for a Viewer.
3. ETag round trip gives `304`. After any change op, the ETag differs.
4. The Viewer audience gets redacted edges (one case per rule in §4).
5. `assertNumQueries(8)` on Uji 9.
6. Anonymous access with `is_public_link_enabled=False` gives `403`. With it set to `True`, the audience is `"public"`.

### 1.2 The error contract (BE-10 for structural writes)

New module `backend/people/rules.py` holds every relationship and person rule, so all write paths share them: proposals, plain endpoints, merge, revert, GEDCOM and seed.

```python
from django.core.exceptions import ValidationError, NON_FIELD_ERRORS

class RuleError(ValidationError):
    """A refused write with a stable code and the values its message names."""
    def __init__(self, code, message, **params):
        super().__init__(message, code=code)   # message already formatted; never pass params to Django (a '%' in a name would break)
        self.rule_params = params

def first_error(exc):
    """The first RuleError (or plain ValidationError) inside exc, after full_clean wrapping."""
    items = []
    if hasattr(exc, "error_dict"):
        for errs in exc.error_dict.values():
            items.extend(errs)
    else:
        items = list(getattr(exc, "error_list", [exc]))
    return items[0] if items else exc

def error_payload(exc):
    e = first_error(exc)
    return {
        "detail": " ".join(e.messages) if hasattr(e, "messages") else str(e),
        "code": getattr(e, "code", None) or "invalid",
        "params": getattr(e, "rule_params", {}),
    }
```
`RuleError` instances survive `Model.full_clean()`: Django keeps the instances in `error_dict[NON_FIELD_ERRORS]`. A unit test must assert this.

Where the payload goes:
- `proposals/services.py` `_raise_op_error(index, exc)` returns `serializers.ValidationError({**error_payload(exc), "detail": f"Change {index + 1}: {payload['detail']}", "op": index})`. Keep the `Change N:` prefix for now: existing tests and clients expect it, and spec-editor §6.7 strips it client-side.
- `people/serializers.py` `RelationshipSerializer.validate` raises `serializers.ValidationError(error_payload(exc))` instead of `exc.messages`.
- Plan limits keep their existing 402 body.

The code table. Messages are final Indonesian; the English is a gloss only, and the `params` keys are listed.

| code | When | `detail` (id) | params |
|---|---|---|---|
| `self_link` | a = b | Pilih dua orang yang berbeda. | – |
| `other_tree` | the people are in different trees | Kedua orang harus berada di pohon yang sama. | – |
| `cycle` | the parent edge closes a loop | {a} tidak bisa menjadi orang tua {b}, karena {b} sudah tercatat sebagai leluhur {a}. | `a`, `b` (names), `a_id`, `b_id` |
| `duplicate_link` | V1 | Mereka sudah terhubung seperti ini. | `a_id`, `b_id`, `type` |
| `direct_line_spouse` | V2 | {a} dan {b} satu garis keturunan langsung, jadi tidak bisa dicatat menikah. | `a`, `b`, `a_id`, `b_id` |
| `too_many_parents` | V3, bio or adopted | {child} sudah punya dua orang tua {kind_word}. | `child`, `child_id`, `kind` (`bio`/`adopted`/`raised`), `kind_word` (`kandung`/`angkat`), `limit` |
| `too_many_parents` | V3, raised | {child} sudah punya empat orang tua asuh. | same |
| `field_not_for_type` | V4 | {field_word} hanya berlaku untuk {type_word}. | `field`, `field_word`, `type`, `type_word` |
| `immutable_link` | V4: type or people changed on an existing edge | Hubungan ini tidak bisa dipindah. Hapus, lalu buat hubungan baru. | `field` |
| `date_order` | V5, relationship | Tanggal berakhir tidak boleh sebelum tanggal mulai. | `field` (`end_date`) |
| `date_order` | V5, person | Tanggal wafat tidak boleh sebelum tanggal lahir. | `field` (`death_date`) |
| `living_with_death_date` | V5 | Orang yang masih hidup tidak bisa punya tanggal wafat. | – |
| `placeholder_claim` | §2.4 | Profil "belum diketahui" tidak bisa diakui. Isi dulu siapa orangnya. | – |
| `merge_keep_placeholder` | §2.4 | Pertahankan orang yang sudah dikenal, lalu gabungkan "belum diketahui" ke dalamnya. | – |
| `invalid_choice` | a Django `choices` error | (Django text; client maps it to its generic sentence) | – |

`field_word` values:
- `end_reason` "Alasan berakhir".
- `is_biological` "Jenis hubungan orang tua".
- `nonbio_kind` "Angkat atau asuh".
- `start_date` "Tanggal mulai".
- `end_date` "Tanggal berakhir".

`type_word` values: `spouse` "pernikahan"; `parent_child` "hubungan orang tua dan anak".

Changes to existing messages:
- `self_link`, `other_tree` and `cycle` were English in `people/models.py:237-276`. They become the Indonesian rows above, with codes.
- `duplicate_link` replaces "These two people are already connected this way." (`services.py:381-384`). That check moves into V1.

Tests (`people/tests/test_rules.py`): one per row. Each asserts the HTTP status (400), `code`, `params` keys, and that `detail` is the exact Indonesian text. Each code is triggered through `POST /change-requests/`, and `cycle`, `duplicate_link` and `too_many_parents` also through `POST /relationships/`.

### 1.3 `end_reason` and every relationship field travel together (model B2)

**Problem.**
- `apply_ops` builds `Relationship(...)` with `start_date`, `end_date` and `is_biological` but never `end_reason` (`proposals/services.py:370-380`).
- Revert of `delete_relationship` drops it (`services.py:792-800`).
- `RelationshipSerializer.validate` builds a transient instance without it (`serializers.py:163-171`).
- The frontend `ChangeSet.link()` cannot send it (`lib/changes.ts:112-129`), and ghosts drop it (`lib/proposals.ts:62-77`).
- Probe: `create spouse w/ end_reason=death -> stored ''`.

**Fix: one list.** In `people/models.py`, under `class Relationship`:
```python
# Every stored value of an edge besides its type and its two people. Every
# copy of an edge (proposal create, update, revert, merge, unmerge, GEDCOM)
# iterates this list, so a new field can't be dropped on one path.
DATA_FIELDS = [
    "start_date", "start_date_precision",
    "end_date", "end_date_precision",
    "end_reason", "is_biological", "nonbio_kind",
]
DATA_DEFAULTS = {"start_date": None, "start_date_precision": "exact", "end_date": None,
                 "end_date_precision": "exact", "end_reason": "", "is_biological": True, "nonbio_kind": ""}
```
The precision fields and `nonbio_kind` arrive in commits K3 and K4 (§7). Until then the list holds the four existing fields.

Use it everywhere:
1. `proposals/services.py`:
   - `RELATIONSHIP_FIELDS = ["type", "person_a", "person_b", *Relationship.DATA_FIELDS]`.
   - `RELATIONSHIP_EDIT_FIELDS = list(Relationship.DATA_FIELDS)`.
   - `RelationshipEditSerializer.Meta.fields = Relationship.DATA_FIELDS`.
2. `apply_ops` CREATE_RELATIONSHIP. Parse the values with the edit serializer, so dates are parsed and choices validated, and keep the defaults for anything not sent:
   ```python
   data = {f: (None if f.endswith("_date") and p[f] == "" else p[f])
           for f in Relationship.DATA_FIELDS if f in p}
   ser = RelationshipEditSerializer(data=data, partial=True)
   ser.is_valid(raise_exception=True)
   rel = Relationship(tree=tree, type=p.get("type"),
                      person_a=resolve(p.get("person_a")), person_b=resolve(p.get("person_b")),
                      **{**Relationship.DATA_DEFAULTS, **ser.validated_data})
   rel.save()   # full_clean → people/rules.py (cycle, V1–V5)
   ```
   An empty-string date becomes `None` before the serializer runs (`ChangeSet` sends `null`, but older clients send `""`). Delete the inline duplicate check (V1 does it).
3. `revert` DELETE_RELATIONSHIP recreate (`services.py:789-800`): `Relationship.objects.create(tree=…, type=snap["type"], person_a=a, person_b=b, **{f: snap.get(f, Relationship.DATA_DEFAULTS[f]) for f in Relationship.DATA_FIELDS})`. Replace the existing-duplicate check with `Relationship.objects.filter(tree=cr.tree, type=snap["type"]).filter(pair_q(a, b, snap["type"])).exists()`, using the helper from V1.
4. `_relationship_snapshot` already iterates `RELATIONSHIP_FIELDS`, so it picks up the new list automatically.
5. `proposals/merge.py`: `_snapshot` uses `{f: _json(getattr(rel, f)) for f in Relationship.DATA_FIELDS}` plus type, a and b. The unmerge create (`merge.py:184-188`) uses `**{f: snap.get(f, DATA_DEFAULTS[f])}`.
6. `people/serializers.py` `RelationshipSerializer`:
   - `fields = ["id", "tree", "type", "person_a", "person_b", *Relationship.DATA_FIELDS]`.
   - The transient instance in `validate` is built with `**{f: attrs.get(f, getattr(self.instance, f, DATA_DEFAULTS[f])) for f in DATA_FIELDS}`, and `pk=getattr(self.instance, "pk", None)` so V1 can exclude itself.
7. Frontend:
   - `lib/changes.ts` `link(type, a, b, extra: Partial<Pick<Relationship, RelationshipDataField>>)`, where `RelationshipDataField` is exported from `lib/types.ts` as the same seven names.
   - `relink(rel)` copies all seven.
   - `updateRelationship` accepts all seven.
   - `lib/proposals.ts` ghost edges copy all seven from `op.payload` (null-safe defaults as above).
   - `lib/types.ts` `Relationship` gains `start_date_precision`, `end_date_precision` and `nonbio_kind`, typed `| null` because of §4 redaction.

**Tests** (`proposals/tests/test_relationship_fields.py`): a parity test that loops over `Relationship.DATA_FIELDS`.
- For each field, a non-default value must survive each of these paths, with the stored row compared field by field:
  - (a) create through a proposal;
  - (b) update through a proposal;
  - (c) delete, then revert;
  - (d) merge, then unmerge (moved and dropped links);
  - (e) GEDCOM export, then import, for the fields GEDCOM carries (§5).
- A new field added to `DATA_FIELDS` without code changes must make this test fail, not pass silently. Use non-default sample values from a dict `SAMPLES = {"start_date": "1960-01-01", "start_date_precision": "about", …}`; a missing key raises `KeyError`.
- The probe case: create a spouse edge with `end_reason="death"` → stored `"death"`. Delete it, then revert → `"death"`.

### 1.4 The rule engine in `Relationship.clean()`, and V1 duplicates

**Shape.** `Relationship.clean()` becomes one call, `rules.check_relationship(self)`. `Relationship.save()` keeps `self.full_clean(exclude=None, validate_unique=False)`, so every path runs it: proposals, plain endpoints, merge (`rel.save()`), unmerge, revert and GEDCOM (`objects.create`).

```python
# people/rules.py
PC, SP = "parent_child", "spouse"
LIMITS = {"bio": 2, "adopted": 2, "raised": 4}

def parent_bucket(is_biological, nonbio_kind):
    return "bio" if is_biological else ("raised" if nonbio_kind == "raised" else "adopted")

def _original(rel):
    if rel.pk is None:
        return None
    return Relationship.objects.filter(pk=rel.pk).values(
        "type", "person_a_id", "person_b_id", *Relationship.DATA_FIELDS).first()

def check_relationship(rel):
    _check_identity(rel)                       # self_link, other_tree: always
    _normalise(rel)                            # §1.7 normalisations: always, silent
    orig = _original(rel)
    cur = {"type": rel.type, "person_a_id": rel.person_a_id, "person_b_id": rel.person_b_id,
           **{f: getattr(rel, f) for f in Relationship.DATA_FIELDS}}
    def changed(*fields):
        if orig is None:
            return True
        names = [f + "_id" if f in ("person_a", "person_b") else f for f in fields]
        return any(orig[n] != cur[n] for n in names)
    if changed(*Relationship.DATA_FIELDS):
        _check_fields_for_type(rel)            # V4
        _check_dates(rel)                      # V5
    if changed("type", "person_a", "person_b"):
        _check_duplicate(rel)                  # V1
        if rel.type == PC:
            _check_no_cycle(rel)               # existing walk, moved here, new message/code
        _check_direct_line(rel)                # V2
    if rel.type == PC and changed("type", "person_b", "is_biological", "nonbio_kind"):
        _check_parent_caps(rel)                # V3
```
The `changed` gate is the legacy principle (§1.11): a rule that reads other rows runs only when the row is new, or when the fields it depends on change.

**V1 duplicates.**
```python
def pair_q(a_id, b_id, type_):
    q = Q(person_a_id=a_id, person_b_id=b_id)
    if type_ == SP:
        q |= Q(person_a_id=b_id, person_b_id=a_id)
    return q

def _check_duplicate(rel):
    qs = Relationship.objects.filter(tree_id=rel.person_a.tree_id, type=rel.type).filter(
        pair_q(rel.person_a_id, rel.person_b_id, rel.type)).exclude(pk=rel.pk)
    if qs.exists():
        raise RuleError("duplicate_link", "Mereka sudah terhubung seperti ini.",
                        a_id=rel.person_a_id, b_id=rel.person_b_id, type=rel.type)
```
- A parent edge in reverse (B→A when A→B exists) is already a `cycle`.
- A parent edge between the same two people with a different kind is a duplicate: change its kind with `update_relationship`.

Other places that compare pairs use `pair_q` too: `merge._same_link_exists` (`merge.py:64-72`), revert recreate and unmerge.

**Migrations** (one logical change each):
- `people/migrations/0019_dedupe_relationships.py` (`RunPython`, reverse no-op). For every group of rows with the same `(tree, type, least(a, b), greatest(a, b))`:
  - Keep the lowest id.
  - For each field in `DATA_FIELDS`, copy the first non-default value found on the duplicates (in id order) into the kept row, if the kept row has the default.
  - Delete the others.
  - Use raw `.update()` and `.delete()`, never `save()`: historical models have no custom `clean`.
  - Print `deduplicated N relationships` to stdout.
- `people/migrations/0020_relationship_unique_pair.py`:
  ```python
  migrations.AddConstraint(
      model_name="relationship",
      constraint=models.UniqueConstraint(
          F("tree"), F("type"), Least("person_a", "person_b"), Greatest("person_a", "person_b"),
          name="one_link_per_pair",
          violation_error_code="duplicate_link",
          violation_error_message="Mereka sudah terhubung seperti ini.",
      ),
  )
  ```
  - Mirror it in `Relationship.Meta.constraints`.
  - `Least` and `Greatest` work on PostgreSQL and SQLite.
  - `full_clean()` validates constraints (Django ≥ 4.1), so the constraint and `_check_duplicate` give the same code.
  - A reversed parent pair is a cycle anyway, so the unordered key is safe for both types.

**Tests.**
- Spouse (A, B) then (B, A) → 400 `duplicate_link`, through both proposals and `/relationships/`.
- Parent A→K twice through `/relationships/` → 400. The probe accepted this, 3 rows.
- Updating an existing edge's `start_date` passes: it excludes itself.
- Merge, where the kept person already has the link: the link is dropped, not doubled. This is the existing test, kept.
- Migration test (`django.test.TransactionTestCase` with `MigrationExecutor`): 3 rows for one couple, one of them with `end_reason="divorce"` → after 0019 there is 1 row, with `end_reason="divorce"`.

### 1.5 V2: no marriage on a direct line

```python
def _ancestor_ids(start_ids):
    """Every ancestor through any parent edge (bio, adopted, raised), excluding start."""
    seen, frontier = set(), set(start_ids)
    while frontier:
        ups = set(Relationship.objects.filter(type=PC, person_b_id__in=frontier)
                  .values_list("person_a_id", flat=True)) - seen
        seen |= ups
        frontier = ups
    return seen

def _descendant_ids(start_ids): ...   # same, downward

def _check_direct_line(rel):
    if rel.type == SP:
        a, b = rel.person_a_id, rel.person_b_id
        if b in _ancestor_ids({a}) or a in _ancestor_ids({b}):
            raise RuleError("direct_line_spouse", "{a} dan {b} satu garis keturunan langsung, jadi tidak bisa dicatat menikah."
                            .format(a=rel.person_a.name, b=rel.person_b.name), a=…, b=…, a_id=a, b_id=b)
    else:  # parent edge P→C must not put an existing couple on one line
        up = _ancestor_ids({rel.person_a_id}) | {rel.person_a_id}
        down = _descendant_ids({rel.person_b_id}) | {rel.person_b_id}
        clash = Relationship.objects.filter(type=SP).filter(
            Q(person_a_id__in=up, person_b_id__in=down) | Q(person_a_id__in=down, person_b_id__in=up)).first()
        if clash:
            raise RuleError("direct_line_spouse", …names of clash.person_a and clash.person_b…)
```
- The walks run over **all** parent edges, including archived people. Restoring someone must not be able to bring a forbidden pair back.
- Not refused: siblings, half-siblings, cousins, uncle and niece, and in-laws. Genealogy records real marriages; the app judges only what is logically impossible to draw.

Tests (Uji 6 and Uji 1):
- `spouse(Dimas, Anton)` → `direct_line_spouse`. `spouse(Fikri, Mbah Sastro)` → `direct_line_spouse`.
- `spouse(Dimas, Eka)` is allowed (cousins; it exists in the fixture).
- Adding `parent_child(Eka → Dimas)` → `direct_line_spouse`, because Dimas and Eka are married. `parent_child(Fikri → Anton)` → `cycle`.
- A non-bio edge: Uji 4 `spouse(Rahmat, Putri)` → `direct_line_spouse`.

### 1.6 V3: parent caps per kind

```python
def _check_parent_caps(rel):
    bucket = parent_bucket(rel.is_biological, rel.nonbio_kind)
    others = (Relationship.objects.filter(type=PC, person_b_id=rel.person_b_id, person_a__is_archived=False)
              .exclude(pk=rel.pk).values_list("is_biological", "nonbio_kind"))
    used = sum(1 for bio, kind in others if parent_bucket(bio, kind) == bucket)
    if used >= LIMITS[bucket]:
        word = {"bio": "kandung", "adopted": "angkat"}.get(bucket)
        msg = (f"{rel.person_b.name} sudah punya dua orang tua {word}." if bucket != "raised"
               else f"{rel.person_b.name} sudah punya empat orang tua asuh.")
        raise RuleError("too_many_parents", msg, child=rel.person_b.name, child_id=rel.person_b_id,
                        kind=bucket, kind_word=word or "asuh", limit=LIMITS[bucket])
```
- Archived parents do not count, so a wrongly entered parent can be archived and the right one added.
- **Restore guard.** `rules.check_restore(person)` raises `too_many_parents` when restoring `person` would push any of their children over a cap (count the non-archived parents in the bucket, including `person`). Call it from:
  - `apply_ops` RESTORE_PERSON, before `person.save()`;
  - `revert` of ARCHIVE_PERSON;
  - `PersonViewSet.perform_update` when `restoring` is true.
- Why 4 raisers: a child raised by a grandmother, then by an aunt and uncle, is common. Raised edges never decide where a child is drawn (D9, §3.2), so the number does not affect the layout.
- PRD #14 ("zero, one, or two parent edges") becomes "zero to two per kind". Update `PRD.md:116-117` in the docs commit (K20).

Op order inside bundles matters, and the current frontend already gets it right: `ChangeParentsForm` unlinks before it links (`ChangeParentsForm.tsx:41-43`). Keep this invariant in spec-editor's composer: **all `delete_relationship` ops come before any `create_relationship` op in one bundle**. Revert replays in reverse, so it stays valid.

Tests:
- Uji 1 `create_relationship parent_child(Khadijah → Hasan)` → `too_many_parents` (`kind=bio`).
- Uji 4 `parent_child(Andika → Putri, is_biological=false, nonbio_kind=adopted)` → `too_many_parents` (`kind=adopted`; Rahmat and Nur already adopted her).
- Uji 4 adding 4 raisers to Raka is accepted, and the 5th is refused.
- Archive Tono, then add a new bio father to Putri → accepted. Restoring Tono → `too_many_parents`.
- A bundle of `[unlink Tono→Putri, link NewFather→Putri]` → accepted; the reverse op order → refused.
- Merge: Uji 7, merge a test-made duplicate "Rizal (2)" (bio parents Suparman and Suparmi) into Rizal (bio parent Teguh). Moving the edges would give Rizal 3 bio parents → the merge op fails with `too_many_parents` and nothing moves. The merge form shows the error; its copy is in spec-editor, suggested "{a} dan {b} tercatat punya orang tua kandung yang berbeda. Periksa dulu orang tuanya sebelum digabungkan."
- A legacy 3-bio-parent row (inserted with `bulk_create` to bypass `clean`): updating that row's `start_date` → accepted (V3 not re-run). Changing it to `is_biological=false, nonbio_kind=adopted` → accepted, because the adopted bucket has room.

### 1.7 V4: field validity per relationship type

**Silent normalisations** (`_normalise`, always run; they never lose information):
- `start_date is None` → `start_date_precision = "exact"`. Same for the end date.
- `type == "parent_child" and is_biological` → `nonbio_kind = ""`.
- `type == "parent_child" and not is_biological and nonbio_kind == ""` → `nonbio_kind = "adopted"`. Legacy clients send only `is_biological=false`.

**Refusals** (`_check_fields_for_type`, code `field_not_for_type`):

| type | field | allowed values |
|---|---|---|
| `spouse` | `is_biological` | `True` only |
| `spouse` | `nonbio_kind` | `""` only |
| `parent_child` | `end_reason` | `""` only |
| `parent_child`, bio | `start_date`, `end_date` | `None` only (birth is on the Person) |
| `parent_child`, adopted | `start_date` | any ("diangkat sejak") |
| `parent_child`, adopted | `end_date` | `None` only |
| `parent_child`, raised | `start_date`, `end_date` | any ("diasuh {start}–{end}") |

**Payload intent** (`RelationshipEditSerializer.validate`, before the model runs):
- `nonbio_kind` ∈ {adopted, raised} and `is_biological` absent → set `is_biological = False`.
- `is_biological: true` together with a non-empty `nonbio_kind` → `field_not_for_type` (`field=nonbio_kind`).

**Immutable link.** `RelationshipSerializer.validate` (the plain `PATCH /relationships/{id}/`) refuses a change of `type`, `person_a` or `person_b` with `immutable_link`. The proposal path cannot change them already (`RELATIONSHIP_EDIT_FIELDS`). Merge changes `person_a` and `person_b` through the model and is allowed, because the check is in the serializer, not in `clean()`.

Tests:
- `update_relationship` on a parent edge with `end_reason="divorce"` → `field_not_for_type`. The probe accepted this and stored it.
- A spouse edge with `is_biological=false` → `field_not_for_type`.
- `{"nonbio_kind": "raised"}` on a bio edge → stored `is_biological=False, nonbio_kind="raised"`.
- `{"is_biological": true}` on a raised edge → stored `nonbio_kind=""`.
- `PATCH /relationships/{id}/ {"person_b": X}` → `immutable_link`.

### 1.8 V5: dates, precision-aware

Shared helper in `people/kinship/dates.py` (also used by §3):
```python
ABOUT_YEARS = 10     # "sekitar 1960" may mean 1950–1970; we only refuse what is impossible
def bounds(d, precision):
    """(lo, hi) as dates, None = unbounded."""
    if d is None: return (None, None)
    y = d.year
    if precision in (None, "", "exact"): return (d, d)
    if precision == "year":  return (date(y, 1, 1), date(y, 12, 31))
    if precision == "about": return (date(max(1, y - ABOUT_YEARS), 1, 1), date(min(9999, y + ABOUT_YEARS), 12, 31))
    if precision == "before": return (None, d)
    if precision == "after":  return (d, None)
def certainly_before(a, b):
    """True when every possible a is earlier than every possible b. a, b = (lo, hi)."""
    return a[1] is not None and b[0] is not None and a[1] < b[0]
```
Rules:
- **Relationship:** `certainly_before(bounds(end_date, end_p), bounds(start_date, start_p))` → `date_order` (`field=end_date`).
- **Person** (`rules.check_person_dates(attrs, instance)`, called from `PersonWriteSerializer.validate` in `proposals/services.py` and from `PersonSerializer.validate` in `people/serializers.py`): merge the incoming attrs over the instance, then:
  1. If `death_date` is in the attrs and not null, and `is_living` is not in the attrs → set `attrs["is_living"] = False`.
  2. If the result has `is_living=True` and a non-null `death_date` → `living_with_death_date`. The editor's "Tandai masih hidup" must send `{"is_living": true, "death_date": null}`, which fixes editor B10.
  3. `certainly_before(bounds(death), bounds(birth))` → `date_order` (`field=death_date`).
- **Not refused** (soft warnings, UI only, spec-editor): a child born before a parent or less than 12 years after; a marriage before age 12; `end_reason="death"` while both spouses are living.
- GEDCOM import does not run person rules (it saves `Person` directly). It reports them as warnings (§5).

Tests:
- `end_date=1980-01-01` with `start_date=1985-01-01` (both exact) → `date_order`.
- `start ~1985` (about) and `end 1980` exact → accepted: 1980 is inside 1975–1995.
- `death 1990` (year) and `birth 1990-06-01` → accepted. `death 1989-12-31` and `birth 1990` (year) → `date_order`.
- `update_person {"death_date": "2001-01-01"}` on a living person → stored `is_living=False`.
- `{"is_living": true}` on someone with a death date → `living_with_death_date`.

### 1.9 Co-parent pre-tick (model B9, editor B3) and the server guard

- **Frontend** (`components/relationship-form/AddRelativeForm.tsx:70`, or its spec-editor replacement `RelativeComposer`). Initial co-parents for "Tambah anak":
  - The anchor has exactly 1 spouse whose `/family/` `status == "ongoing"` → that spouse is pre-selected.
  - The anchor has exactly 1 spouse, status ended → nothing is pre-selected; the choice is shown.
  - 2 or more spouses → nothing is pre-selected, and the user must choose one (radio list in marriage order: "Anak dari {anak} dan …"), or "Belum diketahui". Submitting is disabled until one is chosen.
  - Never more than one co-parent for one new child.
- **Server guard:** V3. A child can never get a third biological parent, whatever the client sends. The server cannot know which wife is the mother, so it refuses only the impossible.
- Test: the probe flow "add a child to Abdullah with all 3 wives ticked" (4 parent ops in one bundle) → 400 `too_many_parents` on op index 2, and nothing is written (one transaction).

### 1.10 "Saran hubungan" (model B10)

- **Problem.** `app/trees/[treeId]/page.tsx:216-231` suggests every spouse of a parent as a co-parent, even when the child already has two parents. `page.tsx:298-305` writes a biological edge in one tap. This turns step-parents into false biological parents.
- **Fix.**
  - Remove `coParentSuggestions` from `page.tsx`. The panel shows `family.suggestions.co_parents` (§3.3), computed by the server under these conditions:
    1. The selected person C has exactly one biological parent P, and no adopted parents.
    2. S is a spouse of P, and S is not already a parent of C of any kind.
    3. Of all P's marriages, **only** the P–S marriage "could include the birth". That means the marriage's window `[start_lo, end_hi + 300 days]` (end = end_date, or the earlier spouse's death) is not certainly outside C's birth bounds. Unknown bounds mean "could".
    4. P and S do not have the same known gender.
  - If two or more marriages qualify (polygamy, or undated remarriages), there is no suggestion. The composer lets the user choose explicitly.
- **Answers** (copy owned by spec-editor; the op each one sends is fixed here):
  - "Ya, orang tua kandung" → `link("parent_child", S, C, {is_biological: true})`.
  - "Orang tua angkat" → `{is_biological: false, nonbio_kind: "adopted"}`.
  - "Ikut mengasuh" → `{is_biological: false, nonbio_kind: "raised"}`.
  - "Bukan, hanya {ayah/ibu} tiri" → no op: a step-parent is derived (§3.3). The dismissal is stored on the device in `localStorage["silsilah_coparent_no_{treeId}_{childId}_{suggestedId}"] = "1"`.
- **Tests** (`people/tests/test_family.py`):
  - Uji 7 Rizal (only Teguh; Teguh–Yuni from 2000; Rizal born 1998): Yuni's marriage could not include 1998 (start 2000-02-20 > 1998-04-04) → no suggestion.
  - The same with the marriage start removed → suggestion `{parent: Teguh, suggested: Yuni}`.
  - Uji 1 with Hasan's mother edge removed → no suggestion: Abdullah has 3 marriages that could include 1954.
  - Uji 2 Eko (2 parents) → none.

### 1.11 Legacy rows already in production

- `backend/people/management/commands/audit_relationships.py`, read-only: `python manage.py audit_relationships [--tree ID] [--json]`. Per tree it prints counts and ids for:
  1. duplicate edges (same orientation);
  2. reversed spouse duplicates;
  3. children over a cap, per bucket;
  4. direct-line spouses;
  5. `end_reason` on parent edges;
  6. `is_biological=False` on spouse edges;
  7. `nonbio_kind` that is non-empty on bio or spouse edges;
  8. relationship end certainly before start;
  9. living people with a death date;
  10. death certainly before birth.
  It writes nothing and exits 0.
- Deploy: run it against production (read-only) before the deploy that contains migration 0019. Put the output in the PR description: counts only, no names.
- Rows violating V2 to V5 stay in place. The `changed` gate (§1.4) lets the owner fix them through the normal editor (archive, change kind, unlink) without being blocked by the very rule they are fixing.
- Test: create one row of each kind with `bulk_create` and assert the command's JSON lists exactly those ids.

### 1.12 Smaller correctness fixes

- **Joining gender (model B4):** `trees/joining.py:146-147` becomes `try: gender = normalize_gender(raw.get("gender")) except ValidationError: gender = ""`. Test: `new_person={"gender": "other"}` → the person is created with `gender=""`, not a 400.
- **Spouse gender auto-fill outside the op (model B13):**
  - Delete `Relationship._match_spouse_gender` and its call in `save()`.
  - `proposals/services.normalize_ops` does it visibly instead. For each `create_relationship` op of type spouse where exactly one side has a known gender (`male`/`female`) and the other is `""`, take the other side's gender (for a `new:` ref, from that ref's `create_person` payload; for an id, `Person.gender`) and:
    - if the other side is a `new:` ref, set `payload["gender"]` on its `create_person` op;
    - if it is an existing person, insert `{"action": "update_person", "target_person": that person, "payload": {"gender": OPPOSITE}, "base": snapshot}` right after the relationship op.
  - The 50-op limit applies to the ops the client sent, before insertion.
  - The fill is now shown in the proposal card, authored, and reverted with the request.
  - Test: link existing Ade (gender "") as spouse of a new "Rina" (female) → the request has 2 ops and Ade becomes `male`. Revert → Ade is `""` again.
- **Archived people in derived queries (model B5):** the new engine (§3.1) excludes them. `Person.parents/children/spouses/siblings/grandparents` (`people/models.py:95-152`) add `.filter(is_archived=False)` and get a deprecation docstring ("use people.kinship"). The `/relatives/` and `/siblings/` views move to the engine (§3.5).
- **Anniversaries (model B12):** `OnThisDayView` (`people/views.py:626-639`) lists a marriage only when all of these hold:
  - `end_date` is null and `end_reason == ""`;
  - `start_date` is set with `start_date_precision == "exact"`;
  - both spouses are living;
  - the requester is an editor. Living couples' dates are now private for Viewers (§4), the same rule as birthdays.
  Test: a divorced couple, a widowed couple, a year-only marriage and a Viewer request each yield no anniversary.

---

## 2. Schema additions (one migration per logical change)

Current latest migration: `people/migrations/0015_two_genders.py`. Numbers below assume the commit order in §7. If another commit lands a `people` migration first, renumber, but keep one change per migration (CLAUDE.md, "Dev conventions").

| Migration | Change | Commit |
|---|---|---|
| `0016_relationship_date_precision` | `Relationship.start_date_precision`, `end_date_precision` | K3 |
| `0017_relationship_nonbio_kind` | `Relationship.nonbio_kind` | K4 |
| `0018_backfill_nonbio_kind` | data: non-bio rows get `"adopted"` | K4 |
| `0019_dedupe_relationships` | data: fold duplicate edges (§1.4) | K8 |
| `0020_relationship_unique_pair` | constraint `one_link_per_pair` (§1.4) | K8 |
| `0021_person_twin_group` | `Person.twin_group` | K14 |
| `0022_person_is_placeholder` | `Person.is_placeholder` | K17 |

### 2.1 S1: marriage date precision. Decision: yes

```python
start_date_precision = models.CharField(max_length=8, choices=Person.PRECISION_CHOICES, default=Person.PRECISION_EXACT)
end_date_precision = models.CharField(max_length=8, choices=Person.PRECISION_CHOICES, default=Person.PRECISION_EXACT)
```
- Migration 0016: two `AddField`s, no backfill. Existing dates stay `exact`, which is what they claim today.
- Why it can't be derived: "menikah sekitar 1960" and "cerai sebelum 1980" are normal for older generations. Today they are forced into a fake 1 January. The order of polygamous and sequential marriages (D4) needs approximate dates.
- Same meaning as on Person: a year-only date is stored as 1 January with `"year"`. Bounds are as in §1.8.
- Where it is used:
  - V5 (§1.8);
  - marriage order and `concurrent` (§3.3);
  - anniversaries (exact only, §1.12);
  - GEDCOM `MARR DATE ABT 1960` (§5);
  - privacy: nulled together with the dates (§4).
- Touch list: everything iterating `Relationship.DATA_FIELDS` picks it up (§1.3). Also edit:
  - `frontend/lib/types.ts`;
  - `components/proposals/ProposalCard.tsx:75-76, 374` (field list and the date formatter: reuse Person's precision formatter "± 1960", "< 1980", "> 1955", "1960");
  - `MarriageForm.tsx` (reuse PersonForm's date-with-precision control, spec-editor 4.15);
  - `PersonDetailPanel.tsx:187-194` `spouseYears` (use the precision-aware year);
  - i18n `cr.field.start_date_precision` "Ketepatan tanggal mulai" / `cr.field.end_date_precision` "Ketepatan tanggal berakhir".

### 2.2 S2: the kind of non-biological parent. Decision: yes

```python
NONBIO_KINDS = [("", "—"), ("adopted", "Anak angkat"), ("raised", "Anak asuh / diasuh")]
nonbio_kind = models.CharField(max_length=10, choices=NONBIO_KINDS, blank=True, default="")
```
- `is_biological` stays the stored source of truth for "kandung or not". `nonbio_kind` only refines `False`. Keeping both avoids touching every reader of `is_biological` (layout, GEDCOM, share, proposals).
- The invariant after migration 0018 and the normalisation in §1.7:
  - `nonbio_kind == ""` ⇔ (`type == spouse` or `is_biological`);
  - otherwise it is `"adopted"` or `"raised"`.
- Migration 0017: `AddField`. Migration 0018: `RunPython`, `Relationship.objects.filter(type="parent_child", is_biological=False, nonbio_kind="").update(nonbio_kind="adopted")`. Reverse: no-op.
- Meaning (labels are final Indonesian):

| bucket | Stored as | Chip on a parent / child | Kinship words | Where the child is drawn (D9) |
|---|---|---|---|---|
| `bio` | `is_biological=True` | "kandung", shown only when the child also has non-bio parents | ayah / ibu / anak | under these parents, unless the child has adoptive parents |
| `adopted` | `False`, `"adopted"` | "angkat" | ayah angkat / ibu angkat / anak angkat / saudara angkat | **under the adoptive parents**. Secondary marker "Anak kandung dari {bio names}" when bio parents are in the tree. Drop line `--line-adopted` |
| `raised` | `False`, `"raised"` | "asuh" | ayah asuh / ibu asuh / orang tua asuh / anak asuh / saudara asuh | under the bio (or adoptive) parents. "Diasuh oleh {names}" on the card detail. Drawn under the raisers only when the child has no other parents. Drop line `--line-raised` |

- **Step relations are derived, never stored. Confirmed.**
  - A step-parent is a spouse of my parent whose marriage overlaps my lifetime and who is not my parent of any kind (§3.3).
  - Storing it would drift the moment a marriage or a parent edge changes (CLAUDE.md "compute this on read").
  - No `step` value exists in `nonbio_kind`. If a step-parent also raised the child, the family records a `raised` edge, and the derivation then lists them as a parent (asuh), not a step-parent.
- Touch list:
  - backend: through `DATA_FIELDS`;
  - `frontend/lib/types.ts`;
  - `lib/tree-layout.ts` (`adoptedEdge` 509-513, pedigree 755-760, `familyKey` uses `primaryParents`, §3.2; owned by the tree spec);
  - `TreeView.tsx:920` class names `adopted`/`raised`;
  - `ProposalCard.tsx:76, 408` labels "angkat"/"asuh"/"kandung";
  - `RelationshipForm.tsx` and `ChangeParentsForm.tsx`: the segmented "Kandung · Angkat · Diasuh" from spec-editor;
  - GEDCOM `PEDI` (§5);
  - privacy (§4);
  - seed: Uji 4 "Rudi" becomes `raised` (§6.1).

### 2.3 S4: `Person.twin_group`. Decision: yes

```python
# Siblings with the same biological parents and the same twin_group were born
# together (kembar). An opaque small number shared by the group, not a position.
twin_group = models.PositiveSmallIntegerField(null=True, blank=True)
```
- Why: twins whose dates are unknown (common for older generations) cannot be derived (D5). spec-editor's "Kembar" toggle between neighbouring birth-order rows needs a place to store it.
- Opaque token, not "twin of the previous": birth-order renumbering must not change who the twins are. A boolean "twin with the row above" would drift.
- Value rule (client and server): when two or more siblings are marked twins, set them all to `min(birth_order)` of the group if any member is numbered, else `1 + max(twin_group of their siblings, default 0)`. Clearing the toggle sets `null` on every member, and on the last remaining one.
- Server validation (`rules.check_person_dates` neighbour, `PersonWriteSerializer.validate`): `1 ≤ twin_group ≤ 99`. No cross-row check: a group of one is harmless and is read as "not a twin".
- Derivation (§3.2): two people are twins iff they have the same **non-empty** biological parent set, and either (a) the same non-null `twin_group`, or (b) both birth dates exact and equal.
- Touch list (CLAUDE.md: PERSON_FIELDS, TRACKED_FIELDS, lib/changes.ts):
  - `proposals/services.py` `PERSON_FIELDS`;
  - `people/signals.py` `TRACKED_FIELDS`;
  - `people/serializers.py` `PersonSerializer.Meta.fields` and `PublicPersonSerializer.Meta.fields` (public: not private);
  - `frontend/lib/changes.ts` `PERSON_FIELDS`, plus the null coercion in `clean()` (add `twin_group` to the number list);
  - `frontend/lib/types.ts`;
  - `ProposalCard.tsx` `FIELD_ORDER` and i18n `cr.field.twin_group` "Kembar" / "Twin";
  - `MergeForm.tsx` `COMPARED` (kept from whichever side has it).
  - `merge.MOVABLE` is unchanged: not a foreign key.
  - GEDCOM: not exported (no standard tag).

### 2.4 S3: `Person.is_placeholder`. Decision: yes [PARTLY VOID → DECISIONS §11.25: dashed drawing]

```python
# A real person whose identity isn't known yet ("Ayah Rizal", "Istri ke-2").
# Lets two children share an unknown father, or a child hang from the right
# unknown wife. The name holds a label the family can edit.
is_placeholder = models.BooleanField(default=False)
```
- Why it can't be derived: "someone exists, but we don't know who" is information, and a name string is not a reliable signal. It is the only model-level way to:
  - say that two children of one mother share the same unknown father (otherwise they classify as `one_parent_known`, never `full`);
  - place a child under the correct unknown co-wife in polygamy (model §2.4 b, §2.8).
- `name` stays required. The composer fills a label the user can edit:
  - "Ayah {anak}" / "Ibu {anak}" (parent);
  - "Istri {nama}" / "Suami {nama}" (spouse);
  - "Bayi laki-laki" / "Bayi perempuan" / "Bayi" (an unnamed infant).
  The card shows "belum diketahui" beside the label, with the dashed `--placeholder-edge` style (spec-editor 4.4).
- Behaviour:

| Place | Rule |
|---|---|
| Kinship and `/family/` | A normal node. Siblings who share a placeholder father are `full`. |
| Plan limit (`entitlements.check_people`) | **Counts as a person.** Billing stays untouched (limits only in `billing/`). A free-text name could otherwise be used to bypass the 50-person limit. |
| Generations (`graph.generation_count`) | Counts. A placeholder grandfather is a generation. |
| Join picker "Yang mana Anda?" (`trees/joining.py:298` `people_matching`) | Excluded: `.filter(is_placeholder=False)`. |
| Claims ("Ini saya") | Refused: `placeholder_claim`, in `proposals/services._validate_claim` and in `apply_ops` CLAIM_PERSON. |
| Merge | `merge.check`: `keep.is_placeholder and not drop.is_placeholder` → `merge_keep_placeholder`. Identifying an unknown parent = merge the placeholder **into** the real person (kept). The kept person's `is_placeholder` is not copied. |
| "Sekarang sudah diketahui" | `update_person {name, is_placeholder: false, …}`. |
| Frontend `lib/duplicates.ts` `likelyDuplicates`, `lib/lineage.ts` `defaultRoot` (77-80), share search | Excluded (owned by spec-editor and spec-share; listed here so nothing is missed). |
| GEDCOM | Exported with its label and a custom `1 _PLACEHOLDER Y`. Import reads `_PLACEHOLDER` back. |
| Privacy | The flag is visible to every audience. The person's other fields follow the normal living or deceased rules. |

- Touch list:
  - `PERSON_FIELDS`, `TRACKED_FIELDS`, `PersonSerializer` and `PublicPersonSerializer` fields;
  - `lib/changes.ts` `PERSON_FIELDS`, `lib/types.ts`;
  - `ProposalCard.tsx` `FIELD_ORDER` plus i18n `cr.field.is_placeholder` "Belum diketahui" / "Not yet identified";
  - `MergeForm.tsx` (never offered as the kept person when the other one is known);
  - `trees/joining.py`, `proposals/merge.py` (check only), `proposals/services.py` (claim);
  - `people/gedcom.py`.
  - `merge.MOVABLE` is unchanged: not a foreign key.

### 2.5 Decided against

| Proposal | Decision | Reason |
|---|---|---|
| S5 `rank_a` / `rank_b` (manual "istri ke-N") | No | D4 orders marriages from the start date (now with precision), then children's birth dates and birth order, then ended-before-ongoing. The only case left is 2 or more undated, childless marriages, which is rare. The fix there is a "sekitar" date, which S1 now allows. Two per-side rank fields would confuse editors. Revisit if testers report wrong "istri ke-N" with dates entered. |
| S6 milk kinship (`type="milk"`) | No (deferred) | Every graph walk would need to exclude it. Record it as a `PersonFact` (`field="other"`) or in notes. Prerequisite if ever added: make `lib/lineage.ts:33-36` and `lib/share-family.ts:32-35` check `type === "spouse"` explicitly. |
| A "not married" flag for unmarried parents | No | No spouse edge means "not recorded as married". The UI phrases it neutrally: "Tidak tercatat menikah". |
| Stored step relations, generations, `concurrent`, infant death, inherited marga | No | Derivable (CLAUDE.md "compute on read"). |
| More `end_reason` values ("pisah", "hilang") | No | `""` with an `end_date` already means "ended, reason not given". |
| `Person.name` blank for placeholders | No | Many places sort and show by name. The label is editable. |

### 2.6 Touch matrix (new stored fields × places)

| Place | S1 precisions | S2 `nonbio_kind` | S4 `twin_group` | S3 `is_placeholder` |
|---|---|---|---|---|
| `people/models.py` + migration | ✓ | ✓ (+0018) | ✓ | ✓ |
| `Relationship.DATA_FIELDS` / `DATA_DEFAULTS` | ✓ | ✓ | – | – |
| `proposals/services.py` `PERSON_FIELDS` | – | – | ✓ | ✓ |
| `people/signals.py` `TRACKED_FIELDS` | – | – | ✓ | ✓ |
| `PersonSerializer` / `PublicPersonSerializer` fields | – | – | ✓ / ✓ | ✓ / ✓ |
| `RelationshipSerializer` (via `DATA_FIELDS`) | ✓ | ✓ | – | – |
| `people/privacy.py` redaction | ✓ (nulled with dates) | ✓ (nulled for living children) | – | – |
| `proposals/merge.py` `_snapshot` / unmerge (via `DATA_FIELDS`) | ✓ | ✓ | – | `check` only |
| `merge.MOVABLE` | – | – | – (no FK) | – (no FK) |
| `people/gedcom.py` | ✓ MARR/DIV DATE prefix | ✓ PEDI | – | ✓ `_PLACEHOLDER` |
| `trees/joining.py` | – | – | – | ✓ exclude |
| `frontend/lib/types.ts` | ✓ | ✓ | ✓ | ✓ |
| `frontend/lib/changes.ts` (`PERSON_FIELDS`, `link`/`relink`/`updateRelationship`, `clean()`) | ✓ | ✓ | ✓ (+number coercion) | ✓ |
| `frontend/lib/proposals.ts` ghosts | ✓ | ✓ | ✓ | ✓ |
| `ProposalCard.tsx` field list + i18n `cr.field.*` | ✓ | ✓ | ✓ | ✓ |
| `people/kinship/*` (§3) | ✓ | ✓ | ✓ | (normal node) |
| `audit_relationships` | ✓ (date order) | ✓ | – | – |

---

## 3. Derivations (computed on read, never stored)

### 3.1 One engine, one graph view

New package `backend/people/kinship/`:
```
__init__.py
dates.py      bounds(), certainly_before(), marriage helpers (§1.8, §3.2)
graph.py      TreeGraph: the tree as the requester may see it (audience-aware, §4)
family.py     family(g, person_id) -> dict            (§3.3)
relate.py     relate(g, me_id, other_id) -> dict      (§3.4)
cases.json    golden parity file for Python and TS    (§3.6)
```
- `people/graph.py` keeps `generation_depths` and `line_shape`; it is unrelated.
- `relationship_utils.relationship_structure` and `describe_relationship` become thin wrappers over `relate()`, and keep the legacy `{kind, up, down, gender}` keys (§3.4).

```python
class TreeGraph:
    """Loaded once per request: 2 queries, then pure Python. Ids only; no ORM objects leak out."""
    nodes: dict[int, Node]                  # non-archived people only (model B5)
    parents: dict[int, list[Edge]]          # child id -> edges (sorted by parent id)
    children: dict[int, list[Edge]]         # parent id -> edges (sorted by child id)
    marriages: dict[int, list[Marriage]]    # person id -> marriages (sorted by rel id)

    @classmethod
    def load(cls, tree, audience, self_person_id=None) -> "TreeGraph":
        people = Person.objects.filter(tree=tree, is_archived=False).values(...)   # 1 query
        rels = Relationship.objects.filter(tree=tree).order_by("id").values(...)     # 1 query
        rels = privacy.redact_edges(rels, people, audience, self_person_id)        # §4, the same function the API uses
        ...

Node     = (id, name, gender, is_living, birth: (lo, hi), death: (lo, hi), birth_order, twin_group, is_placeholder)
Edge     = (rel_id, parent, child, kind)    # kind: "bio" | "adopted" | "raised" | None (unstated after redaction)
Marriage = (rel_id, a, b, start: (lo, hi), end: (lo, hi), end_reason)   # end_reason None when redacted
```
- `kind=None` (redacted) is treated as `"bio"` by every walk and classification, but is **reported** as `null`.
- Birth and death bounds of redacted living people are `(None, None)`.
- Edges whose two ends are not both in `nodes` are dropped at load.
- Performance: Uji 9 (600 people) `family()` ≤ 20 ms and `relate()` ≤ 30 ms in CI. Print the timings in the tests; do not assert them.

### 3.2 Shared definitions (used by §3.3 and §3.4, mirrored in TS)

- **Parent sets.**
  - `B(x)` = parents through `bio` (or `None`) edges.
  - `A(x)` = through `adopted` edges.
  - `R(x)` = through `raised` edges.
  - `P(x) = B(x) ∪ A(x)`: the "family" parents used by every blood walk. Raised edges are never walked as blood.
  - Children sets `Cb`, `Ca`, `Cr`, `C = Cb ∪ Ca` likewise.
- **Primary parents (D9, the layout's family key).** `primary(x) = A(x) if A(x) else (B(x) if B(x) else R(x))`.
  - The tree layout's `familyKey` (`lib/tree-layout.ts:215-219`) must use `primary(x)`, not every parent. That rule is owned by the tree spec and stated here so both sides agree.
  - Secondary parent sets get a marker, not a family bar: "Anak kandung dari {B names}" when `A(x)` is non-empty and `B(x)` is non-empty; "Diasuh oleh {R names}" when `R(x)` is non-empty and not primary.
- **Role** of a parent: `"father"` if gender male, `"mother"` if female, else `"parent"`.
- **Twins.** `twins(a, b)` ⇔ `B(a) == B(b) != ∅`, and either (a) the same non-null `twin_group`, or (b) both birth dates exact and equal.
- **Order.** `order_of(x, ref) ∈ {"older", "younger", None}` says whether x is older than ref:
  1. If `twins(x, ref)` → `None` (the caller sets `twin: true`).
  2. If both have `birth_order`, they share a parent (`P(x) ∩ P(ref) ≠ ∅`), and the numbers differ → the smaller number is older.
  3. Else `certainly_before(birth(x), birth(ref))` → `"older"`; the reverse → `"younger"`.
  4. Else `None`.
- **Sibling class** `sib_class(me, y)`, in this order:

| # | Condition | class | Indonesian (with order) |
|---|---|---|---|
| 1 | `|B(me) ∩ B(y)| ≥ 2` | `full` | kakak / adik (kandung) |
| 2 | `|B(me) ∩ B(y)| == 1` and (`|B(me)| < 2` or `|B(y)| < 2`) | `one_parent_known` | kakak / adik (no qualifier: cannot tell full from half) |
| 3 | `|B(me) ∩ B(y)| == 1`, both have 2 bio parents, shared parent male | `half_paternal` | kakak / adik seayah |
| 4 | same, shared parent female | `half_maternal` | kakak / adik seibu |
| 5 | same, shared parent's gender empty | `half` | kakak / adik satu orang tua |
| 6 | no shared bio parent, `P(me) ∩ P(y) ≠ ∅` | `adoptive` | saudara angkat |
| 7 | they share a parent where at least one of the two edges is `raised` | `raised` | saudara asuh |
| 8 | y ∈ `C(s)` for a spouse s of a parent p ∈ `P(me)`, where s ∉ `P(me) ∪ R(me)`, the p–s marriage overlaps both lives, and none of 1–7 holds | `step` | saudara tiri |

  "tiri" is used **only** for row 8, never for half-siblings (model B7: `lib/i18n.tsx:1019, 1026` must change to "seayah"/"seibu").
- **Marriage facts** (D4), per marriage m of person x with spouse s:
  - **`status`**:
    - `"divorced"` if `end_reason == "divorce"`;
    - else `"death"` if `end_reason == "death"`, or x or s is not living;
    - else `"ended"` if `end_date` is set;
    - else `"ongoing"`.
    - When `end_reason` was redacted (public), use the same rules without it.
  - **`death_of`**: when the status is `"death"`, the spouse who certainly died first (by death bounds), or the only non-living one, else `null`. The UI says "cerai mati" only on the survivor's profile.
  - **Interval**:
    - `start = bounds(start_date)`.
    - `end_hi` = the minimum of the known highs of `end_date` and of each spouse's death, or `None` when the marriage is ongoing.
    - `end_lo` = today if ongoing, else the low of the earliest recorded end event, else `None`.
  - **`overlaps_life(m, person)`** ⇔ not (`end_hi < person.birth.lo`) and not (`person.death.hi < start.lo`). Unknown bounds never exclude.
  - **`could_include_birth(m, child)`** ⇔ not (`child.birth.hi < start.lo`) and not (`end_hi + 300 days < child.birth.lo`).
  - **`concurrent(m1, m2)`**:
    - `True` if both are `ongoing`, or if both starts are known and `max(start1.hi, start2.hi) < min(end_lo1, end_lo2)`;
    - `False` if `end1_hi < start2.lo` or `end2_hi < start1.lo`;
    - else `None`.
    - A marriage's `concurrent` = `True` if it is concurrent with any other marriage of x; `False` if certainly disjoint from all; else `None`.
  - **Order**: sort x's marriages by `(anchor, bo, rel_id)`, where:
    - `anchor` = `start.lo` (or `start.hi` for "before" precision) if a start date exists;
    - else the earliest `birth.lo` among the couple's children `C(x) ∩ C(s)`;
    - else `date.min` if the status is not `ongoing`, else `date.max`;
    - `bo` = the smallest `birth_order` among the couple's children, else 999.
    - `order_basis` = `"start_date"` | `"children"` | `"assumed"`.
    - `order` = 1-based rank. The UI shows "ke-{n}" only when x has 2 or more marriages, and adds "(perkiraan)" when `order_basis == "assumed"`.
- **Birth position (B8).**
  - Scope parent = among `primary(me)`, the one with the most children in `C`; ties go to the father, then the lower id.
  - `of = max(|C(scope)|, max birth_order among C(scope))`.
  - `n` = my `birth_order` if set and ≤ `of`. Else my rank by birth date, if every child in `C(scope)` has a birth date and every pair is ordered by `certainly_before` or is a twin pair. Else `null`.
  - `basis` = `"birth_order"` | `"birth_date"`.
  - The whole position is `null` when I have no parents.

### 3.3 `GET /api/trees/{tree_id}/people/{pid}/family/`

- View: `PersonViewSet.family`, `@action(detail=True, methods=["get"])`. URL `people/urls.py` `trees/<int:tree_id>/people/<int:pk>/family/` → `PersonViewSet.as_view({"get": "family"})`, name `person-family`.
- Audience and `self_person_id`: from §4.1. The graph is `TreeGraph.load(tree, audience, self_person_id)`.
- Returns **ids**, not person objects: the client already has every person from `/graph/` (§1.1).
- An archived `pid` → `404`.

```json
{
  "person": 41,
  "primary_parents": [12, 13],
  "parents": [
    {"id": 12, "rel": 301, "kind": "bio", "role": "father"}
  ],
  "step_parents": [
    {"id": 20, "via": [12], "marriage": 410, "status": "ongoing"}
  ],
  "spouses": [
    {"id": 13, "rel": 410, "order": 1, "order_basis": "start_date",
     "status": "death", "death_of": 13, "concurrent": true}
  ],
  "children": [
    {"other_parent": 13, "marriage": 410, "kind": "bio",
     "items": [{"id": 50, "rel": 520, "kind": "bio", "twin": false}]},
    {"other_parent": null, "marriage": null, "kind": "bio", "items": [...]},
    {"other_parent": null, "marriage": null, "kind": "raised", "items": [...]}
  ],
  "step_children": [{"id": 60, "via": [14], "marriage": 411}],
  "siblings": [
    {"id": 44, "class": "half_paternal", "shared": [12], "order": "older", "twin": false}
  ],
  "grandparents": [{"id": 1, "via": [12], "side": "father", "kind": "bio"}],
  "grandchildren": [{"id": 70, "via": [50]}],
  "piblings": [{"id": 30, "via": [12], "side": "father", "order": "older", "by_marriage": false, "through": null}],
  "niblings": [{"id": 80, "via": [44], "by_marriage": false}],
  "cousins": [{"id": 90, "via": [30], "side": "father", "double": false}],
  "in_laws": {
    "parents":     [{"id": 5, "via": [13]}],
    "children":    [{"id": 7, "via": [50]}],
    "siblings":    [{"id": 8, "via": [13], "path": "spouse_sibling", "order": "younger"}],
    "co_parents":  [{"id": 9, "via": [50]}],
    "co_siblings": [{"id": 10, "via": [13]}]
  },
  "position": {"n": 3, "of": 6, "scope": 12, "basis": "birth_date"},
  "twins": [],
  "suggestions": {"co_parents": [{"parent": 12, "suggested": 20, "marriage": 410}]},
  "also": {"30": ["in_laws.parents"]}
}
```

Rules per key (archived people never appear):

| Key | Members | Order | Extra fields |
|---|---|---|---|
| `parents` | every parent edge of me (bio, adopted, raised, or null after redaction) | primary parents first, then by kind (bio, adopted, raised), then father before mother, then id | `kind`, `role` |
| `step_parents` | each spouse s of p ∈ `P(me)` with s ∉ `P(me) ∪ R(me)` and `overlaps_life(p–s, me)` | by p's marriage order | `via` = [p], `marriage`, `status` |
| `spouses` | every marriage | marriage order (§3.2) | `order`, `order_basis`, `status`, `death_of`, `concurrent` |
| `children` | groups. A child c ∈ `C(me)` goes into the group of the other parent of the same kind (`P(c) \ {me}`, restricted to c's edge kind to me). Exactly one → that person; none → `null`; 2+ (bad data) → the lowest id. `Cr(me)` children form one last group with `kind: "raised"` | groups: marriages in marriage order, then co-parents I am not married to (by their earliest child), then the `null` group, then raised. Items: `(0 if birth_order else 1, birth_order or 0, birth.lo or date.max, id)` | group `marriage` = the rel id of me–other_parent, or `null`. Item `kind`, `twin` |
| `step_children` | c ∈ `C(s)` for each spouse s, c ∉ `C(me) ∪ Cr(me)`, and `overlaps_life(me–s, c)` | by marriage order, then the children key above | `via`, `marriage` |
| `siblings` | every y with a non-null `sib_class(me, y)` | classes in the table's order (1→8), then `order` (older first by birth), then id | `class`, `shared` (parents in common, any kind), `order`, `twin` |
| `grandparents` | `P(p)` for p ∈ `P(me)` | father's side first (by role of `via`), then mother's, then unknown; within a side father before mother | `via` (all parents through whom), `side` (role of the via parent; `"both"` when reached through both, as in cousin marriage), `kind` = the edge kind grandparent→parent |
| `grandchildren` | `C(c)` for c ∈ `C(me)` | by child, then the children key | `via` |
| `piblings` | (a) siblings of p ∈ `P(me)` with class 1–7 → `by_marriage: false`; (b) spouses of (a) who are not my parents, and whose marriage to the pibling has status `ongoing` or `death` (an aunt's ex-husband is not listed) → `by_marriage: true`, `through` = the blood pibling. A person who is both blood and by-marriage is listed once, as blood | father's side first; within a side by `order` vs p, older first | `side` (p's role), `order` = `order_of(pibling or through, p)` |
| `niblings` | (a) `C(y)` for my siblings y of class 1–7 → `by_marriage: false`; (b) `C(z)` for z, a sibling (class 1–7) of a spouse of mine → `by_marriage: true` | by via, then the children key | `via` |
| `cousins` | `C(q)` for blood piblings q | by side, then q's order, then the children key | `side`; `double: true` when reachable through both sides |
| `in_laws.parents` (mertua) | `P(s)` for spouses s | by s's marriage order | `via` |
| `in_laws.children` (menantu) | spouses of c ∈ `C(me)` | by child | `via` |
| `in_laws.siblings` (ipar) | (a) siblings (class 1–7) of my spouses → `path: "spouse_sibling"`, `order` = `order_of(them, s)`; (b) spouses of my siblings (class 1–7) → `path: "sibling_spouse"`, `order` = `order_of(sibling, me)` | (a) then (b) | `via`, `path`, `order` |
| `in_laws.co_parents` (besan) | `P(z)` for z a spouse of c ∈ `C(me)`, excluding me and my spouses | by child | `via` = [c] |
| `in_laws.co_siblings` (biras) | spouses of the siblings (class 1–7) of my spouses, excluding me | by spouse | `via` = [s] |
| `position` | §3.2 | – | – |
| `twins` | ids y with `twins(me, y)` | by birth order | – |
| `suggestions.co_parents` | §1.10 | – | – |

- **Each person appears once.** Precedence:
  `spouses` > `parents` > `children` > `siblings` > `step_parents` > `step_children` > `grandparents` > `grandchildren` > `piblings` > `niblings` > `cousins` > `in_laws.parents` > `in_laws.children` > `in_laws.siblings` > `in_laws.co_parents` > `in_laws.co_siblings`.
  A person who qualifies for later categories is listed only in the first. The others are named in `also` (string id → list of category keys), so the panel can add "juga mertua".
- Privacy: the redacted graph (§4) is used. A Viewer asking about Putri sees `parents` = Rahmat and Nur with `kind: null`, and nothing about Tono and Sari.
- Query budget: 4 queries (tree, person 404 check, people, relationships). Test with `assertNumQueries`.
- Frontend consumers: the panel and the AddRelative or composer forms replace `api.getRelatives` (`lib/api.ts:327`) with `api.getFamily(treeId, personId)`, refetched when `/graph/`'s ETag changes (fixes editor B2 stale panel). The share page keeps computing client-side with the TS mirror (`lib/share-family.ts`), which must produce the same JSON for the same graph (§3.6).

### 3.4 Kinship v2: `GET …/people/{pid}/relationship-to/{other}/`

The response keeps every legacy key, so `kinLabel` keeps working during the switch, and adds `kin`.
- Legacy `kind`, `up`, `down`, `gender`: as today for blood; `kind: "spouse"` for direct spouses; otherwise `kind: "unrelated"`.
- Legacy `label`, `sentence`: English, as today.

```json
{
  "person": 41, "other": 90, "other_name": "Eka",
  "kind": "cousin", "up": 2, "down": 2, "gender": "F",
  "label": "1st cousin", "sentence": "Eka is Dimas's 1st cousin.",
  "kin": {
    "v": 2,
    "type": "blood",
    "path": [41, 12, 1, 30, 90],
    "hops": ["U", "U", "D", "D"],
    "signature": "U2 D2",
    "up": 2, "down": 2,
    "gender": "F",
    "side": "father",
    "order": "younger",
    "line_order": "younger",
    "twin": false,
    "half": null,
    "one_parent_known": false,
    "adoptive": false,
    "step": null,
    "asuh": null,
    "spouse_status": null,
    "overlap_known": false,
    "before_birth": false,
    "double": false,
    "also": null
  }
}
```
Field meanings:
- `type`: `self` | `spouse` | `blood` | `asuh` | `affinal` | `none`.
- `hops`: `"U"` up to a parent, `"D"` down to a child, `"S"` a marriage, `"RU"` / `"RD"` a raised edge up or down. `path` has `len(hops) + 1` ids, from me to other.
- `signature`: runs joined by spaces, e.g. `"U1 S"`, `"S U1 D1"`, `"U2 D1 S"`, `"RU1"`.
- `up` / `down`: for blood, generations to the common ancestor. For affinal, the same numbers for the blood segment (the longest run of U and D hops). Else 0.
- `side`: the role of `path[1]` when `hops[0] == "U"`, else `null`.
- `order`: `order_of(other, me)`.
- `line_order`: `order_of(j_other, j_me)`, where `j_me` and `j_other` are the two people just below the common ancestor on each side (for siblings that is me and other; for an uncle it is my parent and the uncle; for cousins it is our parents). For affinal paths, the same on the blood segment.
- `half`: for (1,1), from `sib_class`: `"paternal"`, `"maternal"`, `"unknown"` or `null`.
- `adoptive`: `hops[0] == "U"` over an adopted edge, or the last hop is `"D"` over an adopted edge. Spec-share rule: "ayah angkat", "anak angkat", never "cucu angkat".
- `step`, `asuh`: see the algorithm below.
- `spouse_status`: the status of the marriage on an `"S"` hop when `signature` is `"S"`, `"S S"`, `"U1 S"` or `"S D1"`.
- `overlap_known`: for `"S S"`, `concurrent(m1, m2) is True` with both start dates known and both statuses `ongoing` (spec-share "madu").
- `before_birth`: for `"U1 S"` when the marriage does not overlap my life.
- `double`: up ≥ 2, down ≥ 2, and two different first-hop parents give the same `(up, down)`.
- `also`: a second relation, the same keys, with `also: null` inside.

**Algorithm** (identical in `people/kinship/relate.py` and the TS `lib/kin-path.ts` of spec-share):
1. `me == other` → `type: "self"`.
2. **Spouse.** If there is a marriage me–other → `type: "spouse"`, `signature: "S"`, `spouse_status` set. Then `also` = the best blood relation (step 3), if any. Spouse comes first so that a husband of his cousin reads "istri" with "juga sepupu". This amends spec-share §1.8.2 step 2, which put blood first; flagged in §8.
3. **Blood**, over `P` edges only (bio, adopted, null):
   - `depth_me` = BFS upward from me, and `depth_other` from other. Common = their intersection.
   - Candidate groups: `"self"` (the common ancestor is me), and one group per first-hop parent q ∈ `P(me)`: the ancestors reachable through q, at depth via q.
   - In each group, the best common ancestor c minimises `(up + down, max(up, down), up, c)`.
   - Primary = the best over all groups.
   - Path: from me up to c, at each step take the parent that is on a shortest route to c, preferring bio over adopted, then father, then the lower id. From c down to other, the mirror of the same rule applied from other upward.
   - `also` candidates, first match wins:
     - (a) the best result of another group whose `(up, down)` differs from the primary;
     - (b) the asuh relation (step 4), if any;
     - (c) the affinal relation (step 5), if its hop count ≤ `up + down` of the primary and its signature differs.
   - `double`: as defined above.
4. **Asuh.** Hops `RU` / `RD` only:
   - other ∈ `R(me)` → `asuh: "parent"`, hops `["RU"]`;
   - other ∈ `Cr(me)` → `asuh: "child"`, hops `["RD"]`;
   - some q has (q ∈ `R(me)` and q ∈ `P(other) ∪ R(other)`) or (q ∈ `P(me)` and q ∈ `R(other)`) → `asuh: "sibling"`, path [me, q, other] with the matching hop kinds; q = the lowest id.
   - Primary only when there is no blood relation. `also` = the affinal relation, if any.
5. **Affinal**, a breadth-first search:
   - Moves from x: `U` to each p ∈ `P(x)` (ascending id), then `D` to each c ∈ `C(x)` (ascending id), then `S` to each spouse (ascending id). Raised edges are never walked.
   - Limits: at most 6 hops and at most 2 `S` hops. No person twice on a path.
   - Each partial path has a rank: `(number of S hops, first-hop rank U < D < S, number of S hops through a marriage whose status is not "ongoing", path ids compared lexicographically)`.
   - Level by level, a state `(person, s_hops)` keeps only its best-ranked partial path of that level. A state already settled at an earlier level is not re-entered.
   - **Pruning**, so that no affinal path is a disguised blood path:
     - (P1) `S` from x to y right after `U` (from w up to x) is refused if y ∈ `P(w)` (my other parent is not my step-parent);
     - (P2) `D` from y to z right after `S` (from x to y) is refused if z ∈ `C(x)` (a shared child is blood).
   - A path made only of `U` then `D` hops (or only one kind) is blood and is ignored here.
   - The first BFS level at which `other` is reached gives the candidates. Choose the best by the same rank, so that "Joko → Pak Harjo" goes through his current wife Tuti, not his late wife Sri.
   - `step`:
     - `"parent"` for signature `"U1 S"` when `overlaps_life` (else `before_birth: true`);
     - `"child"` for `"S D1"` when `overlaps_life(marriage, other)`;
     - `"sibling"` for `"U1 S D1"` when the marriage overlaps both lives.
6. Nothing found → `type: "none"`.

**Labels** (resolved in the frontend by one TS function from `kin`). Spec-share §1.8.3 is the source table. This spec adds rows for the new facts:

| `kin` facts | id (M / F / –) | en |
|---|---|---|
| blood (1,0), `adoptive` | ayah angkat / ibu angkat / orang tua angkat | adoptive father / mother / parent |
| blood (0,1), `adoptive` | anak angkat (all) | adopted son / daughter / child |
| `asuh: "parent"` | ayah asuh / ibu asuh / orang tua asuh | foster father / mother / parent |
| `asuh: "child"` | anak asuh (all) | foster child |
| `asuh: "sibling"` | saudara asuh (all) | foster sibling |
| affinal `"D1 U1"` (co-parent, not married) | ayah dari anak Anda / ibu dari anak Anda / orang tua dari anak Anda; detail "{Ayah/Ibu} dari {child name}." | your child's father / mother / other parent |
| affinal `"U1 S"`, `before_birth` | spouse word + parent word: "istri ayah Anda" / "suami ibu Anda"; prefix "mantan " when `spouse_status == "divorced"`, "almarhum/almarhumah " when the spouse died | your father's (former / late) wife |
| affinal `"S D1"`, not `step` | "anak {suami/istri} Anda" | your husband's / wife's child |
| affinal `"S S"`, `overlap_known` false | detail only: "Sama-sama pernah menikah dengan {name}." (spec-share) | – |
| `double` | the blood label + detail "Sepupu dari dua pihak (ayah dan ibu)." | "double first cousin" |
| `also` | the existing "Juga: {label}" line (spec-share §1.8.4) | "Also: {label}" |

**Regional styles** (`Tree.kinship_style`: umum, jawa, sunda, batak, minang, bugis; `trees/models.py:85-94`):
- Exists in `frontend/lib/kinship.ts:113-159`: slots `parent`, `grandparent`, `greatGrandparent`, `pibling` (up 2 only), `grandchild`, `greatGrandchild`. The pibling strings join both options ("Pakde (lebih tua dari orang tua) / Paklik (lebih muda)") because `side` and `order` were not available.
- The backend now supplies exactly what those strings need:
  - Pakde vs Paklik, Bude vs Bulik, Uwa vs Mamang/Bibi, Amangtua vs Amanguda, Inangtua vs Inanguda, Pak Tuo vs Pak Etek, Mak Tuo vs Etek → `line_order`;
  - Tulang and Inangtua (mother's side) vs Amangtua and Namboru (father's side), Mamak (mother's side) vs Pak Tuo (father's side) → `side`;
  - kakak/adik, Mas/Mbak, Akang/Teteh, Abang, Uda/Uni → `order`.
  The split table is spec-share §1.8.5.
- To add (frontend `kinship.ts`). Each cell is marked `// verify` and goes to the native-speaker review task in the plan; **do not ship an unverified cell**. Unverified cells render nothing.
  - Deep ancestor and descendant ladders (D8). Today "leluhur/keturunan generasi ke-{n}" stays the fallback.
    - jawa up/down 4 "canggah", 5 "wareng", 6 "udheg-udheg", 7 "gantung siwur";
    - sunda 4 "bao", 5 "janggawareng", 6 "udeg-udeg", 7 "kakait siwur";
    - umum descendant 4 "piut", 5 "anggas", 6 "gantung siwur".
  - In-law call terms (slots `parentInLaw`, `childInLaw`, `siblingInLaw`):
    - jawa "maratuwa", "mantu", "ipe";
    - sunda "mitoha", "minantu", "adi beuteung / lanceuk beuteung";
    - batak "simatua", "hela (L) / parumaen (P)", "lae / eda / ito";
    - minang "mintuo", "minantu", "ipa / bisan".
  - Cousin degrees: "sepupu dua kali" (second cousin, spec-share); jawa "misanan" (second), "mindhoan" (third).
- The backend never returns regional strings. `kin` is structure only.

### 3.5 Legacy endpoints, kept

- `/siblings/` (`people/views.py:123-133`) returns `{"full": [...], "half": [...], "classified": [...]}`, computed by the engine:
  - `full` = class `full`;
  - `half` = classes `half_paternal`, `half_maternal`, `half`;
  - `classified` = the `/family/` `siblings` list;
  - `one_parent_known`, `adoptive`, `raised` and `step` are **only** in `classified`.
  This fixes model B6 (single recorded parent misread as "tiri").
- `/relatives/` (`views.py:135-154`) keeps its keys:
  - `parents`, `children`, `spouses` (in marriage order now, fixing B21), `siblings_full`, `siblings_half`, `grandparents`, as PersonSerializer lists;
  - archived people are excluded (B5);
  - mark it deprecated in the docstring ("use /family/ + /graph/").
- CLAUDE.md "API shape": add `GET /api/trees/{id}/graph/`, `GET /api/trees/{id}/people/{id}/family/`, and the `kin` object on `relationship-to` (docs commit K20).

### 3.6 Python and TS parity: `people/kinship/cases.json`

- `backend/people/structures.py` (pure data, no Django imports) holds the fixture families of §6.1.
- `backend/people/management/commands/export_kin_cases.py`:
  - builds each fixture in memory (no database);
  - runs `family()` for every person and `relate()` for every listed pair, for audiences `full` and `public`;
  - writes `people/kinship/cases.json` as `{"version": 1, "structures": [{"name", "graph": {"people": [...], "relationships": [...]}, "family": {pid: {...}}, "kin": [{"me", "other", "audience", "kin": {...}}]}]}`, sorted, `indent=1`;
  - `--check` regenerates in memory and exits 1 if the file differs.
- CI (`.github/workflows/ci.yml`): the backend job adds `python manage.py export_kin_cases --check` after `manage.py test`. The frontend job adds `node scripts/kin-check.mjs` (spec-share, item 6) after `npx tsc --noEmit`. It reads `../backend/people/kinship/cases.json` and deep-compares the TS output for every case.
- The hand-checked expectations in §6.3 are asserted in Python tests. The golden file only guarantees that the TS mirror matches Python.

---

## 4. Privacy of relationship fields (model B15)

**Today.**
- `RelationshipSerializer` has no role redaction. A Viewer, or an anonymous visitor on a tree with `is_public_link_enabled`, reads every marriage date, divorce and adoption through `/relationships/` (probe `t5.py`).
- `PublicShareView` (`people/views.py:664-670`) and `SupportTreeView` (`backoffice/views.py:315-319`) null only the dates.
- A Viewer graph would show a living adopted child with four "parents".

### 4.1 Audiences

```python
# people/privacy.py
FULL, VIEWER, PUBLIC = "full", "viewer", "public"

def audience_for(tree, user):
    role = tree.role_for(user)
    if role in (TreeMembership.ROLE_OWNER, TreeMembership.ROLE_EDITOR):
        return FULL           # same rule as PersonSerializer (EDITOR_ROLES), whatever the plan
    if role == TreeMembership.ROLE_VIEWER:
        return VIEWER
    return PUBLIC              # anonymous with is_public_link_enabled

def self_person_id(tree, user):
    if not getattr(user, "is_authenticated", False):
        return None
    return Person.objects.filter(tree=tree, claimed_by=user, is_archived=False).values_list("id", flat=True).first()
```
- `PublicShareView`: `PUBLIC`.
- `SupportTreeView`: `VIEWER` during a support session, `FULL` for the superadmin full view (as today).

### 4.2 Rules: `redact_edges(edges, people, audience, self_id=None)` [PARTLY VOID → DECISIONS §11.13: Viewer column of R2 and R3, the "Viewers keep the edge" bullet]

`edges`: a list of dicts with the RelationshipOut keys. `people`: `{id: {"is_living": bool}}` for non-archived people. It returns a new list. With `FULL` it returns the edges unchanged. Let L be the living people.

| # | Applies to | Viewer | Public |
|---|---|---|---|
| R1 | spouse edge with a ∈ L or b ∈ L | `start_date`, `start_date_precision`, `end_date`, `end_date_precision` → `null` | same |
| R2 | spouse edge with a ∈ L **and** b ∈ L whose marriage ended (`end_date` set or `end_reason` non-empty) | kept, `end_reason` kept | **omitted** (see the reason below) |
| R3 | other spouse edges touching L | `end_reason` kept | `end_reason` → `null` |
| R4 | parent edges of a **living child** c | keep only edges from `primary(c)` (§3.2, computed on the unredacted edges); drop the others. On kept edges `is_biological`, `nonbio_kind`, both dates and both precisions → `null` | same |
| R5 | parent edges of a non-living child | unchanged | unchanged |
| R6 | the requester's own person s (`self_id`, Viewer only) | parent edges where the child is s, and spouse edges touching s, are returned unredacted | – (anonymous has no self) |

- Every redacted edge carries `"_redacted": true`. The frontend treats `is_biological: null` as a plain biological line (`--line-descent`), with no "angkat"/"asuh" words, and `end_reason: null` as "not stated" (the `--line-couple` style, no "cerai" words).
- **Why R4 hides the other parent set instead of nulling the kind:**
  - Adoption of a living child is the most sensitive fact a family holds; the child may not know.
  - Nulling only `is_biological` would draw the child with four "biological" parents, which both reveals the adoption and breaks the layout (one 4-parent family, model §2.10).
  - Showing the family the child grew up in, as plain parents, is the family's public face.
- **Why R2 omits a living couple's ended marriage on public links instead of only nulling `end_reason`:**
  - If the link were kept, a remarried living person would be drawn with two open couple lines, which reads as polygamy: a false and more damaging claim than the omitted fact.
  - Without the spouse edge, their children still hang from both parents (drawn like unmarried parents: stem from the gap, no couple line).
  - Viewers are invited family and keep the edge with its status, so the editor's ended-marriage style (`--line-couple-ended`, L3) shows to them.
- The order of operations on share links: redact over the **whole tree's** edges first, then keep only edges inside `share.allowed_person_ids()`. `primary(c)` must not change because a branch link cut off one couple.

### 4.3 RelationshipOut and where redaction runs [PARTLY VOID → DECISIONS §11.13: amended, the payload adds marriage_rank, sibling_rank, coparents]

```json
{"id": 301, "tree": 12, "type": "parent_child", "person_a": 12, "person_b": 41,
 "start_date": null, "start_date_precision": null, "end_date": null, "end_date_precision": null,
 "end_reason": "", "is_biological": null, "nonbio_kind": null, "_redacted": true}
```
`_redacted` is absent when nothing was changed.

| Endpoint | Change |
|---|---|
| `RelationshipViewSet.list` / `retrieve` (`people/views.py:203-219`) | Override `list` to serialise, then `redact_edges(…, audience_for(tree, user), self_person_id(…))`. `retrieve` of an edge that the audience must not see (R2 or R4 dropped) → `404`. Use `listAll` pagination as today. |
| `TreeGraphView` (§1.1) | Redacts. |
| `PublicShareView` | Replace the inline date-nulling loop (`views.py:666-671`) with `redact_edges(…, PUBLIC)`, then the branch filter. |
| `SupportTreeView` | Replace its loop (`backoffice/views.py:316-319`) with `redact_edges(…, FULL if full else VIEWER)`. |
| `/family/`, `/relationship-to/`, `/siblings/`, `/relatives/` | Through `TreeGraph.load(tree, audience, self_id)` (§3.1). |
| `OnThisDayView` anniversaries | Editors only (§1.12). |
| GEDCOM export | Editors only already (`views.py:526-531`), so `FULL`. |

**Copy that depends on this** (spec-share owns it; consistent with R1 to R4): "Dirahasiakan untuk kerabat yang masih hidup: tanggal dan tempat lahir, foto, catatan, domisili, tanggal pernikahan, status cerai, dan status anak angkat."

### 4.4 Tests (`people/tests/test_privacy.py`; spec-share names `test_share_privacy.py` for the public half: use that file name for the R2/R3 public cases) [PARTLY VOID → DECISIONS §11.13: Viewer expectations for R2/R3]

| Fixture | Audience | Assert |
|---|---|---|
| Uji 4 | owner | Putri has 4 parent edges: Rahmat and Nur `adopted`, Tono and Sari `bio`. Rudi has 2 `raised`. |
| Uji 4 | viewer | Putri has exactly 2 parent edges (Rahmat, Nur) with `is_biological: null`, `nonbio_kind: null`, `_redacted: true`. `GET /relationships/{Tono→Putri}/` → 404. Rudi has 2 edges with kind `null`. Rahmat–Nur marriage: dates `null`, `end_reason ""`. |
| Uji 4 | viewer who claimed Putri | Putri has 4 edges with kinds (R6). Her marriage to Andika has its dates. |
| Uji 4 | public share | the same as the plain viewer (R4); no R6. |
| Uji 2 | viewer | Budi–Ani present: `end_reason "divorce"`, dates `null`. Dodi–Ina (Ina deceased, Dodi living): dates `null`, `end_reason "death"`. |
| Uji 2 | public | Budi–Ani **absent**. Eko's parent edges to Budi and Ani present. Dodi–Ina: `end_reason null`. Budi–Citra: dates `null`, `end_reason null`. |
| Uji 1 | public | Umar–Fatimah (both deceased): `start_date "1946-01-20"`, `end_reason "death"`. Hasan–Nur Aini (living): dates `null`. |
| Uji 5 | public | Cahaya (deceased) parent edges: `is_biological true` (R5). |
| Uji 4 | viewer `/family/` of Tono | `children: []`. `relationship-to` Tono→Putri: `kin.type "none"`. |
| any | anonymous, `is_public_link_enabled` false | `/relationships/` → 403 (unchanged). |

---

## 5. GEDCOM import and export (model B14, spec-editor BE-9)

File: `backend/people/gedcom.py`. View: `GedcomView` (`people/views.py:510-563`).

### 5.1 Export (`export_gedcom(tree)`)

1. **Families.**
   - For each child c, group c's parent edges by bucket (`bio`, `adopted`, `raised`). Each non-empty bucket set is one FAM key `frozenset(parents)`.
   - Each spouse pair `{a, b}` is a FAM key too. A child's bio set equal to a married pair shares that FAM.
   - Legacy data with more than 2 parents in one bucket: the first two (male first, then id) form the FAM; each extra parent gets its own one-parent FAM with the same child and PEDI. **No parent is dropped** (today parents 3 and 4 vanish, `gedcom.py:114-133`).
2. **Child links.** Under the child's INDI: `1 FAMC @F{n}@` then `2 PEDI birth` (bio), `2 PEDI adopted` (adopted) or `2 PEDI foster` (raised).
3. **Marriage events in the FAM**, for FAMs that have a spouse edge:
   - `1 MARR`, then `2 DATE {_ged_date(start_date, start_date_precision)}`; or `1 MARR Y` when there is no date.
   - `end_reason == "divorce"`: `1 DIV`, then `2 DATE …` when `end_date` is set, else `1 DIV Y`.
   - `end_reason == "death"`: `1 _END death`, plus `2 DATE …` if `end_date`.
   - `end_reason == ""` with `end_date`: `1 _END Y`, then `2 DATE …`.
4. **Parents who were not married** (a FAM with HUSB/WIFE but no spouse edge): no MARR, plus `1 _UNMARRIED Y`.
5. **Persons.**
   - `1 DEAT Y` when `is_living` is false and there is no `death_date` (today an undated death is lost, so the person returns as living).
   - `1 _PLACEHOLDER Y` for placeholders.
   - Existing NAME/NPFX/NICK/NSFX/SEX/BIRT/DEAT output unchanged.
6. `_ged_date` already writes `ABT`/`BEF`/`AFT` and year-only (`gedcom.py:33-39`). Reuse it for marriage dates.

### 5.2 Import (`import_gedcom(tree, text, user=None, dry_run=False)`)

1. **Parse INDI:**
   - the first `NAME` → `name` (slashes removed);
   - further `NAME` → `other_names` (max 12, each ≤ 120 chars);
   - `NAME`'s level-2 `NPFX` / `NICK` / `NSFX` → `title_prefix` / `nickname` / `title_suffix`;
   - `SEX` M → male, F → female, else `""`;
   - `BIRT` / `DEAT` with level-2 `DATE` → date and precision (5.3);
   - a `DEAT` line (with value `Y` or with any sub-record) → `is_living=False`; otherwise `is_living = True`;
   - `FAMC @x@` with level-2 `PEDI` → `famc[xref] = pedi`;
   - `_PLACEHOLDER Y` → `is_placeholder=True`.
2. **Parse FAM:** `HUSB`, `WIFE`, `CHIL*`, `MARR` (+`DATE`), `DIV` (+`DATE`), `_END` (value, +`DATE`), `_UNMARRIED`.
3. **Read `HEAD` → `SOUR`.** `silsilah_file = (value.strip().upper() == "SILSILAH")`.
4. **Spouse edge** when HUSB and WIFE are both present, `_UNMARRIED` is absent, and (MARR or DIV or `_END` is present, **or** `not silsilah_file`). Other apps often omit MARR for married couples with unknown dates; Silsilah's own files always write it.
   - `start_date` and precision from MARR DATE.
   - DIV → `end_reason="divorce"`, `end_date` from DIV DATE.
   - `_END death` → `end_reason="death"`.
   - `_END Y` → `end_reason=""` with `end_date`.
5. **Parent edges:** for each CHIL c of FAM f and each of HUSB/WIFE: PEDI of c for f is `adopted` → `is_biological=False, nonbio_kind="adopted"`; `foster` → `raised`; `birth`, missing, `sealing` or unknown → bio.
6. **Every relationship create** runs in its own savepoint (`with transaction.atomic():`). A `RuleError` or `ValidationError` increments `skipped` and appends `{"code", "params", "people": [name_a, name_b]}` to `warnings` (max 200 entries; add `"warnings_truncated": true` beyond that).
7. **Person warnings** (the person is still imported): `date_order` when the death is certainly before the birth.
8. **Result:** `{"people_imported", "relationships_imported", "skipped", "warnings": [...], "dry_run": bool}`.
9. **Dry run:** `POST /api/trees/{id}/gedcom/?dry_run=1` runs the same code inside `transaction.atomic()` and rolls back (raise and catch a private exception), returning the result with status `200`.
   - The plan checks run in both modes: `check_people` before parsing (402), `check_generations` after the writes (402).
   - Limit: a body over 10 MB → `400 {"code": "file_too_large", "detail": "Berkas GEDCOM terlalu besar (paling besar 10 MB)."}`.

### 5.3 Date parsing (`_parse_date(value) -> (date | None, precision)`)

| Input | Result |
|---|---|
| `12 MAR 1931` | (1931-03-12, exact) |
| `MAR 1931` | (1931-03-01, year) (no month precision exists; keeps the year) |
| `1931` | (1931-01-01, year) |
| `ABT 1920`, `EST 1920`, `CAL 1920` | (1920-01-01, about) |
| `ABT 12 MAR 1920` | (1920-03-12, about) |
| `BEF 1945` | (1945-01-01, before) |
| `AFT 1950` | (1950-01-01, after) |
| `BET 1900 AND 1910` | (1905-01-01, about) (middle year, rounded down) |
| `FROM 1950 TO 1960` | (1950-01-01, year) (the first date, with its own precision) |
| `INT 1931 (kira-kira)` | (1931-01-01, year) |
| `@#DJULIAN@ 1700` | (1700-01-01, year) (calendar escape ignored) |
| `30 FEB 1931` | (1931-01-01, year) (invalid day → keep the year) |
| `tidak tahu`, empty | (None, exact) |

### 5.4 Tests (`people/tests/test_gedcom.py`)

1. **Uji 4 round trip** (export, then import into a new tree):
   - Putri has 4 parent edges (2 `adopted`, 2 bio), and Rudi 2 `raised`.
   - No spouse edge Tono–Sari.
   - Rahmat–Nur spouse with `start_date 1990-09-09`.
2. **Uji 2 round trip:** Budi–Ani `divorce` with `end_date 1995-03-20`; Dodi–Ina `death` with `end_date 1990-02-02`.
3. **Uji 1 round trip:** Abdullah's birth is `about 1920`, and Umar's `year 1922`. The 3 concurrent marriages keep their start dates.
4. **Foreign file** (inline text, `HEAD SOUR OtherApp`, a FAM with HUSB/WIFE/CHIL and no MARR) → the spouse edge is created. The same text with `SOUR Silsilah` → no spouse edge.
5. **Every row of the 5.3 table.**
6. **`1 DEAT Y`** with no date → `is_living=False`, `death_date None`. On export, a person with `is_living=False` and no date writes `1 DEAT Y`.
7. **Legacy 3-bio-parent child** (via `bulk_create`): every parent appears in some FAM with that child.
8. **Cycle in the file:** `skipped == 1`, `warnings[0]["code"] == "cycle"`, and the people are still imported.
9. **`?dry_run=1`:** counts are returned and the database is unchanged (`Person.objects.count()` before = after).
10. **Field parity (§1.3 e):** `start_date`, `start_date_precision`, `end_date`, `end_reason`, `is_biological` and `nonbio_kind` survive the round trip. `end_date_precision` survives when the end is DIV or `_END`.

---

## 6. Test plan

### 6.1 Fixtures: `backend/people/structures.py` (pure data) and the seed command

- **Source.** Copy the pure-data half of `S/stack/seed_structures.py`, everything above the line `# Persisting (Django from here on)`: the `d()` helper, `Plan`, `uji1` to `uji9`, the name pools and `life`/`rdate`. Put it in `backend/people/structures.py` with no Django imports.
- **If the scratch file is gone**, rebuild `uji1` to `uji7` from the table below. It is the exact content: names, gender (L/P/–), birth–death (`~` about, a bare year = year precision, `†` deceased), `#n` birth order. `uji8` (12 children, `random.Random(8_2026)`) and `uji9` (600 people, 8 generations, `random.Random(9_2026)`) are generators. Rebuild them as "a founder couple with 12 children, about half with families", and "a 600-person, 8-generation tree with 40 cross-family marriages". Exact equality is not needed for those two: they serve the performance and query-count tests only.
- **Changes from the scratch version:**
  - `Plan.kids(parents, children, bio=True, kind="")` gains `kind` ∈ `""`, `"adopted"`, `"raised"`. Edges become `("pc", parent, child, bio, kind)`.
  - Uji 4 Rudi uses `kind="raised"` (the seed note already says "Anak asuh"). Putri's adoptive edges use `kind="adopted"`.
- **Test factory** `backend/people/tests/factory.py`:
  - `build(plan, owner=None, plan_code="keluarga") -> SimpleNamespace(tree, id: dict[name → pk], p: dict[name → Person])`.
  - It creates the tree directly with `Tree.objects.create(name=…, owner=…, plan=plan_code, kinship_style=plan.kinship)`. Existing tests already create paid trees this way (`people/tests.py:16`).
  - It adds the owner membership, then people through `Person.save()` and edges through `Relationship.objects.create` (`full_clean`, so every fixture is also a validation test).
  - Uji 7 uses `plan_code="gratis"`.
- **Dev seed.** `backend/people/management/commands/seed_structures.py`: the scratch file's `persist`, `ensure_user`, `extras` and `Command` (gift plans through `billing.services.grant_plan`, as the backoffice does).
  - It refuses to run unless `settings.DEBUG` is true: `CommandError("Hanya untuk pengembangan.")`.
  - This meets CLAUDE.md "Seed script: … edge cases … exercised in dev".
- **Test package.** `people/tests.py` becomes the package `people/tests/` (`__init__.py`, `test_profile.py` holding today's content, `factory.py`). `proposals/tests.py` stays. New proposal tests go in `proposals/test_relationship_fields.py`, next to `test_merge.py`.

| Fixture | People | Marriages | Children (`->` bio, `=>a` adopted, `=>r` raised) |
|---|---|---|---|
| **Uji 1 · Poligami** (keluarga, umum) | Abdullah L ~1920–1990-08-21†; Siti Aminah P 1925-02-17–2001-10-03†; Umar L 1922–1949-11-05†; Fatimah P 1928-06-09–2005-04-12†; Khadijah P 1935-12-25–2012-01-30†; Yusuf L 1947-09-12; Ahmad L 1944-05-02–2010-03-18†; Aisyah P 1947-11-20; Hasan L 1954-01-15; Zainab P 1958-04-04; Ali L 1960-09-09; Ibrahim L 1963-12-01; Nur Aini P 1957-08-17; Farhan L 1982-03-03; Nabila P 1985-10-25 | Abdullah=Siti Aminah 1942-06-10; Umar=Fatimah 1946-01-20 to 1949-11-05 death; Abdullah=Fatimah 1952-03-02; Abdullah=Khadijah 1956-07-15; Hasan=Nur Aini 1980-02-10 | Umar+Fatimah -> Yusuf; Abdullah+Siti -> Ahmad, Aisyah; Abdullah+Fatimah -> Hasan; Abdullah+Khadijah -> Zainab, Ali, Ibrahim; Hasan+Nur Aini -> Farhan, Nabila |
| **Uji 2 · Cerai & menikah lagi** (keluarga, umum) | Budi Santoso L 1960-02-14; Ani Wulandari P 1963-07-08; Eko Prasetyo L 1986-09-01; Dian Lestari P 1989-12-12; Citra Dewi P 1968-04-25; Fajar Santoso L 1999-01-30; Dodi Hermawan L 1958-11-03; Ina Marlina P 1960-03-03–1990-02-02†; Hendra Hermawan L 1984-05-05; Gita Hermawan P 2000-08-17 | Budi=Ani 1985-05-12 to 1995-03-20 divorce; Budi=Citra 1997-10-10; Dodi=Ina 1982-04-04 to 1990-02-02 death; Ani=Dodi 1998-06-06 | Budi+Ani -> Eko, Dian; Budi+Citra -> Fajar; Dodi+Ina -> Hendra; Ani+Dodi -> Gita |
| **Uji 3 · Turun ranjang & ipar** (keluarga, jawa) | Mbah Karto L 1915–1985-04-14†; Mbah Painem P ~1920 † (no date); Joko L 1946-02-10; Slamet L 1949-06-21; Pak Harjo L 1918–1988-09-09†; Bu Harjo P ~1922–1999-12-01†; Sri P 1950-01-05–1980-07-14†; Tuti P 1953-03-30; Umi P 1956-11-11; Agung L 1971-04-04; Wati P 1974-09-09; Yanti P 1984-06-06; Bagus L 1980-10-10 | Karto=Painem (no date); Harjo=Bu Harjo (no date); Joko=Sri 1970-05-20 to 1980-07-14 death; Joko=Tuti 1982-02-14; Slamet=Umi 1978-08-08 | Karto+Painem -> Joko, Slamet; Harjo+Bu Harjo -> Sri, Tuti, Umi; Joko+Sri -> Agung, Wati; Joko+Tuti -> Yanti; Slamet+Umi -> Bagus |
| **Uji 4 · Anak angkat** (keluarga, umum) | Rahmat Hidayat L 1965-03-12; Nur Fadilah P 1967-07-19; Tono L 1974-06-15; Sari P 1975-02-28; Putri Rahmawati P 1993-04-21; Rudi L 2001-11-30; Andika Pratama L 1990-08-08; Alya P 2018-03-03; Raka L 2021-07-07 | Rahmat=Nur 1990-09-09; Putri=Andika 2016-12-12 | Rahmat+Nur =>a Putri; Tono+Sari -> Putri (never married); Rahmat+Nur =>r Rudi; Putri+Andika -> Alya, Raka |
| **Uji 5 · Kembar & urutan lahir** (keluarga, umum) | Agus Setiawan L 1975-05-05; Maya Anggraini P 1978-08-18; Bima L 2009-12-01 #6; Aqsa L 2005-07-21 #5; Shinta P 2002-03-10 #2; Cahaya P 2012-02-10–2012-02-15† #7; Aqila P 2005-07-21 #3; Rama L 2002-03-10 #1; Aqil L 2005-07-21 #4 (created in this scrambled order on purpose) | Agus=Maya 2000-01-15 | Agus+Maya -> all seven |
| **Uji 6 · Pernikahan sepupu** (keluarga, umum) | Mbah Sastro L 1922–1994-03-03†; Mbah Sumi P 1927-05-05–2006-06-16†; Anton L 1952-03-03; Bambang L 1955-12-12; Pak Darsono L 1930–2000-10-10†; Bu Sumarni P 1934-04-04–2015-01-15†; Wulan P 1958-02-02; Lina P 1955-05-15; Dimas L 1980-09-19; Eka P 1982-04-27; Fikri L 2008-10-10 | Sastro=Sumi (no date); Darsono=Sumarni 1955-06-01; Anton=Lina 1977-07-07; Bambang=Wulan 1979-09-09; Dimas=Eka 2006-06-06 | Sastro+Sumi -> Anton, Bambang; Darsono+Sumarni -> Wulan; Anton+Lina -> Dimas; Bambang+Wulan -> Eka; Dimas+Eka -> Fikri |
| **Uji 7 · Orang tua tidak lengkap** (gratis, umum) | Suparman L 1940–2012-05-05†; Suparmi P 1944-08-08–2019-11-11†; Lestari P 1966-06-06; Siti Rohmah P 1970-10-10; Teguh L 1973-03-03; Dewi P 1975-05-25; Wahyu L 1964-02-02; Ayu P 1990-09-09; Ilham L 1995-01-15; Rizal L 1998-04-04; Yuni P 1976-06-16; Ade – 2002-12-12; Hendro L 1972-07-07; Bayu L 1997-03-17; Yanto L 1968-09-19; Salsa P 2005-05-05 | Suparman=Suparmi 1964-04-04; Lestari=Wahyu 1988-08-08; Teguh=Yuni 2000-02-20; Dewi=Hendro 1996-01-01 to 2000-06-01 (no reason); Dewi=Yanto 2003-03-03 | Suparman+Suparmi -> Lestari, Siti Rohmah, Teguh, Dewi; Lestari+Wahyu -> Ayu; Siti Rohmah -> Ilham; Teguh -> Rizal; Teguh+Yuni -> Ade; Dewi+Hendro -> Bayu; Dewi+Yanto -> Salsa |

### 6.2 Rule tests (where each is specified)

| Rule | Section | File |
|---|---|---|
| Graph endpoint, ETag, query budget | 1.1 | `people/tests/test_graph.py` |
| Error contract and codes | 1.2 | `people/tests/test_rules.py` |
| Field parity across every path | 1.3 | `proposals/test_relationship_fields.py` |
| V1 duplicates + migrations 0019/0020 | 1.4 | `people/tests/test_rules.py`, `people/tests/test_migrations.py` |
| V2 direct line | 1.5 | `people/tests/test_rules.py` |
| V3 caps, restore guard, op order, legacy row | 1.6 | `people/tests/test_rules.py`, `proposals/test_relationship_fields.py` |
| V4 field validity, payload intent, immutable link | 1.7 | `people/tests/test_rules.py` |
| V5 dates (relationship and person) | 1.8 | `people/tests/test_rules.py` |
| Co-parent guard (4-parent bundle refused) | 1.9 | `proposals/test_relationship_fields.py` |
| Co-parent suggestions | 1.10 | `people/tests/test_family.py` |
| `audit_relationships` | 1.11 | `people/tests/test_audit_command.py` |
| Joining gender, spouse gender op, anniversaries, archived | 1.12 | `trees/tests/test_join_requests.py`, `proposals/test_relationship_fields.py`, `people/tests/test_on_this_day.py`, `people/tests/test_family.py` |
| Placeholder: claim refused, merge direction, join picker | 2.4 | `people/tests/test_placeholder.py` |
| Twins by `twin_group` (two siblings with no dates, same group → `twins` lists each other) | 2.3 | `people/tests/test_family.py` |
| Privacy R1 to R6 | 4.4 | `people/tests/test_privacy.py`, `people/tests/test_share_privacy.py` |
| GEDCOM | 5.4 | `people/tests/test_gedcom.py` |
| Golden file up to date | 3.6 | CI: `manage.py export_kin_cases --check` |

### 6.3 `/family/` expectations (audience `full` unless stated; `people/tests/test_family.py`)

Names stand for ids. "older"/"younger" is the entry person relative to the subject.

| Subject | Assert |
|---|---|
| Uji 1 Hasan | `parents` Abdullah (bio, father), Fatimah (bio, mother). `step_parents` = [Siti Aminah, Khadijah]; **not** Umar (died 1949, before Hasan's birth). `siblings` in order: Ahmad `half_paternal` older, Aisyah `half_paternal` older, Zainab `half_paternal` younger, Ali younger, Ibrahim younger, then Yusuf `half_maternal` older. `position` {n: 3, of: 6, scope: Abdullah, basis: birth_date}. `spouses` [Nur Aini order 1, `ongoing`] |
| Uji 1 Abdullah | `spouses`: Siti Aminah 1, Fatimah 2, Khadijah 3, all `status "death"`, `death_of` Abdullah, `concurrent true`. `children` groups in order [Siti: Ahmad, Aisyah], [Fatimah: Hasan], [Khadijah: Zainab, Ali, Ibrahim]. `step_children` [Yusuf via Fatimah] |
| Uji 1 Fatimah | `spouses`: Umar 1 (`death`, `death_of` Umar, `concurrent false`), Abdullah 2 (`death`, `death_of` Abdullah, `concurrent false`) |
| Uji 1 Yusuf | `siblings`: Hasan `half_maternal` younger; Ahmad, Aisyah, Zainab, Ali, Ibrahim `step`. `step_parents` [Abdullah] |
| Uji 1 Farhan | `grandparents` Abdullah and Fatimah, `side "father"`. `piblings` (father side): Yusuf older, Ahmad older, Aisyah older, Zainab younger, Ali younger, Ibrahim younger (`order` vs Hasan) |
| Uji 1 Nur Aini | `in_laws.parents` [Abdullah, Fatimah]. `in_laws.siblings` = Hasan's six siblings, `path "spouse_sibling"` |
| Uji 2 Eko | `siblings`: Dian `full` younger, Fajar `half_paternal` younger, Gita `half_maternal` younger, Hendra `step` older. `step_parents` [Citra via Budi, Dodi via Ani]. `position` {1, 3, scope Budi} (tie of 3 and 3 → father) |
| Uji 2 Gita | `siblings`: Eko `half_maternal` older, Dian `half_maternal` older, Hendra `half_paternal` older. **No** `step` entries: Fajar is not a step-sibling, because Budi–Ani ended before her birth. `step_parents` = [] |
| Uji 2 Budi | `spouses`: Ani 1 `divorced` `concurrent false`; Citra 2 `ongoing` |
| Uji 3 Joko | `spouses` Sri 1 (`death`, `death_of` Sri), Tuti 2 `ongoing`. `siblings` Slamet `full` younger. `in_laws.parents` [Pak Harjo, Bu Harjo] with `via` [Sri, Tuti]. `in_laws.siblings` [Umi] once. `in_laws.co_siblings` [] (Slamet is a sibling; listed in `also`) |
| Uji 3 Agung | `step_parents` [Tuti], with `also` Tuti → ["piblings"]. `piblings`: father side Slamet (younger); mother side Umi (younger, blood). Umi is listed once, as blood. `cousins` [Bagus `double true`]. `siblings` Wati `full` younger, Yanti `half_paternal` younger |
| Uji 3 Pak Harjo | `in_laws.children` [Joko, Slamet]. `in_laws.co_parents` [Mbah Karto, Mbah Painem] |
| Uji 4 Putri | `parents` Rahmat (adopted, father), Nur (adopted, mother), Tono (bio, father), Sari (bio, mother). `primary_parents` [Rahmat, Nur]. `siblings` [Rudi `raised` younger] |
| Uji 4 Putri, **viewer** | `parents` Rahmat and Nur with `kind null`. `primary_parents` [Rahmat, Nur]. No Tono, no Sari |
| Uji 4 Rudi | `parents` Rahmat (raised), Nur (raised). `primary_parents` [Rahmat, Nur] (R fallback). `position null` |
| Uji 4 Andika | `in_laws.parents` [Rahmat, Nur, Tono, Sari] |
| Uji 5 Rama | `twins` [Shinta]. `position` {1, 7, birth_order}. Shinta `twin true`, `order null` |
| Uji 5 Aqil | `twins` [Aqila, Aqsa]. `position` {4, 7} |
| Uji 5 Cahaya | `position` {7, 7} |
| Uji 6 Dimas | `spouses` [Eka], `also` Eka → ["cousins"]. `piblings` Bambang (father side, younger than Anton, `by_marriage false`) and Wulan (`by_marriage true`, through Bambang). `also` Bambang and Wulan → ["in_laws.parents"] |
| Uji 6 Fikri | `grandparents` Anton and Lina (father side), Bambang and Wulan (mother side) |
| Uji 7 Rizal | `siblings` [Ade `one_parent_known` younger]. `step_parents` [Yuni]. `suggestions.co_parents` [] |
| Uji 7 Ilham | `piblings` (mother side) Lestari older, Teguh younger, Dewi younger. By marriage: Wahyu, Yuni, Yanto; **not** Hendro (that marriage ended). `cousins` Ayu, Rizal, Ade, Bayu, Salsa. `position` {1, 1} |
| Uji 7 Salsa | `step_parents` [] (Dewi–Hendro ended in 2000, before 2005). `siblings` [Bayu `half_maternal` older] |
| Uji 7 + test edits: placeholder "Ayah Ilham" (male, `is_placeholder`) as father of Ilham and of a new child "Nanda" (P, 2000-01-01) with mother Siti Rohmah | Ilham's `siblings` [Nanda `full` younger]. Without the placeholder: `one_parent_known` |

### 6.4 Kinship v2 expectations (`people/tests/test_kinship.py`; label = the frontend resolver's output, asserted in `kin-check.mjs`)

| me → other | `type`, `signature` | Facts asserted | Label (id) |
|---|---|---|---|
| U1 Hasan → Yusuf | blood `U1 D1` | half `maternal`, order `older` | kakak laki-laki seibu |
| U1 Ahmad → Fatimah | affinal `U1 S` | step `parent` | ibu tiri |
| U1 Yusuf → Abdullah | affinal `U1 S` | step `parent` | ayah tiri |
| U1 Hasan → Umar | affinal `U1 S` | `before_birth`, spouse_status `death` | almarhum suami ibu Anda |
| U1 Siti Aminah → Fatimah | affinal `S S` | `overlap_known true` | madu |
| U1 Nur Aini → Abdullah | affinal `S U1` | – | ayah mertua |
| U1 Abdullah → Nur Aini | affinal `D1 S` | – | menantu perempuan |
| U1 Farhan → Zainab | blood `U2 D1` | side `father`, order `older`, line_order `younger` | bibi |
| U1 Yusuf → Zainab | affinal `U1 S D1` | step `sibling` | saudara tiri |
| U2 Eko → Citra | affinal `U1 S` | step `parent` | ibu tiri |
| U2 Eko → Hendra | affinal `U1 S D1` | step `sibling` | saudara tiri |
| U2 Eko → Dian | blood `U1 D1` | full, order `younger` | adik perempuan |
| U2 Gita → Budi | affinal `U1 S` | `before_birth`, spouse_status `divorced` | mantan suami ibu Anda |
| U2 Fajar → Gita | affinal `U1 S D1` | step `null` | (by marriage) "terhubung dengan Anda lewat pernikahan" |
| U2 Citra → Ani | affinal `S S` | `overlap_known false` | by marriage + detail "Sama-sama pernah menikah dengan Budi Santoso." |
| U3 Agung → Tuti | blood `U2 D1` | side `mother`, line_order `younger`; `also` affinal `U1 S` step `parent` | bibi · jawa "Bulik" · Juga: ibu tiri |
| U3 Agung → Slamet | blood `U2 D1` | side `father`, line_order `younger` | paman · jawa "Paklik" |
| U3 Wati → Yanti | blood `U1 D1` | half `paternal`, order `younger`; `also` blood (2,2) | adik perempuan seayah · Juga: sepupu |
| U3 Yanti → Bagus | blood `U2 D2` | `double true` | sepupu (+ "Sepupu dari dua pihak (ayah dan ibu).") |
| U3 Joko → Umi | affinal `U1 D1 S` | line_order `younger` (Slamet vs Joko) | adik ipar |
| U3 Slamet → Tuti | affinal `U1 D1 S` | line_order `older` (Joko vs Slamet) | kakak ipar |
| U3 Joko → Pak Harjo | affinal `S U1` | path through Tuti (ongoing), not Sri | ayah mertua |
| U3 Pak Harjo → Mbah Karto | affinal `D1 S U1` | path through Tuti | besan |
| U3 Tuti → Sri | blood `U1 D1` | full, order `older`; `also` affinal `S S` | kakak perempuan |
| U4 Putri → Rahmat | blood `U1` | `adoptive true` | ayah angkat |
| U4 Rahmat → Putri | blood `D1` | `adoptive true` | anak angkat |
| U4 Putri → Tono | blood `U1` | `adoptive false` | ayah |
| U4 Putri → Rudi | asuh | asuh `sibling` | saudara asuh |
| U4 Rudi → Nur | asuh `RU1` | asuh `parent` | ibu asuh |
| U4 Nur → Rudi | asuh `RD1` | asuh `child` | anak asuh |
| U4 Andika → Tono | affinal `S U1` | – | ayah mertua |
| U4 Tono → Sari | affinal `D1 U1` | – | ibu dari anak Anda |
| U4 Rahmat → Alya | blood `D2` | `adoptive false` (last hop is bio) | cucu perempuan |
| U4 Tono → Putri, **viewer** | none | – | "Putri Rahmawati belum terhubung dengan Anda di pohon ini. Mungkin ada hubungan yang belum dicatat." |
| U5 Rama → Shinta | blood `U1 D1` | `twin true`, order `null` | saudara kembar |
| U5 Bima → Cahaya | blood `U1 D1` | order `younger` | adik perempuan |
| U6 Dimas → Eka | spouse `S` | spouse_status `ongoing`; `also` blood (2,2) | istri · Juga: sepupu |
| U6 Fikri → Mbah Sastro | blood `U3` | – | kakek buyut |
| U6 Fikri → Bambang | blood `U2` | `also` blood (3,1) | kakek · Juga: kakek (detail "Adik dari kakek Anda, Anton.") |
| U6 Bambang → Fikri | blood `D2` | `also` blood (1,3) | cucu laki-laki · Juga: cucu keponakan |
| U6 Dimas → Wulan | affinal `S U1` | – | ibu mertua |
| U6 Lina → Wulan | affinal `D1 S U1` | – | besan |
| U7 Bayu → Yanto | affinal `U1 S` | step `parent` | ayah tiri |
| U7 Salsa → Hendro | affinal `U1 S` | `before_birth`, spouse_status `ended` | mantan suami ibu Anda |
| U7 Rizal → Yuni | affinal `U1 S` | step `parent` | ibu tiri |
| U7 Rizal → Ade | blood `U1 D1` | `one_parent_known`, order `younger`, gender `""` | adik |
| U7 Wahyu → Suparmi | affinal `S U1` | – | ibu mertua |
| U7 Ayu → Ilham | blood `U2 D2` | – | sepupu |
| U7 Ilham → Yanto | affinal `U2 D1 S` | side `mother` | paman (+ detail "Suami bibi Anda, Dewi.") |

The legacy keys are asserted for three rows: Hasan → Yusuf `kind "sibling", up 1, down 1`; Ahmad → Fatimah `kind "unrelated"`; Dimas → Eka `kind "spouse"`.

---

## 7. Ordered backend commits for the plan

Every commit:
- keeps `python manage.py test`, `python manage.py makemigrations --check --dry-run` and `npx tsc --noEmit` green;
- is on a branch, never on `main`;
- ends its message with the attribution lines from the session's system reminder.

"Spec-editor id" maps each commit to `spec-editor.md` §13.1. K1 to K13 are the P0 data-safety block; ship them before any editor UI phase that depends on them.

| # | Commit message | Files | Tests | Spec-editor id |
|---|---|---|---|---|
| K0 | `test(people): family-structure fixtures, test package and dev seed` | `backend/people/structures.py` (new, pure data, §6.1); `people/tests.py` → `people/tests/__init__.py` + `people/tests/test_profile.py` (content unchanged); `people/tests/factory.py`; `people/management/commands/seed_structures.py` (DEBUG only). In this commit `kind` maps to `is_biological=False` only (`nonbio_kind` arrives in K4) | `people/tests/test_structures.py`: each of Uji 1 to 7 builds, with people, parent-edge and marriage counts equal to `Plan.summary()` (Uji 1: 15 / 18 / 5; Uji 2: 10 / 10 / 4; Uji 3: 13 / 18 / 5; Uji 4: 9 / 10 / 2; Uji 5: 9 / 14 / 1; Uji 6: 11 / 12 / 5; Uji 7: 16 / 18 / 5) | – |
| K1 | `feat(rules): stable error codes for refused links` | `people/rules.py` (new: `RuleError`, `first_error`, `error_payload`, `check_relationship` with `_check_identity` + `_check_no_cycle` moved from `models.py:237-280`, Indonesian messages); `people/models.py` (`clean()` → `rules.check_relationship(self)`); `proposals/services.py` (`_raise_op_error` adds `code`/`params`/`op`); `people/serializers.py` (`RelationshipSerializer.validate` → `error_payload`) | `people/tests/test_rules.py`: `self_link`, `other_tree`, `cycle` through proposals and `/relationships/`. `RuleError` survives `full_clean`. Existing cycle tests (`proposals/tests.py:145-170`, `test_review_fixes.py:143-152`, `test_merge.py:110-117`) updated to the new text or code | BE-10 |
| K2 | `fix(links): end_reason and every link field survive create, revert and merge` | `people/models.py` (`Relationship.DATA_FIELDS`, `DATA_DEFAULTS` with the 4 existing fields); `proposals/services.py` (`RELATIONSHIP_FIELDS`, `RELATIONSHIP_EDIT_FIELDS`, `RelationshipEditSerializer`, `apply_ops` create, `revert` recreate); `proposals/merge.py` (`_snapshot`, unmerge create); `people/serializers.py`; `frontend/lib/types.ts` (`RelationshipDataField`), `frontend/lib/changes.ts` (`link`, `relink`, `updateRelationship`), `frontend/lib/proposals.ts` (ghost edges) | `proposals/test_relationship_fields.py` parity (§1.3); the probe case `end_reason="death"` survives create and revert | BE-1 (part) |
| K3 | `feat(links): marriage date precision` | migration `0016_relationship_date_precision`; `DATA_FIELDS` += the 2 precisions; `frontend/lib/types.ts`; `components/proposals/ProposalCard.tsx` (formatter, field list); i18n `cr.field.*_precision` | parity test extended automatically (SAMPLES gets the 2 keys); `PATCH` through `update_relationship` with `start_date_precision="about"` round trip | BE-1 |
| K4 | `feat(links): adopted or raised` | migrations `0017_relationship_nonbio_kind`, `0018_backfill_nonbio_kind`; `DATA_FIELDS` += `nonbio_kind`; `rules._normalise` (§1.7); `RelationshipEditSerializer.validate` (payload intent); `people/structures.py` + `factory.py` set `nonbio_kind`; `frontend/lib/types.ts`, `changes.ts`, `proposals.ts`, `ProposalCard.tsx` labels "angkat" / "asuh" / "kandung" | migration test (a non-bio row gets `"adopted"`); normalisation tests (§1.7, first 4 cases); Uji 4 Rudi stored `raised` | BE-2 |
| K5 | `feat(privacy): hide what viewers and public links must not see in family links` | `people/privacy.py` (new: `audience_for`, `self_person_id`, `redact_edges`, the `primary()` helper, temporary until K15 moves it to `people/kinship/graph.py` and re-exports it); `people/views.py` (`RelationshipViewSet.list` / `retrieve`, `PublicShareView`); `backoffice/views.py` (`SupportTreeView`) | `people/tests/test_privacy.py` and `people/tests/test_share_privacy.py` (§4.4, all rows except `/family/`, which is added in K15) | – (spec-share F25) |
| K6 | `feat(api): whole-tree graph endpoint` | `people/views.py` (`TreeGraphView`, `.order_by("id")` on the people and relationship querysets); `people/urls.py`; `frontend/lib/api.ts` (`getGraph` with an ETag cache, `listAll`, all `unwrap` call sites); `frontend/lib/types.ts` (`TreeGraph`); `app/trees/[treeId]/page.tsx`, `print/page.tsx`, `person/[id]/page.tsx`, `components/relationship-calculator/RelationshipCalculator.tsx` | `people/tests/test_graph.py` (§1.1, 6 cases); manual: the Uji 9 canvas shows 600 cards (§1.1 acceptance) | BE-4 |
| K7 | `chore(links): report-only audit of existing links` | `people/management/commands/audit_relationships.py` | `people/tests/test_audit_command.py` (§1.11) | BE-11 (rollout) |
| K8 | `feat(rules): refuse duplicate links in either order` | `people/rules.py` (`pair_q`, `_check_duplicate`); `proposals/services.py` (delete the inline check; revert uses `pair_q`); `proposals/merge.py` (`_same_link_exists`, unmerge use `pair_q`); migrations `0019_dedupe_relationships`, `0020_relationship_unique_pair`; `Relationship.Meta.constraints` | §1.4 tests + `people/tests/test_migrations.py` | BE-11 |
| K9 | `feat(rules): no marriage between an ancestor and a descendant` | `people/rules.py` (`_ancestor_ids`, `_descendant_ids`, `_check_direct_line`) | §1.5 tests | BE-11 |
| K10 | `feat(rules): at most two birth, two adoptive and four raising parents` | `people/rules.py` (`_check_parent_caps`, `check_restore`); `proposals/services.py` (RESTORE_PERSON, revert of ARCHIVE_PERSON); `people/views.py` (`PersonViewSet.perform_update`) | §1.6 tests, §1.9 four-parent bundle | BE-11 |
| K11 | `feat(rules): link fields that fit the link type` | `people/rules.py` (`_check_fields_for_type`); `people/serializers.py` (`immutable_link`) | §1.7 tests | BE-11 |
| K12 | `feat(rules): refuse impossible dates` | `people/kinship/__init__.py`, `people/kinship/dates.py` (new: `bounds`, `certainly_before`); `people/rules.py` (`_check_dates`, `check_person_dates`); `proposals/services.py` (`PersonWriteSerializer.validate`); `people/serializers.py` (`PersonSerializer.validate`) | §1.8 tests | BE-11 |
| K13 | `fix: joining gender, visible spouse gender fill, anniversaries, archived relatives` | `trees/joining.py:146-147`; `people/models.py` (delete `_match_spouse_gender`; `.filter(is_archived=False)` in the derived methods); `proposals/services.py` (`normalize_ops` gender op); `people/views.py` (`OnThisDayView`) | §1.12 tests; existing gender tests updated (the fill now appears as an op) | – |
| K14 | `feat(people): twin_group for twins without dates` | migration `0021_person_twin_group`; `proposals/services.py` `PERSON_FIELDS`; `people/signals.py` `TRACKED_FIELDS`; `people/serializers.py` (both serializers); `frontend/lib/changes.ts` (`PERSON_FIELDS`, number coercion), `lib/types.ts`, `ProposalCard.tsx` `FIELD_ORDER`, i18n `cr.field.twin_group`, `MergeForm.tsx` `COMPARED` | proposal round trip of `twin_group`; changelog row written; range check 1 to 99 | BE-7 |
| K15 | `feat(kinship): family endpoint with step, half, adoptive and in-law relatives` | `people/kinship/graph.py` (`TreeGraph`; `primary()` moved here from privacy, re-exported), `people/kinship/family.py`; `people/views.py` (`PersonViewSet.family`; `siblings` and `relatives` rewired to the engine, §3.5); `people/urls.py` (`person-family`); `frontend/lib/api.ts` (`getFamily`), `lib/types.ts` (`Family` type, exactly the §3.3 JSON) | `people/tests/test_family.py` (§6.3, all rows + §1.10 suggestions + the archived case + `assertNumQueries(4)`); the `/family/` row of §4.4 | BE-3 |
| K16 | `feat(kinship): kinship v2 with step, in-law, adoptive and double relations` | `people/kinship/relate.py`; `people/relationship_utils.py` (wrappers keep the legacy keys); `people/views.py` (`relationship_to` adds `kin`); `people/management/commands/export_kin_cases.py`; `people/kinship/cases.json` (generated); `.github/workflows/ci.yml` (backend: `python manage.py export_kin_cases --check`; frontend: `node scripts/kin-check.mjs` once spec-share's script exists; until then, guard the step with `if [ -f scripts/kin-check.mjs ]`) | `people/tests/test_kinship.py` (§6.4, every row + the 3 legacy-key rows); `--check` passes | – (spec-share F4 backend mirror) |
| K17 | `feat(people): placeholder for a relative not yet identified` | migration `0022_person_is_placeholder`; the §2.4 touch list (`PERSON_FIELDS`, `TRACKED_FIELDS`, serializers, `lib/changes.ts`, `lib/types.ts`, `ProposalCard.tsx`, i18n, `trees/joining.py` `people_matching`, `proposals/services.py` claim checks, `proposals/merge.py` `check`) | `people/tests/test_placeholder.py`: claim → `placeholder_claim`; merge with the placeholder kept → `merge_keep_placeholder`; merge with it dropped moves Ilham's father edge; the join picker excludes it; the §6.3 placeholder sibling row | BE-8 |
| K18 | `feat(gedcom): export adoption, marriages, divorces and every parent` | `people/gedcom.py` (export, §5.1) | §5.4 items 6 (export half) and 7 | BE-9 (part) |
| K19 | `feat(gedcom): import date precision, PEDI, MARR/DIV and a dry run` | `people/gedcom.py` (import, §5.2-5.3); `people/views.py` (`GedcomView.post`: `dry_run`, size limit) | §5.4 items 1-5, 6 (import half), 8-10 | BE-9 |
| K20 | `docs: data model, rules, kinship and privacy in CLAUDE.md and PRD` | `CLAUDE.md`: see the list below. `PRD.md:116-117` (parents per kind) | – | – |

What K20 changes in `CLAUDE.md`:
- "Data model": add the new fields and `DATA_FIELDS`.
- "Key business logic": rules in `people/rules.py`; parent caps; direct-line marriages; step relations are derived; the kinship engine in `people/kinship/`; the privacy audiences in `people/privacy.py`.
- "API shape": `/graph/`, `/family/`, the `kin` object.
- "Frontend notes": replace "Tree view should lazy-load…" with "The editor loads the whole tree once from `/graph/` (ETag), and the panel reads `/family/`".
- The new-field checklist: add "`Relationship.DATA_FIELDS` for a new link field".

Not in this spec (spec-editor owns them; listed so the plan keeps them): BE-5 (authors revert their own applied request for 15 minutes) and BE-6 (`idempotency_key` on `POST /change-requests/`).

---

## 8. Open questions and cross-spec points for `DECISIONS.md` [PARTLY VOID → DECISIONS §10, §11: answered]

1. **Public ended marriages (R2) vs spec-share §1.11.** Spec-share nulls `end_reason` on public edges touching the living. This spec also **omits** an ended marriage between two living people on public links, so a remarried person is not drawn as polygamous. Recommendation: adopt R2. Spec-share's privacy copy already lists "status cerai", so no copy changes.
2. **Spouse before blood in kinship** (§3.4 step 2) vs spec-share §1.8.2 (blood first, affinal as `also`). Recommendation: spouse first. A husband of his cousin should read "istri" first, with "juga sepupu".
3. **Raised edges are not blood walks.** Spec-share §1.8.2 walks "all parent edges". This spec walks bio and adopted edges only and gives raised relations their own `asuh` type: an aunt who raised her niece stays "bibi", with "juga ibu asuh". Spec-share's `kin-path.ts` must follow this for `cases.json` parity.
4. **Cousin seniority.** `order` is by own age; `line_order` is by the parents' seniority (Javanese usage). The label resolver picks `order` for "kakak/adik sepupu" in `umum`. It picks `line_order` only for regional sibling-of-parent terms. Native-speaker check needed for jawa and sunda cousins.
5. **The raised cap of 4** vs spec-editor copy. Spec-editor's status line "Orang tua angkat: {count}/2" stays. For raised it must read "Orang tua asuh: {count}/4", and the `too_many_parents` raised message is "{child} sudah punya empat orang tua asuh."
6. **Placeholders count toward the Gratis 50-person limit** (§2.4). This is the owner's call. The alternative is a one-line change in `billing/entitlements.people_count` (`.filter(is_placeholder=False)`), plus a guard that a placeholder cannot carry details (dates, places, photo) so it can't be used as a free person.
7. **Viewers do not see adoption of living children** (R4). If owners ask for it, add a tree setting later (`Tree.share_adoption_with_viewers`, owner-only). Not now.
8. **Regional terms.** Every new cell in §3.4 is `// verify` and unshipped until a native speaker confirms it (jawa, sunda, batak, minang, bugis).
9. **Production data.** The counts from `audit_relationships` are unknown until it runs (K7). If it finds many over-cap children, K10's restore guard and the "changed" gate keep them editable. No data is rewritten except duplicates (0019).
10. **CLAUDE.md's `family-chart` note** is outdated (the renderer is custom, model §6). That is for the tree spec and K20 docs, not this spec.
