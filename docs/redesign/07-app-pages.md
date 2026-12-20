# Phase 07: App pages: the signed-in pages around the tree, paying, and the poster

**Goal.** Rebuild every P0 and P1 page of spec-pages §1 that earlier phases left alone, with their empty, loading and
error states (DECISIONS §12.7): Pohon saya, Akun saya, Anggota, Usulan, Paket & pembayaran, the patungan and checkout
pages, the person page and the poster studio. Each page is built only from the phase 00 primitives under one
`SiteHeader variant="app"`, says what needs the reader first, has at most one filled button, and shows dates, names,
roles, products and history as Indonesian sentences instead of raw fields. The backend gains the small pieces these
pages need (display names, last activity, Indonesian products, anonymous patungan, structured transfer details, print
order options, places codes).

The phase is too big for one session. It ships in six parts; each part is one session, one branch and one PR against
`main`, and a part starts only when the part before it is merged.

| Part | Name | Branch | Tasks | Size | Commits |
|---|---|---|---|---|---|
| A | Data and client types | `redesign/07-app-pages` | 1-7 | M, 1 day | 7 |
| B | Header, Pohon saya, Akun, error screens | `redesign/07-home` | 8-12 | M, 1 day | 5 |
| C | Anggota and Usulan | `redesign/07-members` | 13-16 | L, 1.5 days | 4 |
| D | Paket, patungan, checkout | `redesign/07-billing` | 17-21 | L, 1.5 days | 5 |
| E | The person page | `redesign/07-person` | 22-28 | L, 2 days | 7 |
| F | Poster studio | `redesign/07-print` | 29, 30, 32, 33 (31 is not built: DECISIONS §12.19) | L, 1.5 days | 4 |

- **Depends on:** phases 00 to 06 merged. Used by name: the primitives, `PageHeader`, `DateText`, states,
  `lib/format.ts`, `lib/errors.ts`, `lib/theme.ts`, the QA kit and seed (00); `/graph/` and `api.getGraph` (01);
  `TreeScene`, the engine, `lib/lineage.ts`, `lib/ranks.ts` (02); `PlanMeter`, `UpgradeSheet`, `ThemeChoice`,
  `LanguageChoice`, `WorkspaceTopBar`, the first `usulan` and `anggota` routes (03); `PersonPicker`, `DateInput`,
  `GenderChoice`, the rewritten `PersonForm` (04); `SiteHeader` (`focused`), `Lightbox`, `lib/kin-path.ts`,
  `lib/kin-words.ts`, `lib/family-title.ts`, `backend/silsilah/emails.py`, `backend/accounts/display.py`, the split
  `/pay/[token]` (05); the route groups, `PlanCompare`, `lib/prices.ts`, `lib/catalog.json`, `export_catalog`,
  `lib/legal-copy.ts` (06).
- **Branch:** the table above. Never commit or push to `main`.
- **Files touched** (app routes are under `frontend/app/(app)/` since phase 06):
  - New, backend: `billing/migrations/0003_indonesian_descriptions.py`, `0004_payment_payer_anonymous.py`,
    `0005_printorder_address_options.py`; tests `trees/tests/test_dashboard.py`, `accounts/test_me.py`,
    `people/tests/{test_places,test_media}.py`, `billing/tests/test_patungan_rules.py`, `billing/tests/test_descriptions.py`,
    `proposals/test_emails.py`.
  - New, frontend: `app/(app)/akun/page.tsx`; `components/ui/Breadcrumbs.tsx`; `components/chrome/useMe.tsx`;
    `components/ui/states/TreeState.tsx`; `components/trees/{TreeCard,NeedsYou,WeekInFamily,CreateTreeDialog}.tsx`;
    `components/members/{MembersTab,InvitesTab,SettingsTab,InviteDialog}.tsx`;
    `components/proposals/{DiffRow,HistoryRow}.tsx`;
    `components/billing/{UsageCard,PatunganList,PaymentHistory,PatunganDialog,PayForm,CopyRow}.tsx`;
    `app/(app)/checkout/[orderId]/CheckoutView.tsx`;
    `components/person-page/{PersonHero,FactsList,OverviewTab,RelativesTab,CompareCard,MemoriesTab,HistoryFeed}.tsx`;
    `components/media/UploadDetailsDialog.tsx`; `components/heritage/{VoiceRecorder,AudioPlayer}.tsx`;
    `components/print/{PosterStudio,PosterOptions,PosterSheet,PrintOrderDialog,PrintOrders}.tsx`;
    `components/pages.css`;
    `lib/{history,products,owner-values,image-resize,poster,greeting,plan-rows,life-events,provinces}.ts` and
    `lib/{history,products,poster,greeting,plan-rows,life-events}.test.mjs`; `docs/redesign/shots/07/**`.
  - Changed, backend: `accounts/{display,serializers,views}.py`, `trees/{serializers,views,services}.py`,
    `people/{serializers,views,urls}.py`, `proposals/{serializers,notify}.py`,
    `proposals/management/commands/send_proposal_digest.py`, `billing/{models,plans,serializers,views}.py`,
    `backoffice/views.py` (`print_row` only), `silsilah/settings.py`, `.env.example`.
  - Changed, frontend: the pages `app/(app)/trees/page.tsx`, `trees/[treeId]/{anggota,usulan,billing,print}/page.tsx`,
    `trees/[treeId]/person/[id]/page.tsx`, `pay/[token]/page.tsx`, `checkout/[orderId]/page.tsx`,
    `app/(app)/{error,layout}.tsx`, `app/global-error.tsx`, `app/(app)/staf/(shell)/cetak/page.tsx` (two lines);
    `components/chrome/SiteHeader.tsx`, `components/{TopBar,Providers}.tsx`, `components/ui/states/StateScreen.tsx`,
    `components/workspace/{Workspace,WorkspaceTopBar}.tsx` (Task 15 only),
    `components/tree-view/{TreeScene,TreeCard}.tsx` (Task 29 only), `components/ui/{StatusPill,Lightbox}.tsx` (one
    optional prop each), `components/join/{CodeEntry,MyJoinRequests}.tsx`,
    `components/members/{JoinRequests,InviteCodes}.tsx`, `components/proposals/{ProposalCard,ClaimStrip}.tsx`,
    `components/billing/{PlanCompare,PlanMeter,UpgradeSheet,LockedFeature}.tsx`,
    `components/person-detail/{ProfileCards,ProfilePhotoButton}.tsx`, `components/facts/FactsPanel.tsx`,
    `components/timeline/LifeTimeline.tsx`, `components/comments/Comments.tsx`, `components/media/MediaGallery.tsx`,
    `components/heritage/HeritagePanel.tsx`, `components/places/PlacesPanel.tsx`;
    `lib/{api,types,changes,auth,money,pay-words,legal-copy,i18n,i18n-collab}.ts(x)`, `lib/catalog.json`
    (regenerated), `scripts/check-owner-values.mjs`, `next.config.js`, `qa/routes.mjs`, `app/globals.css` (deletions).
  - Removed: `components/members/MembersPanel.tsx`, `components/proposals/ProposalsPanel.tsx`,
    `components/print/OrderPrintForm.tsx`, `components/relationship-calculator/RelationshipCalculator.tsx`,
    `components/person-detail/PersonDetailPanel.tsx`, `app/(app)/pay/[token]/PayView.tsx`, and by the deletion rule
    (CONTRACTS §11.1) any legacy file whose last importer goes.
- **Size:** L, about 8.5 working days in six sessions, 33 commits.

**What does not change here:** the workspace and its panel (phases 03, 04), except one query parameter and one prop
(Task 15); the share, join and login pages (05); the landing, the legal pages and the 404 (06); reunions, blog and
every `/staf` page (phase 09; only two lines of the print-orders page, Task 30); the OG images (05 drew the patungan
card). `lib/kinship.ts` stays until phase 08. No `CLAUDE.md` edit: the plan puts none in this phase (DECISIONS
§11.26). Expected to look unfinished at the end: the person page's Keluarga tab is an honest flat list (Task 24) until
`/family/` (K15) arrives in phase 08; Reuni keeps its old body under the new header; `TopBar.tsx` is a thin wrapper
for it until phase 09; in-law and step relations show no relation chip until `GATES.kinAffinal` is on (phase 08); the
QA builds show `{{OWNER_…}}` texts and empty bank fields unless the owner's values are in.

## Before you start (every part)

1. Read, in this order: `CLAUDE.md`; `frontend/AGENTS.md`; `docs/redesign/README.md`; `docs/redesign/CONTRACTS.md` (it
   wins on every shared name); this file's header, this section, the rules below, then your part. Then:
   - `docs/redesign/DECISIONS.md` §3.1, §3.4, §3.6, §3.8, §4.5-§4.8, §5.1-§5.8, §6.4, §7.1-§7.3, §9, §10, §11.1 (the
     spec-pages rows), §11.8, §11.10, §11.11, §11.13, §11.16-§11.20, §11.22, §11.28, §11.29, §12.7, §12.9,
     §12.16-§12.18.
   - `docs/redesign/specs/spec-pages.md`: §0 once (skip what is marked VOID), then the §1 sections your part names.
   - `docs/redesign/reference/canvas/BOARDS.md` §1 (fixtures) and the boards your part names; the render of each board
     is `docs/redesign/reference/boards/{Board}.jpg`, its markup `docs/redesign/reference/canvas/{Board}.dc.html`.
     Where a size is not written in a task, read it from that markup and write it with tokens.
   - `docs/redesign/reference/kit/RECIPES.md`: the section of each primitive you use.
2. Next.js 16 docs, in `frontend/node_modules/next/dist/docs/` (read before using the API):
   `01-app/03-api-reference/03-file-conventions/page.md` (params are promises), `…/03-file-conventions/error.md`,
   `…/04-functions/generate-metadata.md`, `…/04-functions/use-search-params.md` (needs a Suspense boundary),
   `…/04-functions/use-router.md`, `01-app/01-getting-started/04-linking-and-navigating.md` ("Native History API"),
   `01-app/01-getting-started/11-css.md` ("Ordering and Merging").
3. Branch from an up-to-date `main`: `git switch main && git pull --ff-only && git switch -c <the part's branch>`.
4. Baseline, before any edit: `cd frontend && npm ci && QA_PHASE=06 npm run qa` ends with `Gate passed.` (the gate
   also runs `npm test`, the typecheck, the migration check and the backend tests, CONTRACTS §9.3). If it fails on
   `main`, stop and describe it in the PR description.
5. Before-shots are taken once, in Part A (Task 1).

**The gate per part.** Task 1 adds every row of this phase (`from` 07), so a full run at `QA_PHASE=07` fails until
Part F is done. Before each commit: `npm test`, `npm run typecheck`, and `python manage.py test <touched apps>` for
backend changes. Before the PR of Parts A to E both must end with `Gate passed.`: `QA_PHASE=06 npm run qa`, and (from
Part B) `QA_PHASE=07 npm run qa -- --only <the rows finished so far>`. Part F ends with the full
`QA_PHASE=07 npm run qa`. Never change a row's `from` or a threshold to get there (CONTRACTS §9.3 rule 2).

| After part | Rows that must pass at `QA_PHASE=07` |
|---|---|
| B | `trees`, `akun` |
| C | + `anggota`, `usulan` |
| D | + `billing`, `pay`, `checkout` |
| E | + `person`, `person-citra` |
| F | every row |

**Rules that bite in this phase:**
- **The dev database holds real families.** Use only the QA stack (`npm run qa:stack`, seed of CONTRACTS §9.4) for
  running, screenshots and fixtures. Never open `backend/db.sqlite3`.
  Every `manage.py` command except `test` connects to the default database, `makemigrations` included, so run it as
  `env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py …`.
- **One filled button per screen state** (§3.8). Lists of equal decisions (Pohon saya with trees, Usulan) have none. A
  dialog or sheet is its own screen. Destructive actions are outline `danger`, never a red fill.
- **A bad outcome is never red** (§3.4): plan limits, rejected proposals, "not the owner" and "not found" use `info`
  or `pending`. `danger` is for system errors, field validation and destructive actions.
- **Touch targets.** 48 px on coarse pointers, 40 only under `(pointer: fine)`. A breadcrumb, a name link in a row and
  a "Salin" button are controls, not running text: give them `min-height: 48px` (40 with a fine pointer) and
  `display: inline-flex`. The `targets` check fails otherwise.
- **Widths** are the three classes of `ui.css`: `.page-content` (1120) for Pohon saya, the person page, Anggota,
  Usulan, Paket and the poster studio; `.page-narrow` (680) for Akun, patungan and checkout (DECISIONS §5.7, the
  boards). The widths in spec-pages §0.2 are void, as are its 640 and 1280 breakpoints: use 760 and 1024.
- **No `toLocale*`, no `Intl.DateTimeFormat` in render.** Dates come from `lib/format.ts`; "now"-dependent text
  (greeting, relative times) is computed after mount, so server and client HTML match.
- **Errors go through `humanizeError`** (`lib/errors.ts`); no `.catch(() => {})` that hides a failed load, and no
  `err.message` in a toast. A failed section never blanks the page.
- **Writes keep their path.** Structural changes go through `ChangeSet` and `commit` (`lib/changes.ts`); only
  `billing.services` changes a plan or an order's state; photos, events, sources and heritage are written directly by
  editors as today.
- **Privacy is the server's.** New fields expose a name and a gender of *accounts* to members only. `PersonSerializer`
  already drops `claimed_by*` for anonymous readers: a new `claimed_by_ref` must be dropped in the same place. The
  public patungan endpoint gives a first name at most, never a username or an e-mail.
- **Owner values.** The production image build fails while any `{{OWNER_` remains (CONTRACTS §8.4), and the owner may
  have supplied the values before phase 06 was merged. Never type a placeholder into a new file: Task 7 moves the
  current text.
- **CSS.** New rules go into `frontend/components/pages.css` (imported in `app/(app)/layout.tsx` after `share.css`),
  one commented block per page, tokens only. Each task deletes the `globals.css` rules of the markup it replaces: list
  the class names the old file used, `grep -rn` each in `frontend/app frontend/components`, and delete a rule only
  when nothing else uses the class.
- **Every key in both languages.** Indonesian below is final copy; English is its literal translation ("Anda" →
  "you"). The word "editor" alone never appears in an Indonesian string (`register` test).

---

# Part A: Data and client types

**Goal.** Give the pages of Parts B to F everything they need from the server, with tests, and put every row of the
phase under the gate. What a person sees changes in three places only: product names, e-mails, and the labels in the
Tempat list (Task 3).

- **Branch:** `redesign/07-app-pages`. **Size:** M, 7 commits.
- **Read:** spec-pages §0.5 "Names", §1.1 "Backend", §1.5 "Product names", §1.6, §1.7, §1.8 "Order", §1.10 "Tempat &
  asal", §1.15; CONTRACTS §6.1, §6.3 (rows 07), §6.5, §8.3, §8.4, §9; `backend/billing/*.py`,
  `backend/trees/serializers.py`, `backend/proposals/{serializers,notify}.py`, `backend/people/serializers.py`.

## Task 1: Rows under the gate and the before-shots (commit 1)

### 1.1 What
The ten rows of this phase exist in the QA kit and the old pages are photographed.

### 1.2 Where
`frontend/qa/routes.mjs`, `docs/redesign/shots/07/before/**`.

### 1.3 How
1. Append to `ROUTES`, in the format of the rows already there, the rows of CONTRACTS §9.5 whose "From" is 07,
   exactly:

   | Id | Path | As | Themes |
   |---|---|---|---|
   | `trees` | `/trees` | `demo` | L, D |
   | `person` | `/trees/{tree}/person/{person:Ahmad Rahman}` | `demo` | L, D |
   | `person-citra` | `/trees/{tree}/person/{person:Ahmad Rahman}` | `citra` | L |
   | `anggota` | `/trees/{tree}/anggota` | `demo` | L |
   | `usulan` | `/trees/{tree}/usulan` | `demo` | L |
   | `billing` | `/trees/{tree}/billing` | `demo` | L |
   | `print` | `/trees/{tree}/print` | `demo` | L |
   | `pay` | `/pay/patungan-rahman` | (none) | L |
   | `checkout` | `/checkout/SIL-8F2KQ7` | `demo` | L |
   | `akun` | `/akun` | `demo` | L, D |

   All have `from: 7` and no `skip`. `trees` alone gets a `before`, because the QA stack gives `demo` ten more trees than the
   board shows (Uji 1-9 of `seed_structures`, "Pohon QA kosong" of the `onboarding` row):
   ```js
   /** The three trees of the board first; `demo` also owns Uji 1-9 and Pohon QA kosong. */
   async before({ context, treeId }) {
     const ids = await Promise.all(["Keluarga Besar Rahman", "Bani Darmo", "Trah Wiryo"].map(treeId));
     await context.addInitScript((v) => localStorage.setItem("silsilah_last_trees", v), JSON.stringify(ids));
   },
   ```
   `treeId` looks a tree up by name for `demo`, who is in all three (check its signature in `qa/fixture.mjs`). The app
   itself never filters a tree out by its name.
2. `cd frontend && QA_PHASE=07 npm run qa -- --before --only trees,person,person-citra,anggota,usulan,billing,print,pay,checkout`
   (`/akun` does not exist yet), then `QA_PHASE=07 npm run qa -- --copy-shots --before --only <the same list>`.

### 1.4 Acceptance
- `docs/redesign/shots/07/before/` holds 18 JPEGs, each 390 x 844 or 1440 x 900; the printed total is under 2 MB.
- `QA_PHASE=06 npm run qa` still ends with `Gate passed.` (the new rows do not run at 06).

### 1.5 Verify
```sh
ls docs/redesign/shots/07/before | wc -l      # 18
cd frontend && QA_PHASE=06 npm run qa
```

## Task 2: Names and shapes of people who act (commit 2)

### 2.1 What
Every payload that names an account by username also carries a `*_ref`: `{"name": "Dewi", "gender": "female"}`, the
display name and the gender of the person that account claimed in this tree (for the square or round initial of
DECISIONS §3.6). Usernames stay for older callers.

### 2.2 Where
`backend/accounts/display.py`, `backend/accounts/serializers.py`, `backend/trees/serializers.py`,
`backend/people/serializers.py`, `backend/proposals/serializers.py`, `backend/billing/serializers.py`,
`backend/trees/tests/test_dashboard.py` (new).

### 2.3 How
1. Append to `backend/accounts/display.py` (phase 05 created it with `display_name(user)`):
   ```python
   from operator import attrgetter

   from rest_framework import serializers


   def claimed_people(tree_id):
       """{user id: the Person they claimed in this tree}."""
       from people.models import Person

       return {
           p.claimed_by_id: p
           for p in Person.objects.filter(tree_id=tree_id, claimed_by__isnull=False).only(
               "id", "name", "title_prefix", "title_suffix", "gender", "claimed_by_id"
           )
       }


   def user_ref(user, person=None):
       """{"name", "gender"} of an account inside one tree: its own name, else the name of the person it
       claimed there, else the username."""
       if user is None:
           return None
       name = user.get_full_name().strip() or (person.name if person else "") or display_name(user)
       return {"name": name, "gender": person.gender if person else ""}


   class UserRefField(serializers.Field):
       """user_ref() of obj.<user>; the tree's claims are read once per response."""

       def __init__(self, user, tree="tree_id", **kwargs):
           kwargs["source"] = "*"
           kwargs["read_only"] = True
           super().__init__(**kwargs)
           self.user_attr, self.tree_path = user, tree

       def to_representation(self, obj):
           user = getattr(obj, self.user_attr)
           if user is None:
               return None
           tree = self.context.get("tree")
           tree_id = tree.id if tree is not None else attrgetter(self.tree_path)(obj)
           claims = self.context.setdefault("_claims", {})
           if tree_id not in claims:
               claims[tree_id] = claimed_people(tree_id)
           return user_ref(user, claims[tree_id].get(user.id))
   ```
2. Add the fields (each also to the serializer's `Meta.fields`; they are read-only):

   | Serializer | Field = `UserRefField(...)` |
   |---|---|
   | `trees.InvitationSerializer` | `invited_by_ref = ("invited_by")` |
   | `trees.TreeMembershipSerializer` | `user_ref = ("user")`; plus `person` and `person_name` (below) |
   | `trees.JoinRequestSerializer` | `user_ref = ("user")`; plus `person_hint` (below) |
   | `trees.TreeSerializer` | `backup_owner_ref = ("backup_owner", tree="id")`; plus `my_person_name` (below) |
   | `people.PersonChangeLogSerializer` | `changed_by_ref = ("changed_by", tree="person.tree_id")` |
   | `people.CommentSerializer` | `author_ref = ("author", tree="person.tree_id")` |
   | `people.PersonFactSerializer`, `people.HeritageItemSerializer` | `created_by_ref = ("created_by", tree="person.tree_id")` |
   | `people.ShareLinkSerializer` | `created_by_ref = ("created_by")` |
   | `proposals.ChangeRequestSerializer` | `author_ref`, `reviewed_by_ref`, `reverted_by_ref` |
   | `proposals.ChangeRequestCommentSerializer` | `author_ref = ("author", tree="request.tree_id")` |

   `TreeSerializer` has no `"tree"` in its context: `tree="id"` reads the tree itself.
3. `PersonSerializer`: `claimed_by_ref = serializers.SerializerMethodField()` returning
   `user_ref(obj.claimed_by, obj)`; in `to_representation`, where `claimed_by` and `claimed_by_username` are popped
   for `role is None`, also pop `claimed_by_ref`. `PublicPersonSerializer` gets nothing. If phase 03 already added
   `claimed_by_name`, keep it.
4. `TreeMembershipSerializer`: `person` and `person_name` from the same claims: two `SerializerMethodField`s that read
   `claimed_people(obj.tree_id)` through `self.context.setdefault("_claims", {})` (write one helper in the
   serializer); `person_name` = `f"{title_prefix} {name}".strip()` + `", {title_suffix}"` when there is a suffix, or
   `None`. `get_my_person_name` on `TreeSerializer`: the same string for the requester's person (one query shared with
   `get_my_person`: fetch `id, name, title_prefix, title_suffix` once and cache it on `obj._my_person`).
5. `JoinRequestSerializer.get_person_hint(obj)`: `""` without a person; else, over non-archived relatives, the first
   that applies: parents (`parent_child` edges with `person_b = person`, ordered by id, at most 2) →
   `"anak {a} & {b}"` or `"anak {a}"`; one spouse edge (lowest id) → `"istri {name}"` when the person is female,
   `"suami {name}"` when male, else `"pasangan {name}"`; else `""`.
6. `UserSerializer`: `gender = SerializerMethodField()`: the gender of the first person (lowest id) the account
   claimed in any tree, `""` when none.

### 2.4 Acceptance
`backend/trees/tests/test_dashboard.py`, class `DisplayRefTests(APITestCase)`:
- `test_member_ref_uses_first_name_then_person_then_username`: three members (first name "Budi"; no first name but a
  claimed person "Citra", female; neither) give `{"name": "Budi", …}`, `{"name": "Citra", "gender": "female"}`, the
  username.
- `test_member_person_name_has_titles`: claimed person `name="Dewi Rahman"`, `title_suffix="S.Pd."` →
  `"Dewi Rahman, S.Pd."`.
- `test_join_request_hint`: a person with a husband "Budi" and no parents → `"istri Budi"`; with parents → `"anak …"`.
- `test_public_payload_has_no_account_refs`: `GET /api/share/{token}/` contains neither `claimed_by_ref` nor `_ref`
  keys (`assertNotIn("_ref", res.content.decode())`).
- `test_refs_do_not_add_queries_per_row`: listing 10 members costs the same number of queries as listing 3
  (`CaptureQueriesContext`).

### 2.5 Verify
```sh
cd backend && .venv/bin/python manage.py test trees people proposals accounts
```

## Task 3: Last activity, own name, place kinds (commit 3)

### 3.1 What
Three small API changes of CONTRACTS §6.3: `last_activity_at` on trees, `PATCH /api/auth/me/`, codes instead of
English labels in `/places/`.

### 3.2 Where
`backend/trees/{views,serializers}.py`, `backend/accounts/views.py`, `backend/people/views.py` (`PlacesView`),
`backend/trees/tests/test_dashboard.py`, `backend/accounts/test_me.py` (new), `backend/people/tests/test_places.py`
(new), `frontend/components/places/PlacesPanel.tsx`, `frontend/lib/i18n-collab.ts`.

### 3.3 How
1. `TreeViewSet.get_queryset`: annotate before `.order_by`:
   ```python
   latest = ChangeRequest.objects.filter(tree=OuterRef("pk")).order_by("-created_at").values("created_at")[:1]
   … .annotate(last_activity_at=Greatest("created_at", Coalesce(Subquery(latest), "created_at")))
   ```
   (`from django.db.models.functions import Coalesce, Greatest`; import `ChangeRequest` inside the method, as the file
   does for cross-app imports). `TreeSerializer`: `last_activity_at = SerializerMethodField()` returning
   `getattr(obj, "last_activity_at", None) or obj.created_at` (create and takeover responses have no annotation).
2. `MeView.patch`: a `ProfileNameSerializer(serializers.Serializer)` with `first_name = CharField(max_length=150)` and
   `last_name = CharField(max_length=150, allow_blank=True, required=False)` (both trimmed by DRF); save with
   `update_fields` of what was sent; answer `UserSerializer(request.user).data`. Nothing else can be changed there.
3. `PlacesView`: `add(e.place, e.person, e.type, e.date)`; the person fields use `"birth"`, `"origin"`, `"death"`,
   `"burial"`.
4. `PlacesPanel.tsx`: show `t("places.kind." + e.kind)`. Keys (ID · EN): `birth` lahir · born; `marriage` menikah ·
   married; `death` wafat · died; `education` pendidikan · education; `career` pekerjaan · work; `residence` tinggal ·
   lived; `immigration` merantau · moved away; `military` dinas militer · military service; `religious` keagamaan ·
   religious; `other` peristiwa lain · other event; `origin` kampung asal · home village; `burial` dimakamkan ·
   buried.

### 3.4 Acceptance
- `test_dashboard.TreeActivityTests`: a tree without requests answers its `created_at`; with a request created later
  answers that time; `list(TreeViewSet queryset)` evaluated alone is one query for 3 trees and for 8
  (`assertNumQueries(1)`).
- `test_me`: PATCH changes the two names and returns `display_name`; `username`, `email`, `is_staff` sent in the body
  are ignored; an empty `first_name` is 400; anonymous is 401.
- `test_places`: an `immigration` event gives `kind == "immigration"`; a birthplace gives `"birth"`; every `kind` in a
  response is one of the twelve codes above.
- `grep -n '"Home village"\|get_type_display' backend/people/views.py` prints nothing.

### 3.5 Verify
```sh
cd backend && .venv/bin/python manage.py test trees accounts people && cd ../frontend && npm test && npm run typecheck
```

## Task 4: Products in Indonesian (commit 4)

### 4.1 What
Products have Indonesian names in the catalog, in old payment descriptions and in both languages on the client
(spec-pages §1.5 "Product names").

### 4.2 Where
`backend/billing/plans.py`, `backend/billing/migrations/0003_indonesian_descriptions.py`,
`backend/billing/tests/test_descriptions.py`, `frontend/lib/catalog.json`, `frontend/lib/products.ts`,
`frontend/lib/products.test.mjs`.

### 4.3 How
1. `Product.name` values and the book's `note` in `plans.py`:

   | Code | Old name | New name (= ID label) | EN label |
   |---|---|---|---|
   | `keluarga_year` | Keluarga · 1 year | Keluarga · 1 tahun | Keluarga · 1 year |
   | `keluarga_month` | Keluarga · 1 month | Keluarga · 1 bulan | Keluarga · 1 month |
   | `warisan` | Warisan · lifetime | Warisan · seumur hidup | Warisan · lifetime |
   | `paguyuban_500_year` | Paguyuban 500 · 1 year | Paguyuban 500 · 1 tahun | Paguyuban 500 · 1 year |
   | `paguyuban_2000_year` | Paguyuban 2000 · 1 year | Paguyuban 2000 · 1 tahun | Paguyuban 2000 · 1 year |
   | `paguyuban_plus_year` | Paguyuban Plus · 1 year | Paguyuban Plus · 1 tahun | Paguyuban Plus · 1 year |
   | `poster_a2` | Family tree poster · A2 | Poster pohon keluarga · A2 | Family tree poster · A2 |
   | `poster_a1` | Family tree poster · A1 | Poster pohon keluarga · A1 | Family tree poster · A1 |
   | `poster_a1_framed` | Family tree poster · A1, framed | Poster pohon keluarga · A1 berbingkai | Family tree poster · A1, framed |
   | `book` | Family book · hardcover | Buku silsilah · sampul keras | Family book · hardcover |

   Book note: `Kami menyusun tata letak dan mengirim contoh untuk disetujui dulu.`
2. Migration (data only; `dependencies = [("billing", "0002_print_orders")]`):
   ```python
   """Payment descriptions start with the product's name: the old English names become the Indonesian ones."""
   import re

   from django.db import migrations

   NAMES = [  # longest first: "… A1" is the start of "… A1, framed"
       ("Family tree poster · A1, framed", "Poster pohon keluarga · A1 berbingkai"),
       ("Family tree poster · A1", "Poster pohon keluarga · A1"),
       ("Family tree poster · A2", "Poster pohon keluarga · A2"),
       ("Family book · hardcover", "Buku silsilah · sampul keras"),
       ("Paguyuban 2000 · 1 year", "Paguyuban 2000 · 1 tahun"),
       ("Paguyuban Plus · 1 year", "Paguyuban Plus · 1 tahun"),
       ("Paguyuban 500 · 1 year", "Paguyuban 500 · 1 tahun"),
       ("Keluarga · 1 month", "Keluarga · 1 bulan"),
       ("Keluarga · 1 year", "Keluarga · 1 tahun"),
       ("Warisan · lifetime", "Warisan · seumur hidup"),
   ]
   PREFIX = r"^((?:Patungan |\d+× )?)"


   def rename(text, pairs):
       for old, new in pairs:
           out, n = re.subn(PREFIX + re.escape(old), lambda m: m.group(1) + new, text)
           if n:
               return out
       return text


   def _run(apps, pairs):
       Payment = apps.get_model("billing", "Payment")
       for p in Payment.objects.only("id", "description").iterator():
           new = rename(p.description, pairs)[:200]
           if new != p.description:
               Payment.objects.filter(pk=p.pk).update(description=new)


   def forwards(apps, schema_editor):
       _run(apps, NAMES)


   def backwards(apps, schema_editor):
       _run(apps, sorted(((new, old) for old, new in NAMES), key=lambda x: -len(x[0])))
   ```
   with `operations = [migrations.RunPython(forwards, backwards)]`.
3. `cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py export_catalog`
   (phase 06) rewrites `frontend/lib/catalog.json`.
4. `frontend/lib/products.ts`: `productLabel(code: string, locale: Locale, fallback = code): string` from one
   `Record<string, { id: string; en: string }>` with the table's labels; unknown codes return `fallback` (callers pass
   the stored description). In phase 05's `lib/pay-words.ts` replace the lookup in the `PLAN` map by
   `productLabel(code, "id", product_name)`, imported from `./products.ts`, and delete the map; `lib/pay-words.test.mjs`
   stays green unchanged.
5. Any backend or frontend test that names an old product string is updated to the new one, nothing else.

### 4.4 Acceptance
- `grep -nE "1 year|1 month|lifetime\"|Family (tree|book)" backend/billing/plans.py frontend/lib/catalog.json` prints
  nothing but comments.
- `test_descriptions` (load the migration with
  `importlib.import_module("billing.migrations.0003_indonesian_descriptions")`): `rename` on
  `"Patungan Keluarga · 1 year — Pohon"`, `"2× Family tree poster · A1, framed — Pohon"`,
  `"Keluarga · 1 year (hadiah: mitra)"` and a tree named "Keluarga · 1 year" after the dash
  (`"Warisan · lifetime — Keluarga · 1 year"` keeps the tree name); reversing gives the input back.
- `products.test.mjs`: every product code in `catalog.json` (read with `fs`) has both labels; the ID label equals the
  catalog name; an unknown code returns the fallback.

### 4.5 Verify
```sh
cd backend && .venv/bin/python manage.py test billing && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py export_catalog && git diff --exit-code ../frontend/lib/catalog.json
cd ../frontend && npm test
```
(the `git diff` is run after `git add`, so it compares with what you are about to commit)

## Task 5: Patungan rules, transfer details, print order options (commit 5)

### 5.1 What
Anonymous contributions; the last contribution may be below the minimum; the owner's first name on the public page;
the open patungan's link for members; structured transfer details; the new print-order fields (spec-pages §1.6-§1.8).

### 5.2 Where
`backend/billing/{models,serializers,views}.py`, migrations `0004_payment_payer_anonymous.py` and
`0005_printorder_address_options.py`, `backend/billing/tests/test_patungan_rules.py`, `backend/backoffice/views.py`
(`print_row`), `backend/silsilah/settings.py`, `backend/.env.example`.

### 5.3 How
1. `Payment.payer_anonymous = models.BooleanField(default=False)` (0004). `PrintOrder`:
   `province = CharField(max_length=60, blank=True)`, `district = CharField(max_length=80, blank=True)` (kecamatan),
   `village = CharField(max_length=80, blank=True)` (kelurahan/desa), `options = JSONField(default=dict, blank=True)`
   (0005). Make both with
   `env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations billing -n <name>`.
2. Names: `ANON = "Tanpa nama"` in `serializers.py`. `PatunganSerializer.get_contributors` uses
   `ANON if c.payer_anonymous or not c.payer_name else c.payer_name`. `PaymentSerializer.payer_name` becomes a method
   field with the same rule (the owner's history and the public status page show "Tanpa nama"; the staff list keeps
   the real name for reconciling transfers).
3. `PatunganSerializer` adds `created_by_name`: `obj.created_by.first_name.strip()` or `""`. Nothing else of the
   account.
4. `ContributionSerializer`: `anonymous = BooleanField(default=False)`,
   `name = CharField(max_length=120, required=False, allow_blank=True)`, `amount = IntegerField(min_value=1)`;
   `validate()` raises `{"name": ErrorDetail("Wajib diisi.", code="required")}` when not anonymous and the name is
   blank. In `PatunganContributeView.post`, after `remaining`:
   ```python
   amount = ser.validated_data["amount"]
   if amount < MIN_CONTRIBUTION and amount != remaining:
       raise ValidationError({"amount": [ErrorDetail(f"Minimal Rp {MIN_CONTRIBUTION:,}".replace(",", "."), code="min_value")]})
   amount = min(amount, remaining)
   ```
   and pass `payer_anonymous=ser.validated_data["anonymous"]`.
5. `TreeBillingView`: add `"open_patungan"`: the token of the newest open patungan or `None`, for every member (anyone
   holding the link may chip in; the list with amounts stays owner-only).
6. Settings (all `env(..., "")`): `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `QRIS_IMAGE_URL`,
   `PAYMENT_WHATSAPP`; `BANK_TRANSFER_INSTRUCTIONS`'s default becomes `""` (it stays as an optional note).
   `PaymentStatusView` adds `"manual"`: `{"bank", "account_number", "holder", "qris_url", "whatsapp"}` from them when
   `p.provider == "manual"`, else the same keys with `""`. `CatalogView` adds
   `data["contact_whatsapp"] = settings.PAYMENT_WHATSAPP`. `.env.example`: replace the `BANK_TRANSFER_INSTRUCTIONS`
   example by the five names with empty values and one comment line ("Shown on the checkout page for manual transfers;
   PAYMENT_WHATSAPP is digits only, 62…").
7. `PrintOrderSerializer.Meta.fields` adds `province`, `district`, `village`, `options`; `validate_options` accepts
   only a dict with the keys of Task 29's `PosterQuery`
   (`isi, dari, gen, ukuran, arah, judul, sub, tahun, foto, panggilan, qr`), each value a string of at most 80
   characters. Backoffice `print_row` returns the four fields.

### 5.4 Acceptance
`test_patungan_rules` (with `MIDTRANS_SERVER_KEY=""`):
- remaining 5.000: posting 5000 answers 201 with a payment of 5000; posting 4000 answers 400 with code `min_value`;
  with remaining 99.000 posting 5000 answers 400.
- anonymous with an empty name is accepted; the public contributors list and the owner's payments show "Tanpa nama";
  the real name appears in neither body. Not anonymous with an empty name is 400 on `name`.
- `created_by_name` is the first name; a creator without one gives `""` and the username is nowhere in the public
  body.
- `open_patungan` is the token for an editor, `None` after cancelling; `patungan` is absent for an editor.
- with the five settings set, `/api/payments/{order}/` returns them under `manual`; for a Midtrans payment all five
  are `""`.
- an order with `options={"ukuran": "a2"}` round-trips; an unknown key is 400.

### 5.5 Verify
```sh
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test billing backoffice
```

## Task 6: E-mails on the one template (commit 6)

### 6.1 What
The five e-mails of `proposals/notify.py` use `silsilah.emails.send_email` (DECISIONS §11.22), display names, the role
words of §11.16 and links that open the right page. A new e-mail tells the owner that someone wants to join.

### 6.2 Where
`backend/proposals/notify.py`, `backend/trees/joining.py` (the place that creates a pending `JoinRequest`),
`backend/proposals/test_emails.py` (new).

### 6.3 How
`_send` and `send_mail` go; each function returns `send_email([address], subject, paragraphs, button)`. `{x}` are
`display_name(user)`, dates `{d} {month} {yyyy}` with an Indonesian month table (a 12-item tuple in the file).

| Function | Subject | Paragraphs | Button |
|---|---|---|---|
| `digest` | `{n} usulan menunggu di {tree}` | `Halo {name},` · `Ada {n} usulan perubahan di pohon "{tree}" yang menunggu persetujuan Anda, yang terlama sejak {date}.` | `Tinjau usulan` → `{FRONTEND_URL}/trees/{id}/usulan` |
| `join_requested(join_request)` (new) | `{name} ingin bergabung ke {tree}` | `Halo {owner},` · `{name} ingin bergabung ke pohon "{tree}" sebagai {role}.` and, with a person, `Dia mengaku sebagai {person}.` · `Permintaan ini menunggu persetujuan Anda.` | `Tinjau permintaan` → `/trees/{id}/anggota` |
| `takeover_requested` | `{backup} meminta menjadi admin {tree}` | `Halo {owner},` · `Anda belum membuka pohon "{tree}" selama {n} hari. Admin cadangan, {backup}, meminta untuk mengambil alih sebagai admin.` · `Jika Anda masih ingin mengelola pohon ini, cukup buka pohonnya dalam {days} hari dan permintaan ini otomatis batal.` | `Buka pohon` → `/trees/{id}` |
| `takeover_done` | `{owner} sekarang admin {tree}` | `Halo {name},` · `{owner} sekarang menjadi admin pohon "{tree}". Anda tetap anggota pohon ini dan tidak ada data yang dihapus.` | `Buka pohon` |
| `invite_code` | `{name} mengundang Anda ke pohon keluarga {tree}` | `Halo,` · `{name} mengundang Anda bergabung ke pohon keluarga "{tree}" di Jejak Silsilah sebagai {role}.` · `Kode undangan: {code}. Kode ini hanya bisa dipakai sekali.` | `Buka undangan` → `/join/{code}` |
| `added_to_tree` | `Anda ditambahkan ke pohon keluarga {tree}` | `Halo {name},` · `{inviter} menambahkan Anda ke pohon keluarga "{tree}" sebagai {role}.` | `Buka pohon` |

`{role}` = "Kontributor" or "Pembaca". In `joining.py`, the `JoinRequest.objects.update_or_create(...)` call that
makes the pending request (and phase 05's share-link variant, if it has its own call) keeps its second return value:
`req, created = …`, and `if created: transaction.on_commit(lambda: notify.join_requested(req))`. A repeated request
updates the row and sends nothing.

### 6.4 Acceptance
- `test_emails`: the digest body contains `/trees/{id}/usulan`; the join mail contains `/trees/{id}/anggota` and goes
  to the owner only; the invitation says "Pembaca"; no body contains "penonton", "kontributor" in lower case, or "—
  Silsilah".
- `grep -n "send_mail\|penonton" backend/proposals/notify.py` prints nothing. Existing tests that assert old subjects
  are updated to the table.

### 6.5 Verify
```sh
cd backend && .venv/bin/python manage.py test proposals trees
```

## Task 7: Client types, API calls and the owner's values (commit 7)

### 7.1 What
The client knows the new fields, a photo's caption and date can be changed after the upload, and the few owner-supplied
texts the app shows come from one module.

### 7.2 Where
`frontend/lib/{types,api,owner-values}.ts`, `frontend/lib/legal-copy.ts` (its `OWNER` only),
`frontend/scripts/check-owner-values.mjs` (one message), `frontend/next.config.js`,
`backend/people/{urls,views}.py`, `backend/people/tests/test_media.py` (new).

### 7.3 How
1. `lib/types.ts`: `interface UserRef { name: string; gender: string }`; `User.gender?: string`;
   `Tree.last_activity_at?: string`, `Tree.my_person_name?: string | null`, `Tree.backup_owner_ref?: UserRef | null`;
   `Person.claimed_by_ref?: UserRef | null`; `*_ref?: UserRef | null` on `Invitation`, `Membership` (`user_ref`,
   `person: number | null`, `person_name: string | null`), `JoinRequest` (`user_ref`, `person_hint: string`),
   `ChangeLogEntry`, `Comment`, `PersonFact`, `HeritageItem`, `ShareLink`, `ChangeRequest` (three),
   `ChangeRequestComment`; `Patungan.created_by_name: string`; `TreeBilling.open_patungan: string | null`;
   `PaymentStatus.manual: { bank: string; account_number: string; holder: string; qris_url: string; whatsapp: string }`;
   `Catalog.contact_whatsapp?: string`; `PrintOrder` gains `province`, `district`, `village: string` and
   `options: Record<string, string>`.
2. `lib/api.ts`: `updateMe: (body: { first_name: string; last_name: string }) => request<User>("/auth/me/", PATCH)`;
   `contribute`'s body gains `anonymous?: boolean` and `name` becomes optional; `uploadMedia` gains an optional last
   argument `onProgress?: (fraction: number) => void`: with it the call uses `XMLHttpRequest` (`upload.onprogress`,
   `loaded / total`), the same headers, and rejects with the same `ApiError` shape (reuse the parsing function
   `request()` uses; export nothing new). `updateMedia(treeId, personId, mediaId, body: { caption: string; event_date:
   string | null })` (PATCH, returns `MediaItem`). The route has no PATCH today; in `backend/people/urls.py`:
   `media_detail = MediaItemViewSet.as_view({"patch": "partial_update", "delete": "destroy"})`. `TreeScopedMixin`
   already keeps writes to Kontributor and up, but in an approval-mode tree its `check_can_change` would refuse a
   Kontributor the photo they just uploaded (`MediaItem` stores no uploader). So `MediaItemViewSet` in
   `backend/people/views.py` gains:
   ```python
   def perform_update(self, serializer):
       # Filling in empty details is adding; changing written ones follows the usual rule. The file itself never
       # changes here: a new image would pass by the storage limit.
       item = serializer.instance
       if item.caption or item.event_date:
           self.check_can_change(item)
       serializer.validated_data.pop("image", None)
       serializer.save()
   ```
3. `lib/owner-values.ts` (new): `export const OWNER = { shippingRule, deliveryEstimate, refundPolicy, paymentMethods }`, the
   four entries cut unchanged, each still `{ id, en }`, from the `OWNER` object of `lib/legal-copy.ts` (phase 06): the owner's
   sentences if they are filled in, otherwise the `{{OWNER_…}}` texts. In `lib/legal-copy.ts` add
   `import { OWNER as APP_OWNER } from "./owner-values.ts";` and, where the four entries stood, `...APP_OWNER,`. Its own `OWNER`
   keeps all 16 values, so `legal.ts`, `legal.test.mjs` and `LegalPage.tsx` do not change. Extend the comment above it: the
   four app values are edited in `lib/owner-values.ts`. App code imports `OWNER` from `@/lib/owner-values`, never from
   `legal-copy` (the legal texts would come into the bundle), and reads `OWNER.shippingRule[locale]`.
   In `scripts/check-owner-values.mjs` the last message names both files: "Fill them in frontend/lib/legal-copy.ts and
   frontend/lib/owner-values.ts (docs/redesign/OWNER-INPUTS.md Part B).".
4. `next.config.js` `NOINDEX_PATHS`: add `/akun`.

### 7.4 Acceptance
- `npm run typecheck` passes; `npm test` passes.
- `grep -rn "OWNER_SHIPPING_RULE\|OWNER_DELIVERY_ESTIMATE\|OWNER_REFUND_POLICY\|OWNER_PAYMENT_METHODS" frontend/lib frontend/components frontend/app`
  prints lines of `lib/owner-values.ts` only (none when the owner's values are in).
- The legal pages and the landing render the same text as before (compare `/ketentuan` and `/` before and after);
  `node scripts/check-owner-values.mjs` lists the same names as before.
- `people.tests.test_media`: a Kontributor's `PATCH …/people/{id}/media/{pk}/` with `{"caption": "Pernikahan 1962",
  "event_date": "1962-06-10"}` answers 200 and both values are stored; a Pembaca's answers 403 and changes nothing;
  an `image` sent along is ignored; in an approval-mode tree the Kontributor's first PATCH answers 200 and a second one,
  over written details, 403.

### 7.5 Verify
```sh
cd backend && .venv/bin/python manage.py test people
cd ../frontend && npm test && npm run typecheck && QA_PHASE=06 npm run qa     # "Gate passed."
```

---

# Part B: Header, Pohon saya, Akun, error screens

**Goal.** One signed-in header on every app page outside the workspace, a home page that says what needs the reader, a
place to set one's own name, and calm screens for everything that can fail.

- **Branch:** `redesign/07-home`. **Size:** M, 5 commits. **Boards:** Pohon-saya 1-7, Kesalahan 3-7, Fondasi (header).
- **Read:** spec-pages §0.1 (`app`), §0.7, §1.1, §1.12, §1.15; BOARDS §9 intro, §9.1, §9.4; RECIPES "Menu and
  popover", "Empty state", "Chip", "Skeleton", "RadioCard".

## Task 8: The app header, breadcrumbs and one `me` (commit 1)

### 8.1 What
`SiteHeader variant="app"`, `Breadcrumbs`, and a `useMe()` context, so a page loads the account once.

### 8.2 Where
`frontend/components/chrome/{SiteHeader,useMe}.tsx`, `frontend/components/ui/Breadcrumbs.tsx`,
`frontend/components/{TopBar,Providers}.tsx`, `frontend/components/pages.css` (new), `frontend/app/(app)/layout.tsx`
(import), `frontend/app/qa/…` gallery (wherever phase 06 moved it), `frontend/lib/i18n.tsx`.

### 8.3 How
1. `useMe.tsx`: `MeProvider` (mounted in `Providers`, inside `FeedbackProvider`) and
   `useMe(): { me: User | null; loading: boolean; refresh(): Promise<void> }`. It calls `api.me()` on the first
   `useMe()` mount when a token exists (not in the provider's own mount: public pages must not call it), shares one
   in-flight promise, and clears on `clearToken()` (listen to a `silsilah:auth` window event that `lib/auth.ts`
   `setToken`/`clearToken` dispatch). If phase 03 or 04 already has such a hook for the workspace, export that one
   under this name instead of writing a second. `setToken` and `clearToken` dispatch `silsilah:auth` in every case; phase 08's
   `lib/useFamily.ts` listens to it.
2. `SiteHeader` props for this variant: `{ variant: "app"; back?: { label: string; href: string } }`. Markup:
   `<header className="site-header is-app" data-testid="site-header">`, sticky, `z-index: var(--z-sticky)`, 64 px from
   1024, 56 below, `--surface`, 1 px `--border` bottom; inner row = `.page-content` width and padding,
   `justify-content: space-between`, gap 16.
   - Left: from 1024, or without `back`: `Wordmark` linking to `/trees` with
     `aria-label="Jejak Silsilah, Pohon saya"`. Below 1024 with `back`: a 48 px link, `chevron-left` 20 + the label,
     16/600, one line with ellipsis, padding `0 8px 0 4px`.
   - Right: the account button, `aria-label="Akun: {name}"`, `aria-haspopup="menu"`, 40 px tall with a fine pointer,
     48 otherwise: a 32 px `Avatar` with the account's initial (`person={{ name, gender: me.gender }}`), from 760 also
     the first name 16/600 and `chevron-down` 20. While loading: the avatar shape in `--surface-2`.
   - Menu (`components/ui/Menu.tsx`), in this order: a head with the display name 16/600 and the e-mail 14 `--muted`;
     `home` "Pohon saya" → `/trees`; `user` "Akun saya" → `/akun`; the "Bahasa" row
     (`LanguageChoice variant="segmented"`); the "Tema" row (`ThemeChoice`); for staff `gauge` "Backoffice" → `/staf`;
     a separator; `log-out` "Keluar" (danger text; today's `handleLogout`). No language or theme control in the bar
     itself.
3. `Breadcrumbs({ items }: { items: { label: string; href?: string }[] })`:
   `<nav aria-label="Lokasi halaman" className="crumbs">` with an `<ol>`; links 14/20, `--link`, underlined (offset
   3), `min-height: 48px` (40 fine pointer); separators " / " `aria-hidden`; the last item `aria-current="page"`,
   `--ink`, 600. A label longer than 32 characters is cut with an ellipsis by CSS (`max-width: 32ch`) and has a
   `title`. Hidden below 1024, where the header's `back` does the job. It sits at the top of the page's `<main>`, with
   no gap larger than 8 above the title block.
4. `TopBar.tsx` becomes a wrapper for the page not rebuilt here (reunions): same props; it renders
   `<SiteHeader variant="app" back={…} />` and, from 1024, its `context` node under the header inside `.page-content`;
   `actions` render at the right of that row. Delete its own menu. `ThemeToggle.tsx` and `LangToggle.tsx` lose this
   importer: delete each that has none left.
5. `pages.css`: the header block and `.crumbs`. Page frame used by every page of this phase: `.app-page` = `<main>`
   with `.page-content` or `.page-narrow`, padding-block `48px 64px` (24 and
   `calc(64px + env(safe-area-inset-bottom))` under 760), `display: flex; flex-direction: column; gap: 32px` (24 under
   760). From 1024, a page with breadcrumbs has 24 px top padding.
6. Show the app header and `Breadcrumbs` in the `/qa` gallery.

### 8.4 Acceptance
- `/trees` at 1440: the left edge of the wordmark and the right edge of the account button line up (±1 px) with the
  content column; at 390 the header is 56 tall.
- The network log of `/trees` shows one `GET /auth/me/`.
- `grep -rln "components/TopBar" frontend/app frontend/components` prints only pages Parts B to F have not rebuilt yet
  and reunions (by the end of Part F: reunions only).

### 8.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=06 npm run qa -- --only qa-gallery
```

## Task 9: Error screens and tree states (commit 2)

### 9.1 What
`error.tsx`, `global-error.tsx` and the "no access", "not found" and "offline" states in the words of spec-pages
§1.12.

### 9.2 Where
`frontend/app/(app)/error.tsx`, `frontend/app/global-error.tsx`,
`frontend/components/ui/states/{StateScreen,TreeState}.tsx`, `frontend/lib/i18n.tsx`.

### 9.3 How
1. `StateScreen` gains `icon?: LucideIcon` and `tone?: "info" | "pending" | "danger"` (default `info`): a 48 px
   square, radius `--r-md`, the tone's tint, edge (1 px) and text colours, the icon 24; with an icon the motif is not
   drawn.
2. Keys `state.*` (ID; EN literal):

   | Key | Title | Body |
   |---|---|---|
   | `state.error` | Maaf, halaman ini gagal dimuat | Kami sudah mencatat masalahnya. Data keluarga Anda aman. |
   | `state.stale` | Memuat versi terbaru… | Jejak Silsilah baru saja diperbarui. |
   | `state.noAccess` | Anda belum punya akses ke pohon ini | Minta kode undangan kepada pemilik pohon. |
   | `state.noTree` | Pohon tidak ditemukan | Mungkin pohon ini sudah dihapus oleh pemiliknya. |

   (each as `.title` and `.body`), plus `state.toTrees` "Ke Pohon saya", `state.haveCode` "Punya kode? Gabung". The
   offline words exist since phase 00: title `state.offline`, body `state.offlineBody`.
3. `error.tsx` (a client component; `error.md`): keep `reloadForStaleBuild` and `reportError`. Header
   `SiteHeader variant="focused"`. Error: the motif, filled "Coba lagi" (calls the reset function the file already
   receives; check its name in `error.md`), text link "Ke Pohon saya" → `/trees`. Stale build: the `state.stale` text
   with a 16 px spinner, no buttons. `locale` comes from `useI18n()`, which the `(app)` layout provides above the
   error boundary.
4. `global-error.tsx`: the same Indonesian copy, system font stack, literal light colours (`EXEMPT` allows them):
   background `#EDF1E7`, text `#14201A`, body text `#34433A`, button `#175A3E` on `#FFFFFF`, 48 px tall, radius 10,
   "Muat ulang". Set `lang="id"` and `data-theme="light"`.
5. `TreeState({ error, onRetry })`: 403 → `state.noAccess` with filled "Ke Pohon saya" and text "Punya kode? Gabung" →
   `/join`; 404 → `state.noTree` with filled "Ke Pohon saya"; a network failure (`ApiError.status === 0` or a
   `TypeError` from `fetch`) → `state.offline` with `state.offlineBody`, `wifi-off`, filled "Coba lagi"; anything else →
   `ErrorState level="page"` with `onRetry`. Every tree page of this phase uses it when its first load fails.

### 9.4 Acceptance
- `grep -rniE "galat|beres" frontend/app/\(app\)/error.tsx frontend/app/global-error.tsx frontend/lib/i18n.tsx` prints
  nothing.
- Kesalahan frames 4 to 7 match by eye at their sizes: `/trees/999999/billing` as `demo` shows "Pohon tidak ditemukan"
  (or "Anda belum punya akses…" if the API answers 403), with one `h1`.
- Throwing in a page during development shows the error screen and posts to `/api/client-errors/`.

### 9.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 10: Pohon saya (commit 3)

### 10.1 What
`/trees` as Pohon-saya frames 1 to 7 draw it.

### 10.2 Where
`frontend/app/(app)/trees/page.tsx`;
`frontend/components/trees/{TreeCard,NeedsYou,WeekInFamily,CreateTreeDialog}.tsx`;
`frontend/components/join/{CodeEntry,MyJoinRequests}.tsx`; `frontend/lib/greeting.ts` + `greeting.test.mjs`;
`frontend/components/pages.css`; `frontend/lib/{i18n.tsx,i18n-collab.ts}`.

### 10.3 How
**Page** (client component; loads `api.listTrees()`, `useMe()`, `api.myJoinRequests()`), in this order:
1. Title block: greeting 16/24 `--muted`; `h1` `home.title` "Pohon keluarga Anda" (`.h1`); sub 16/24 `--ink-soft`, 4
   px below, `home.subtitle` "Setiap pohon adalah ruang privat untuk satu keluarga."; right, aligned with the `h1`:
   outline `plus` "Buat pohon baru" (under 760: full width under the sub). No filled button while the list has trees.
2. `NeedsYou`, then, when the viewer has 0 or 1 tree and is under 1024, the code card here; then the cards; then
   `WeekInFamily`; then the code card (max 560 wide) in every other case.

`greeting.ts`: `greetingKey(hour: number, minute: number): "pagi" | "siang" | "sore" | "malam"`: 04:00-10:59 pagi,
11:00-14:59 siang, 15:00-18:29 sore, else malam → keys `home.greet.*` "Selamat pagi/siang/sore/malam" (EN "Good
morning", "Good afternoon", "Good afternoon", "Good evening"; the old `home.greetMorning`, `…Afternoon`, `…Evening`
go). Text: `{greeting}, {first_name}`; without a first name only the greeting. Before mount: `home.welcome` "Selamat
datang".

**`TreeCard`** (props `tree`, `isNew?`): a relative box; the whole card is one `<Link href="/trees/{id}">`
(`Card interactive`, padding 16, gap 8); the `⋯` `IconButton` (`kind="more"`, `aria-label="Pilihan untuk {nama}"`,
40/48) is a sibling at right 9.5, bottom 17.5. Contents, top to bottom:
- `h2` (the board's h3 is wrong under the page's h1), Literata 600 22/28, 2-line clamp, `min-height: 56px` from 760
  (two lines reserved), `title` = full name;
- 14/20 `--muted`, tabular: "{n} orang · {g} generasi"; no people: "Belum ada orang";
- `Tag` with `tree.plan.name` (every plan, Gratis included, neutral) + the role word 14 `--muted`;
- 14 `--ink-soft` "Anda: {my_person_name}", or `--muted` "Belum memilih diri Anda di pohon ini";
- when non-zero: `clock` 16 + "{n} usulan" in `--pending` and `user-plus` 16 + "{n} ingin bergabung" in `--ink-soft`,
  14/600 (`pending_count` only when `my_can_review`; `join_request_count`);
- a spacer, then 14 `--muted` "Diubah {relative(last_activity_at)}", `min-height: 40px`, right padding 48.

Grid: `repeat(3, minmax(0,1fr))` from 1024, 2 columns from 760, 1 below; gap 16. Hover: edge `--ink-soft` only. Menu:
"Buka pohon" (`arrow-right`), "Bagikan" (`share-2`, → `?panel=bagikan`; owner and Kontributor), "Undang kerabat"
(`user-plus`, → `/anggota?tab=undangan`; owner), "Paket & pembayaran" (`credit-card`, → `/billing`; owner), "Cetak
poster" (`printer`, → `/print`).

Order: ids of `localStorage.silsilah_last_trees` first, in that order, the rest by `last_activity_at` descending (read
after mount; before it, by activity).

**`NeedsYou`** (card, padding `16px 16px 8px`; `h2` 20/26/700 "Perlu perhatian"; hidden when empty; rows min 56,
padding 8 0, gap 12, 1 px `--border` between; icon 20, sentence 16/24 with " · {pohon}" in `--ink-soft`, outline
`Button size={40}` (48 on coarse pointers)). Sources and order: for each tree in card order: reviewer with
`pending_count` → `clock` (`--pending`) "{n} usulan menunggu persetujuan Anda" + "Tinjau" → `/trees/{id}/usulan`;
`join_request_count` → `user-plus` "{n} orang ingin bergabung" + "Tinjau" → `/anggota`; non-reviewer with
`pending_count` → `clock` "Usulan Anda di {pohon} menunggu admin" + "Lihat" → `/usulan`. Then the viewer's own join
requests (`MyJoinRequests` gives its data and loses its own markup; export a hook `useMyJoinRequests()` from that
file): pending → `clock` "Permintaan Anda bergabung ke {pohon} menunggu admin" · "dikirim {relative}" + "Ingatkan"
(opens today's `wa.me` text with the copy "Halo, saya sudah minta bergabung ke pohon keluarga \"{pohon}\" di Jejak
Silsilah. Mohon dikonfirmasi kalau sempat.") and a text button "Batalkan" (ConfirmDialog "Batalkan permintaan ini?" /
"Anda bisa mengirimnya lagi nanti."); declined within 14 days → `info` "Admin {pohon} menolak permintaan Anda" + the
note as a second line, no button. At most 5 rows, then a text button "Lihat {n} lainnya".

**`WeekInFamily`**: `api.onThisDay(id)` for the first 3 trees, after the cards are drawn; merge, keep
`days_until <= 7`, sort, 5 rows. `h2` "Minggu ini di keluarga" and the same card and row styles; hidden when empty or
failed. Icons `cake`, `heart`, `flower-2`; first line "{Ulang tahun|Hari jadi|Mengenang} · {Hari ini|Besok|{n} hari
lagi}" 14 `--muted`, second 16: "{nama} genap {n} tahun" · "Hari jadi pernikahan {nama}, {n} tahun" · "{n} tahun
wafatnya {nama}"; with more than one contributing tree add " · {pohon}" to the first line. Buttons: "Kirim ucapan" →
`https://wa.me/?text=` "Selamat ulang tahun, {nama}! Semoga sehat dan bahagia selalu." / "Selamat hari jadi pernikahan
ke-{n}, {nama}!"; memorial "Lihat" → the person page. Without a known number (`turning`, `years`) drop the number
clause ("{nama} berulang tahun"). Never add an occasion to the seed to fill it.

**`CodeEntry`** (if phase 05 already gave `/join` its own form, this file is only used here; keep its behaviour):
card, `h2` "Punya kode undangan?" (0 trees: "Punya kode undangan dari kerabat?"), "Ketik kode dari kerabat, mis.
RAHMA-7K4PQ9.", an `Input` with `aria-label="Kode undangan"`, placeholder "Kode undangan", class `.code` once
something is typed, and outline "Gabung" (`aria-disabled` with the reason "Kode terdiri dari minimal 6 huruf atau
angka." until 6 characters).

**No trees** (frames 3 and 6): greeting, then (under 1024 the code card first) `StateScreen`-like centred block, max
560: `GarisKeluarga on="light"` (`cover-desktop` size, phone `cover-phone`), the page's `h1` 32/38 (28/34) "Mulai
pohon keluarga pertama Anda", "Mulai dari diri Anda, lalu orang tua dan kakek-nenek. Kerabat bisa ikut mengisi
nanti.", filled 56 `plus` "Buat pohon keluarga", an `<ol>` with 24 px numbered circles (1.5 px `--border-control`,
14/600): "Beri nama pohon", "Isi tiga generasi: Anda, orang tua, kakek-nenek", "Undang kerabat lewat WhatsApp"; from
1024 a rule with "atau" and the code entry without its card.

**`CreateTreeDialog`**: `Dialog` 560, title "Buat pohon baru", first line 14 `--muted` "Nama bisa diganti kapan
saja."; `ChipGroup` (label "Awalan nama") "Keluarga", "Bani", "Trah", "Marga": a tap replaces the first word of the
name when it is one of the four, else puts "{chip} " in front, and focuses the field with the caret at the end;
`Field` "Nama pohon", placeholder "mis. Keluarga Rahman", help "Biasanya nama keluarga besar atau nama leluhur.",
`maxLength` 200; `RadioCardGroup` "Mulai dari": "Diri saya" / "Disarankan. Anda, lalu orang tua dan kakek-nenek."
(default) and "Leluhur tertua yang saya ketahui" / "Untuk menyusun keturunan dari satu leluhur, mis. Bani atau Trah.";
footer "Batal" + filled "Buat pohon". Empty name: "Isi nama pohon dulu." under the field. The name is trimmed and
inner spaces collapsed before sending; the same two lines go into `TreeSerializer.validate_name`. Success:
`router.push("/trees/{id}?mulai=saya" | "?mulai=leluhur")`, no toast; remember the id in
`sessionStorage.silsilah_new_tree`, and back on `/trees` that card enters once (opacity + `translateY(8px)`,
`--dur-enter`, `--ease-enter`, via `@starting-style`), then the key is removed.

**Loading** (after 300 ms): skeleton greeting, title and sub lines and 3 card skeletons with the card's real heights
(2 under 1024; frame 4). **Error**: title block stays; a card with `ErrorState level="section"` centred: title "Daftar
pohon gagal dimuat.", text from `humanizeError`, "Coba lagi" (frame 7).

### 10.4 Acceptance
- `greeting.test.mjs`: 03:59 malam, 04:00 pagi, 10:59 pagi, 11:00 siang, 15:00 sore, 18:29 sore, 18:30 malam.
- `QA_PHASE=07 npm run qa -- --only trees` passes; in its desktop shot the three meta lines have the same y (±1 px).
- In the row's pictures (its `before` sets the order) the first three cards are Keluarga Besar Rahman, Bani Darmo and Trah
  Wiryo. By hand, open those three in the reverse order first. "Minggu ini di keluarga" reads the same first three.
- As `demo`: "2 usulan" and "1 ingin bergabung" on Keluarga Besar Rahman, three rows in "Perlu perhatian" in the
  board's order, no "Minggu ini" section unless a seeded date falls within 7 days of the run.
- As `gita` at 390 x 844: the code field is visible without scrolling; the page has one filled button.
- `grep -rn "di atas\|Tanam pohon\|preview_people" frontend/app/\(app\)/trees/page.tsx frontend/components/trees frontend/lib/i18n.tsx`
  prints nothing; the `home.*` keys that are no longer used are deleted from both dictionaries.

### 10.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only trees
cd ../backend && .venv/bin/python manage.py test trees
```

## Task 11: Akun saya (commit 4)

### 11.1 What
`/akun`: one's own name, how one signs in, language and theme, sign out.

### 11.2 Where
`frontend/app/(app)/akun/page.tsx`, `frontend/components/pages.css`, `frontend/lib/i18n.tsx` (`account.*`),
`backend/accounts/serializers.py`.

### 11.3 How
`SiteHeader variant="app"` with `back={{ label: "Pohon saya", href: "/trees" }}`; `.page-narrow`; `PageHeader` title
"Akun saya". Four static cards, gap 16, each with an `h2` 20/26/700:
1. "Nama Anda": `Field` "Nama depan" (required: "Wajib diisi."), `Field` "Nama belakang (opsional)", help under the
   first "Nama ini tampil untuk keluarga di usulan, kisah, dan undangan."; filled "Simpan", `aria-disabled` without a
   reason line until something changed; `api.updateMe`, `refresh()` from `useMe`, toast "Nama disimpan".
2. "Masuk": a `dl` with "Email", "Nama pengguna", "Google" ("Terhubung" / "Tidak terhubung") and a text link "Atur
   ulang kata sandi" → `/login/lupa`. `UserSerializer` adds `google_linked` (`hasattr(user, "google_identity")`; the
   relation the backoffice already reads).
3. "Bahasa dan tema" ("Tampilan" means the tree view only, §11.16): `LanguageChoice variant="segmented"` and
   `ThemeChoice`.
4. "Keluar": outline `danger` `log-out` "Keluar", same action as the menu. Signed out: redirect to
   `/login?next=/akun`. Loading: two card skeletons. Error: `ErrorState level="page"`.

### 11.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only akun` passes in both themes; `curl -sI` of `/akun` on the QA stack shows
  `X-Robots-Tag: noindex, nofollow, noarchive`.
- Changing the first name updates the header without a reload. `test_me` covers `google_linked`.

### 11.5 Verify
```sh
cd backend && .venv/bin/python manage.py test accounts && cd ../frontend && QA_PHASE=07 npm run qa -- --only akun
```

## Task 12: Part B screenshots (commit 5)

### 12.1 What
The part's gate and after-shots.

### 12.2 Where
`docs/redesign/shots/07/{trees,akun}.*.light.jpg`.

### 12.3 How
Run both gate commands of "The gate per part", then `QA_PHASE=07 npm run qa -- --copy-shots --only trees,akun`.

### 12.4 Acceptance
Both gate runs end with `Gate passed.`; 4 new JPEGs; each was compared with its board (see "Compare with the canvas").

### 12.5 Verify
```sh
cd frontend && QA_PHASE=06 npm run qa && QA_PHASE=07 npm run qa -- --only trees,akun
```

---

# Part C: Anggota and Usulan

**Goal.** Members and proposals become two real pages that e-mails, the dashboard and WhatsApp can open, and history
reads as sentences ("Dewi mengubah tanggal lahir") instead of raw fields.

- **Branch:** `redesign/07-members`. **Size:** L, 4 commits. **Boards:** Anggota 1-9, Usulan 2-5 and 13-14, Kesalahan 9.
- **Read:** spec-pages §1.2 "Riwayat tab", §1.3, §1.4; BOARDS §6.3, §9.3, §12 (G2, G18); RECIPES "Tabs", "Person row",
  "Dialog", "RadioCard", "Status pill"; `frontend/components/members/*`, `frontend/components/proposals/*`,
  `frontend/lib/proposals.ts`, and what phase 03 left in `components/workspace/{WorkspaceTopBar,Workspace}.tsx`.

## Task 13: Field labels, value formats and the feed (commit 1)

### 13.1 What
`FIELD_LABELS` in `lib/changes.ts`, and `lib/history.ts`: pure functions that turn change requests and change-log rows
into feed items for the person page (Part E) and the tree (Task 15).

### 13.2 Where
`frontend/lib/{changes,history}.ts`, `frontend/lib/history.test.mjs`, `frontend/lib/i18n-collab.ts`.

### 13.3 How
1. `FIELD_LABELS: Record<string, string>` maps each name of `PERSON_FIELDS`, the server's `TRACKED_FIELDS`, the
   contact fields and `Relationship.DATA_FIELDS` to `cr.field.<name>`; `fieldLabelKey(name)` returns it or
   `cr.field.other`. New or changed Indonesian labels (the others exist): `is_living` Status hidup; `is_archived`
   Arsip; `photo` Foto profil; `burial_plot` Blok makam; `burial_lat`, `burial_lng` Titik lokasi makam; `phone` Nomor
   WhatsApp; `contact_email` Email; `contact_visibility` Siapa yang bisa melihat kontak; `other` Data lain.
2. `lib/history.ts` (rules of CONTRACTS §4: `.ts` imports, no `@/`, no React; `t` is passed in):
   ```ts
   export type T = (key: string, vars?: Record<string, string | number>) => string;
   export interface Change { field: string; from: unknown; to: unknown; fromPrecision?: DatePrecision; toPrecision?: DatePrecision }
   export interface FeedLine { label: string; from: string | null; to: string | null }
   export type FeedStatus = "pending" | "approved" | "auto" | "rejected" | "withdrawn" | "stale" | "reverted" | "alternative" | "log";
   export interface FeedItem {
     key: string; at: string; actor: UserRef | null; sentence: string; meta: string | null;
     lines: FeedLine[]; reason: string | null; status: FeedStatus; request: ChangeRequest | null;
   }
   export function changesOf(diff: Record<string, [unknown, unknown]>): Change[];
   export function opChanges(op: ChangeOp): Change[];                       // update_person, update_relationship: base -> payload
   export function formatValue(field: string, value: unknown, precision: DatePrecision | undefined, t: T, locale: Locale): string;
   export function personFeed(requests: ChangeRequest[], log: ChangeLogEntry[], personId: number, t: T, locale: Locale): FeedItem[];
   export function treeFeed(requests: ChangeRequest[], t: T, locale: Locale, people?: Person[]): FeedItem[];
   export function groupByDay(items: FeedItem[], now: Date, t: T, locale: Locale): { label: string; items: FeedItem[] }[];
   ```
   - `changesOf` merges `birth_date` with `birth_date_precision`, `death_date` with its precision (also `start_date`,
     `end_date`), and `burial_lat` with `burial_lng`, into one `Change`; a diff with only the precision keeps the date
     unchanged on both sides and is still one change. `death_date` together with `is_living: [true, false]` becomes
     one change of `is_living`.
   - `formatValue`: exact dates `dayLong(value, locale)` ("12 Maret 1940"), other precisions
     `day(value, precision, locale)`; gender through `gender.male|female`, empty → "belum diisi"; `is_living` "masih
     hidup" / "sudah wafat"; `other_names` joined with ", "; `photo` and the grave point → `null` lines (the sentence
     says it); `end_reason` through `marriage.reason.*`; `nonbio_kind` "angkat" / "asuh", with `is_biological` true
     "kandung"; empty → "(kosong)"; other text as it is, cut at 120 characters + "…".
   - Sentences (`hist.*`, ID; `{f}` = the label with its first letter lower-cased):

     | Key | When (one change) | Text |
     |---|---|---|
     | `hist.add` | from empty, to not | {a} menambahkan {f}: {v} |
     | `hist.change` | both | {a} mengubah {f} (line "{from} → {to}") |
     | `hist.clear` | to empty | {a} menghapus {f} (line "{from}") |
     | `hist.died` / `hist.alive` | `is_living` | {a} menandai telah wafat · {date} (no date: without " · …") / {a} menandai masih hidup |
     | `hist.photo` / `hist.photoGone` | photo | {a} mengganti foto profil / {a} menghapus foto profil |
     | `hist.grave` | grave point | {a} memperbarui titik lokasi makam |
     | `hist.archived` / `hist.restored` | `is_archived` or the op | {a} mengarsipkan {name} / {a} memulihkan {name} |
     | `hist.many` | 2 or more changes | {a} mengubah {n} data (one line per change, with its label) |
     | `hist.created` | a new person | {a} menambahkan {name} |
     | `hist.createdMany` | several new people | {a} menambahkan {n} orang |
     | `hist.linked` / `hist.unlinked` | relationship ops | {a} menghubungkan {x} dan {y} / {a} memutuskan hubungan {x} dan {y} |
     | `hist.marriage` / `hist.parentLink` | `update_relationship`, spouse / parent link | {a} mengubah pernikahan {x} dan {y} / {a} mengubah hubungan {x} dan {y} |
     | `hist.merged` | `merge_person` | {a} menggabungkan {name} ke {into} |
     | `hist.claimed` | `claim_person` | {a} terhubung sebagai {name} |
     | `hist.proposes` | status pending | {a} mengusulkan: {title} (`proposalTitle`, first letter lower-cased; for one field change "ubah {f}") |
     | `hist.rejected` | rejected | {reviewer} menolak: {title} |
     | `hist.withdrawn` | withdrawn | {a} menarik usulan: {title} |
     | `hist.reverted` | reverted | {reverter} mengembalikan: {title} |
     | `hist.alternative` | alternative | {reviewer} menyimpan sebagai versi lain: {title} |
     | `hist.stale` | stale | Usulan kedaluwarsa: {title} |
     | `hist.approved` | approved, not `auto_applied` (tree feed) | {reviewer} menyetujui: {title} |

     An unknown actor is "Seseorang" (a deleted account).
   - `at`: `reverted_at` ?? `reviewed_at` ?? `created_at` by status; newest first, ties by higher id.
   - `personFeed`: requests of every status that touch the person (`touchesPerson`), each written from the ops that
     concern that person; an approved request reads as what happened (`hist.add` …, the author as the actor), not
     "menyetujui". Plus every log row not already told by a request: a row is told when an approved or reverted
     request touching the person has `created_at`, `reviewed_at` or `reverted_at` within 5 seconds of `changed_at`.
   - `treeFeed`: approved and not automatic → `hist.approved`, `meta` = "Diusulkan oleh {author} · {n} perubahan ·
     {relative}"; automatic → the sentence of its ops, `meta` = "Ditambahkan langsung oleh {author} · {n} perubahan"
     when it creates someone, else "Diterapkan langsung oleh {author} · {n} perubahan" ("1 perubahan" for one); the
     relative time is added by the component, not the module (it needs `now`), so `meta` ends before it.
   - `groupByDay`: labels "Hari ini", "Kemarin", else `dayLong(date)`; days are the device's.

### 13.4 Acceptance
`history.test.mjs` (dictionaries through `qa/dicts.mjs`, a fixed `now`):
- every name in `PERSON_FIELDS` and `TRACKED_FIELDS` (read from `backend/proposals/services.py` and
  `backend/people/signals.py` with a regular expression) has a label key that exists in both languages;
- the rows of the board: `birth_place` null → "Klaten" gives "Dewi menambahkan tempat lahir: Klaten"; `birth_date`
  1940-01-01/year → 1940-03-12/exact gives "Dewi mengubah tanggal lahir" with the line "1940" → "12 Maret 1940";
  `is_living` + `death_date` gives "Dewi menandai telah wafat · 1 Juni 2015"; the pending request gives "Budi
  mengusulkan: ubah tanggal lahir";
- an applied request and its own log row give one item; a log row without a request stays;
- no sentence, line or label of any test item matches `/[a-z]+_[a-z]+/`, `/\d{4}-\d{2}-\d{2}/`, `undefined` or `null`.

### 13.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task 14: Anggota (commit 2)

### 14.1 What
`/trees/{id}/anggota` as Anggota frames 1 to 9: three tabs, join requests, the invite dialog, settings.

### 14.2 Where
`frontend/app/(app)/trees/[treeId]/anggota/page.tsx`;
`frontend/components/members/{MembersTab,InvitesTab,SettingsTab,InviteDialog,JoinRequests,InviteCodes}.tsx`; removed
`MembersPanel.tsx`; `frontend/components/pages.css`; `frontend/lib/i18n-collab.ts`.

### 14.3 How
**Frame.** `SiteHeader variant="app" back={{ label: tree.name, href: "/trees/{id}" }}`; `.page-content`; `Breadcrumbs`
"Pohon saya / {pohon} / Anggota"; `PageHeader` "Anggota", "Undang kerabat sebagai Kontributor atau Pembaca.", action
filled `plus` "Undang kerabat" (the page's one filled button). `Tabs` label "Bagian anggota", `idPrefix="anggota"`:
"Anggota ({n})", "Undangan ({n active codes})", "Pengaturan"; the tab is in the URL (`?tab=undangan|pengaturan`, none
= Anggota), read with `useSearchParams` inside a Suspense boundary and written with `history.replaceState({ silsilahDepth: history.state?.silsilahDepth ?? 0 }, "", url)`,
never with a `null` state (CONTRACTS §4, `lib/layers.ts`); Tasks with other tabs or filters use the same call.

**Who.** Owner: everything. The backup admin while `my_can_review`: no tabs and no button, only the "Menunggu
bergabung" card (and, when `takeover_state` is set, the `NoticeRow` of frame 7: pending, "Admin sudah tidak aktif
selama {n} hari. Anda bisa meminta mengambil alih pohon ini.", "Minta ambil alih" → ConfirmDialog with today's
`backup.request*` texts, or the `backup.confirm*` ones in state `confirm`). Without requests they read the section
empty state "Tidak ada yang menunggu bergabung." Everyone else: `StateScreen icon={Info}` "Hanya pemilik pohon yang
mengatur anggota." / "Minta kode undangan kepada pemilik pohon jika ada kerabat yang ingin bergabung." + outline
"Kembali ke pohon" (frame 9).

**`JoinRequests`** card: pending tint, 1 px `--pending-edge`, radius `--r-md`, padding `16px 20px 20px`, gap 16;
`clock` 20 + `h2` 20/26/700 `--pending` "Menunggu bergabung ({n})"; per request a row (1 px `--pending-edge` between
two): 40 px avatar of `user_ref`; "{name}" 600 + " · mengaku sebagai {person_name} ({person_hint})" (no hint: no
brackets) or " · minta ditambahkan sebagai {new name}, anak {parents}" or nothing; 14: "kode {code}" or "lewat tautan
dari {via_share_link_by}", " · saat ini {role}" when they already have one, " · {relative}"; phase 05's `message` in
quotes on its own line; a claimed person adds `circle-alert` 16 + "Profil itu sudah dimiliki orang lain; dia akan
bergabung tanpa profil tersebut."; then `Select` "Peran" (200 wide; Pembaca, Kontributor), outline danger "Tolak",
outline "Setujui". Under 760 the row stacks: text, Select full width, the two buttons side by side. "Tolak" →
ConfirmDialog "Tolak permintaan {name}?" with an optional `Textarea` "Alasan (opsional, dilihat pemohon)" sent as
`note`; confirm "Tolak" (danger). After a decision the row goes and a toast says "{name} sudah bergabung" / "{name}
bergabung sebagai Pembaca (paket ini belum termasuk Kontributor)" / "Permintaan {name} ditolak".

**Members** card (no padding; rows min 64, grid `minmax(0,1fr) 200px 176px 248px 40px`, gap 16, padding
`8px 12px 8px 16px`, 1 px `--border` between): avatar 40 + name 16/600 ("(Anda)" in `--ink-soft` 400) + e-mail 14
`--muted`; "Pemilik" 600, or `Select` `aria-label="Peran {name}"`; `Switch` "Tepercaya" (only when approval mode is on
and the role is Kontributor); 14 "di pohon: " + the claimed person as a link to their page, or "Belum memilih profil";
`⋯` with one item "Keluarkan dari pohon" (danger) → ConfirmDialog "Keluarkan {name}?" / "Dia tidak bisa membuka pohon
lagi. Semua yang sudah dia tambahkan tetap ada." / "Keluarkan". Under 760 each member stacks: identity with the `⋯` at
its right, then Select, Switch and "di pohon" one under another. When trusted switches show, a 14 `--muted` line under
the card: "Tambahan dan perubahan dari Kontributor tepercaya langsung diterapkan. Menghapus orang atau hubungan tetap
perlu Anda." Plan without Kontributor (`max_editors === 0`): the option reads "Kontributor (perlu paket Keluarga)" and
is disabled, and an info row under the card says, with `lock` 20: "Kerabat bergabung gratis sebagai Pembaca dan bisa
menyarankan koreksi. Agar mereka ikut mengisi, tingkatkan paket pohon." + outline "Lihat paket". Only the owner:
section empty state (left) "Baru Anda di pohon ini." / "Undang kerabat agar mereka bisa melihat dan ikut mengisi."

**Undangan.** One card per active code (padding `16px 16px 16px 20px`, gap 24): the code as `.code`, beside it the
label 16/600 or "untuk {person}"; 14 tabular, each part unbreakable: "{Pembaca|Kontributor} · dipakai {used} dari
{max|tanpa batas} · berlaku sampai {dayLong}" (none: "tanpa batas waktu") + " · perlu konfirmasi"; outline
`message-circle` "Kirim lewat WhatsApp" (`wa.me/?text=`), text "Salin pesan", outline `qr-code` "Tampilkan besar", `⋯`
"Batalkan kode" → ConfirmDialog "Batalkan {code}?" / today's `codes.revokeBody`. Under 1024 the buttons wrap under the
text. Then a text button "Tampilkan {n} kode lama" that lists expired, used and revoked codes with a neutral `Tag`
(kedaluwarsa, habis, dibatalkan) and no buttons. Empty: "Belum ada kode aktif." / "Buat undangan, lalu kirim lewat
WhatsApp ke grup keluarga." + outline "Buat undangan" (opens the dialog). Below, two cards side by side from 1024:
"Tautan berbagi" (one block per link of `api.listShareLinks`: "{Seluruh pohon|Cabang {root}} · dibuat oleh
{created_by_ref.name} · {dayLong}", `Checkbox` "Izinkan permintaan bergabung lewat tautan ini" (PATCH of phase 05),
outline `link` "Salin tautan", outline danger "Cabut tautan" → ConfirmDialog "Cabut tautan ini?" / today's
`share.revokeBody`; no link: "Belum ada tautan berbagi." + outline "Buat tautan" → `/trees/{id}?panel=bagikan`) and
"Undang lewat email" (`Field` "Email kerabat", `Select` "Peran", outline "Undang", help `members.emailHint`; today's
three result toasts).

**`InviteDialog`** (560 / sheet), title "Undang kerabat". Step 1: `RadioCardGroup` "Undang sebagai": "Pembaca" /
"Melihat pohon dan bisa menyarankan koreksi. Data kerabat yang masih hidup tetap terlindungi." (default) and
"Kontributor" / "Ikut mengisi pohon bersama Anda, sesuai pengaturan persetujuan." (locked: `lock` "Perlu paket
Keluarga", opens `openUpgradeSheet({ limit: "editors", allowed: null })`); `PersonPicker` "Untuk siapa (opsional)",
help "Pilih jika undangan ini untuk orang tertentu di pohon.", people already claimed excluded with "sudah terhubung"
(people and relationships from `api.getGraph`, loaded when the dialog opens); a disclosure button "Pengaturan lain":
`Select` "Bisa dipakai" (1×, 5×, 20×, Tanpa batas), `Select` "Berlaku" (7 hari, 30 hari, 90 hari, Tanpa batas waktu),
`Checkbox` "Saya konfirmasi setiap orang sebelum bergabung", `Field` "Catatan (opsional)" placeholder "mis. untuk
keluarga Pakde". Defaults: 20×, 30 hari, confirmation on; choosing a person sets 1× until the user touches that
Select. Footer "Batal" + filled "Buat undangan".

Step 2 (same dialog, focus on the code; also opened by "Tampilkan besar"): the code centred, `.code` at `--t-h1` size;
a 180 px QR of the link (`qrcode`, drawn on white with 12 px padding so it scans in the dark theme,
`alt="Kode QR untuk bergabung ke pohon"`); the message in a `--surface-2` block 16/24; footer filled `message-circle`
"Kirim lewat WhatsApp" (phone: full width 56), outline "Salin pesan", text "Selesai". Message (`codes.waText`):
```
Halo! Saya mengajak Anda bergabung ke pohon keluarga "{pohon}" di Jejak Silsilah sebagai {peran}.

Buka tautan ini: {link}
Atau ketik kode {kode} di {host}/join
```
`{host}` is the host of `SITE_URL`. When copying fails, the message block stays selected instead of an error.

**Pengaturan.** Three cards, grid `minmax(0,1fr) 360px`, gap 48 (stacked under 1024), padding 20, `h2` + 14 `--muted`
help left, the control right: "Persetujuan perubahan" (`Switch` "Perubahan Kontributor perlu persetujuan saya"; help
`approval.onHint` / `approval.offHint`), "Admin cadangan" (`Select` of Kontributor + "Tidak ada"; help as Anggota
frame 3), "Panggilan keluarga" (`Select`; help "Ditampilkan di samping hubungan, mis. Kakek atau Tante. Tiap keluarga
bisa berbeda, jadi anggap sebagai panduan."; only "Umum (Indonesia)" is offered until the owner's native-speaker
check, §10 #17; a tree that already has another style keeps it listed). Each saves at once: toast "Pengaturan
disimpan"; on failure the control goes back and an error toast says why.

**States.** Loading: title, tabs and 3 row skeletons. First load failed: `TreeState`. One tab's list failed:
`ErrorState level="section"` in that tab.

### 14.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only anggota` passes.
- By hand on the QA stack as `demo`: frames 1, 2, 3 match; at 390 the flow "Undang kerabat" → "Buat undangan" → "Kirim
  lewat WhatsApp" never scrolls sideways; `/anggota?tab=undangan` opens on Undangan; as `citra` frame 9 shows.
- The created invitation's request body for an untouched form is
  `{"role": "viewer", "max_uses": 20, "expires_in_days": 30, "needs_approval": true, "person": null, "label": ""}`.
- `test ! -e frontend/components/members/MembersPanel.tsx`;
  `grep -rn "MembersPanel\|window.prompt\|relative@example" frontend/app frontend/components` prints nothing.

### 14.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only anggota
```

## Task 15: Usulan (commit 3)

### 15.1 What
`/trees/{id}/usulan` as Usulan frames 2 to 5: the queue, the question, the rejection, the history.

### 15.2 Where
`frontend/app/(app)/trees/[treeId]/usulan/page.tsx`;
`frontend/components/proposals/{ProposalCard,DiffRow,HistoryRow}.tsx`; removed `ProposalsPanel.tsx` (its last
importer, the person page, keeps it until Task 27: delete it there);
`frontend/components/workspace/{WorkspaceTopBar,Workspace}.tsx`; `frontend/components/pages.css`;
`frontend/lib/i18n-collab.ts`.

### 15.3 How
**Top bar.** The board draws the workspace's bar here. Give `WorkspaceTopBar` an optional prop
`page?: "tree" | "usulan"` = `"tree"`. With `"usulan"`: the "Usulan" button has `aria-current="page"`, `--accent-tint`
fill, and goes nowhere; "Tambah orang" is outline (the state phase 03 uses while a panel form is open, BOARDS §12 G2);
what needs the canvas navigates: a search result → `/trees/{id}?p={personId}`, "Bagikan" → `?panel=bagikan`, "Undang"
→ `/anggota?tab=undangan`, "Tambah orang" → `?tambah=1`. The page passes these as the bar's existing callback props
and the tree, people and counts it loaded. `Workspace` reads `?tambah=1` once, calls `openComposer(null)`, and removes
it from the URL. Under 1024 the bar's own phone form is used.

**Frame.** `.page-content`; `Breadcrumbs`; `PageHeader` "Usulan", "Perubahan dari kerabat yang menunggu persetujuan,
dan semua yang sudah diterapkan."; a row with `SegmentedControl` (label "Daftar usulan") "Menunggu ({n})" | "Riwayat"
and, at the right, `Select` "Urutkan" 200 wide: "Terlama dulu" (default), "Terbaru dulu"; under 760 they stack.
`?p={personId}` filters both lists to one person and shows a `Chip` "Hanya {name}" that clears it. The view is in the
URL (`?lihat=riwayat`).

**`ProposalCard`** (an `<article>`, padding 20, gap 8): 14/20 line `clock` 16 + "Menunggu persetujuan" 600 `--pending` +
" · dari {name} ({role}) · {relative} · {n} perubahan" (a Pembaca's suggestion: "Saran koreksi" in place of "Menunggu
persetujuan"); `h2` 18/26/600 = the title, right a text button with `locate-fixed` 20 "Lihat di pohon" →
`/trees/{id}?p={personId}&usulan={id}`; the changes; the note ("Catatan dari {name}:" 600 + text, padding `10px 16px`,
1 px `--border`, `--surface-2`); a rule; the buttons. Changes:
- `DiffRow`: label 128 wide 14/600 (`FIELD_LABELS`), `<del>` (padding `6px 10px`, radius `--r-sm`, `--surface-2`,
  strikethrough 1.5 px), `arrow-right` 20 with the screen-reader word "menjadi", `<ins>` (same box, `--success-tint`,
  `--success`, 600). An added value has no `<del>`; a cleared one shows "(kosong)". Values through `formatValue`;
  changes through `opChanges`. Under 760 the label sits above.
- a new person: the dashed pending mini card (`.node.is-pending`, 184 x 76: glyph, name, `clock` "Usulan"), beside it
  "Hubungan: {parent} → {name} (anak)" / "{name} ↔ {spouse} (pasangan)" / "{name} → {child} (orang tua)" and 14 "Orang
  baru · {Perempuan} · Lahir 14 Maret 2021". More than 3 new people: the first 3 and "dan {n} orang lagi".
- links, merges, archive, claims: one sentence in the words of `hist.*` without the actor ("Memutuskan hubungan …").
- `op.conflicts`: a pending row inside the card, `circle-alert` + `cr.conflict`.

Buttons for a reviewer (not their own): outline danger "Tolak", outline "Tanya dulu" (`aria-expanded`), outline "Ubah
lalu setujui" (when an op is editable), `⋯` "Simpan sebagai versi lain" with its help line (when
`canKeepAlternative`), and at the far right outline `check` "Setujui". No filled button on the page. Under 760:
"Setujui" full width 56 first, then "Tolak", "Tanya dulu", `⋯` in one row; "Ubah lalu setujui" moves into `⋯`. For the
author: outline danger "Tarik usulan" (ConfirmDialog "Tarik usulan ini?" / "Anda bisa mengirim ulang nanti."), outline
"Balas" when there are comments, text `message-circle` "Ingatkan admin lewat WhatsApp" (`cr.whatsappText`, its link
now `/trees/{id}/usulan`, "di Jejak Silsilah").
- "Tanya dulu" opens under the buttons: the thread (avatar 32, name, time, text), `Textarea` "Pertanyaan untuk
  {name}", 14 "{name} akan menerima pertanyaan ini di Kotak masuk. Usulan tetap menunggu.", outline `message-circle`
  "Kirim". A thread with comments is open from the start.
- "Tolak" opens a `Dialog` 440: "Tolak usulan ini?", 14 "{title} · dari {name}", `Textarea` "Alasan (dilihat
  pengusul)", help "Wajib diisi. {name} akan melihatnya di Kotak masuk.", footer "Batal" + outline danger "Tolak
  usulan".
- "Ubah lalu setujui": the new values become controls in place (phase 04's `DateInput`, `GenderChoice`, `Field`);
  "Batal" + outline "Simpan dan setujui". Keep today's `edits` payload.

After a decision the card leaves (opacity, `--dur-exit`), the count drops, focus goes to the next card's title, and a
toast says "Disetujui: {title}" with "Urungkan" (revert), "Usulan ditolak", "Disimpan sebagai versi lain" or "Usulan
ditarik". A `stale` answer (409) shows `error.stale` in the card and reloads it.

**Riwayat.** `ChipGroup` (label "Saring riwayat") "Semua", "Diterapkan" (approved), "Ditolak", "Dikembalikan", "Versi
lain"; then `groupByDay(treeFeed(…))`: day label 14/600 `--muted`, each item a `HistoryRow` card (min 64, padding
`12px 20px`, gap 12): icon 20 by kind (`check` approved, `user-plus` new people, `pencil` edits, `link`/`unlink`,
`archive`, `merge`, `info` rejected and the rest), the sentence 16/24 with the actor 600, its lines, `meta` + " ·
{relative}" 14, the reason ("Alasan: …"), a status pill ("Disetujui", "Diterapkan" success; "Ditolak", "Dikembalikan",
"Versi lain", "Ditarik", "Kedaluwarsa" info) and, for a reviewer on an approved request, text `undo-2` "Kembalikan" →
ConfirmDialog with today's `cr.revertTitle` and `cr.revertBody`, confirm "Kembalikan". Clicking the row's sentence (a
button) unfolds the request's changes as in the queue. Loads 100; "Tampilkan lebih banyak" asks for 200 (the API's
maximum).

**Who sees what** stays the server's answer: a Kontributor sees their own queue ("Menunggu" holds their proposals), a
Pembaca their suggestions. **Empty** (centred, §12.7): reviewer "Tidak ada yang menunggu." / "Usulan dari Kontributor
akan muncul di sini. Selama ada yang menunggu, Anda mendapat email ringkasan setiap hari." (the server sends a daily
digest, not one mail per proposal, so the board's "email setiap ada yang baru" would be untrue); author "Usulan Anda
sudah ditinjau semua." + outline "Lihat riwayat"; history "Belum ada perubahan yang tercatat." / "Setiap perubahan di
pohon ini akan tercatat di sini dan bisa dikembalikan." **Loading:** 2 card skeletons. **Error:** `TreeState`, or the
section state when only the list failed.

### 15.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only usulan` and `QA_PHASE=06 npm run qa -- --only workspace,workspace-inbox` pass.
- As `demo`: two cards; the date row shows 12 Maret 1940 struck through and 12 Maret 1939; no ISO date and no raw
  field key in the page text (`copy` check, and `document.body.innerText` matches neither `/\d{4}-\d{2}-\d{2}/` nor
  `/\b[a-z]+_[a-z]+\b/`).
- At 390 the buttons of a card take two rows. As `budi` the cards offer "Tarik usulan", never "Setujui".
- `/trees/{id}?tambah=1` opens "Tambah keluarga untuk siapa?" once; the parameter is gone afterwards.

### 15.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only usulan,anggota
```

## Task 16: Part C screenshots (commit 4)

### 16.1 What
The part's gate and after-shots.
### 16.2 Where
`docs/redesign/shots/07/{anggota,usulan}.*.light.jpg`.
### 16.3 How
Both gate commands, then `QA_PHASE=07 npm run qa -- --copy-shots --only anggota,usulan`.
### 16.4 Acceptance
Both end with `Gate passed.`; 4 JPEGs, each compared with its board.
### 16.5 Verify
```sh
cd frontend && QA_PHASE=06 npm run qa && QA_PHASE=07 npm run qa -- --only trees,akun,anggota,usulan
```

---

# Part D: Paket, patungan, checkout

**Goal.** Paying is clear for the owner, useful for everyone else, and trustworthy for a relative who arrives from
WhatsApp without an account. Unlimited never shows a bar, a missing feature says so with a lock, nothing turns red.

- **Branch:** `redesign/07-billing`. **Size:** L, 5 commits. **Boards:** Paket 1-7, OG (patungan card, unchanged).
- **Read:** spec-pages §1.5, §1.6, §1.7; BOARDS §1.6, §1.8, §10.1, §12 G14; DECISIONS §7.3 (billing row), §9 row 32,
  §10 #19 and
  #22, §11.20, §11.29; CLAUDE.md "Billing rules"; `components/billing/*` and `lib/prices.ts` as phases 03 and 06 left them;
  `app/(app)/pay/[token]/*`, `lib/pay-server.ts` (05).

## Task 17: Usage and the comparison table (commit 1)

### 17.1 What
`UsageCard`, a pure `lib/plan-rows.ts`, and the `billing` context of `PlanCompare`.

### 17.2 Where
`frontend/lib/plan-rows.ts` + `plan-rows.test.mjs` (new);
`frontend/components/billing/{UsageCard,PlanCompare,PlanMeter}.tsx`; `frontend/lib/money.ts` (`formatBytes`);
`frontend/components/pages.css`; `frontend/lib/i18n.tsx` (`billing.*`).

### 17.3 How
1. `planRows(plan: CatalogPlan, days: number | null, locale: Locale): { key: string; label: string; value: string; on: boolean }[]`
   (no JSON import; callers pass the catalog's plan). ID labels and values:

   | Key | Label | Value (`on` = check, else dash and `--muted`) |
   |---|---|---|
   | `people` | Orang | `max_people` null "Tanpa batas", else "Hingga {n}" (id-ID dots) |
   | `generations` | Generasi | null "Tanpa batas", else "Hingga {n}" |
   | `editors` | Kontributor yang ikut mengisi | null "Tanpa batas"; 0 "Tidak termasuk" (off); else "Hingga {n}" |
   | `gallery` | Galeri foto, dokumen & rekaman | gallery false "Foto profil saja"; else "{storage_mb / 1024} GB" |
   | `watermark` | Poster tanpa tanda air | "Termasuk" / "Tidak termasuk" (off) |
   | `reunions` | Reuni & RSVP | same |
   | `branding` | Nama paguyuban di poster | same |
   | `duration` | Masa berlaku | Gratis "Selamanya"; `days` null "Seumur hidup"; 365 "1 tahun"; 30 "1 bulan" |

2. `UsageCard` (card, padding 24; from 760 two columns: plan left, meters right, gap 48; stacked below). Left: 14/600
   `--muted` "Paket saat ini"; the plan name Literata 600 28/34 (an `h2`); `StatusPill success` "Paket Anda"; 16
   `--ink-soft`: "Aktif hingga {dayLong}" · "Seumur hidup, tanpa perpanjangan" · "Gratis selamanya". Right: rows
   `136px minmax(0,1fr) 240px`, column gap 24, min 52, 1 px `--border` between (under 760: label and value on one
   line, bar under them): "Orang", "Generasi" (`tree.generation_count`), "Kontributor", "Penyimpanan" (`formatBytes`),
   and "Galeri foto" only when `gallery` is false.
   - limit null: "{used} · tanpa batas", no bar; limit 0 or feature off: `lock` 16 "Tidak termasuk di {paket}", no
     bar;
   - finite: "{used} dari {max}" + a bar (`role="meter"`, `aria-label` = the row label, 8 px, track `--surface-2`,
     fill `--accent`, `transform: scaleX()` from the left set once, no transition on it);
   - from 90 %: text `--pending`, `clock` 16 "Hampir penuh", fill `--pending-edge`; at 100 %: `lock` 16 "Penuh".
     Generations at 100 % add 14 `--ink-soft` "Pohon tidak bisa ditambah ke atas atau ke bawah. Data yang ada tetap
     bisa diubah." `UsageCard` draws these rows and bars itself. Export
     `meterState(used: number, max: number): "ok" | "near" | "full"` (near from 0.9, full from 1) from
     `components/billing/PlanMeter.tsx`, use it there and here, so 90 % exists once; `PlanMeter`'s look does not change. `formatBytes` uses a comma in Indonesian ("2,3 MB"): add a `locale`
     argument in `lib/money.ts`. Within 30 days of `plan_expires_at`, a pending notice above the rows: "Paket berakhir
     {dayLong}. Perpanjang agar Kontributor tetap bisa mengisi. Tidak ada data yang dihapus." + outline "Perpanjang"
     (owner; starts the checkout of the same product).
3. `PlanCompare context="billing"`: new optional props, ignored by the landing: `cycle: "year" | "month"`,
   `size: string` (a Paguyuban product code), `onSize(code)`, `warisanLeft: number`,
   `actions?: (family: "gratis" | "keluarga" | "warisan" | "paguyuban") => ReactNode`. Four cards
   (`repeat(4, minmax(0,1fr))` from 1024, 2 x 2 from 760, stacked below with the current plan first; gap 16; padding
   20; 1 px `--border`): a 28 px slot with `StatusPill success` "Paket Anda" on the current plan; `h3` 20/26/700;
   price Literata 600 24/30 "Rp 0" / "Rp 249.000 / tahun" ("Rp 29.000 / bulan") / "Rp 1.490.000" / "mulai Rp
   2.500.000" (the selected size's price once the size is changed: "Rp 3.500.000"); 14 "selamanya" / "setara Rp 20.750
   per bulan" (yearly only) / "sekali bayar" + "Tersisa {n} dari 1.000 keluarga" / "per tahun" + `Select`
   `aria-label="Ukuran keluarga"` "Hingga 500 orang", "Hingga 2.000 orang", "Tanpa batas orang"; then the rows as a
   `dl` (label 14 `--muted`, value 16 with `check`/`minus` 16, 1 px rule between, same order and equal heights through
   `grid-template-rows: subgrid`); then `actions(family)`. Numbers come from the catalog only.

### 17.4 Acceptance
- `plan-rows.test.mjs`: with `catalog.json`, the four default columns give exactly the values of Paket frame 1 (write
  the expected strings out in the test), and Paguyuban Plus gives "Tanpa batas", "250 GB", "20%".
- `grep -nE "Rp [0-9]|249|1\.490|20 GB" frontend/components/billing/*.tsx frontend/lib/plan-rows.ts` prints nothing.
- The landing's pricing section is unchanged (`landing-id` still passes at 06).

### 17.5 Verify
```sh
cd frontend && npm test && npm run typecheck
```

## Task 18: Paket & pembayaran (commit 2)

### 18.1 What
The page, patungan for the owner, the history, and the non-owner's way forward here and in the upgrade sheet.

### 18.2 Where
`frontend/app/(app)/trees/[treeId]/billing/page.tsx`;
`frontend/components/billing/{PatunganList,PatunganDialog,PaymentHistory,UpgradeSheet,LockedFeature}.tsx`;
`frontend/components/pages.css`; `frontend/lib/{i18n.tsx,i18n-collab.ts}`.

### 18.3 How
Frame: `SiteHeader app` with `back`, `.page-content`, `Breadcrumbs` "… / Paket & pembayaran", `PageHeader` "Paket &
pembayaran", "Satu pembayaran untuk seluruh keluarga. Pembaca dan Kontributor tidak pernah membayar." Order for the
owner: `UsageCard`; `PatunganList`; "Pilih paket"; the free note; history. For others: the notice, `UsageCard`, "Pilih
paket" without buttons.
- **Pilih paket:** `h2` (`.h2`) + `SegmentedControl` label "Cara bayar": "Tahunan · hemat {yearSavingPct}%" (from
  `lib/prices.ts`) | "Bulanan". Actions:

  | Column | Owner sees |
  |---|---|
  | Gratis | nothing |
  | Keluarga | the page's one filled button: "Bayar sekarang", or "Perpanjang" when the tree has Keluarga; text `users` "Patungan dengan keluarga"; when the tree has Warisan: outline `aria-disabled` "Bayar sekarang" with the reason "Pohon ini sudah punya Warisan." |
  | Warisan | outline "Bayar sekarang" + patungan; owned: nothing; `warisan_left` 0: `aria-disabled` with "Sudah habis." |
  | Paguyuban | outline "Bayar sekarang" ("Perpanjang" when this size is the current plan) + patungan + text `message-circle` "Tanya dulu lewat WhatsApp" → `https://wa.me/{contact_whatsapp}?text=` "Halo, saya ingin bertanya tentang paket Paguyuban untuk pohon \"{pohon}\"." (hidden while `contact_whatsapp` is empty) |

  A busy button keeps its label and shows the spinner (`Button loading`); the others are disabled meanwhile.
- **Free note** under the cards: `check` 20 + "Selalu gratis di semua paket: mengundang Pembaca, perlindungan privasi
  kerabat yang masih hidup, dan ekspor data (GEDCOM). Jika paket berakhir, tidak ada data yang dihapus." (max 68ch).
- **`PatunganList`** (owner, when one is open; card, padding 24, `h2` 20/26/700 "Patungan yang berjalan"): per
  patungan "Patungan {productLabel}" 600, "{raised} dari {target} terkumpul", the bar, 14 "{n} orang ikut · dibuat
  {relative}"; outline `message-circle` "Bagikan ke WhatsApp", text `link` "Salin tautan", `⋯` "Batalkan patungan" →
  ConfirmDialog "Batalkan patungan ini?" / "Dana yang sudah masuk tetap tercatat. Hubungi kami untuk pengembalian." +
  " " + `OWNER.refundPolicy[locale]`. WhatsApp: "Ayo patungan untuk pohon keluarga \"{pohon}\" di Jejak Silsilah. Terkumpul
  {raised} dari {target}. Ikut di sini: {link}".
- **`PatunganDialog`** (560; from a column's link and from `?split=1`, which phase 03's sheet still uses): title
  "Patungan {productLabel}"; 14 "Target"; the amount Literata 600 28/34; 14 "Kerabat bisa ikut patungan mulai {min}
  per orang. Paket aktif untuk seluruh pohon setelah terkumpul."; `Textarea` "Pesan untuk kerabat (opsional)",
  placeholder "Yuk jaga pohon keluarga kita bersama, patungan seikhlasnya.", 300 characters; "Batal" + filled "Buat
  tautan patungan". Then the same dialog shows "Tautan siap dibagikan" with filled "Bagikan ke WhatsApp" and outline
  "Salin tautan".
- **`PaymentHistory`** (owner; `h2` "Riwayat pembayaran"): from 760 a table (`th` 14/600 `--muted`, padding
  `12px 16px`; `td` padding `8px 16px`, min 48; widths 22/40/18/20 %; amounts right) "Tanggal" (`dayLong`),
  "Keterangan", "Jumlah", "Status". Description: plan → `productLabel(product, locale, description)`; contribution →
  "Patungan · {payer_name}"; print → `productLabel` ("{n}× " kept from the description); a Rp 0 gift adds " · hadiah".
  Second line 14 `--muted`: the order id + text `copy` "Salin" (`aria-label="Salin ID pesanan"`, toast "ID pesanan
  disalin"). Status pills: `paid` success "Lunas"; `pending` pending "Menunggu pembayaran" and the row links to
  `/checkout/{id}`; `failed` info "Gagal"; `expired` info "Kedaluwarsa". Under 760 a list: date and pill, description,
  amount at the right. Empty: "Belum ada pembayaran."
- **Not the owner** (frame 4): an info row at the top, `info` + "Hanya pemilik pohon yang bisa mengganti paket. Semua
  anggota ikut menikmatinya." + outline `message-circle` "Kabari pemilik lewat WhatsApp" ("Halo, pohon keluarga
  \"{pohon}\" sudah mencapai batas paket {paket}. Bisa ditingkatkan ke paket Keluarga? {link billing}"; when no limit
  is at 90 % the first sentence is "Halo, saya mengusulkan paket Keluarga untuk pohon \"{pohon}\".") + outline "Ikut
  patungan" → `/pay/{open_patungan}` when there is one.
- **`UpgradeSheet`**: needs the viewer's role. It asks `api.treeBilling(treeId)` when it opens (the body shows at
  once; the buttons wait, disabled, until the answer). Owner: as phase 03 left it. Others: title and body, then "Hanya
  pemilik pohon yang bisa mengganti paket. Semua anggota ikut menikmatinya." and the two outline buttons above, no
  "Lihat paket" (Paket's 402 non-owner frame). `LockedFeature` becomes a 48 px outline row: `lock` 20, the sentence,
  text "Lihat paket" (owner) or "Kabari pemilik" (others; opens the sheet).
- **States:** skeleton of the usage card and 4 columns; `TreeState` on a failed load with the title "Paket gagal
  dimuat."

### 18.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only billing` passes; on the seed the Keluarga button reads "Perpanjang" and "Bayar
  sekarang" appears twice (Warisan, Paguyuban).
- On a Gratis tree of the seed (open "Trah Wiryo" as its owner, or a tree made by the kit): "Tidak termasuk di Gratis"
  for Kontributor and Galeri foto, and "Generasi 4 dari 4" with "Penuh" once it has four; no bar for unlimited rows
  anywhere.
- As `budi`: the notice, no pay button, "Ikut patungan" opens `/pay/patungan-rahman`.
- `grep -rn "hemat 2 bulan\|gratis 2 bulan\|window.prompt\|\"…\"" frontend/components/billing frontend/app/\(app\)/trees/\[treeId\]/billing frontend/lib/i18n.tsx`
  prints nothing.

### 18.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only billing && QA_PHASE=06 npm run qa -- --only workspace
```

## Task 19: The patungan page (commit 3)

### 19.1 What
`/pay/{token}` as Paket frame 6: what it is for, what the family gets, and a form that works for a grandmother.

### 19.2 Where
`frontend/app/(app)/pay/[token]/page.tsx`, `frontend/components/billing/PayForm.tsx` (new), removed `PayView.tsx`;
`frontend/components/pages.css`; `frontend/lib/i18n.tsx` (`pay.*`).

### 19.3 How
1. `page.tsx` stays the server component of phase 05 (metadata, `getPatungan`, the always-light wrapper, the OG
   image). It renders everything except the form on the server, with `SiteHeader variant="focused"`, `.page-narrow`,
   padding `24px 20px 40px` under 760, gap 24: a 48 px `--accent-tint` square with `hand-heart` 24 in `--link`; 14/600
   `--muted` "Patungan keluarga"; `h1` the tree's name; 16 `--ink-soft` "Paket {productLabel} untuk seluruh keluarga"
   ("Paket Keluarga · 1 tahun …"); a `figure` with the message in quotation marks 18/28 and `figcaption` 14 the
   creator's name (left out when empty); 18/24 "**{raised}** dari {target} terkumpul", a 12 px bar (`role="meter"`,
   `aria-label="Patungan terkumpul"`), 14 "{n} orang sudah ikut" (0: "Jadilah yang pertama ikut patungan."); card
   "Yang didapat keluarga" with three `check` lines from the product's plan in the catalog (`lib/catalog-data.ts`):
   people and generations "Orang dan generasi tanpa batas" (a limit: "Hingga {n} orang, generasi tanpa batas"),
   "Kerabat bisa ikut mengisi pohon", "Galeri foto & rekaman {n} GB"; then `PayForm`; then "Yang sudah patungan"
   14/600 `--muted` with rows name 600 left, "{amount} · {relative}" right. There is no link to the tree: a share link
   is the owner's to send.
2. `PayForm` (client; props `token`, `remaining`, `min` from the catalog's `min_contribution`): `Field` "Nama Anda"
   (`autocomplete="name"`, required unless anonymous); `Checkbox` "Tampilkan sebagai “Tanpa nama”"; `Field` "Email
   (opsional, untuk bukti bayar)" (`type="email"`); `fieldset` "Jumlah": `ChipGroup` of 25.000, 50.000 and 100.000
   that are below `remaining`, plus "Sisanya {remaining}"; default 50.000, or the remainder when that is less; an
   `Input` `type="text" inputmode="numeric"` with a fixed "Rp" inside at the left, showing thousands dots while typing
   (keep the caret by counting digits to its right), parsed digits only; help "Minimal {min}, atau sisa
   kekurangannya."; filled 56 full-width "Patungan {amount}"; `lock` 16 + 14 "Hanya nama dan jumlah patungan Anda yang
   terlihat oleh keluarga." Validation on submit, under the field: empty name "Wajib diisi."; amount below the minimum
   and not the remainder "Minimal {min}, atau tepat {remaining}."; above the remainder: it is set to the remainder and
   the help says "Disesuaikan dengan sisa kekurangan." When `remaining < min`: one chip "Sisanya {remaining}" and the
   input `readonly`. A refused or failed request shows `humanizeError` in a `danger` line under the button. Success:
   `window.location.href = redirect_url`.
3. Other states replace the form, the list stays: funded → success square `check`, `h2` "Target tercapai. Terima
   kasih!" / "Paket sudah aktif untuk seluruh keluarga."; cancelled → info square, "Patungan ini sudah ditutup." /
   "Hubungi {created_by_name} jika ada pertanyaan." (no name: "Hubungi keluarga Anda jika ada pertanyaan."); not found
   → `StateScreen icon={Link2Off}` "Tautan patungan tidak ditemukan" / "Mungkin tautannya terpotong atau patungan
   sudah dibatalkan. Minta tautan baru dari keluarga." + filled "Ke beranda" → `/`.

### 19.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only pay` passes. `curl -s http://127.0.0.1:3200/pay/patungan-rahman` contains "Ayo
  patungan untuk", `og:image`, "Rp 150.000" and "Yang didapat keluarga" (server HTML).
- With a remainder of Rp 5.000 the form sends 5000 and reaches `/checkout/…` (make such a patungan on the QA stack
  through the API; `test_patungan_rules` covers the server).
- Typing `1234567` shows `1.234.567`; nothing on the page says `PartyPopper` or "kamu"
  (`grep -n "PartyPopper" -r frontend/app frontend/components` prints nothing).

### 19.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only pay && QA_PHASE=06 npm run qa -- --only join
```

## Task 20: Checkout (commit 4)

### 20.1 What
`/checkout/{orderId}` as Paket frame 7: the status, the details, and transfer fields that can each be copied.

### 20.2 Where
`frontend/app/(app)/checkout/[orderId]/page.tsx` (server: `generateMetadata` `Pembayaran {orderId}`, params awaited,
noindex stays in `next.config.js`) + `frontend/app/(app)/checkout/[orderId]/CheckoutView.tsx` (client, today's
polling), `frontend/components/billing/CopyRow.tsx`, `frontend/components/pages.css`, `frontend/lib/i18n.tsx`
(`checkout.*`).

### 20.3 How
1. `SiteHeader variant="focused"`, which gains an optional `close?: { href: string }`: signed in, the text link
   "Tutup" (`x`) → `return_path` takes the language button's place. `.page-narrow`, always light, gap 24.
2. Head: 48 px tinted square (pending `clock`; paid success `check`; failed and expired info `info`), `h1`, 16
   `--ink-soft`:

   | Status | Title | Text | Action |
   |---|---|---|---|
   | pending | Menunggu pembayaran | Halaman ini diperbarui otomatis setelah pembayaran kami terima. + `role="status"` an 8 px `--accent` dot and "Memeriksa…" 14/600 | none filled |
   | paid, plan | Pembayaran diterima | Terima kasih! Paket sudah aktif. | filled "Buka pohon" → `/trees/{id}` (from `return_path`) |
   | paid, contribution | Pembayaran diterima | Terima kasih! Patungan Anda sudah tercatat. | filled "Lihat patungan" → `return_path` |
   | paid, print | Pembayaran diterima | Terima kasih! Pesanan Anda mulai kami siapkan. | filled "Lihat pesanan" → `return_path` |
   | failed, expired | Pembayaran tidak berhasil | Tidak ada dana yang ditarik. Silakan coba lagi. | filled "Coba bayar lagi" → `return_path` |

   The dot is static: a loop is allowed only for the skeleton and a spinner (§7.2 rule 11).
3. "Rincian" card (`h2` 20/26/700): tree name 600, the product line (`productLabel`; a contribution "Patungan ·
   {product}"), then `CopyRow`s (min 48, gap 12, top rule; label 14 `--muted`, value 16/600 tabular, outline 40 (48
   coarse) `copy` button): "Jumlah" ("Salin jumlah", copies digits only) and "ID pesanan" ("Salin",
   `aria-label="Salin ID pesanan"`). Toast "{field} disalin".
4. "Cara membayar" card, only while pending and `provider === "manual"`: "Bank", "Nomor rekening" (Salin), "Atas
   nama", "Jumlah tepat" (Salin), "Berita transfer" = the order id (Salin); a 240 x 240 QRIS image when
   `manual.qris_url` (`alt="Kode QRIS"`, on white); the optional note `bank_transfer` 14; a rule; 14/600 "Sudah
   transfer?" + outline `message-circle` "Kabari kami lewat WhatsApp" → `https://wa.me/{manual.whatsapp}?text=` "Halo,
   saya sudah transfer {jumlah} untuk pesanan {order_id} ({pohon})." Empty fields are left out; when bank and QRIS are
   both empty the card says "Rincian transfer belum tersedia. Hubungi kami untuk menyelesaikan pembayaran." and keeps
   the WhatsApp button if there is a number.
5. "Mode pengembang" box only when `can_simulate` (a QA and dev box: keep its behaviour, restyle with `Card` and two
   outline buttons). Last: text `arrow-left` "Kembali" → `return_path`.
6. Poll every 4 s while pending, only while the tab is visible; also on focus. Not found → `StateScreen` "Pesanan
   tidak ditemukan" / "Periksa tautan dari email atau buka Paket & pembayaran." + filled "Ke Pohon saya". A failed
   poll keeps the page and changes "Memeriksa…" to "Belum bisa memeriksa. Kami coba lagi otomatis."

### 20.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only checkout` passes (the seed has no bank values: the "belum tersedia" text shows).
- With the five settings exported for a hand-run QA stack
  (`BANK_NAME="Bank Contoh" BANK_ACCOUNT_NUMBER=0000000000 BANK_ACCOUNT_HOLDER="Jejak Silsilah" PAYMENT_WHATSAPP=620000000000`),
  four rows have their own copy button; each `aria-label` names its field.
- `grep -n "billing.copyLink\|toLocale" -r frontend/app/\(app\)/checkout` prints nothing.

### 20.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only checkout,pay
```

## Task 21: Part D screenshots (commit 5)

### 21.1 What
The part's gate and after-shots.
### 21.2 Where
`docs/redesign/shots/07/{billing,pay,checkout}.*.light.jpg`.
### 21.3 How
Both gate commands, then `QA_PHASE=07 npm run qa -- --copy-shots --only billing,pay,checkout`.
### 21.4 Acceptance
Both end with `Gate passed.`; 6 JPEGs, each compared with its board.
### 21.5 Verify
```sh
cd frontend && QA_PHASE=06 npm run qa && QA_PHASE=07 npm run qa -- --only trees,akun,anggota,usulan,billing,pay,checkout
```

---

# Part E: The person page

**Goal.** One person's story reads top to bottom: who they are and how they relate to the reader, five tabs instead of
seven, facts with sources, a life line that fills itself from the tree, the family's memories, and a history in
sentences.

- **Branch:** `redesign/07-person`. **Size:** L, 7 commits. **Boards:** Profil 1 and 3-7 (frame 2, the structured
  Keluarga tab, is phase 08), Kesalahan 9.
- **Read:** spec-pages §1.2, §1.10 (Foto, Warisan); BOARDS §1.2-§1.5, §9.2; DECISIONS §3.6, §4.7, §4.8, §11.13,
  §11.16, §11.20, §12.7; `frontend/app/(app)/trees/[treeId]/person/[id]/page.tsx` and every component it imports;
  `lib/kin-path.ts`, `lib/kin-words.ts` (05), `PersonForm`, `DateInput`, `PersonPicker` (04), `Lightbox` (05).

## Task 22: The shell, the hero and the facts (commit 1)

### 22.1 What
The page becomes a data shell; `PersonHero` and `FactsList` draw the left column (desktop) and the top (phone); five
tabs with working old links; loading, not found and archived states.

### 22.2 Where
`frontend/app/(app)/trees/[treeId]/person/[id]/page.tsx`;
`frontend/components/person-page/{PersonHero,FactsList}.tsx`;
`frontend/components/{person-detail/ProfilePhotoButton,proposals/ClaimStrip}.tsx`; `frontend/lib/image-resize.ts`;
`frontend/components/pages.css`; `frontend/lib/{i18n.tsx,i18n-collab.ts}`.

### 22.3 How
1. **Data.** First paint needs `api.getTree` and `api.getPerson`. In parallel and not blocking: `api.getGraph(treeId)`
   (cached with its ETag since the workspace), `listFacts`, `listChangeRequests({ person, limit: 100 })`, and
   `getChangelog` for owner and Kontributor. From the graph: `kinGraph(people, relationships)` and
   `kin = kinPath(g, tree.my_person, person.id)` when the viewer has a person. Each section shows its own skeleton or
   `ErrorState level="section"`; nothing else waits for it. Phase 08 replaces the family parts by `/family/`.
2. **Frame.** `SiteHeader variant="app" back={{ label: tree.name, href: "/trees/{id}?p={personId}" }}`;
   `.page-content`; `Breadcrumbs` "Pohon saya / {pohon} / {nama}"; from 1024 a grid `320px minmax(0,1fr)`, gap 32, the
   aside sticky at `calc(var(--h-topbar) + 24px)` when it is shorter than the window (else static). Under 1024 one
   column: hero, sticky tabs, content.
3. **`PersonHero`, desktop** (`<aside aria-label={name}>`, card, padding 24, gap 16), in order:
   - photo 272 x 340, radius `--r-md`, `object-fit: cover`, `alt="Foto {nama}"`; without a photo `--surface-2` with
     the initials 48/58 700 `--ink-soft`, `role="img"`, `aria-label="Belum ada foto {nama}"`. Initials skip title
     words, as `Avatar` does.
   - who may change it (today's rule in the page): outline `camera` "Ganti foto" / "Tambah foto", full width.
   - `h1` `fullName(person)` (`.h1`, `text-wrap: balance`); “{nickname}” 16 `--muted`; `lifeLine(person, locale)` 16
     `--ink-soft` with each " · " part unbreakable; the relation chip: 28 tall, radius `--r-sm`, `--accent-tint`,
     `--link`, `user` 16, "{Term} Anda" (`kinTerm`, first letter upper case); on oneself "Ini Anda"; no chip when the
     result is none or gated. Redacted: `lock` 16 + 14 `--muted` "Detail pribadi disembunyikan.".
   - `ClaimStrip` restyled as one line without a box: `user-check` 16 "Akun {name} terhubung" + text "Lepaskan"
     (ConfirmDialog "Lepaskan profil ini?" / "Akun ini tidak lagi terhubung ke {nama}."); `clock` "Klaim Anda menunggu
     admin"; or text `user-check` "Ini saya?" → the dialog phase 04 built ("Apakah ini Anda?").
   - rule, `FactsList`, rule.
   - the filled button (`pencil` 20): "Ubah detail" (owner, trusted, direct), "Usulkan perubahan" with 14 "Perubahan
     dikirim ke admin untuk disetujui." (`my_write_mode === "propose"`), "Sarankan koreksi" (Pembaca), "Ubah data
     saya" (own profile). It opens phase 04's `PersonForm` in a `Dialog` 560 titled like the button + " · {nama}"
     ("Sarankan koreksi untuk {nama}" for a Pembaca), with the dirty guard, the same `commit` calls and toasts as
     today's page.
   - outline "Lihat di pohon" → `/trees/{id}?p={personId}` (grows) and `⋯` (`aria-label="Pilihan lain untuk {nama}"`):
     `git-compare-arrows` "Kalkulator hubungan" (opens `#keluarga` and focuses the picker), `history` "Riwayat
     perubahan" (`#riwayat`), and for writers a separator and danger `archive` "Arsipkan orang" (today's archive with
     undo).
   - pending requests on this person: a pending box (1 px edge, radius `--r-md`, padding `8px 8px 8px 12px`) `clock`
     20, "{n} usulan perubahan untuk orang ini menunggu admin", text "Lihat" → `#riwayat`.
4. **`PersonHero`, under 1024** (padding from the page, gap 16): photo 88 x 110 (initials 24/29) beside name,
   nickname, life line and chip; the lock line; the filled button full width 56; "Lihat di pohon" + `⋯`; the pending
   box; outline "Semua detail ({n})" with `chevron-down` and `aria-expanded`, which opens the facts in place (content
   fades in `--dur-state`; the height snaps). "Ganti foto" moves into `⋯`. Photo, name and button must fit above the
   tabs on a 390 x 844 screen.
5. **`FactsList`** (`dl`, gap 12, `dt` 14/600 `--muted`, `dd` 16/24), only rows with a value, in this order: Lahir
   "{date} · {birth_place}", Wafat "{date} · {death_place}" (without a date: "Tanggal belum diisi"), Urutan lahir
   "Anak ke-{n}", only when `person.birth_order` is set, n = `birth_order` (the panel's rule, 03 Task B1; + " dari {m}", m =
   the larger of `birthScope(g, id)` (`lib/share-family.ts`, 03 Task B1) and n, so Eka reads "dari 4" like the panel), Jenis kelamin (empty:
   `gender.empty`), Kampung asal, Domisili (living), Makam "{place} · {plot}", Marga, Nama lain, Agama, Suku. The
   confidence word of today's `ConfidenceTag` follows a sourced date as a neutral `Tag` ("Pasti", "Kemungkinan",
   "Belum pasti"). "{n}" in "Semua detail" counts these rows.
6. **Tabs**: "Ringkasan" `#ringkasan`, "Keluarga" `#keluarga` with the number of parents, partners and children as its
   count, "Lini masa" `#lini-masa`, "Kenangan" `#kenangan`, "Riwayat" `#riwayat` (writers and suggesters, as today);
   label "Bagian profil". Old hashes map once on load: `overview`, `family`, `timeline` → their tabs, `history` →
   `riwayat`, `photos` → Kenangan at `#foto`, `heritage` → `#warisan`, `stories` → `#kisah`. `history.replaceState`
   writes the hash; Back never walks through tabs. Under 1024 the tab row is sticky under the header (`top: 56px`,
   `--bg`), gap 0, padding `0 4px`, scrolls sideways without a scrollbar, and brings the active tab into view. No edge
   fade (a mask gradient is forbidden, §2.6 of CONTRACTS); the half-cut tab is the cue.
7. **`lib/image-resize.ts`**: `resizeImage(file: File, maxEdge = 2048, quality = 0.85): Promise<File>`:
   `createImageBitmap(file, { imageOrientation: "from-image" })`, draw on a canvas, JPEG; returns the original when it
   is already within `maxEdge` and under 2 MB, or when decoding fails (the server then judges it).
   `ProfilePhotoButton` uses it (maxEdge 1200) instead of refusing files over 5 MB; the size message stays for what is
   still too large (`error.tooLarge`, n = 5).
8. **States.** Loading: aside skeleton (photo, 3 lines, 4 facts), tab row, 2 cards. Person 404, or `is_archived`:
   `StateScreen icon={Info}` "Orang ini tidak ada di pohon" / "Mungkin sudah diarsipkan atau digabungkan dengan data
   lain." + filled `arrow-left` "Kembali ke pohon"; writers also text "Lihat yang diarsipkan" →
   `/trees/{id}?panel=arsip`. Tree 403/404 or offline: `TreeState`.

### 22.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only person,person-citra` reports no `FAIL` for `one-h1`, `one-filled`, `targets`,
  `text-size`, `copy`, `axe` (later tasks keep it so).
- At 390 x 844, as `demo` on H. Bapak Rahman, the tab row's top is at or above y = 620 from the page top.
- As `citra` on Ahmad Rahman: "Masih hidup", "Detail pribadi disembunyikan.", "Sarankan koreksi"; no birth date
  anywhere in the page text.
- `/trees/{id}/person/{pid}#photos` opens Kenangan at Foto. `/trees/{id}/person/999999` shows the not-found state with
  one `h1`.

### 22.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only person,person-citra
```

## Task 23: Ringkasan (commit 2)

### 23.1 What
The seven cards of the overview.

### 23.2 Where
`frontend/components/person-page/OverviewTab.tsx`; `frontend/components/person-detail/ProfileCards.tsx`;
`frontend/components/facts/FactsPanel.tsx`; `frontend/components/pages.css`; `frontend/lib/{i18n.tsx,i18n-collab.ts}`.

### 23.3 How
Column max 680, gap 16; each a static card, padding 16, gap 12, `h2` 20/26/700. A card without content that the viewer
cannot fill is not shown.
1. "Hubungan dengan Anda" (viewer has a person, not oneself, a known relation): 16/600 `kinAnswer` ("H. Bapak Rahman
   adalah kakek Anda."); 14 `--ink-soft` the path, each name a link: phase 05's path steps joined as "Anda → ayah
   Anda, Ahmad Rahman → ayahnya, H. Bapak Rahman" (only when it has 2 steps or more); 14 "Biasa dipanggil:
   {kinCallTerms joined with ", "}" (style of the tree; left out when empty). Border 1 px `--border`, no accent.
2. "Catatan": the text (`white-space: pre-wrap`, max 68ch); empty: "Belum ada catatan." + outline 40 `plus` "Tambah
   catatan" (opens the form with the notes field focused).
3. "Kontak": today's `ContactCard` logic; number as text, outline `message-circle` "Kirim pesan WhatsApp", text "Salin
   nomor"; e-mail as a `mailto:` link; "Ubah" for the claimant opens the form in place with `Field`s and `Select`
   "Siapa yang bisa melihat".
4. "Makam": "{place} · {plot}", outline `map-pin` "Arahkan ke makam".
5. "Peringatan" (exact death date): four tiles (4 columns, 2 under 760, gap 8, padding `12px 16px`, `--surface-2`): "7
   hari", "40 hari", "100 hari", "1000 hari" 16/600; passed: `check` 16 "sudah lewat"; coming: the date. The nearest
   coming one (a tile or the haul) is a full-width box under them with 1.5 px `--border-control`: `clock` 16
   "Berikutnya" 14/600, "Haul ke-{n}" 16/600, 14 "{hijri} · perkiraan {dayLong}". Nothing is faded. Then 14 `--muted`
   `remember.hint`. Compute "today" after mount. `lib/remembrance.ts` may keep its `Intl` calls for the Hijri calendar
   (client only, after mount).
6. "Sumber dan versi lain" (`FactsPanel`): rows with a rule between, `file-text` 20 "{Label}: {current value} ·
   Sumber: {source}" + the confidence tag, `history` 20 "Versi lain: {value} · {source}"; 14 `--muted` the author's
   name; a document as a text link `paperclip` "Lihat dokumen"; delete in a row `⋯` (ConfirmDialog, today's texts).
   Writers: outline 40 `plus` "Tambah sumber atau versi" → `Dialog` 560 with `Select` "Tentang", `RadioGroup` "Jenis"
   ("Sumber data saat ini", "Versi lain"), the value (for `birth_date` and `death_date` phase 04's `DateInput`, stored
   as the text of `day(date, precision, "id")`), `Field` "Sumbernya", `Select` "Kepastian", the file (or the locked
   row). Empty for writers: `facts.empty`.
7. "Keluarga": chips (`.chip` size 40, 48 hit: gender glyph 16 + name) of parents, partners, children in that order,
   at most 12, then text "Lihat semua" → `#keluarga`. Empty: "Belum ada keluarga yang tercatat."

### 23.4 Acceptance
- As `budi` on H. Bapak Rahman the cards match Profil frame 1 (the path line, four "sudah lewat" tiles, one
  "Berikutnya" box).
- As `demo` (Dewi) on Ahmad Rahman: "Ahmad Rahman adalah kakak laki-laki Anda." or the term `kinTerm` gives; on Rina
  no relation card while `GATES.kinAffinal` is false.
- `grep -n "opacity" frontend/components/pages.css` prints only transitions between 0 and 1 of entering or leaving
  content.

### 23.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only person,person-citra
```

## Task 24: Keluarga, until phase 08 (commit 3)

### 24.1 What
A correct flat list of the close family and the comparison with someone else. The structured tab (marriages, step,
in-law groups, editing) is `FamilyTab.tsx` of phase 08; build no part of it here.

### 24.2 Where
`frontend/components/person-page/{RelativesTab,CompareCard}.tsx`; removed
`frontend/components/relationship-calculator/RelationshipCalculator.tsx`; `frontend/lib/i18n.tsx`.

### 24.3 How
1. `RelativesTab` (column max 680, gap 32): the relation card of Task 23 item 1; then groups from `api.getRelatives`
   in this order, each `h2` 20/26/700 and `PersonRow`s (`href` to that person's page, `meta` = `lifespan`): "Orang
   tua", "Pasangan", "Anak", "Saudara kandung", "Saudara satu orang tua" (never "tiri"), "Kakek-nenek". Nobody:
   section empty "Belum ada keluarga yang tercatat." Writers read 14 `--muted` "Tambah atau ubah hubungan keluarga di
   pohon." + outline "Buka di pohon" → `/trees/{id}?p={personId}`. Today's "✕" disconnect mode goes: the workspace has
   it since phase 04.
2. `CompareCard` ("Bandingkan dengan orang lain", id `kalkulator`): `SegmentedControl` label "Bandingkan" "Dengan
   saya" | "Dengan orang lain" (the first only when the viewer has a person); `PersonPicker` "Pilih seseorang" in the
   second mode, over the graph's people, excluding this person. The answer (`aria-live="polite"`): 16/600 "{A} adalah
   {term} {B}." with A = this person and B = the other; the path line ("{B} → … → {A}"); "Biasa dipanggil: …". No
   known relation: the `kin.none` sentence. Computed from the graph with `kinPath`; no request.

### 24.4 Acceptance
- On Ahmad Rahman as `demo`: the six groups show the seed's people; Eka's page lists Budi and Citra under "Saudara
  satu orang tua".
- `grep -rn "tiri" frontend/components/person-page frontend/lib/i18n.tsx` prints only the `kin`/`rel` terms of step
  relations.
- `grep -rln "RelationshipCalculator" frontend` prints nothing.

### 24.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only person
```

## Task 25: Lini masa (commit 4)

### 25.1 What
The life line fills itself from the tree and respects date precision.

### 25.2 Where
`frontend/components/timeline/LifeTimeline.tsx`, `frontend/lib/life-events.ts` + `life-events.test.mjs` (new),
`frontend/components/pages.css`, `frontend/lib/i18n.tsx`.

### 25.3 How
1. `lifeEvents(person, people: Person[], relationships: Relationship[], events: LifeEvent[]): LifeRow[]` with
   `LifeRow = { key; kind: LifeEventType | "child"; title: { key: string; vars?: Record<string, string> } | string; date; precision; place; description; auto: boolean; eventId?: number }`.
   Automatic rows: "Lahir" (`birth_date`, `birth_place`); "Menikah dengan {nama}" per partner with a `start_date` (its
   precision); "Anak lahir: {nama}" per child with a birth date; "{Ayah|Ibu|Orang tua} wafat: {nama}" and
   "{Suami|Istri|Pasangan} wafat: {nama}" when dated and not before the person's own birth or after their death;
   "Wafat" (`death_date`, `death_place`). Manual events keep their title or type label. Order: date ascending, then
   birth first and death last on equal dates, undated manual events at the end. Stored events of type `birth` or
   `death` with the same date as the automatic row replace it (so nothing shows twice).
2. Markup: `<ol>`; each `<li>` gap 16: a 40 px circle (1.5 px `--border-control`, `--surface`, icon 20) with a 1 px
   `--border` line to the next (none after the last); body padding `8px 0 20px`: title 16/600 + `Tag` "otomatis"; 14
   `--muted` "{date} · {place}" (long dates; "sekitar 1943" for `about`); description 16. Icons: birth `star`,
   marriage `heart`, child `users`, death `flower-2`, and today's for the others. A manual row has `⋯` "Hapus
   peristiwa" (writers; today's delete with undo).
3. No manual events: a card after the rows: 600 "Belum ada peristiwa lain." / "Catat sekolah, pekerjaan, pindah rumah,
   atau naik haji agar kisahnya lengkap." + outline `plus` "Tambah peristiwa" (writers); with events the button stands
   alone under the list.
4. The form opens in a `Dialog` 560 "Tambah peristiwa": `Select` "Jenis peristiwa", `Field` "Tanggal" (native date
   input: events store a full date only), "Judul" (placeholder "mis. Lulus kuliah"), "Tempat", `Textarea` "Catatan
   (opsional)"; "Batal" + filled "Tambah peristiwa". Title and date both empty: "Isi judul atau tanggalnya."
5. Redacted: `lock` info row `timeline.privacyHidden`, and only what the server sent.

### 25.4 Acceptance
- `life-events.test.mjs` on the Rahman fixture of BOARDS §1: H. Bapak Rahman gives exactly, in order, Lahir; Menikah
  dengan Hj. Ibu Siti; Anak lahir: Ahmad Rahman; Anak lahir: Dewi Rahman, S.Pd.; Wafat; Ahmad gives "Ayah wafat: H.
  Bapak Rahman" between the right rows; an `about` birth keeps its precision.
- The tab shows "sekitar 1943" on Hj. Ibu Siti, never "1 Januari 1943".

### 25.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only person
```

## Task 26: Kenangan: photos, heritage, stories (commit 5)

### 26.1 What
One tab for photos, heritage and the family's stories; uploads that shrink and show progress; a voice recorder; delete
only where it is allowed.

### 26.2 Where
`frontend/components/person-page/MemoriesTab.tsx`; `frontend/components/media/{MediaGallery,UploadDetailsDialog}.tsx`;
`frontend/components/heritage/{HeritagePanel,VoiceRecorder,AudioPlayer}.tsx`;
`frontend/components/comments/Comments.tsx`; `frontend/components/places/PlacesPanel.tsx`;
`frontend/components/pages.css`; `frontend/lib/{i18n.tsx,i18n-collab.ts}`; `backend/people/views.py`
(`CommentViewSet`) and its test.

### 26.3 How
Sections (gap 32, max 680, `h2` `.h2`) "Foto" `#foto`, "Warisan keluarga" `#warisan`, "Kisah dari keluarga" `#kisah`,
each with its own loading and error state.
1. **Foto.** Grid `repeat(auto-fill, minmax(112px, 1fr))` (160 from 760), gap 8, square tiles, radius `--r-md`, each a
   `<button>` (`aria-label` = caption or "Foto {nama}") that opens `Lightbox` (caption + " · {dayLong(event_date)}").
   First tile for writers: "Tambah foto" (`image-plus` 24 + 14/600, 1.5 px solid `--border-control`) = the label of a
   hidden `multiple accept="image/*"` input. Each file: `resizeImage`, then `uploadMedia(…, onProgress)`, two at a
   time; its tile shows "{n}%" 14/600 on `--surface-2` and a `role="progressbar"`; a failure turns the tile into
   "Gagal diunggah" + text "Coba lagi". When a batch is done `UploadDetailsDialog` asks once per photo "Keterangan
   (opsional)" (placeholder "mis. Pernikahan 1962") and "Tanggal peristiwa (opsional)", "Lewati" + filled "Simpan"
   (`updateMedia`). Delete: in the lightbox, a `⋯` "Hapus foto" → ConfirmDialog "Hapus foto ini?" / "Foto ini akan
   hilang untuk semua anggota pohon." (give `Lightbox` an optional `actions?: ReactNode` slot beside its close button
   if it has none). Plan without gallery: the first tile is a locked tile (`lock`) "Galeri foto ada di paket Keluarga"
   that opens the upgrade sheet; existing photos stay. Empty: a card, 48 px `--surface-2` square `image` 24, "Belum
   ada foto." 600, and for writers outline `plus` "Tambah foto" at the right. Redacted: the `media.privacyHidden` row.
2. **Warisan.** One card per item (padding 16, gap 8): neutral `Tag` of the kind, `h3` 20/26/700, body 16 (6-line
   clamp + text "Selengkapnya"), 14 `--muted` "Ditulis oleh {name}" ("Direkam oleh" for recordings) + " · {dayLong}";
   image full width, radius `--r-md`; `AudioPlayer`; writers' `⋯` "Hapus" (today's confirm). Outline `plus` "Tambah
   warisan" → `Dialog` 560: `RadioCardGroup` "Jenis" with the four kinds (recording locked on Gratis: "Perlu paket
   Keluarga"), "Judul" with today's hints, "Tanggal (opsional)", body, file. Empty: "Belum ada warisan keluarga." /
   "Simpan cerita, resep, rekaman suara, atau benda pusaka tentang {nama}."
   - `AudioPlayer({ src, label })`: play/pause 48 round outline button (`aria-label="Putar {label}"` / "Jeda
     {label}"), an `<input type="range">` (`aria-label="Posisi rekaman"`), "0:42 / 3:10" 14 tabular; `preload="none"`.
   - `VoiceRecorder({ onRecorded(file) })`, shown for the recording kind when `window.MediaRecorder` and
     `getUserMedia` exist, above the file input: outline `mic` "Rekam suara" → "Merekam… 0:42" with a static
     `--danger` dot + outline `square` "Berhenti" → `AudioPlayer` + text "Buang" and the recording as the form's file.
     MIME: the first supported of `audio/webm;codecs=opus`, `audio/mp4`; names `rekaman.webm` or `rekaman.m4a` (the
     server's `file_kind` reads the extension). Stops by itself at 30 minutes; stops the microphone track on stop,
     discard and unmount. Permission refused: "Izinkan akses mikrofon di peramban untuk merekam."
3. **Kisah** (`Comments`): avatar 40, name 16/600, time 14, text 16 (`pre-wrap`); `⋯` "Hapus kisah" only for its
   author and the owner; composer under a rule: `Textarea` "Tulis kenangan tentang {nama}", outline "Kirim". Empty:
   "Belum ada kisah." / "Bagikan kenangan tentang {nama} untuk anak cucu." A Pembaca on a living person: the info row
   "Kisah dari keluarga dibuka untuk kerabat yang telah wafat." instead of the composer. Backend:
   `CommentViewSet.get_permissions` returns the any-role permission for `create` **and** `destroy`, so a Pembaca can
   delete their own story (`destroy` already refuses anyone else but the owner).
4. **Tempat** (`PlacesPanel`, in the workspace dialog): count as "{n} orang" text, bar 6 px `--accent` on
   `--surface-2`, chips "{nama} · {label}" (8, then text "{n} lainnya" that shows the rest), empty "Belum ada tempat."
   / "Isi tempat lahir, kampung asal, atau peristiwa merantau, dan tempat-tempat itu akan berkumpul di sini." No
   filter chips (P2).

### 26.4 Acceptance
- `cd backend && python manage.py test people`: a Pembaca deletes their own comment (204), not another's (403).
- By hand on the QA stack as `demo` (Keluarga plan): three photos of 8 MB upload with progress and arrive under 2048
  px; switching off the network in the middle shows "Gagal diunggah" and "Coba lagi" works.
- A recording made in Chromium plays back after saving and is listed as audio.
- `grep -rn "alt=\"photo\"\|Upload failed\|type=\"file\"" frontend/components/media frontend/components/heritage`
  prints only the two labelled file inputs.

### 26.5 Verify
```sh
cd backend && .venv/bin/python manage.py test people && cd ../frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only person
```

## Task 27: Riwayat, and the old parts removed (commit 6)

### 27.1 What
One feed instead of two lists; the files this page was the last to use go.

### 27.2 Where
`frontend/components/person-page/HistoryFeed.tsx`; the page; removed
`frontend/components/proposals/ProposalsPanel.tsx`, `frontend/components/person-detail/PersonDetailPanel.tsx`;
`frontend/app/globals.css`.

### 27.3 How
1. `HistoryFeed({ items, canReview, … })` draws `groupByDay(personFeed(…))` (Task 13): sections gap 24, day label
   14/600 `--muted`, an `<ol>` gap 16; each item gap 12: a 32 px avatar of the actor (pending items: a 32 px circle in
   the pending triple with `clock`), the sentence 16/24 with the actor in normal weight, at the right 14 `--muted` the
   relative time (`title` = `stamp()`), then its lines 14 "{from} → {to}" (with the label when there are several), the
   status pill for anything not simply applied ("Menunggu persetujuan", "Ditolak", "Dikembalikan", …) with "Alasan:
   {reason}", text "Lihat usulan" (pending: unfolds the `ProposalCard` in place with its actions) and, for a reviewer
   on an applied request, text `undo-2` "Kembalikan" (the confirm of Task 15).
2. First 30 items, then outline "Tampilkan lebih banyak". Empty: "Belum ada perubahan." / "Setiap perubahan pada
   {nama} akan tercatat di sini."
3. Delete `ProposalsPanel.tsx`; delete `PersonDetailPanel.tsx` (its `genderLabel` and `lifeLine` are replaced by the
   `gender.*` keys and `lib/format.ts`); delete `formatPersonDate` and friends' imports from the files of this part.
   Remove the `globals.css` rules of `.profile-*`, `.pd-facts`, `.rel-*`, `.person-chip*`, `.timeline*`, `.diff-*`,
   `.lifeline*`, `.media-*`, `.upload-box`, `.facts-*`, `.fact*`, `.heritage*`, `.comment*`, `.remember-*`,
   `.claim-strip*` that nothing uses any more (check each with `grep -rn`).

### 27.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only person,person-citra` passes in full.
- On H. Bapak Rahman as `demo` the feed's text matches neither `/\b[a-z]+_[a-z]+\b/` nor `/\d{4}-\d{2}-\d{2}/`, and
  has the pending "Budi mengusulkan: ubah tanggal lahir" on top.
- `grep -rln "ProposalsPanel\|PersonDetailPanel\|formatPersonDate" frontend/app frontend/components` prints nothing.

### 27.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=07 npm run qa -- --only person,person-citra
```

## Task 28: Part E screenshots (commit 7)

### 28.1 What
The part's gate and after-shots.
### 28.2 Where
`docs/redesign/shots/07/{person,person-citra}.*.light.jpg`.
### 28.3 How
Both gate commands, then `QA_PHASE=07 npm run qa -- --copy-shots --only person,person-citra`.
### 28.4 Acceptance
Both end with `Gate passed.`; 4 JPEGs, each compared with its board; the PR description says that frame 2 of Profil
waits for phase 08.
### 28.5 Verify
```sh
cd frontend && QA_PHASE=06 npm run qa && QA_PHASE=07 npm run qa -- --only trees,akun,anggota,usulan,billing,pay,checkout,person,person-citra
```

---

# Part F: Poster studio

**Prints are not sold (DECISIONS §12.19, owner, 20 Dec 2026). This wins over the tasks below:**

- **Task 31 is not built.** Skip it and its commit. `PrintOrderDialog.tsx` and `lib/provinces.ts` are not created.
- **Task 30:** "Unduh PDF" is the one filled button (icon `download`); no "Pesan cetak" anywhere, so no disabled reason
  for it either. The page's sentence is "Atur isi dan ukuran, lalu unduh PDF untuk dicetak sendiri." The watermark note
  is "Poster di paket Gratis memakai tanda air tipis." + "Lihat paket" (owner). The phone's fixed bar holds the one
  button at full width.
- **Task 32:** delete `components/print/OrderPrintForm.tsx` here. The order card still shows for trees with old orders;
  for its check create five `PrintOrder` rows, one per status, in the QA stack's `manage.py shell`. The
  `?ordered=1` toast is not needed.
- The order fields of Part A (Task 5) and the `printorder.*` names that `PrintOrders` uses stay.

**Goal.** A poster the family can trust before paying: choose what is on it and how big, see the exact paper, read
whether the names will be legible, save a PDF, or order a print in three steps. The tree on paper is the tree on
screen.

- **Branch:** `redesign/07-print`. **Size:** L, 4 commits. **Boards:** Paket 8-12, Kesalahan 9 ("Poster").
- **Read:** spec-pages §1.8 (its "Gaya", its `Klasik`/`Bersih` and its poster colours are void); DECISIONS §8.1, §8.6,
  §11.22, §10 #4 and #21; BOARDS §10.1 frames 8-12; `02-tree.md` Tasks 10, 11 (step 11, the print page), 15, 16;
  `lib/lineage.ts` (`familyGraph`, `lineageSet`, `descendantSet`, `rootFor`, `defaultRoot`);
  `docs/redesign/reference/tokens.css` (`.poster-sheet`).

**Two drawings of one sheet.** On screen the sheet is a scaled-down preview: the tree is drawn at the `ikhtisar` level
(bars, and 14 px labels that do not scale), because a name below 14 px may not be shown (§8.6). On paper it is drawn
at the `baca` level, in millimetres. The print drawing is mounted only while printing, so there is never more than one
`[data-tree-world]` on the page.

## Task 29: The size math and the tree on paper (commit 1)

### 29.1 What
`lib/poster.ts` (pure, tested): the options and their URL, which people are on the poster, the paper, the scale, the
legibility line. Two small additions to `TreeScene`.

### 29.2 Where
`frontend/lib/poster.ts`, `frontend/lib/poster.test.mjs`; `frontend/components/tree-view/{TreeScene,TreeCard}.tsx`;
`frontend/components/pages.css`.

### 29.3 How
1. ```ts
   export type PaperSize = "a4" | "a3" | "a2" | "a1";
   export type Content = "semua" | "keturunan" | "leluhur";
   export type Direction = "auto" | "mendatar" | "tegak";
   export interface PosterOptions {
     isi: Content; dari: number | null; gen: number | null;      // gen null = every generation
     ukuran: PaperSize; arah: Direction; judul: string; sub: string;
     tahun: boolean; foto: boolean; panggilan: boolean; qr: boolean;
   }
   export type PosterQuery = Record<string, string>;
   export const PAPERS: Record<PaperSize, { w: number; h: number; label: string }>; // mm, portrait
   export const MARGIN = 10, TITLE_BAND = 28, FOOTER_BAND = 14, FOOTER_BAND_QR = 24, MAX_SCALE = 0.8; // mm, mm, mm, mm, mm per px
   export const NAME_PX = 16;
   export function toQuery(o: PosterOptions, defaults: PosterOptions): PosterQuery;  // only what differs
   export function fromQuery(q: URLSearchParams, defaults: PosterOptions): PosterOptions; // ignores what is not valid
   export function posterPeople(people: Person[], relationships: Relationship[], o: PosterOptions): { ids: Set<number>; generations: number };
   export function sheetFit(layout: { width: number; height: number }, ukuran: PaperSize, arah: Direction, qr: boolean):
     { w: number; h: number; landscape: boolean; scale: number; namePt: number };
   export function readability(namePt: number): "good" | "small" | "tooSmall";
   export function previewLabels(layout: TreeLayout, k: number, names: Map<number, string>, width: (text: string) => number):
     { id: number; x: number; y: number }[];
   ```
   - `PAPERS`: A4 210 x 297 "A4 · 21 × 29,7 cm"; A3 297 x 420 "A3 · 29,7 × 42 cm"; A2 420 x 594 "A2 · 42 × 59,4 cm";
     A1 594 x 841 "A1 · 59,4 × 84,1 cm".
   - `sheetFit`: area = paper minus `2 * MARGIN` each way, minus the title band and the footer band (24 with a QR
     code, which is 22 tall, else 14) in height; `scale = min(areaW / layout.width, areaH / layout.height, MAX_SCALE)`
     mm per px; `auto` takes the orientation with the larger scale (a tie: landscape);
     `namePt = NAME_PX * scale * 72 / 25.4`.
   - `readability`: ≥ 7 good; ≥ 5 small; else tooSmall.
   - `posterPeople`: people and relationships are the graph's without pending ones. `semua` = everyone; `keturunan` =
     `descendantSet(familyGraph(…), dari)`; `leluhur` = the person and every drawn ancestor. `generations` = the
     number of rows of that set. With `gen = n`: `semua` and `keturunan` keep the rows 0 … n-1 of `computeTreeLayout`
     of the full set (`LayoutNode.row`); `leluhur` keeps the person and n-1 rows above.
   - `previewLabels`: the rule of `OverviewLayer` (02-tree Task 15) without selection: candidates with children first
     by number of drawn descendants, then the rest; a label box is `width(name) + 14` by 24, centred on the bar; place
     it when it overlaps no placed label and stays inside the sheet; at most 40.
   - Query keys: `isi, dari, gen, ukuran, arah, judul, sub, tahun, foto, panggilan, qr`; booleans `1`/`0`; `judul` and
     `sub` cut at 80 characters.
2. `TreeScene` gains `years?: boolean` (default `true`; `false` draws the cards without their years line, the name
   centred in the card) and `photos?: Map<number, string>` (a 24 x 24 photo in place of the gender glyph, in the
   glyph's shape: square radius 4, circle, or square for an empty gender; never used outside the poster, §10 #4).
   `TreeCard` takes the two values as plain props.
3. `pages.css`, so the sheet is white whatever the theme and the casings of §12.4 erase to white:
   ```css
   .poster-sheet { --bg: var(--paper); --surface: var(--paper); --ink: var(--paper-ink); --ink-soft: var(--paper-ink);
     --muted: var(--paper-ink-muted); --line: var(--paper-line); --deceased-fill: var(--paper); }
   ```
   The sheet element also carries `data-theme="light"`.

### 29.4 Acceptance
`poster.test.mjs`:
- a 1000 x 700 layout on A2 auto without a QR code: landscape, `scale` = min(574 / 1000, 358 / 700) = 0.5114 (±
  0.001), `namePt` 23.2 (± 0.1);
- a 100 x 76 layout is capped at 0.8; a 20000 x 1500 layout on A4 is `tooSmall`; the limits 7 and 5 fall on the right
  side;
- `fromQuery(toQuery(o))` gives `o` back for three option sets; `ukuran=a9`, `gen=0` and `dari=abc` give the defaults;
- on the Rahman fixture: `keturunan` of Ahmad holds Nadia, Rina, Budi, Gita, Citra, Eka, Fajar, Hana (Nadia as a
  co-parent) and no founder; with `gen = 2` Hana and Gita are handled by their rows (Gita stays beside Budi, Hana
  goes); `leluhur` of Hana holds her parents, Budi's parents and the founders.
- no two preview labels overlap on the Rahman layout at k 0.5.

### 29.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=06 npm run qa -- --only qa-tree-full,qa-tree-compact
```

## Task 30: The studio (commit 2)

### 30.1 What
`/trees/{id}/print` as Paket frame 8: options left, the sheet right, PDF.

### 30.2 Where
`frontend/app/(app)/trees/[treeId]/print/page.tsx`;
`frontend/components/print/{PosterStudio,PosterOptions,PosterSheet}.tsx`; `frontend/components/pages.css`;
`frontend/app/globals.css` (delete the `.print-*` rules); `frontend/lib/i18n.tsx` (`poster.*`; the `print.*` keys go);
`frontend/app/(app)/staf/(shell)/cetak/page.tsx`.

### 30.3 How
1. **Page.** Loads `getTree`, `getGraph`, `listShareLinks` (owner and Kontributor; others get none), `catalog`,
   `listPrintOrders`. `SiteHeader app` with `back`, `.page-content`, `Breadcrumbs` "… / Poster", `PageHeader` "Poster
   pohon keluarga", "Atur isi dan ukuran, lalu unduh PDF atau pesan versi cetak.", actions outline `download` "Unduh
   PDF" and, for owner and Kontributor, filled `printer` "Pesan cetak". Options live in the URL
   (`history.replaceState`, only what differs from the defaults) and are read once on load.
2. **Defaults:** `isi` semua; `dari` for Keturunan = `tree.main_root` or `defaultRoot(g)`, for Leluhur = the viewer's
   person or the same root; `gen` null; `ukuran` a2; `arah` auto; `judul` the tree's name; `sub` empty; `tahun` on;
   `foto` on when at least one drawn person has a photo; `panggilan` off; `qr` on when a whole-tree share link exists.
3. **`PosterOptions`** (card, 340 wide, padding 20, gap 24, sticky under the header from 1024; each group a `fieldset`
   with a 14/600 `legend`):
   - "Isi poster": `RadioGroup` "Seluruh pohon", "Keturunan dari", "Leluhur dari"; the chosen one of the last two
     shows a `PersonPicker` under it (the other's is disabled);
   - "Generasi": a stepper, `minus` and `plus` 48 with `aria-label="Kurangi generasi"` / `"Tambah generasi"`, the
     value between them in an `aria-live="polite"` span: "Semua ({n})" at the maximum, else "{k}" ; from 1;
   - "Ukuran kertas": `RadioCardGroup`, each with a small outline of the paper in proportion (A1 = 24 px tall) and its
     label;
   - "Arah": `SegmentedControl` "Otomatis", "Mendatar", "Tegak";
   - "Judul", "Subjudul" (placeholder "mis. Bani Rahman · 1940–2026"), 80 characters;
   - "Tampilkan": `Checkbox`es "Tahun lahir–wafat"; "Foto" (nobody has one: `aria-disabled`, reason "Belum ada foto di
     pohon ini."); "Nama panggilan"; "Kode QR ke halaman berbagi" (no link: reason "Buat tautan berbagi dulu di
     pohon.").
4. **Layout of the tree:** `semua` and `keturunan` →
   `computeTreeLayout(people, rels, { geometry: GEOMETRY_FULL, ranks: layoutRanks({ people, relationships: rels, coparents }) })`;
   `leluhur` → `computePedigreeLayout(people, rels, dari, { geometry: GEOMETRY_FULL })`. Nothing folds on a poster.
   `privateMarks` as in the workspace (owner and Kontributor). Memoise on people, relationships and the options that
   change the set. Nickname on: the people map passed to the drawing carries `name: "{name} “{nickname}”"` (layout
   unchanged).
5. **`PosterSheet mode="screen"`**: the preview column is a `--surface-2` block, radius `--r-lg`, padding 32 (16 under
   760), the paper centred in it: a box with `aspect-ratio: {w} / {h}`, as wide as fits (max height
   `calc(100vh - 240px)`, so a portrait sheet stays whole), white, 1 px `--border`, `--shadow-float`, class
   `poster-sheet`, `data-theme="light"`, `role="img"`, `aria-label="Pratinjau poster {judul}, {paper}, {arah}"`, its
   content `inert`. Inside, in proportion to the mm values: the title Literata 600 `clamp(16px, 2.2cqw, 24px)` (a
   container query unit on the sheet) and the subtitle 14, centred in the title band; the tree:
   `TreeScene level="ikhtisar" preset="full" paper` in a box scaled with `transform: scale(k)`, `--inv-k: {1 / k}`;
   over it, unscaled, `previewLabels` as `.ov-label`s; the footer 14 `--paper-ink-muted` "Dibuat dengan Jejak Silsilah
   · jejaksilsilah.id · {dayLong(today)}" (plans with `branding`: "{pohon} · dibuat dengan Jejak Silsilah · {date}"),
   at its right the QR (48 px on screen). If the footer does not fit a narrow preview it wraps to two lines. Under the
   paper, centred: 14 "{A2 · 42 × 59,4 cm} · {mendatar|tegak}" and the legibility line 14/600 with an icon: good
   `check` `--success` "Nama tercetak {n} pt · mudah dibaca"; small `circle-alert` `--pending` "Nama tercetak {n} pt ·
   kecil, pilih kertas lebih besar atau kurangi generasi"; too small `circle-alert` `--pending` "Terlalu kecil untuk
   dibaca. Pilih kertas lebih besar atau kurangi generasi." (a limit is not an error, §3.4) and "Pesan cetak" is
   `aria-disabled` with the reason "Nama terlalu kecil untuk dicetak." `{n}` with one decimal and a comma. Changing
   the size or the direction swaps the sheet with opacity, `--dur-state`. More than 300 drawn people: draw the preview
   in a `startTransition`, so the controls stay responsive.
6. **`PosterSheet mode="print"`**: rendered in a portal on `<body>` (`.poster-print`), only between `beforeprint` and
   `afterprint`. The component listens to both events; on `beforeprint` it mounts with `flushSync` (so the browser's
   own menu works too) and unmounts on `afterprint`. The sheet is `{w}mm` x `{h}mm`; title 11 mm and subtitle 5 mm
   Literata; tree box `scale({mm per px * 96 / 25.4})` with
   `TreeScene level="baca" preset="full" paper rail years={tahun} photos={…}`; the footer 4 mm text and a 22 mm QR.
   With `rail`, add 64 px to the layout's width before `sheetFit`, in both modes, and shift the tree by 64. An
   injected `<style data-poster-page>` says `@page { size: {w}mm {h}mm; margin: 0 }`.
   ```css
   .poster-print { display: none; }
   @media print {
     body:has(.poster-print) > *:not(.poster-print) { display: none; }
     .poster-print { display: block; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
   }
   ```
   (`display: none` on screen keeps it out of the gate's visible checks.)
7. **"Unduh PDF"**: in-app browsers (`/WhatsApp|FBAN|FBAV|Instagram|Line\/|; wv\)/` in the user agent) cannot print:
   an info row instead, "Untuk mengunduh PDF, buka halaman ini di Chrome atau Safari." + outline "Salin tautan
   halaman". Otherwise `window.print()`; under the actions 14 `--muted` "Di jendela cetak, pilih “Simpan sebagai
   PDF”." When the size is too small, the PDF is still allowed.
8. **Watermark** on both drawings when `entitlements.hd_export` is false: "Jejak Silsilah · Gratis" three times at
   -24°, 7 % `--paper-ink`, `aria-hidden` (§3.8 rule 7 allows no opacity over text: draw it *under* the tree, above
   the paper, as `color-mix(in srgb, var(--paper-ink) 7%, transparent)`). Under the actions: "Poster di paket Gratis
   memakai tanda air tipis. Hasil Pesan cetak tidak pernah memakai tanda air." + text "Lihat paket" (owner).
9. **Under 1024**: the preview first, then the two lines, outline full-width `sliders-horizontal` "Atur poster" that
   opens the options in a `Dialog` (footer: filled "Selesai"); the two actions sit in a bar fixed to the bottom
   (`--surface`, top border, padding `8px 20px calc(8px + env(safe-area-inset-bottom))`, each half the width, 56) and
   leave the page header.
10. **States.** Loading: option and paper skeletons at the A2 landscape ratio. Error: `TreeState` (title "Data pohon
    gagal dimuat untuk poster."). No people: centred state "Pohon ini belum punya orang." + outline "Buka pohon".
11. The staff print page gets one line under the address:
    `{[o.village, o.district, o.province].filter(Boolean).join(", ")}` and the poster options as "key: value" text
    (the rest of `/staf` is phase 09).

### 30.4 Acceptance
- `QA_PHASE=07 npm run qa -- --only print` passes, `tree-lines`, `tree-names` and `text-size` included.
- The paper box at A2 landscape has the ratio 594 / 420 (± 0.5 %); no bar or label crosses the sheet's edge at 390.
- With the dark theme stored, every computed text colour inside `.poster-sheet` is `--paper-ink` or
  `--paper-ink-muted` and its background is white (`getComputedStyle`).
- `page.emulateMedia({ media: "print" })` after dispatching `beforeprint`, then
  `page.pdf({ preferCSSPageSize: true })` in a throw-away Playwright script: one page, 594 x 420 mm (± 1), names
  readable when zoomed, the "=" rules, the divorce ticks and the rail visible. Attach the PDF's picture to the PR; do
  not commit the script.
- On Uji 9 (600 people): "Seluruh pohon" on A4 says "Terlalu kecil untuk dibaca…" and "Pesan cetak" is disabled with
  its reason; changing an option answers within 1 s.
- The browser console shows no hydration warning;
  `grep -rn "print-sheet\|print-toolbar\|toLocale" frontend/app frontend/components` prints nothing.

### 30.5 Verify
```sh
cd frontend && npm test && npm run typecheck && QA_PHASE=07 npm run qa -- --only print
```

## Task 31: Ordering in three steps (NOT BUILT: DECISIONS §12.19; kept for later)

### 31.1 What
`PrintOrderDialog` as Paket frames 9 to 11.

### 31.2 Where
`frontend/components/print/PrintOrderDialog.tsx`; removed `frontend/components/print/OrderPrintForm.tsx`;
`frontend/lib/provinces.ts` (new); `frontend/lib/i18n.tsx` (`printorder.*`).

### 31.3 How
`Dialog` 560 (sheet under 760); above the title 14/600 `--muted` "Langkah {n} dari 3"; focus goes to the step's title
on every change; values survive going back; the dirty guard asks before closing from step 2 on. Footer: outline
"Batal" (step 1) or "Kembali", filled "Lanjut" / "Bayar {total}".
1. "Pilih cetakan": `RadioCardGroup` from the catalog's available print products, text = price: "Poster A2 · 42 × 59,4
   cm", "Poster A1 · 59,4 × 84,1 cm", "Poster A1 berbingkai", "Buku silsilah, sampul keras" ("{price} · Diskon {pct}%
   mulai {n} buku"). Choosing a poster sets the studio's `ukuran` to its size, and the card shows that size's
   legibility line; a size that is `tooSmall` is `aria-disabled` with "Nama terlalu kecil untuk dicetak." The book's
   note: "Kami menyusun tata letak dan mengirim contoh untuk Anda setujui sebelum dicetak." "Jumlah": stepper 1-500
   (`aria-label` "Kurangi jumlah" / "Tambah jumlah"); "Total" from `api.printQuote` (wait 300 ms after the last
   change; the old total stays, `aria-busy`), with `Tag` "−{n}%" when discounted.
2. "Alamat pengiriman": `Field`s "Nama penerima" (`name`), "Nomor WhatsApp" (`inputmode="tel"`, placeholder "08…"),
   `Textarea` "Alamat lengkap" (help "Jalan, nomor rumah, RT/RW"), "Kelurahan/Desa" and "Kecamatan" side by side,
   "Kota/Kabupaten" and "Kode pos" (`inputmode="numeric"`, 5 digits) side by side, `Select` "Provinsi" (first option
   "Pilih provinsi"; the 38 provinces of `PROVINCES`), "Catatan untuk kurir (opsional)". Required: all but the note;
   phone 9 to 15 digits after removing spaces and dashes ("Tulis nomor yang aktif, mis. 0812 3456 7890."); postcode
   "Kode pos terdiri dari 5 angka.". Then 14 "Ongkos kirim: {OWNER.shippingRule[locale]}" and "Perkiraan tiba:
   {OWNER.deliveryEstimate[locale]}". `PROVINCES`: Aceh, Sumatera Utara, Sumatera Barat, Riau, Kepulauan Riau, Jambi,
   Bengkulu, Sumatera Selatan, Kepulauan Bangka Belitung, Lampung, Banten, DKI Jakarta, Jawa Barat, Jawa Tengah, DI
   Yogyakarta, Jawa Timur, Bali, Nusa Tenggara Barat, Nusa Tenggara Timur, Kalimantan Barat, Kalimantan Tengah,
   Kalimantan Selatan, Kalimantan Timur, Kalimantan Utara, Sulawesi Utara, Gorontalo, Sulawesi Tengah, Sulawesi Barat,
   Sulawesi Selatan, Sulawesi Tenggara, Maluku, Maluku Utara, Papua, Papua Barat, Papua Barat Daya, Papua Tengah,
   Papua Pegunungan, Papua Selatan.
3. "Periksa & bayar": a `dl` "Cetakan" ("{Poster A2} · {mendatar} · {Seluruh pohon | Keturunan dari {nama} | Leluhur
   dari {nama}} · {n} generasi"; the book: its name only), "Jumlah", "Dikirim ke" (the address block), "Ongkos kirim"
   (`OWNER.shippingRule[locale]`), "Total" 16/700; 14 "Cara bayar: {OWNER.paymentMethods[locale]}". "Bayar {total}" posts
   `createPrintOrder` with `options` = `toQuery(options, {})` as strings (posters only) and goes to `redirect_url`.
   Field errors of the server go back to step 2 at their fields.

### 31.4 Acceptance
- By hand at 390 on the QA stack: the three steps match frames 9 to 11, without sideways scrolling; paying lands on
  `/checkout/…`; simulating "paid" makes the order "Dibayar · menunggu dicetak".
- The stored order has the province, district, village and options (`GET …/print-orders/`).
- `node -e` count: `PROVINCES.length === 38` (asserted in `poster.test.mjs`).

### 31.5 Verify
```sh
cd frontend && npm test && npm run typecheck && cd ../backend && .venv/bin/python manage.py test billing
```

## Task 32: "Pesanan cetak Anda" and the clean-up (commit 3)

### 32.1 What
The order list with words for every status, and the legacy styles of this phase's pages removed.

### 32.2 Where
`frontend/components/print/PrintOrders.tsx`; `frontend/app/globals.css`; `frontend/components/{TopBar,Modal}.tsx` and
the other legacy files of CONTRACTS §11.1 that lost their last importer.

### 32.3 How
1. A card under the studio (under 1024: below "Atur poster"), `h2` `.h2` "Pesanan cetak Anda"; hidden without orders.
   Rows min 56: "{n}× {short product} · {city}" 600 (Poster A2, Poster A1, Poster A1 berbingkai, Buku silsilah) and
   the pill at the right: `awaiting_payment` pending `clock` "Menunggu pembayaran" (the row links to
   `/checkout/{order_id}`); `paid` success `check` "Dibayar · menunggu dicetak"; `in_production` info `printer`
   "Sedang dicetak"; `shipped` info `truck` "Dikirim · resi {nomor}" + text "Salin" (`aria-label="Salin nomor resi"`);
   `cancelled` info `x` "Dibatalkan". `StatusPill` takes an optional `icon` for these. `?ordered=1` shows the toast
   "Terima kasih atas pesanan Anda. Kami kabari lewat WhatsApp saat pesanan dikirim." once and leaves the URL.
2. Clean-up: for each class block of `globals.css` that belonged to the pages of this phase (`.home*`, `.tree-card*`,
   `.tree-grid`, `.code-entry*`, `.my-joinreq*`, `.member-*`, `.codes-*`, `.code-*`, `.big-code*`, `.joinreq*`,
   `.approval-setting`, `.cr-*`, `.billing*`, `.plan-*`, `.meter*`, `.patungan-*`, `.pay-*`, `.center-*`,
   `.checkout-*`, `.print-*`, `.status-pill`, `.locked-feature*`, `.place*`), run
   `grep -rn "<class>" frontend/app frontend/components --include="*.tsx"` and delete the rules nothing uses; reunions
   and `/staf` still use some. Delete every legacy component without importers (for example
   `grep -rln "components/Modal" frontend/app frontend/components`).

### 32.4 Acceptance
- With the five statuses made by hand on the QA stack (simulate, then the staff page), the rows match frame 12 and no
  two statuses share icon and word.
- `npm run build` passes; `npm test` passes (no unknown token, no unused import error); `/trees/{id}/reunions` and
  `/staf` look as before this phase (compare two screenshots).

### 32.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=07 npm run qa -- --only print,billing
```

## Task 33: The whole gate and the last screenshots (commit 4)

### 33.1 What
The phase ends with every row green.
### 33.2 Where
`docs/redesign/shots/07/print.*.light.jpg`.
### 33.3 How
`QA_PHASE=07 npm run qa` (full, no `--only`), then `QA_PHASE=07 npm run qa -- --copy-shots --only print`. Compare
every after-shot of the phase once more with its board.
### 33.4 Acceptance
The last line is `Gate passed.`; `docs/redesign/shots/07/` holds 20 after-shots and 18 before-shots; its printed size
is under 2 MB or the `WARN` is in the PR.
### 33.5 Verify
```sh
cd frontend && QA_PHASE=07 npm run qa && ls ../docs/redesign/shots/07/*.jpg | wc -l   # 20
```

---

## Compare with the canvas

Renders in `docs/redesign/reference/boards/`, frames as BOARDS.md numbers them. Compare side by side at the same
width; text, order, spacing, icons and states must agree, live data (relative times, storage used) may differ.

| Part | Page | Board · frames | Size |
|---|---|---|---|
| B | `/trees` as `demo` | Pohon-saya 1, 2, 4, 5, 7 | 1440, 390 |
| B | `/trees` as `gita` | Pohon-saya 3, 6 | 1440 x 900, 390 x 844 |
| B | error and access states | Kesalahan 3-7 | as drawn |
| C | `/anggota` | Anggota 1-9; Usulan 13 | 1440, 390 |
| C | `/usulan` | Usulan 2-5 (14 is the workspace's review sheet, phase 04) | 1440 |
| D | `/billing` | Paket 1-5 (3 is phase 03's sheet; its non-owner crop is this phase) | 1440 |
| D | `/pay`, `/checkout` | Paket 6, 7 | 390 |
| E | person page | Profil 1, 3-7 (2 waits for phase 08); Kesalahan 9 | 1440, 390 |
| F | `/print` | Paket 8 and 12 (without "Pesan cetak"; 9-11 are not built, DECISIONS §12.19) | 1440, 390 |

Differences that are intended: the dashboard's card titles are `h2`, not the board's `h3`; the Usulan empty state
speaks of a daily summary; on the QA stack `demo` also owns Uji 1-9 and Pohon QA kosong, whose cards follow the board's
three (Task 1); example texts in square brackets are real data in the app; the seed has no photos, as the
boards.

## Done when

- [ ] All six PRs are merged, each with `Gate passed.` as the rule "The gate per part" asks; Part F ran the full gate
      at `QA_PHASE=07`.
- [ ] Every page of the table above has its loading, empty, error and no-access state, and each was looked at once.
- [ ] `grep -rln "MembersPanel\|ProposalsPanel\|OrderPrintForm\|PersonDetailPanel\|RelationshipCalculator\|PayView" frontend/app frontend/components`
      prints nothing.
- [ ] `grep -rln "components/TopBar" frontend/app frontend/components` prints only the reunions page.
- [ ] `grep -rnE "toLocale(Date|Time)?String" frontend/app/\(app\)/{trees,pay,checkout,akun} frontend/components`
      prints nothing.
- [ ] No page of this phase shows a username where the account has a name, a raw field key, an ISO date or an English
      product name.
- [ ] `makemigrations --check --dry-run`, run with the QA environment of the rules above, is clean; migrations `billing/0003` to `0005` exist and
      `0003` was run forwards and backwards once on the QA database.
- [ ] `docs/redesign/shots/07/` is complete and each PR lists its differences from the canvas, if any.

## Commits

Conventional subjects, one per task, in this order. Run the commit check of "The gate per part" before each, and end
each message with the attribution lines your session requires.

| Part | Commits |
|---|---|
| A | 1 `test(qa): app page routes under the gate` · 2 `feat(api): display names and shapes for the people who act` · 3 `feat(api): tree activity, own name and place kinds` · 4 `feat(billing): product names in Indonesian` · 5 `feat(billing): anonymous patungan, the last contribution, transfer details and print options` · 6 `feat(email): proposal, invite and join emails on the one template` · 7 `feat(app): client types for the app pages, editable photo details` |
| B | 8 `feat(chrome): the app header, breadcrumbs and one me` · 9 `feat(states): error, no-access and not-found screens` · 10 `feat(home): Pohon saya says what needs you` · 11 `feat(account): Akun saya` · 12 `docs(redesign): phase 07 part B screenshots` |
| C | 13 `feat(history): changes read as sentences` · 14 `feat(members): the Anggota page with invites and settings` · 15 `feat(proposals): the Usulan page with diffs and history` · 16 `docs(redesign): phase 07 part C screenshots` |
| D | 17 `feat(billing): honest meters and a plan table from the catalog` · 18 `feat(billing): Paket & pembayaran for owners and everyone else` · 19 `feat(pay): the patungan page` · 20 `feat(checkout): transfer details that can be copied` · 21 `docs(redesign): phase 07 part D screenshots` |
| E | 22 `feat(person): hero, facts and five tabs` · 23 `feat(person): the Ringkasan cards` · 24 `feat(person): close family and comparing two people` · 25 `feat(person): a life line that fills itself` · 26 `feat(person): photos, recordings and stories in Kenangan` · 27 `feat(person): one history feed` · 28 `docs(redesign): phase 07 part E screenshots` |
| F | 29 `feat(poster): paper sizes and legibility` · 30 `feat(poster): the poster studio` · 32 `feat(print): print orders with a word for every status` · 33 `docs(redesign): phase 07 screenshots` |

## Hand-off notes

- **08** replaces `RelativesTab` by `components/person-page/FamilyTab.tsx` (keep `CompareCard` and the relation card),
  feeds the Keluarga tab and the Ringkasan's family chips from `/family/` (the relation chip, `CompareCard` and the life line
  stay on `kinPath` and the loaded graph), and adds `twin_group` and `is_placeholder` to `FIELD_LABELS` (`history.test.mjs` fails until it does). `lib/history.ts`
  already prints `nonbio_kind` and the marriage precisions.
- **09** may rely on `SiteHeader variant="app"`, `Breadcrumbs`, `useMe`, `TreeState`, `StateScreen`'s `icon` and
  `tone`, `UserRef` fields on every payload that names an account, `productLabel`, `OWNER` (`lib/owner-values.ts`),
  `planRows`; it rebuilds reunions, deletes `TopBar.tsx`, and gives `/staf/cetak` its real design with the order's new
  fields.
- **10** deletes `.status-pill` and the other `globals.css` leftovers of reunions and staff, and the format wrappers
  of `lib/people.ts` (this phase's files no longer import them).
- The places filter chips, photo focal points and a date precision for life events and photos are not in this plan.

## Values this phase chose

| Value | Choice | Why |
|---|---|---|
| Breadcrumbs | in the page, from 1024; the header's back link below | the boards put them under the header, spec-pages §0.1 inside it |
| Usulan's header | the workspace top bar with an outline "Tambah orang" | the board; "Tambah orang" needs the new `?tambah=1` |
| Account avatar shape | the gender of the first person the account claimed | the boards draw round and square account initials; §3.6 |
| Default poster size | A2 | the board; A2 is also the smallest size that can be ordered (spec-pages: the smallest with names ≥ 7 pt) |
| Largest poster scale | 0.8 mm per px | a tree of three people would otherwise fill an A1 |
| Footer band | 24 mm with a QR code, else 14 | spec-pages gives a 14 mm band and a 22 mm code |
| Too small to read | `pending`, not `danger` | §3.4: a limit is not an error |
| Poster preview | Ikhtisar on screen, Baca on paper | §8.6's 14 px floor; BOARDS T-P1 |
| "Memeriksa…" dot | static | §7.2 rule 11 allows no pulse |
| Dates of events and photos | a full date only | `LifeEvent` and `MediaItem` store no precision, and CONTRACTS §6.5 plans no migration |
| "Lihat pohonnya" on the patungan page | left out | the board has no such link; it would hand a share link to anyone with the payment link |
| Who may fill in photo details | every Kontributor while they are empty, then the usual rule | `MediaItem` has no uploader, and the dialog comes right after the upload |
| Digest wording | "email ringkasan setiap hari" | the server sends a daily digest |
| Invite defaults | 20×, 30 hari, confirmation on; 1× with a person; same for both roles | spec-pages §1.3 and Anggota frame 5; the server's own defaults stay for other callers |
| Photos on poster cards | a 24 px photo in the glyph's place | the board has the option; tree cards have no photos (§10 #4) |

## Names this phase adds (for CONTRACTS.md)

- Routes and parameters: `?tambah=1` on `/trees/{id}` (07 → Workspace: `openComposer(null)`); `?p=`, `?lihat=riwayat`
  on `/trees/{id}/usulan`; `?tab=undangan|pengaturan` on `/anggota`. Storage: `silsilah_new_tree` (sessionStorage, the
  id of a tree just created).
- API: `UserRef` = `{name, gender}` and the `*_ref` fields of Task 2; `Membership.person`, `person_name`;
  `JoinRequest.person_hint`; `Tree.my_person_name`; `User.gender`, `User.google_linked`; `Patungan.created_by_name`;
  `TreeBilling.open_patungan`; `contact_whatsapp` on `/api/billing/catalog/`; `anonymous` on `/contribute/`;
  `PrintOrder.options` keys.
- Backend: `accounts/display.py` `claimed_people`, `user_ref`, `UserRefField`; `proposals/notify.py` `join_requested`;
  a Pembaca may delete their own comment; `PATCH /api/trees/{id}/people/{id}/media/{id}/` (`caption`, `event_date`).
- Modules: `lib/{owner-values,plan-rows,life-events,image-resize,poster,provinces,greeting}.ts`;
  `components/pages.css` (imported after `share.css`); `components/chrome/useMe.tsx` (`MeProvider`, `useMe`);
  `components/ui/Breadcrumbs.tsx`; `components/ui/states/TreeState.tsx`.
- Props: `SiteHeader` app `back?`, focused `close?`; `StateScreen` `icon?`, `tone?`; `StatusPill` `icon?`; `Lightbox`
  `actions?`; `WorkspaceTopBar` `page?`; `PlanCompare` `cycle?`, `size?`, `onSize?`, `warisanLeft?`, `actions?`;
  `TreeScene` `years?`, `photos?`; `uploadMedia` `onProgress?`; `api.updateMedia`.
- Part branches of §1: 07 A `redesign/07-app-pages` · B `redesign/07-home` · C `redesign/07-members` · D
  `redesign/07-billing` · E `redesign/07-person` · F `redesign/07-print`.
