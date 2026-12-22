# CLAUDE.md — Silsilah engineering guide

This file orients Claude Code inside this repo. Read PRD.md first for product
scope; this file is about how to build it.

## Stack

- **Backend**: Django + Django REST Framework, PostgreSQL
- **Frontend**: Next.js (App Router), TypeScript
- **Tree rendering**: our own engine and renderer. The app does not use
  `family-chart`, D3 or any other tree library; don't add one. The engine is
  `frontend/lib/tree-layout.ts`, the renderer `frontend/components/tree-view/`
  (see "Frontend notes").
- **Media storage**: S3-compatible (MinIO in dev, matching other projects) for
  Person photos.
- **Auth**: Django sessions or DRF token auth to start; add OAuth later if
  needed (see PRD open question).

## Project structure

```
backend/
  trees/          # Tree, TreeMembership models + views
  people/          # Person, Relationship models + views
  accounts/        # auth
  billing/         # plans, entitlements (limits), payments, patungan, print orders
  reunions/        # Reunion + RSVP, gated to Paguyuban plans
  proposals/       # Usulan: ChangeRequest/ChangeOp, approval, revert, claims
frontend/
  app/
    trees/[treeId]/           # tree view page
    trees/[treeId]/person/[id]/  # person detail
  components/
    tree-view/        # TreeView (camera, folds, gestures), TreeScene (server-safe drawing)
    person-form/
    relationship-form/
```

## Data model (Django)

Keep `Relationship` self-referencing and generic — this is the load-bearing
decision in the whole app. Do not add `father` / `mother` fields to `Person`.

```python
class Tree(models.Model):
    name = models.CharField(max_length=200)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="owned_trees")
    is_public_link_enabled = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class TreeMembership(models.Model):
    ROLE_CHOICES = [("owner", "Owner"), ("editor", "Editor"), ("viewer", "Viewer")]
    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)

    class Meta:
        unique_together = ("tree", "user")


class Person(models.Model):
    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="people")
    name = models.CharField(max_length=200)
    gender = models.CharField(max_length=20, blank=True)
    birth_date = models.DateField(null=True, blank=True)
    death_date = models.DateField(null=True, blank=True)
    birth_order = models.PositiveSmallIntegerField(null=True, blank=True)  # "anak ke-"
    twin_group = models.PositiveSmallIntegerField(null=True, blank=True)   # 1-99, shared by twins; not a position
    is_placeholder = models.BooleanField(default=False)    # a real person not yet identified ("Ayah Rizal")
    is_living = models.BooleanField(default=True)
    photo = models.ImageField(upload_to="people/", null=True, blank=True)
    notes = models.TextField(blank=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Relationship(models.Model):
    TYPE_CHOICES = [("parent_child", "Parent-child"), ("spouse", "Spouse")]
    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="relationships")
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    # parent_child: person_a = parent, person_b = child. spouse: order doesn't matter.
    person_a = models.ForeignKey(Person, on_delete=models.CASCADE, related_name="relationships_as_a")
    person_b = models.ForeignKey(Person, on_delete=models.CASCADE, related_name="relationships_as_b")
    start_date = models.DateField(null=True, blank=True)   # marriage date, etc.
    end_date = models.DateField(null=True, blank=True)     # divorce/death
    # each date has a *_precision: exact | year | about | before | after
    end_reason = models.CharField(max_length=8, blank=True)    # spouse only: "" | divorce | death
    is_biological = models.BooleanField(default=True)      # parent_child only
    nonbio_kind = models.CharField(max_length=8, blank=True)   # "" | adopted | raised; "" exactly when biological or spouse
    # DATA_DEFAULTS / DATA_FIELDS list every field above that a copy of a link must carry

    class Meta:
        constraints = [
            models.CheckConstraint(check=~models.Q(person_a=models.F("person_b")), name="no_self_relationship"),
            # plus one_link_per_pair: one row per tree, type and pair, in either order
        ]


class PersonChangeLog(models.Model):
    person = models.ForeignKey(Person, on_delete=models.CASCADE, related_name="change_log")
    changed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    changed_at = models.DateTimeField(auto_now_add=True)
    diff = models.JSONField()  # {"field": [old, new], ...}
```

## Key business logic notes

- **Link rules (PRD #15)**: every rule about links and dates lives in
  `people/rules.py`, called by `Relationship.clean()` and the serializers,
  never only in the frontend. It refuses: a link to oneself or across trees, a
  cycle (nobody is their own ancestor), a second link of the same type for a
  pair in either order, a marriage between an ancestor and a descendant, more
  parents of one kind than `LIMITS` allows (two by birth, two adoptive, four
  raising), a field that doesn't fit the link type, and impossible dates
  (precision-aware). A rule that reads other rows runs only when its own
  inputs change, so old data stays editable.
- **Error contract**: a refused structural write answers 400 with `{detail,
  code, params}`, plus `op` through `/change-requests/`. Raise `RuleError`
  with a stable code; views and serializers turn it into
  `rules.Refused(error_payload(exc))`, because DRF rewrites errors raised
  inside `validate()`. A new code also goes into `lib/errors.ts` `ERROR_KEYS`
  with its text in both languages. Plan limits keep their 402 body.
- **Derived family**: siblings, grandparents, in-laws, step relations, twins
  and marriage order are computed on read by `people/kinship/`, never stored;
  stored copies would drift from the links. It reads the tree only through
  `TreeGraph.load(tree, audience, self_person_id)`, which redacts first: never
  build a graph from raw `Relationship.objects` in a view.
- **Sibling classes**: full = two shared birth parents. Half = one shared
  while both people have two recorded ("seayah" / "seibu", never "tiri").
  With a parent unrecorded, plain "kakak" / "adik". "Tiri" is only the child
  of a parent's spouse with no shared parent. Twins have the same birth
  parents and the same `twin_group`, or equal exact birth dates.
- **Kinship words**: a marriage between the two people wins over blood ("istri
  · juga sepupu"). Blood runs through birth and adoptive parents only; raised
  links have their own words ("ibu asuh"). The backend returns structure
  (`kin`), never words; words live in `lib/kin-words.ts`. `lib/kin-path.ts`
  mirrors the engine for public links and the landing, and both must match
  `people/kinship/cases.json`, generated by `manage.py export_kin_cases`. Never
  edit that file by hand: regenerate it in the commit that changes a rule (CI
  runs `--check`). A regional call term ships only after a native speaker
  has checked it.
- **Placeholder people** (`is_placeholder`) are ordinary nodes: solid card,
  "Belum diketahui" for years, counted toward plan limits. They can't be
  claimed or picked when joining, and a merge keeps the known person.
- **Privacy filtering (PRD #20)**: build this as a serializer-level concern —
  a `PersonSerializer` that takes the requesting user's role in the tree and
  strips `birth_date`, `photo`, contact fields when `is_living=True` and the
  requester is a Viewer (or anonymous, via a public link). Don't rely on the
  frontend to hide fields it already received.
- **Privacy of links**: `people/privacy.py` has three audiences: `FULL` (owner,
  editors), `VIEWER` and `PUBLIC`. Every endpoint that returns links passes
  them through `redact_edges` (or `ranked_view`, which adds the ranks) over the
  whole tree first, and only then filters a branch. Viewers and public links
  get the same rules: no dates or end reason on a marriage with a living
  partner; an ended marriage between two living people is left out, and a
  dateless `coparents` entry keeps its place; a living child shows only the
  parents it is drawn under, with no word about adoption. Viewers see their own
  parents and marriages unredacted.
- **Ranks**: `marriage_rank` (per spouse) and `sibling_rank` are computed on
  the unredacted links and sent to every audience, so the order stays right
  when dates are hidden. The engine uses ranks before dates
  (`lib/ranks.ts`). No marriage order is ever stored.
- **Gender** is `male`, `female` or empty: no third option, in the UI or
  the API (`people/genders.normalize_gender`, used by the serializer and
  proposals).
- **Changelog (PRD #9)**: simplest correct approach is a `pre_save` signal on
  `Person` that diffs the incoming instance against the DB copy and writes a
  `PersonChangeLog` row. Keep it dumb (field-level diff).
- **Proposals (Usulan)**: every structural write (people, relationships,
  archive/restore, profile claims) goes through `POST /change-requests/` as a
  bundle of ops, and only `proposals.services.apply_ops` writes them. The
  server decides per author (`classify`): owner / trusted editor / approval
  off → applied at once (still recorded, revertable); editor in approval mode
  → pending for the owner; viewer → field "suggestion" only; a member editing
  their own claimed person → applied. Editors of approval-mode trees get 403
  `approval_required` from the plain people/relationship/GEDCOM-import
  endpoints (`approval_gated` on the view). Proposals store intended ops,
  never shadow rows, so derived queries can't see pending data.
- **New-field checklist**: a new Person field goes, in one commit, into
  `PERSON_FIELDS` (proposals), `TRACKED_FIELDS` (changelog), both person
  serializers (decide who may see it), and in the frontend `PERSON_FIELDS` and
  `FIELD_LABELS` in `lib/changes.ts` (with its `cr.field.*` text in both
  languages), `FIELD_ORDER` in `ProposalCard.tsx`, `COMPARED` in
  `MergeForm.tsx` and the ghost person of `lib/proposals.ts` `buildGhosts`.
  A new Relationship field goes into `Relationship.DATA_DEFAULTS`
  (`DATA_FIELDS` follows), `SAMPLES` in
  `proposals/test_relationship_fields.py`, the frontend
  `RelationshipDataField` with its default, and a `cr.field.*` text:
  proposals, revert, merge and redaction iterate that list, and
  redaction hides a new field until `people/privacy.py` says otherwise. Never
  add a link field to one of those paths by hand. A list that misses a field
  drops its value silently.
- **Merging duplicates** (`merge_person` op, `proposals/merge.py`): moves
  every link, photo/event/fact/heritage/comment, share link, invitation,
  join request, main line and the claim from the copy to the kept person,
  then archives the copy; every move is recorded in `op.base` so revert
  undoes it. A new model with a FK to `Person` must be added to
  `merge.MOVABLE`. The kept person's details go in a normal
  `update_person` op before it. "Mungkin orang yang sama" in the panel
  comes from `lib/duplicates.ts` (same name + a shared relative).
- **Joining**: all code/link rules (expiry, uses, revoke, rate limit of 10
  wrong guesses/hour, never lowering a role, editor → viewer when the plan
  has no slot) live in `trees/joining.py`. Approving a join request is the
  identity check, so it links the chosen person directly; joining without
  approval turns the choice into a normal claim proposal.
- **Review rights**: `Tree.can_review` (owner, or the backup admin while the
  owner has been away 60+ days) decides who approves, rejects and reverts.
  One exception: the author of an applied change request may revert it
  themselves for 15 minutes after it was applied
  (`proposals.services.can_self_revert`); after that they get 403. Additive
  evidence (photos, events, sources, heritage) is written directly by
  editors, not through proposals.

## API shape (DRF)

REST, scoped under a tree:

```
POST       /api/auth/login/ | register/ | google/   # google: {credential} = GIS ID token → {token, user, created}
GET/POST   /api/trees/
GET/PATCH/DELETE /api/trees/{id}/
POST       /api/trees/{id}/invite/            {email, role}
POST       /api/trees/{id}/takeover/          # backup admin handover
GET/POST   /api/trees/{id}/change-requests/   # every structural write
POST       /api/trees/{id}/change-requests/{id}/approve|reject|withdraw|revert|comments|keep-alternative/
POST/DELETE /api/trees/{id}/people/{id}/claim/  # "Ini saya"
GET/POST   /api/trees/{id}/invitations/       # invite codes {role, max_uses, expires_in_days, needs_approval, person, label}
POST       /api/trees/{id}/invitations/{id}/revoke/
GET        /api/join/{code-or-token}/         # preview: tree name, inviter, role, family counts and founders (rate-limited)
GET        /api/join/{code}/people/?q=        # "Yang mana Anda?" name search for code holders
POST       /api/join/{code}/accept/           {person?} → member | joined | pending
GET        /api/trees/{id}/join-requests/     # approve {role?} / decline {note?}
GET        /api/me/join-requests/
PATCH      /api/trees/{id}/people/{id}/contact/ # claimant only
GET        /api/trees/{id}/graph/             # whole tree in one call: people, links, ranks, coparents; ETag, 304; redacted by audience
GET/POST   /api/trees/{id}/people/
GET/PATCH  /api/trees/{id}/people/{id}/
GET        /api/trees/{id}/people/{id}/family/     # derived family of one person, redacted by audience (panel, person page)
GET        /api/trees/{id}/people/{id}/relationship-to/{id}/  # `kin`: how two people are related, structure only
GET        /api/trees/{id}/people/{id}/siblings/ | relatives/  # deprecated: use family/ and graph/
POST       /api/trees/{id}/gedcom/?dry_run=1  # import preview: counts and warnings, nothing written
GET/POST   /api/trees/{id}/relationships/
DELETE     /api/trees/{id}/relationships/{id}/
GET/POST   /api/trees/{id}/share-links/       # owner + editors; DELETE: owner or the link's creator
GET        /api/share/{token}/                # anonymous read-only tree (Viewer-level redaction)
GET        /api/share/{token}/summary/        # cover and link preview: counts, outline, founders (no dates for the living)
POST       /api/share/{token}/join-request/   # signed in: ask to join from a share link, always as Viewer
GET        /api/blog/ | blog/index/ | blog/{slug}/  # live articles only (anonymous)
POST       /api/blog/{slug}/view/ | share/    # reader / share-button counts, always 204
GET        /api/blog/images/{id}/             # stable public address for blog images
/api/staff/blog/...                          # articles, cover, images, preview, analytics, settings (is_staff)
/api/staff/overview|badges|users|trees|payments|prints|plans|system|log/   # backoffice (is_staff)
POST       /api/staff/trees/{id}/support/     {reason} → 30-min Viewer-level support session
```

Permission checks (Owner/Editor/Viewer) belong in a shared DRF permission
class checked against `TreeMembership`, applied consistently across all of the
above — don't scatter role checks inline in each view.

## Frontend notes

- The tree is four layers; keep them apart. `lib/tree-layout.ts` computes
  positions only. `lib/card-fit.ts`, `lib/tree-lines.ts` and
  `lib/tree-words.ts` decide what a card, line, chip and pill shows.
  `TreeScene` draws one layout with no hooks or browser APIs, so the landing
  and print can use it. `TreeView` adds views, folding, the camera and gestures.
- A change to a layout constant or rule updates these notes and
  `lib/tree-layout.test.mjs` in the same commit; a new family structure gets a
  fixture, run under both presets.
- The whole tree loads once from `/graph/` (`api.getGraph`: ETag cache, 304).
  Large trees stay fast because only cards near the screen are drawn, and a pan
  or zoom causes no React commit: the camera writes one `transform` on
  `.tree-world`. Row `qa-tree-600` of the QA gate holds this at 600 people.
- Two geometry presets, always passed to the engine: `GEOMETRY_FULL` (cards
  184x76, 34px between siblings, 64px between families) from 760px, and
  `GEOMETRY_COMPACT` (148x76, 20px and 40px) below it and in the landing hero.
  Print uses FULL. No gap or card size is written anywhere else.
- Tree lines are drawn per family, not per child: `computeTreeLayout`
  returns `families` (one set of parents + their children in one row) with a
  stem, a bar spanning only those children, and lanes so no two bars in a
  gap touch. Siblings stay side by side; remarriages get one bar per couple.
  When the visible tree is a forest (a family line, Keturunan) x is laid
  out bottom-up (`tidyLayout`): each couple exactly over the middle of its
  children. Leluhur uses `computePedigreeLayout`: father left, mother
  right, dashed "belum diisi" boxes for missing parents, nothing folds.
- One place per person. A child hangs from one set of parents (adoptive
  before birth; raising parents only when no other parent is recorded);
  other parents are panel text (`extraParents`), never a line. Twins (marked
  as twins, or the same exact birth date) stand side by side.
  Someone met a second time is a reference card, "sudah tampil".
- Spouse order: a couple stands husband left, wife right. A person with
  several partners stands in the middle, partners in marriage order, the
  first half to the left; a partner with other partners of their own stands
  at the outer end. A partner not next to them is joined by a bracket under
  the cards, never through a card. Order key: the server's rank, start date,
  eldest child's birth, link id.
- One meaning per mark: "=" is a marriage, a break with two ticks a divorce,
  a single bracket two parents with no marriage line, an open ring an adopted
  child. Dashed means "not real yet" (a proposal or an empty slot) and
  nothing else. Every line that isn't plain carries its word as a chip and has
  a row in "Keterangan". Divorce and adoption marks show only with
  `privateMarks` (owner, editors).
- Two zoom levels, Baca and Ikhtisar (bars with screen-size labels): the
  switch is at k 0.85 going out and 0.95 coming in. No name is ever drawn
  under 14px. A tree opens at k 1 on its start person, never at "fit all".
- Views: Garis keturunan (default) starts from a founder by birth, climbs only
  through the parents each child is drawn under, and includes spouses and
  co-parents (the other parent of each child); Keturunan includes co-parents
  too. Spouses' own parents and siblings stay out of both.
- Wide trees fold: when the tree is over 1.5× the free canvas width, families
  fold into a "N anak" pill from the youngest generation upward until it fits;
  the top two generations and the centred person's line never fold
  (`lib/lineage.ts` `autoFold`). Candidates go in the engine's family order,
  never the API's; a fold that doesn't make the tree narrower isn't made, and
  none is kept under another fold. When an automatic fold opens, folding runs
  again on the people it hid, so a tap never hides anyone in view.
- A fold belongs to a family: the parents stay, joined, with the pill under
  the pair, and every descendant is hidden, whoever the other parent is. The
  fold above holds them. In-laws fold with their partner only when a fold
  above hides that partner. Pills never collide: the later family's pill
  moves down its own stem.
- Fold safety: the selected and centred people, their close family, people
  added in this tab and people edited in the last 10 minutes never fold away
  (`keepOpen`), and their partners are never hidden. Pending people are never
  folded or counted in "N anak".
- A viewer's own folds are kept per tree (localStorage) and switch the
  automatic folding off; opening an automatic fold does not.
- The person panel and the person page's Keluarga tab read `/family/`
  (`api.getFamily`, fetched again when the `/graph/` ETag changes). No graph
  walk for family rows in a component. The public share page has no
  `/family/`: it groups its redacted payload in `lib/share-panel.ts` (over
  `lib/share-family.ts`) and names relations with `lib/kin-path.ts`.
- `lib/gates.ts` `GATES` holds back a mark or word until its data exists. All
  are on since phase 08; a new data-dependent mark starts as `false` there,
  with its legend row hidden.

## Landing page & SEO

- The landing page is a server component (`components/landing/Landing.tsx`)
  served per language: Indonesian at `/`, English at `/en`. All copy lives in
  `lib/landing-copy.ts`; only the demo, pricing switch, auth-aware links and
  language switch are client components. Keep it that way so crawlers get
  full HTML.
- Metadata (canonical, hreflang, OG/Twitter) comes from `lib/seo.ts`; share
  images are generated by `lib/og-image.tsx`. Set `NEXT_PUBLIC_SITE_URL` to
  the public origin in every environment.
- Pages with private family data (`/trees`, `/share`, `/join`, `/pay`,
  `/checkout`, `/login`, `/staf`) get an `X-Robots-Tag: noindex` header from
  `next.config.js`. Add any new private route there.
- Testimonials render only from real quotes in `voices.items`; never ship
  placeholder or invented ones.

## Blog (`/blog`)

- Backend app `blog/`; the Next pages are server components (`app/blog/`),
  so crawlers get the full article. Written by staff (`is_staff`) at
  `/staf/blog` (inside the backoffice); only superusers delete or change the
  settings.
- Bodies are a small Markdown subset rendered only by `blog/markdown.py`,
  which escapes everything first. Widen it there, with tests; never pass raw
  HTML through.
- Live = `status='published'` and `published_at` has passed (a future time
  schedules it; editor times are WIB). A live article keeps its slug.
- Images (cover and inline) are `ArticleImage` rows served at
  `/api/blog/images/<id>/`, never a storage URL, so Markdown and link
  previews keep working if storage moves to signed R2 URLs. In dev Next
  rewrites that path to the API.
- Sitemap (`app/sitemap.ts`) and `/blog/rss.xml` list live articles and
  refresh every 15 minutes; pages and the share card (`opengraph-image.tsx`)
  revalidate every 5.
- Readers/shares: counted once per address per 30/10 minutes, never for
  crawlers, only as daily counts per source/channel. The public count shows
  from `BlogSettings.public_views_threshold` (default 20).

## Backoffice (`/staf`)

- Staff portal in the Next app (`app/staf/(shell)/`, sidebar layout,
  noindex), API in the `backoffice` Django app under `/api/staff/`, all
  `IsAdminUser`. Superusers alone give plans, change accounts and read
  everyone's log; other staff see their own log lines.
- Lists and details carry counts and metadata only, never the people in a
  tree. Looking inside takes "Buka untuk bantuan": a reason, a
  `SupportSession` of 30 minutes, the tree as a Viewer sees it
  (`/staf/bantuan/<id>`, read-only, living people redacted).
  Superadmins alone may open any tree whole, unredacted and read-only, at
  any time ("Lihat pohon lengkap"); each look is logged
  (`tree.view_full`, once per 30 minutes per tree).
- Browser errors (`app/error.tsx`, `global-error.tsx`) post to
  `/api/client-errors/` and show on `/staf/sistem` (last 30). A stale
  build after a deploy (chunk load error) reloads itself once instead.
- Every staff change writes `backoffice.audit.record` (StaffAction). Money
  goes through `billing.services` (`mark_paid` / `mark_failed`, and
  `grant_plan`, a Rp 0 "gift" payment); print orders move paid →
  in_production → shipped (emails the tracking number).
- Last seen: `accounts.auth.TrackingTokenAuthentication` touches
  `UserActivity` at most every 10 minutes. Backups report themselves via
  `manage.py note_backup` from `scripts/backup.sh`.

## Dev conventions

- Match existing stack conventions: Django + DRF + PostgreSQL + Next.js +
  Docker, consistent with other projects in this workspace.
- Migrations: one migration per logical schema change, not squashed, so the
  cycle-prevention constraint and changelog table are each easy to trace later.
- Seed script: include a fixture that generates a multi-generation, multi-
  marriage test family (at minimum: 2 marriages for one person, one adopted
  child, one unknown-parent case) — the edge cases are the whole point of this
  data model and need to be exercised in dev, not discovered in production.

## Billing rules

- Plans are bought per tree; only `billing.services` may change `Tree.plan`
  (never the tree API). Prices/limits live only in `billing/plans.py`.
- Enforce limits on write via `billing.entitlements` (raises 402
  `plan_limit`); the frontend only displays entitlements.
- Never gate privacy, inviting viewers, or GEDCOM export. Never delete data
  when a plan lapses.
- Gratis = 50 people, 4 generations (`people.graph.generation_count`), no
  editors, no gallery (profile photo stays free). Writes that make a tree
  deeper than the plan allows are rolled back with 402 `generations`; a tree
  already over a limit after a lapse can still be edited, just not grown.
  Editors over the plan's editor limit act as viewers (suggestions only).
- Payment state changes go through the idempotent `mark_paid` / `mark_failed`.
- Trees owned by a superadmin always count as Paguyuban Plus
  (`entitlements.effective_plan`, `STAFF_PLAN`); `Tree.plan` is left alone,
  so they fall back to their own plan if the account stops being superadmin.

## Production (shared VPS)

- Production runs on the VPS shared with dearguest; read `deploy/SHARED-VPS.md`
  before changing `docker-compose.prod.yml`, the Dockerfiles or `scripts/`.
- Images are built only in CI (`.github/workflows/ci.yml`) and pulled on the
  server. Keep every container's memory limit and `oom_score_adj`, the `fl-`
  prefix, and no host ports.
- `NEXT_PUBLIC_*` values are baked in at image build (`SITE_URL` repo
  variable); the API is same-origin at `/api`. Server-side calls from
  fl-web (share-link previews) use `API_INTERNAL_URL` (`http://fl-api:8000/api`).
