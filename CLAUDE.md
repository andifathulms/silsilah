# CLAUDE.md — Silsilah engineering guide

This file orients Claude Code inside this repo. Read PRD.md first for product
scope; this file is about how to build it.

## Stack

- **Backend**: Django + Django REST Framework, PostgreSQL
- **Frontend**: Next.js (App Router), TypeScript
- **Tree rendering**: `family-chart` (npm) as the default choice — it does the
  layout math for multi-marriage, multi-generation trees out of the box. Only
  reach for custom D3 if `family-chart`'s styling can't be pushed far enough
  visually; don't build a layout engine from scratch.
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
    tree-view/        # wraps family-chart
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
    is_biological = models.BooleanField(default=True)      # parent_child only

    class Meta:
        constraints = [
            models.CheckConstraint(check=~models.Q(person_a=models.F("person_b")), name="no_self_relationship"),
        ]


class PersonChangeLog(models.Model):
    person = models.ForeignKey(Person, on_delete=models.CASCADE, related_name="change_log")
    changed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    changed_at = models.DateTimeField(auto_now_add=True)
    diff = models.JSONField()  # {"field": [old, new], ...}
```

## Key business logic notes

- **Cycle prevention (PRD #15)**: before saving a `parent_child` Relationship,
  walk up from the proposed parent through existing `parent_child` edges — if
  the proposed child appears in that ancestor chain, reject the write. Do this
  in a model `clean()` / serializer `validate()`, not just in the frontend.
- **Deriving siblings**: given a Person, find all `parent_child` edges where
  they're `person_b`, collect the `person_a` set (their parents), then find all
  other People who share at least one parent in that set. Full sibling = both
  parents shared; half sibling = exactly one shared. Compute this on read, don't
  store it — it will drift out of sync with the underlying edges otherwise.
- **Privacy filtering (PRD #20)**: build this as a serializer-level concern —
  a `PersonSerializer` that takes the requesting user's role in the tree and
  strips `birth_date`, `photo`, contact fields when `is_living=True` and the
  requester is a Viewer (or anonymous, via a public link). Don't rely on the
  frontend to hide fields it already received.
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
  never shadow rows, so derived queries can't see pending data. New Person
  fields must be added to `PERSON_FIELDS` (proposals), `TRACKED_FIELDS`
  (changelog) and the frontend `lib/changes.ts` list.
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
  owner has been away 60+ days). Additive evidence (photos, events, sources,
  heritage) is written directly by editors, not through proposals.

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
GET        /api/join/{code-or-token}/         # preview: tree name, inviter, role only (rate-limited)
GET        /api/join/{code}/people/?q=        # "Yang mana Anda?" name search for code holders
POST       /api/join/{code}/accept/           {person?} → member | joined | pending
GET        /api/trees/{id}/join-requests/     # approve {role?} / decline {note?}
GET        /api/me/join-requests/
PATCH      /api/trees/{id}/people/{id}/contact/ # claimant only
GET/POST   /api/trees/{id}/people/
GET/PATCH  /api/trees/{id}/people/{id}/
GET        /api/trees/{id}/people/{id}/siblings/   # derived, computed
GET/POST   /api/trees/{id}/relationships/
DELETE     /api/trees/{id}/relationships/{id}/
GET/POST   /api/trees/{id}/share-links/       # owner + editors; DELETE: owner or the link's creator
GET        /api/share/{token}/                # anonymous read-only tree (Viewer-level redaction)
GET        /api/share/{token}/summary/        # counts + anonymous outline for the link preview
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
- Wide trees fold: when the tree is over 1.5× the screen, families fold
  into a "N anak" pill from the youngest generation upward until it fits;
  the top two generations and the centred person's line never fold, and
  in-laws fold with their partner. A viewer's own folds are kept per tree
  (localStorage) and switch the automatic folding off.
- Person detail panel calls the `/siblings/` (and equivalent grandparent/
  cousin) derived endpoints rather than recomputing the graph walk in the
  frontend.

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
