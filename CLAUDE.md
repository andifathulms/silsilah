# CLAUDE.md — Silsilah engineering guide

This file orients Claude Code inside this repo. Read PRD.md first for product
scope; this file is about how to build it. Before you touch anything a visitor
sees, read "UI, design and motion (every agent)" below and DESIGN.md.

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
  app/                        # three route groups, each with its own root layout
    (id)/                     # Indonesian public pages: landing, legal, blog (always light, no app runtime)
    (en)/en/                  # the same pages in English
    (app)/                    # everything else: trees, share, join, pay, checkout, login, akun, staf
      trees/[treeId]/         # workspace
      trees/[treeId]/person/[id]/  # person page
  qa/                         # the gate: npm run qa
  components/
    ui/                       # the primitives; build screens from these
    workspace/                # top bar, person panel and sheet, inbox
    relative-composer/        # adding relatives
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
POST       /api/staff/trees/{id}/support/     {reason} → 30-min Viewer-level support session; support/end/ closes it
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
  (`keepOpen`), and their partners are never hidden. This protection is for
  automatic folds: a fold the viewer asks for (F, "Ciutkan anak", a pill) is
  kept, even on the selected or centred person, and opens only when someone
  it hides becomes protected (`userFoldsAfter`). Pending people are never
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
  `lib/landing-copy.ts`. Only three islands are client components
  (`HeroTreeIsland`, `AuthState`, `Dock`; 10 KB gzip together). Menu, FAQ,
  pricing switch and language links work without JavaScript. Keep it that way
  so crawlers get full HTML.
- Nothing under `(id)` or `(en)` uses `headers()`, `cookies()` or a `no-store`
  fetch, mounts `Providers` or imports `lib/i18n*`, and only the blog index
  reads `searchParams`: `/` and `/en` stay static (gate check
  `budget-landing`). Global CSS is imported in layouts only.
- The hero tree is the real renderer on the fictional Rahman family, and its
  kinship sentence comes from the engine, so a wrong order or word fails a test.
- A new public page goes into `(id)` and `(en)` with the public header, the
  footer and a line in `app/sitemap.ts`. Legal copy is in `lib/legal-copy.ts`;
  CI refuses to build the production images while a `{{OWNER_…}}` value is
  missing.
- Metadata (canonical, hreflang, OG/Twitter) comes from `lib/seo.ts`; every
  share image is drawn by `ogCard` in `lib/og-image.tsx`, with the bundled
  fonts of `lib/og-fonts/` and the colours of `lib/og-tokens.ts`. Set
  `NEXT_PUBLIC_SITE_URL` to the public origin in every environment.
- Pages with private family data or only for members (`/trees`, `/share`,
  `/join`, `/pay`, `/checkout`, `/login`, `/akun`, `/staf`) and `/qa` get an
  `X-Robots-Tag: noindex` header from `NOINDEX_PATHS` in `next.config.js`. A
  new private route goes into `(app)` and into that list, sub-paths included.
  Landing, blog and the legal pages stay indexable (gate check `noindex`).
- Testimonials render only from real quotes in `voices.items`; never ship
  placeholder or invented ones.

## Blog (`/blog`)

- Backend app `blog/`; the Next pages are server components (`app/(id)/blog/`),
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

- Staff portal in the Next app (`app/(app)/staf/(shell)/`, sidebar layout,
  noindex), API in the `backoffice` Django app under `/api/staff/`, all
  `IsAdminUser`. Superusers alone give plans, change accounts and read
  everyone's log; other staff see their own log lines.
- Lists and details carry counts and metadata only, never the people in a
  tree. Looking inside takes "Buka untuk bantuan": a reason, a
  `SupportSession` of 30 minutes, the tree as a Viewer sees it
  (`/staf/bantuan/<id>`, read-only, living people redacted, the reason on
  screen). Staff can end it early.
  Superadmins alone may open any tree whole, unredacted and read-only, at
  any time ("Lihat pohon lengkap"); each look is logged
  (`tree.view_full`, once per 30 minutes per tree).
- Browser errors (`app/(app)/error.tsx`, `app/global-error.tsx`) post to
  `/api/client-errors/` and show on `/staf/sistem` (last 30). A stale
  build after a deploy (chunk load error) reloads itself once instead.
- Every staff change writes `backoffice.audit.record` (StaffAction). Money
  goes through `billing.services` (`mark_paid` / `mark_failed`, and
  `grant_plan`, a Rp 0 "gift" payment); print orders move paid →
  in_production → shipped (emails the tracking number).
- Last seen: `accounts.auth.TrackingTokenAuthentication` touches
  `UserActivity` at most every 10 minutes. Backups report themselves via
  `manage.py note_backup` from `scripts/backup.sh`.

## UI, design and motion (every agent)

Binding for every change a visitor can see, whoever makes it and whatever the
model. The look is "Buku Terang"; `docs/redesign/` is the record of how it was
decided, DESIGN.md is the rule.

- **Read first.** DESIGN.md §1-§4, §9 (components), §10 (motion) and §14
  (copy), and §11 if you touch the tree. DESIGN.md wins over taste. If a
  change needs something it doesn't allow, change DESIGN.md in the same commit
  and say why.
- **Build from what exists.** Primitives are in `components/ui/`, shown in
  every state at `/qa`. A new primitive is added to `/qa` and DESIGN.md §9 in
  the same commit. No new UI, animation or icon library.
- **Tokens only.** Colours, sizes, space, radii and durations come from
  `app/tokens.css`. No hex in a component, no literal duration or curve, no
  `!important`, no breakpoint but 760 and 1024. A new colour pair goes into
  `lib/palette.test.mjs` in the same commit.
- **Colour.** One filled button per screen, green. Green on the canvas means
  selected or path; amber with dashes means waiting for approval. Never colour
  alone: shape and word first. People who died are never greyed out. No
  gold, gradients, glow, glass or blur.
- **Type.** 16px for body and controls, 14px for the rest, nothing smaller, on
  any surface. No italic, no uppercase or spaced-out labels. A name appears
  exactly as stored: no automatic "Alm.", no title dropped.
- **Layout.** Phone first, 390px. Touch targets of 48px. Nothing tappable on a
  tree line. Dialogs are sheets below 760. No layout shift on load or when a
  state changes.
- **Motion.** Only what DESIGN.md §10 allows, from the tokens or
  `lib/motion.ts`. Only `transform`, `opacity` and colours move. Base styles
  are the final state, so a page is complete with motion or JavaScript off.
  Reduced motion shows the final state at first paint. The camera moves at
  most once per action and never under a finger. No count-ups, bounce or
  scroll effects, and no loop but the skeleton and a spinner.
- **Tree.** The rules are in "Frontend notes". Every mark has one meaning and a
  row in "Keterangan"; a new mark or structure gets a fixture, a test and a
  DESIGN.md §11 row in the same commit.
- **States.** Every screen has its loading, empty, error and no-access state,
  and shows only what the viewer's role allows. Errors go through
  `humanizeError` (`lib/errors.ts`); a raw server message never reaches the
  screen. A disabled control says why.
- **Copy.** Indonesian first, then English, in the dictionary of its area
  (`lib/i18n*.ts`, `lib/tree-words.ts`, `lib/kin-words.ts`,
  `lib/landing-copy.ts`, `lib/legal-copy.ts`). "Anda", never "kamu". Roles are
  Pemilik, Kontributor, Pembaca. Dates and numbers through `lib/format.ts`,
  never `toLocale*`. No emoji. Never invented counts, ratings or testimonials.
- **E-mail** goes out through `silsilah.emails.send_email`, the one template.
- **Families are private.** Screenshots, fixtures and examples use only the
  fictional families of `seed_demo` and `seed_structures`. The dev database
  holds real ones: never photograph, quote or seed it.
- **Definition of done for a UI change:**
  1. `cd frontend && QA_PHASE=10 npm run qa` ends with `Gate passed.` (unit and
     rule tests, types, backend tests, contrast, sizes, targets, axe, budgets;
     it runs on its own database). Never loosen a check to pass it; if one is
     wrong, say so in the PR.
  2. Look at the screenshots in `frontend/qa/out/shots/`, before and after, of
     every screen you touched, at 390x844 and 1440x900, light and dark
     where the screen has both. A new screen gets a row in `qa/routes.mjs`.
  3. Look at each new animation as a frame sequence, then once with reduced
     motion.
  4. Keyboard pass: everything reachable, the focus ring visible, Escape
     closes the top layer, focus returns where it came from.
  5. Read the screen as Pemilik, Kontributor, Pembaca and a visitor with the
     link, whichever can open it.
  6. DESIGN.md is still true.

## Dev conventions

- Match existing stack conventions: Django + DRF + PostgreSQL + Next.js +
  Docker, consistent with other projects in this workspace.
- Migrations: one migration per logical schema change, not squashed, so the
  cycle-prevention constraint and changelog table are each easy to trace later.
- Seeds: `seed_demo` (Keluarga Besar Rahman and its accounts) and
  `seed_structures` (Uji 1-9: the edge-case families, up to 600 people) are
  the test families; both refuse to run unless `DEBUG`. A new structure goes
  into `people/structures.py`: the edge cases are the whole point of this data
  model and need to be exercised in dev, not discovered in production.
- Frontend tests are `lib/*.test.mjs`, run by Node itself (`npm test`). A
  module they load imports others by relative path with `.ts`, and no JSON,
  React or `@/` alias.

## Billing rules

- Plans are bought per tree; only `billing.services` may change `Tree.plan`
  (never the tree API). Prices/limits live only in `billing/plans.py`; after a
  change run `manage.py export_catalog`, which writes `frontend/lib/catalog.json`
  for the pages. Never type a price or a limit into copy.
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
- `NEXT_PUBLIC_*` values are baked in at image build (repo variables such as
  `SITE_URL`), never `NEXT_PUBLIC_QA`, which opens `/qa`; the API is
  same-origin at `/api`. Server-side calls from
  fl-web (share-link previews) use `API_INTERNAL_URL` (`http://fl-api:8000/api`).
