# CLAUDE.md edits, by docs commit

The exact text each docs commit puts into `CLAUDE.md` (DECISIONS §11.26, CONTRACTS §10). Nothing here is applied before
its commit: a line goes in when the code it describes is on `main`.

| Section below | Applied by | When |
|---|---|---|
| `## Part 1 · Tree (phase 02 docs commit)` | `02-tree.md` Task 20 (Part D2) | end of phase 02 |
| `## Review rights (phase 04, inside the BE-5 commit)` | `04-editor.md` Task 3 (Part A) | in the BE-5 commit itself (§11.27) |
| `## Part 2 · Data and cues (phase 08 docs commit)` | `08-data-gated-cues.md` Task 17 (Part D) | end of phase 08; also edits `PRD.md` |
| `## Part 3 · UI, design and motion (phase 09 docs commit)` | `09-p2-and-docs.md` Part C, in the commit that adds `DESIGN.md` | phase 09 |

**How to apply a section**

1. Work through its edits in order. Each has a **Current** block, quoted from `CLAUDE.md` as the sections before it left the
   file, and a **New** block. Replace the one with the other, word for word, line breaks included. The outer four-backtick
   fences are not part of the text; three-backtick fences inside them are.
2. Every Current block occurs exactly once. If one is not found, something else changed that line: keep the other change,
   make the edit's point by hand, and say so in the PR description. If the passage is gone altogether, stop and report it.
3. Change nothing else in `CLAUDE.md`. Then run the section's check from the repo root.

---

## Part 1 · Tree (phase 02 docs commit)

Nine edits: the custom renderer, the link rules and error contract, the privacy audiences and ranks, the new-field
checklist, `/graph/`, and the frontend notes (DECISIONS §8.1, §8.6, §8.7, §11.4, §11.7, §11.13, §12.11-§12.15).

### 1.1 Stack: tree rendering

**Current**

````markdown
- **Tree rendering**: `family-chart` (npm) as the default choice — it does the
  layout math for multi-marriage, multi-generation trees out of the box. Only
  reach for custom D3 if `family-chart`'s styling can't be pushed far enough
  visually; don't build a layout engine from scratch.
````

**New**

````markdown
- **Tree rendering**: our own engine and renderer. The app does not use
  `family-chart`, D3 or any other tree library; don't add one. The engine is
  `frontend/lib/tree-layout.ts`, the renderer `frontend/components/tree-view/`
  (see "Frontend notes").
````

### 1.2 Project structure: `tree-view/`

**Current**

````markdown
    tree-view/        # wraps family-chart
````

**New**

````markdown
    tree-view/        # TreeView (camera, folds, gestures), TreeScene (server-safe drawing)
````

### 1.3 Key business logic: link rules

**Current**

````markdown
- **Cycle prevention (PRD #15)**: before saving a `parent_child` Relationship,
  walk up from the proposed parent through existing `parent_child` edges — if
  the proposed child appears in that ancestor chain, reject the write. Do this
  in a model `clean()` / serializer `validate()`, not just in the frontend.
````

**New**

````markdown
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
````

### 1.4 Key business logic: privacy of people and links

**Current**

````markdown
  requester is a Viewer (or anonymous, via a public link). Don't rely on the
  frontend to hide fields it already received.
````

**New**

````markdown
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
````

### 1.5 New-field checklist

**Current**

````markdown
  never shadow rows, so derived queries can't see pending data. New Person
  fields must be added to `PERSON_FIELDS` (proposals), `TRACKED_FIELDS`
  (changelog) and the frontend `lib/changes.ts` list.
````

**New**

````markdown
  never shadow rows, so derived queries can't see pending data.
- **New-field checklist**: a new Person field goes, in one commit, into
  `PERSON_FIELDS` (proposals), `TRACKED_FIELDS` (changelog), both person
  serializers (decide who may see it) and the frontend `lib/changes.ts` list.
  A new Relationship field goes into `Relationship.DATA_DEFAULTS`
  (`DATA_FIELDS` follows) and the frontend `RelationshipDataField` with its
  default: proposals, revert, merge and redaction iterate that list, and
  redaction hides a new field until `people/privacy.py` says otherwise. Never
  add a link field to one of those paths by hand. A list that misses a field
  drops its value silently.
````

### 1.6 API shape: `/graph/`

**Current**

````markdown
GET/POST   /api/trees/{id}/people/
GET/PATCH  /api/trees/{id}/people/{id}/
````

**New**

````markdown
GET        /api/trees/{id}/graph/             # whole tree in one call: people, links, ranks, coparents; ETag, 304; redacted by audience
GET/POST   /api/trees/{id}/people/
GET/PATCH  /api/trees/{id}/people/{id}/
````

### 1.7 Frontend notes: the renderer, loading and geometry

**Current**

````markdown
- `family-chart` expects a specific person/relationship JSON shape — write a
  thin adapter that transforms API responses into that shape rather than
  contorting the Django models to match the library.
- Tree view should lazy-load: fetch the requested person's immediate family
  first, expand outward on interaction, rather than pulling the whole tree for
  large families (NFR in PRD — 500+ people).
- Tree lines are drawn per family, not per child: `computeTreeLayout`
  returns `families` (one set of parents + their children in one row) with a
  stem, a bar spanning only those children, and lanes so no two bars in a
  gap touch. Siblings stay side by side (34px apart; 64px between families),
  remarriages get one bar per couple, adopted children a dashed drop.
  When the visible tree is a forest (a family line, Keturunan) x is laid
  out bottom-up (`tidyLayout`): each couple exactly over the middle of its
  children. Leluhur uses `computePedigreeLayout`: father left, mother
  right, dashed "belum diisi" boxes for missing parents, nothing folds.
````

**New**

````markdown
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
  before birth); other parents are panel text (`extraParents`), never a line.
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
````

### 1.8 Frontend notes: folding

**Current**

````markdown
- Wide trees fold: when the tree is over 1.5× the screen, families fold
  into a "N anak" pill from the youngest generation upward until it fits;
  the top two generations and the centred person's line never fold, and
  in-laws fold with their partner. A viewer's own folds are kept per tree
  (localStorage) and switch the automatic folding off.
````

**New**

````markdown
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
````

### 1.9 Frontend notes: the person panel

Until phase 08 the panel groups the redacted `/graph/` payload itself, because `/relatives/` is not redacted by audience
before K15; edit 2.8 replaces this text.

**Current**

````markdown
- Person detail panel calls the `/siblings/` (and equivalent grandparent/
  cousin) derived endpoints rather than recomputing the graph walk in the
  frontend.
````

**New**

````markdown
- The person panel takes its family rows from a derived endpoint or from the
  `/graph/` payload, which is already redacted for this viewer. The grouping
  lives in one `lib/` module with tests, never in a component.
````

### Check

```sh
grep -n "family-chart" CLAUDE.md          # one line: "`family-chart`, D3 or any other tree library; don't add one. ..."
grep -n "wraps family-chart\|lazy-load" CLAUDE.md   # nothing
grep -c "/graph/" CLAUDE.md               # 3
git diff --stat                           # CLAUDE.md only
```

---

## Review rights (phase 04, inside the BE-5 commit)

One edit, in the same commit as the BE-5 code (DECISIONS §11.27).

### R.1 Key business logic: review rights

**Current**

````markdown
- **Review rights**: `Tree.can_review` (owner, or the backup admin while the
  owner has been away 60+ days). Additive evidence (photos, events, sources,
  heritage) is written directly by editors, not through proposals.
````

**New**

````markdown
- **Review rights**: `Tree.can_review` (owner, or the backup admin while the
  owner has been away 60+ days) decides who approves, rejects and reverts.
  One exception: the author of an applied change request may revert it
  themselves for 15 minutes after it was applied
  (`proposals.services.can_self_revert`); after that they get 403. Additive
  evidence (photos, events, sources, heritage) is written directly by
  editors, not through proposals.
````

### Check

```sh
git diff main -- CLAUDE.md    # one changed bullet
```

---

## Part 2 · Data and cues (phase 08 docs commit)

Eight edits in `CLAUDE.md` and one in `PRD.md`: the link and person fields added since phase 01, the kinship engine
(DECISIONS §11.15, spec-kinship §3), `/family/` and `kin`, and the full new-field checklist.

### 2.1 Data model: Person

**Current**

````markdown
    death_date = models.DateField(null=True, blank=True)
    is_living = models.BooleanField(default=True)
````

**New**

````markdown
    death_date = models.DateField(null=True, blank=True)
    birth_order = models.PositiveSmallIntegerField(null=True, blank=True)  # "anak ke-"
    twin_group = models.PositiveSmallIntegerField(null=True, blank=True)   # 1-99, shared by twins; not a position
    is_placeholder = models.BooleanField(default=False)    # a real person not yet identified ("Ayah Rizal")
    is_living = models.BooleanField(default=True)
````

### 2.2 Data model: Relationship

**Current**

````markdown
    start_date = models.DateField(null=True, blank=True)   # marriage date, etc.
    end_date = models.DateField(null=True, blank=True)     # divorce/death
    is_biological = models.BooleanField(default=True)      # parent_child only

    class Meta:
        constraints = [
            models.CheckConstraint(check=~models.Q(person_a=models.F("person_b")), name="no_self_relationship"),
        ]
````

**New**

````markdown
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
````

### 2.3 Key business logic: the kinship engine

**Current**

````markdown
- **Deriving siblings**: given a Person, find all `parent_child` edges where
  they're `person_b`, collect the `person_a` set (their parents), then find all
  other People who share at least one parent in that set. Full sibling = both
  parents shared; half sibling = exactly one shared. Compute this on read, don't
  store it — it will drift out of sync with the underlying edges otherwise.
````

**New**

````markdown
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
````

### 2.4 New-field checklist

**Current**

````markdown
- **New-field checklist**: a new Person field goes, in one commit, into
  `PERSON_FIELDS` (proposals), `TRACKED_FIELDS` (changelog), both person
  serializers (decide who may see it) and the frontend `lib/changes.ts` list.
  A new Relationship field goes into `Relationship.DATA_DEFAULTS`
  (`DATA_FIELDS` follows) and the frontend `RelationshipDataField` with its
  default: proposals, revert, merge and redaction iterate that list, and
````

**New**

````markdown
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
````

### 2.5 API shape: derived family and GEDCOM

**Current**

````markdown
GET        /api/trees/{id}/people/{id}/siblings/   # derived, computed
````

**New**

````markdown
GET        /api/trees/{id}/people/{id}/family/     # derived family of one person, redacted by audience (panel, person page)
GET        /api/trees/{id}/people/{id}/relationship-to/{id}/  # `kin`: how two people are related, structure only
GET        /api/trees/{id}/people/{id}/siblings/ | relatives/  # deprecated: use family/ and graph/
POST       /api/trees/{id}/gedcom/?dry_run=1  # import preview: counts and warnings, nothing written
````

### 2.6 API shape: joining

**Current**

````markdown
GET        /api/join/{code-or-token}/         # preview: tree name, inviter, role only (rate-limited)
````

**New**

````markdown
GET        /api/join/{code-or-token}/         # preview: tree name, inviter, role, family counts and founders (rate-limited)
````

### 2.7 API shape: share links

**Current**

````markdown
GET        /api/share/{token}/summary/        # counts + anonymous outline for the link preview
````

**New**

````markdown
GET        /api/share/{token}/summary/        # cover and link preview: counts, outline, founders (no dates for the living)
POST       /api/share/{token}/join-request/   # signed in: ask to join from a share link, always as Viewer
````

### 2.8 Frontend notes: the person panel

**Current**

````markdown
- The person panel takes its family rows from a derived endpoint or from the
  `/graph/` payload, which is already redacted for this viewer. The grouping
  lives in one `lib/` module with tests, never in a component.
````

**New**

````markdown
- The person panel and the person page's Keluarga tab read `/family/`
  (`api.getFamily`, fetched again when the `/graph/` ETag changes). No graph
  walk for family rows in a component. The public share page has no
  `/family/`: it groups its redacted payload in `lib/share-panel.ts` (over
  `lib/share-family.ts`) and names relations with `lib/kin-path.ts`.
- `lib/gates.ts` `GATES` holds back a mark or word until its data exists. All
  are on since phase 08; a new data-dependent mark starts as `false` there,
  with its legend row hidden.
````

### 2.9 `PRD.md`: parents per kind

In `PRD.md`, "Relationship management", item 14.

**Current**

````markdown
14. A Person can have zero, one, or two `parent_child` edges pointing to them as
    child (supports unknown-parent cases).
````

**New**

````markdown
14. A Person can have up to two birth parents, two adoptive parents and four
    raising parents (asuh) as `parent_child` edges; any of them may be missing
    (supports unknown-parent cases). The tree draws the person under one set of
    parents and lists the others in the detail panel.
````

### Check

```sh
grep -c "cases.json\|/family/" CLAUDE.md                  # 4
grep -n "twin_group\|is_placeholder\|nonbio_kind" CLAUDE.md   # the model, the twins and placeholder bullets
grep -n "zero, one, or two" PRD.md                        # nothing
git diff --stat                                           # CLAUDE.md and PRD.md only
```

---

## Part 3 · UI, design and motion (phase 09 docs commit)

Fourteen edits: the pointer to `DESIGN.md`, the route groups, the landing, noindex, blog and backoffice lines that moved,
and the new section "UI, design and motion (every agent)". The section numbers cited are those of `docs/redesign/DESIGN.md`, which
the same commit copies to the repo root (§2 Colors, §3 Typography, §4 Layout, §9 Components, §10 Motion, §11 The family
tree, §14 Copy).
The definition of done names `QA_PHASE=10`, the number that enforces every check for good; phase 09 itself still gates at
`QA_PHASE=09`, as its file says, and phase 10 is the first to pass at 10.

### 3.1 Introduction

**Current**

````markdown
This file orients Claude Code inside this repo. Read PRD.md first for product
scope; this file is about how to build it.
````

**New**

````markdown
This file orients Claude Code inside this repo. Read PRD.md first for product
scope; this file is about how to build it. Before you touch anything a visitor
sees, read "UI, design and motion (every agent)" below and DESIGN.md.
````

### 3.2 Project structure: route groups

**Current**

````markdown
  app/
    trees/[treeId]/           # tree view page
    trees/[treeId]/person/[id]/  # person detail
  components/
````

**New**

````markdown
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
````

### 3.3 Landing page: server components and islands

**Current**

````markdown
- The landing page is a server component (`components/landing/Landing.tsx`)
  served per language: Indonesian at `/`, English at `/en`. All copy lives in
  `lib/landing-copy.ts`; only the demo, pricing switch, auth-aware links and
  language switch are client components. Keep it that way so crawlers get
  full HTML.
````

**New**

````markdown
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
````

### 3.4 Landing page: share images

**Current**

````markdown
- Metadata (canonical, hreflang, OG/Twitter) comes from `lib/seo.ts`; share
  images are generated by `lib/og-image.tsx`. Set `NEXT_PUBLIC_SITE_URL` to
  the public origin in every environment.
````

**New**

````markdown
- Metadata (canonical, hreflang, OG/Twitter) comes from `lib/seo.ts`; every
  share image is drawn by `ogCard` in `lib/og-image.tsx`, with the bundled
  fonts of `lib/og-fonts/` and the colours of `lib/og-tokens.ts`. Set
  `NEXT_PUBLIC_SITE_URL` to the public origin in every environment.
````

### 3.5 Landing page: noindex

**Current**

````markdown
- Pages with private family data (`/trees`, `/share`, `/join`, `/pay`,
  `/checkout`, `/login`, `/staf`) get an `X-Robots-Tag: noindex` header from
  `next.config.js`. Add any new private route there.
````

**New**

````markdown
- Pages with private family data or only for members (`/trees`, `/share`,
  `/join`, `/pay`, `/checkout`, `/login`, `/akun`, `/staf`) and `/qa` get an
  `X-Robots-Tag: noindex` header from `NOINDEX_PATHS` in `next.config.js`. A
  new private route goes into `(app)` and into that list, sub-paths included.
  Landing, blog and the legal pages stay indexable (gate check `noindex`).
````

### 3.6 Blog: path

**Current**

````markdown
- Backend app `blog/`; the Next pages are server components (`app/blog/`),
````

**New**

````markdown
- Backend app `blog/`; the Next pages are server components (`app/(id)/blog/`),
````

### 3.7 Backoffice: path

**Current**

````markdown
- Staff portal in the Next app (`app/staf/(shell)/`, sidebar layout,
````

**New**

````markdown
- Staff portal in the Next app (`app/(app)/staf/(shell)/`, sidebar layout,
````

### 3.8 Backoffice: the error files

**Current**

````markdown
- Browser errors (`app/error.tsx`, `global-error.tsx`) post to
````

**New**

````markdown
- Browser errors (`app/(app)/error.tsx`, `app/global-error.tsx`) post to
````

### 3.9 Backoffice: ending a support session

**Current**

````markdown
  (`/staf/bantuan/<id>`, read-only, living people redacted).
````

**New**

````markdown
  (`/staf/bantuan/<id>`, read-only, living people redacted, the reason on
  screen). Staff can end it early.
````

### 3.10 API shape: ending a support session

**Current**

````markdown
POST       /api/staff/trees/{id}/support/     {reason} → 30-min Viewer-level support session
````

**New**

````markdown
POST       /api/staff/trees/{id}/support/     {reason} → 30-min Viewer-level support session; support/end/ closes it
````

### 3.11 The new section

It stands between "Backoffice (`/staf`)" and "Dev conventions".

**Current**

````markdown
## Dev conventions

````

**New**

````markdown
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

````

### 3.12 Dev conventions: seeds

**Current**

````markdown
- Seed script: include a fixture that generates a multi-generation, multi-
  marriage test family (at minimum: 2 marriages for one person, one adopted
  child, one unknown-parent case) — the edge cases are the whole point of this
  data model and need to be exercised in dev, not discovered in production.
````

**New**

````markdown
- Seeds: `seed_demo` (Keluarga Besar Rahman and its accounts) and
  `seed_structures` (Uji 1-9: the edge-case families, up to 600 people) are
  the test families; both refuse to run unless `DEBUG`. A new structure goes
  into `people/structures.py`: the edge cases are the whole point of this data
  model and need to be exercised in dev, not discovered in production.
- Frontend tests are `lib/*.test.mjs`, run by Node itself (`npm test`). A
  module they load imports others by relative path with `.ts`, and no JSON,
  React or `@/` alias.
````

### 3.13 Billing rules: where prices live

**Current**

````markdown
  (never the tree API). Prices/limits live only in `billing/plans.py`.
````

**New**

````markdown
  (never the tree API). Prices/limits live only in `billing/plans.py`; after a
  change run `manage.py export_catalog`, which writes `frontend/lib/catalog.json`
  for the pages. Never type a price or a limit into copy.
````

### 3.14 Production: build values

**Current**

````markdown
- `NEXT_PUBLIC_*` values are baked in at image build (`SITE_URL` repo
  variable); the API is same-origin at `/api`. Server-side calls from
````

**New**

````markdown
- `NEXT_PUBLIC_*` values are baked in at image build (repo variables such as
  `SITE_URL`), never `NEXT_PUBLIC_QA`, which opens `/qa`; the API is
  same-origin at `/api`. Server-side calls from
````

### Check

```sh
grep -c "^## UI, design and motion (every agent)" CLAUDE.md                          # 1
grep -nE '`app/(blog|staf|error)' CLAUDE.md                                           # nothing
for p in "app/(id)/blog" "app/(app)/staf/(shell)" "app/(app)/error.tsx" lib/legal-copy.ts lib/og-tokens.ts; do
  test -e "frontend/$p" || echo "missing: $p"; done                                  # nothing
grep -nE "^## (9|10|11|14)\." DESIGN.md    # Components, Motion, The family tree, Copy
```
