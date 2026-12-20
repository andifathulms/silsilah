# Phase 09: P2 pages and docs: the blog, the backoffice, Reuni, and the written standard

**Goal.** The last three surfaces that still wear the old look join "Buku Terang": the public blog (server-rendered,
always light, the landing's header and footer), the staff backoffice at `/staf` with the "Buka untuk bantuan" view, and
Reuni, which also gains editing, a calendar file, a map link and one save per answer. Then the standard is written down
where every later agent reads it: `DESIGN.md` at the repo root and the section "UI, design and motion (every agent)" in
`CLAUDE.md`. An optional last part builds the two P2 items of DECISIONS §11.31: the "Mengenang" preview card and the
actions in the workspace search.

| Part | Branch | Tasks | Size | Commits |
|---|---|---|---|---|
| A · Blog | `redesign/09-p2-and-docs` | 1-6 | M | 6 |
| B · Backoffice | `redesign/09-staff` | 7-13 | L | 7 |
| C · Reuni and the docs | `redesign/09-reunions` | 14-17 | M | 4 |
| D · P2 extras (conditional, see its block) | `redesign/09-extras` | 18-20 | S | 3 |

- **Depends on:** phases 00 to 08 merged. Used from them: tokens, `ui.css`, the primitives, `lib/format.ts`,
  `lib/errors.ts`, the QA kit and seed (00); the renderer (02); `CommandPalette`, `Workspace` (03); `ogCard`, `ShareView`,
  `SupportView` and the `support` prop of `ShareState`, `getShareSummary` (05); the route groups,
  `components/chrome/PublicHeader.tsx`, `components/landing/Footer.tsx`, `lib/prices.ts`, `lib/landing-fixture.ts` (06); `SiteHeader variant="app"`,
  `Breadcrumbs`, `TreeState`, `pages.css`, the new `PrintOrder` fields (07).
- **Branch:** the table above, one branch and one PR per part, in this order, each from a `main` that contains the part
  before it.
- **Files touched:**
  - New, backend: `backend/blog/demo.py`, `backend/blog/migrations/0003_author_name.py`, `backend/reunions/demo.py`.
  - New, frontend: `frontend/app/(id)/blog/opengraph-image.tsx`, `frontend/components/blog/{ShareMenu,
    BlogCoverFallback}.tsx`, `frontend/lib/blog-share.ts`, `frontend/lib/blog.test.mjs`,
    `frontend/app/(app)/staf/layout.tsx`, `frontend/components/staff/{StaffShell, SupportDialog, SupportBar}.tsx`,
    `frontend/lib/staff-format.ts`, `frontend/lib/staff-format.test.mjs`, `frontend/lib/reunion.ts`,
    `frontend/lib/reunion.test.mjs`, `frontend/components/reunions/{ReunionCard, ReunionForm}.tsx`; Part D:
    `frontend/app/(app)/share/[token]/og/[personId]/route.tsx`, `frontend/lib/palette-actions.ts`,
    `frontend/lib/palette-actions.test.mjs`.
  - New, docs: `DESIGN.md` (repo root), `docs/redesign/shots/09/**`.
  - Moved: `frontend/app/(app)/staf/bantuan/[id]/page.tsx` → `frontend/app/(app)/staf/(shell)/bantuan/[id]/page.tsx`.
  - Changed, backend: `backend/blog/{models, services, tests}.py`, `backend/backoffice/{urls, views, tests}.py`,
    `backend/reunions/{serializers, tests}.py`, `backend/people/management/commands/seed_demo.py`; Part D:
    `backend/people/views.py` and its share tests.
  - Changed, frontend: `frontend/app/(id)/blog/{layout, page}.tsx`, `frontend/app/(id)/blog/[slug]/{page,
    opengraph-image}.tsx`, `frontend/app/(id)/blog/rss.xml/route.ts`, `frontend/components/blog/{BlogChrome, ArticleCard,
    ArticleToc, ShareButtons, ReadTracker}.tsx`, `frontend/components/blog/blog.css` (rewritten), `frontend/lib/blog.ts`,
    `frontend/lib/blog-server.ts`, `frontend/lib/og-image.tsx`; every page under `frontend/app/(app)/staf/(shell)/`,
    `frontend/components/staff/{ui.tsx, useStaff.ts}`, `frontend/components/staff/staff.css` (rewritten),
    `frontend/components/share/{SupportView.tsx, share.css}`; `frontend/app/(app)/trees/[treeId]/reunions/page.tsx`,
    `frontend/components/pages.css`, `frontend/lib/{api, types}.ts`, `frontend/lib/i18n.tsx`,
    `frontend/app/globals.css` (deletions), `frontend/qa/{routes, fixture}.mjs`; `CLAUDE.md`.
  - Removed: `frontend/components/TopBar.tsx`, and every file of the CONTRACTS §11.1 deletion rule whose last importer
    goes here (check `Modal.tsx`, `ThemeToggle.tsx`, `LangToggle.tsx`, `Logo.tsx`).
- **Size:** L in all, about four sessions (one per part), 20 commits.

**What does not change here:** the blog's Markdown renderer (`backend/blog/markdown.py`), its counting rules
(`backend/blog/stats.py`), JSON-LD shape, URLs and revalidate times; what staff may see (counts and metadata only), who may
do what, the audit log, the funnel and the chart data; the RSVP endpoint and its limits; the plan gate on Reuni. No new
token, colour, size or motion value. The adult and child split, grouping by branch and reminders for Reuni stay out (they
need a backend). What looks unfinished at the end, and why: `tokens-legacy.css`, the rest of `globals.css` and the legacy
props of `BottomSheet` stay until phase 10.

## Before you start

Every part:

1. Read `CLAUDE.md`, `frontend/AGENTS.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md`, this file (your part's
   block, the rules below and your tasks), then the sections your part's **Read** line names. Everyone reads DECISIONS §3.8,
   §4.5-§4.7, §5.5-§5.7, §6.3, §6.4, §7.2, §7.3 (rows "Blog, staff, billing" and "Dialogs, menus, toasts"), §9, §11.8,
   §11.10, §11.16, §11.19, §11.20, §12.7, §12.16 and §12.18. DECISIONS wins over the specs; where this file copies a value,
   use it as written here.
2. Next.js 16 changed APIs. Read in `frontend/node_modules/next/dist/docs/` before using them:
   `01-app/03-api-reference/03-file-conventions/{page, layout, route, route-groups}.md`,
   `01-app/03-api-reference/03-file-conventions/01-metadata/opengraph-image.md`,
   `01-app/03-api-reference/04-functions/{generate-metadata, image-response, use-pathname}.md`,
   `01-app/01-getting-started/11-css.md` ("Ordering and Merging").
3. Branch: `git switch main && git pull --ff-only && git switch -c <your part's branch>`.
4. Baseline, before any edit: `cd frontend && npm test && npm run typecheck && QA_PHASE=08 npm run qa`. The last line must be
   `Gate passed.`. If it fails on `main`, stop and describe it in the PR; do not repair another phase's failure.
5. Data: only the QA seed on the QA stack (`cd frontend && npm run qa:stack`, then `http://127.0.0.1:3200`). The dev
   database holds real families and real staff logs: never open, query, seed or screenshot it. Every `manage.py` command except
   `test` connects to the default database, `makemigrations` included, so run it in `backend/` as
   `env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py …`.
6. Before-shots: Task 1 takes them for every part.

**The gate per part.** At `QA_PHASE=09` the static rules fail on `blog.css`, `staff.css`, the blog card and `--bo-side`
until Part B is done, and the rows `reunions` and `reunions-bani` fail until Part C is done. So:

| When | Run | Must print |
|---|---|---|
| before every commit of Parts A and B | `npm test && npm run typecheck && npm run build`; `python manage.py test` in `backend/` when the commit touches it | all pass |
| end of Part A | `QA_PHASE=08 npm run qa`; then `QA_PHASE=09 npm run qa -- --only blog,blog-kategori,blog-article`; then `QA_PHASE=09 npm test` (`--only` skips the static rules) | `Gate passed.` for both; the tests may fail only on `ui-rules` and `tokens` lines that name `components/staff/staff.css` |
| end of Part B | `QA_PHASE=08 npm run qa`; then `QA_PHASE=09 npm run qa -- --only staf,staf-pohon,staf-bantuan,staf-cetak,staf-blog`; then `QA_PHASE=09 npm test` | `Gate passed.` for both; the tests all pass |
| before every commit of Parts C and D, and at their end | `QA_PHASE=09 npm run qa` | `Gate passed.` (Task 14's commit may still fail on the rows `reunions` and `reunions-bani`, which still show the old page; say so in the PR) |

Never change a threshold, a `from`, `LEGACY_FILES`, `LEGACY_LOCAL` or `EXEMPT` (CONTRACTS §9.3).

**Rules that bite in this phase:**

- **The blog has no app runtime.** Nothing under `app/(id)` mounts `Providers`: no `useI18n`, no `useFeedback`, no toast.
  Blog copy is literal Indonesian in the components, and the copy button reports in its own label.
- **The article is in the server HTML.** `ShareMenu`, `ShareButtons`, `ArticleToc` and `ReadTracker` are the only client
  files. Never move the body, the byline or the cards into one.
- **`dangerouslySetInnerHTML` only for `a.html`, `preview.html` and the JSON-LD**, which the server already escaped. The
  prose is styled from outside (`.bl-prose h2`), never by changing `markdown.py`.
- **No italic, but the Markdown subset has `*miring*`.** The browser renders `<em>` slanted by default: `.bl-prose em` sets
  `font-style: normal; font-weight: 600`. Same for `<address>` in staff.
- **CSS moves to layouts.** `BlogChrome.tsx` and the staff editor import `blog.css` from components today. After this phase
  `blog.css` is imported by `app/(id)/blog/layout.tsx` and `app/(app)/staf/layout.tsx` (the editor's preview uses
  `.bl-prose`), `staff.css` only by the latter.
- **Staff copy is Indonesian only** and stays literal in the pages, as today; no i18n keys.
- **No tree member's name in a staff list, detail, screenshot or log line.** Names appear only inside a support session or
  a superadmin's full view.
- **Opening a tree for support always takes a reason** (5 characters or more) and goes through `staff.openSupport`. A button
  never opens `/staf/bantuan/{id}` directly unless a session is already running or the viewer is a superadmin.
- **The staff theme follows the app** (`silsilah_theme`): use tokens, never a light hex.
- **Widths in charts are data, not motion.** Bars keep their inline `width` or `height` in %, with no transition on them
  (§7.2 rule 1).
- **`Intl.NumberFormat` and `Intl.DateTimeFormat` go away** in the files you rewrite; `lib/format.ts` has the functions.

---

# Part A: The blog

**Goal.** `/blog` and its articles in the new look: the shared public header and footer, text covers instead of the broken
placeholder, a reading column in Literata, share buttons with words, and flat green preview cards.

- **Branch:** `redesign/09-p2-and-docs`. **Size:** M, 6 commits. **Board:** Blog 1-4, OG 5.
- **Read:** spec-pages §1.11; DECISIONS §9.1 (OG bullet), §11.21, §11.24; BOARDS §10.2, §4.3 (rules and card 5), §12 rows
  G11, G24, G25; the renders `docs/redesign/reference/boards/{Blog,OG}.jpg` and the markup
  `docs/redesign/reference/canvas/Blog.dc.html`; `06-landing-seo-og-legal.md` (the tasks that build `PublicHeader`,
  `Footer` and the blog layout); every file under `frontend/app/(id)/blog` and `frontend/components/blog`.
- Where spec-pages and BOARDS differ, BOARDS wins (it is newer): the byline has one "Bagikan" menu, not an icon row; covers
  carry no motif; the preview card has no cover photo.

## Task 1: Demo articles, demo reunions, gate rows and before-shots (commit 1)

### 1.1 What
The QA seed gains a blog and two reunions, so the pages of this phase have content; the phase's rows are in the QA kit;
the old pages are photographed.

### 1.2 Where
New `backend/blog/demo.py`, `backend/reunions/demo.py`. Changed `backend/people/management/commands/seed_demo.py`, its test
(wherever phase 00 left it), `frontend/qa/routes.mjs`, `frontend/qa/fixture.mjs`, `docs/redesign/shots/09/before/**`.

### 1.3 How
1. `backend/blog/demo.py`: `seed_articles(author)` deletes and rebuilds the seven articles below by slug. Nothing else may
   call it; `seed_demo` already refuses to run outside `DEBUG`.

   ```python
   """The fictional blog of the QA seed (seed_demo): one worked article and six short ones, each with its own text."""
   from datetime import datetime
   from io import BytesIO

   from django.core.files.base import ContentFile
   from PIL import Image

   from .models import Article, ArticleImage
   from .services import WIB

   REMARRIAGE = """Di bagan kertas, pernikahan kedua sering digambar berdempetan, sehingga anak dari pernikahan pertama dan kedua tercampur. Di Jejak Silsilah, setiap pernikahan punya garisnya sendiri.

   ## Tambahkan pasangan kedua

   Pilih orangnya di pohon, lalu ketuk Pasangan. Tulis nama pasangan barunya dan tanggal menikah bila tahu. Jejak Silsilah akan menanyakan status pernikahan yang pertama: masih menikah, bercerai, atau ditinggal wafat.

   Jawaban itu menentukan urutan dan tanda di pohon. Pada contoh Keluarga Besar Rahman, Ahmad Rahman menikah dengan Nadia pada 1990 dan bercerai pada 2001, lalu menikah dengan Rina pada 2003. Di pohon tertulis ke-1 · cerai 2001 dan ke-2.

   ## Anak tetap di bawah kedua orang tuanya

   Saat menambah anak, pilih dari pernikahan mana anak itu lahir. Budi dan Citra menggantung dari garis Ahmad Rahman dan Nadia; Eka dari garis Ahmad Rahman dan Rina. Di panel, Eka tercatat sebagai adik seayah Citra, bukan saudara tiri.

   Yang masih hidup tetap terlindungi: di tautan berbagi, pernikahan yang sudah berakhir antara dua orang yang masih hidup tidak ditampilkan."""

   # (slug, category, title, excerpt, body, day in December 2026, has a cover, views)
   ARTICLES = [
       ("mencatat-pernikahan-kedua", "panduan", "Cara mencatat pernikahan kedua di pohon keluarga",
        "Banyak keluarga punya kakek, ayah, atau paman yang menikah lebih dari sekali. Begini mencatatnya supaya setiap anak tetap di bawah kedua orang tuanya.",
        REMARRIAGE, 13, True, 0),
       ("bertanya-kepada-sesepuh", "cerita", "Lima pertanyaan pertama untuk sesepuh keluarga",
        "Mulai dari nama dan tempat, lalu biarkan ceritanya mengalir.",
        "Tanyakan nama lengkap kedua orang tuanya, tempat mereka lahir, dan siapa saja saudaranya.\n\n## Catat dengan kata-katanya\n\nTulis cerita seperti yang diucapkan. Ejaan nama bisa diperiksa belakangan.\n\n## Simpan rekamannya\n\nRekaman suara bisa disimpan di profil orangnya.", 12, True, 134),
       ("kakak-dan-adik", "tradisi", "Kakak, adik, dan urutan lahir",
        "Mengapa urutan lahir penting saat menyusun silsilah.",
        "Dalam bahasa Indonesia, kakak dan adik dibedakan oleh urutan lahir, bukan jenis kelamin.\n\n- Isi tanggal lahir bila tahu.\n- Bila tidak, atur urutannya di menu Urutan lahir.", 11, False, 0),
       ("tanggal-yang-tidak-pasti", "riset", "Saat tanggal lahir tidak diketahui pasti",
        "Tahun saja sudah cukup. Perkiraan pun berguna.",
        "Pilih Hanya tahun bila bulan dan harinya tidak diketahui.\n\n> Sekitar 1943, kata Ibu.\n\nTanda ± di pohon menunjukkan bahwa tahunnya perkiraan.", 10, False, 0),
       ("mengundang-keluarga", "panduan", "Mengundang keluarga untuk ikut mengisi",
        "Satu kode untuk satu grup keluarga.",
        "Buka Anggota, buat kode undangan, lalu kirim ke grup.\n\n1. Pilih peran Kontributor atau Pembaca.\n2. Kirim kodenya.\n3. Setujui yang Anda kenal.", 9, False, 0),
       ("cerita-di-balik-foto", "cerita", "Cerita di balik satu foto lama",
        "Siapa yang memotret, di mana, dan siapa yang tidak terlihat.",
        "Tulis nama orang di foto dari kiri ke kanan.\n\nTambahkan satu kalimat tentang hari itu.", 8, False, 0),
       ("panggilan-untuk-ipar", "tradisi", "Ipar, besan, dan keluarga lewat pernikahan",
        "Istilah untuk kerabat yang bukan sedarah.",
        "Ipar adalah saudara dari pasangan, atau pasangan dari saudara.\n\nBesan adalah orang tua dari menantu.", 7, False, 0),
   ]


   def _cover(article):
       """A flat picture: the seed must not ship anyone's photo."""
       for image in article.images.all():
           image.image.delete(save=False)
       article.images.all().delete()
       buffer = BytesIO()
       Image.new("RGB", (1600, 900), (227, 232, 220)).save(buffer, "PNG")
       row = ArticleImage(article=article, content_type="image/png")
       row.image.save(f"contoh-{article.slug}.png", ContentFile(buffer.getvalue()))
       article.cover, article.cover_alt = row, "Gambar contoh untuk sampul artikel"


   def seed_articles(author):
       for slug, category, title, excerpt, body, day, has_cover, views in ARTICLES:
           article, _ = Article.objects.update_or_create(slug=slug, defaults={
               "category": category, "title": title, "excerpt": excerpt, "body": body, "status": "published",
               "published_at": datetime(2026, 12, day, 8, 0, tzinfo=WIB), "author_name": "Tim Jejak Silsilah",
               "created_by": author, "cover": None, "cover_alt": "", "views": views})
           if has_cover:
               _cover(article)
               article.save()
   ```

   `published_at` is in the past on any date after 13 December 2026. If your clock is earlier, stop: it is wrong.
2. `backend/reunions/demo.py`: `seed_reunions(tree, owner, member)` deletes the tree's reunions and creates, with `now =
   timezone.now()` in WIB and the hour set to 10.00:

   | Title | When | Place and text | RSVP |
   |---|---|---|---|
   | "Halal bihalal Bani Darmo" | now + 120 days | "Balai Desa Contoh, Klaten"; "Bawa makanan untuk arisan; narahubung Dewi." | `owner` yes with 3 guests; `member` (Dewi) none |
   | "Arisan keluarga" | now - 40 days | "Rumah keluarga Darmo, Klaten"; no text | `owner` yes, `member` yes with 1 guest |
3. `seed_demo`: at the end, `seed_articles(<the staf user>)` and `seed_reunions(<Bani Darmo>, <its owner>, <demo>)`. In the
   seed's test, assert `Article.objects.count() == 7`, `Reunion.objects.filter(tree__name="Bani Darmo").count() == 2`, and
   that running the command twice with `--fresh` leaves the same numbers.
4. `frontend/qa/routes.mjs`: append, in the format of the rows already there, all with theme L and `from: 9`:

   | Id | Path | As |
   |---|---|---|
   | `blog` | `/blog` | none |
   | `blog-kategori` | `/blog?kategori=tradisi` | none |
   | `blog-article` | `/blog/mencatat-pernikahan-kedua` | none |
   | `staf` | `/staf` | `staf` |
   | `staf-pohon` | `/staf/pohon` | `staf` |
   | `staf-cetak` | `/staf/cetak` | `staf` |
   | `staf-blog` | `/staf/blog` | `staf` |
   | `staf-bantuan` | `/staf/bantuan/{tree}` | `staf` |
   | `reunions` | `/trees/{tree}/reunions` (the locked state: Keluarga Besar Rahman is not on Paguyuban) | `demo` |
   | `reunions-bani` | `/trees/{tree:Bani Darmo}/reunions` | `demo` |
5. `frontend/qa/fixture.mjs`: before the row `staf-bantuan` is opened, as `staf`, `POST
   /api/staff/trees/{tree}/support/ {"reason": "Pemeriksaan QA"}` once per run (the database is new in every run), in the
   way the fixture already prepares "Pohon QA kosong".
6. Before-shots: `cd frontend && QA_PHASE=09 npm run qa -- --before --only
   blog,blog-article,staf,staf-pohon,staf-cetak,staf-blog,staf-bantuan,reunions,reunions-bani`, then the same list with
   `--copy-shots --before`. They go into this commit, for all three parts.

### 1.4 Acceptance
- On the QA stack (its own database, CONTRACTS §9.3), after `seed_demo --fresh`: 7 articles, 2 reunions, 2 covers;
  `GET /api/blog/` lists "Cara mencatat pernikahan kedua di pohon keluarga" first and the second
  article with `"views": 134`, the others with `null`.
- `docs/redesign/shots/09/before/` holds 18 JPEGs under 2 MB in total.
- `QA_PHASE=08 npm run qa` still ends with `Gate passed.`.

### 1.5 Verify
```sh
cd backend && ../backend/.venv/bin/python manage.py test
cd ../frontend && QA_PHASE=08 npm run qa && ls ../docs/redesign/shots/09/before | wc -l   # 18
```

## Task 2: Dates, counts, share links and the author's name (commit 2)

### 2.1 What
The blog's small functions lose `Intl` and become tested; the default author is "Tim Jejak Silsilah".

### 2.2 Where
`frontend/lib/blog.ts`, new `frontend/lib/blog-share.ts`, new `frontend/lib/blog.test.mjs`,
`frontend/components/blog/ReadTracker.tsx`, `backend/blog/{models, services, tests}.py`, new
`backend/blog/migrations/0003_author_name.py`.

### 2.3 How
1. `lib/blog.ts`: import `./site.ts` and `./format.ts` with their extension (CONTRACTS §4). Replace `DAY`, `articleDate`,
   `COMPACT` and `readers` by:

   ```ts
   /** The publishing day in WIB, where articles are written ("13 Desember 2026"). */
   export function articleDate(iso: string | null): string {
     const t = Date.parse(iso ?? "");
     return Number.isNaN(t) ? "" : dayLong(new Date(t + 7 * 3_600_000).toISOString().slice(0, 10));
   }

   /** "Diperbarui …" shows only when the text changed more than a day after it was published. */
   export function updatedDate(a: Pick<ArticleCardData, "published_at" | "updated_at">): string {
     if (!a.published_at || !a.updated_at) return "";
     return Date.parse(a.updated_at) - Date.parse(a.published_at) > 86_400_000 ? articleDate(a.updated_at) : "";
   }

   /** "134 pembaca", "1,2 rb pembaca"; empty below the public threshold. */
   export function readers(n: number | null): string {
     if (n == null) return "";
     return `${n < 1000 ? num(n) : `${num(n / 1000, "id", 1)} rb`} pembaca`;
   }
   ```

   `updated_at` is `auto_now`: a reader's visit must not move it. `blog/stats.py` uses `F()` updates, which don't call
   `save()`; keep it so. The QA articles are written "now", so they show "Diperbarui …"; that is correct.
2. `lib/blog-share.ts`: move `Channel`, `shareUrl`, `LINKS` and `NAMES` here from `ShareButtons.tsx`, unchanged except the
   names `shareUrl(slug, ch)`, `shareHref(slug, title, ch)`, `CHANNEL_NAMES`, `LINK_CHANNELS = ["whatsapp", "facebook",
   "x", "telegram"] as const`; add `recordShare(slug, ch)` (today's `record`).
3. `ReadTracker.tsx`: key `silsilah_blog_viewed_${slug}` in `localStorage` (CONTRACTS §8.1) instead of `bl-viewed:` in
   `sessionStorage`. The value is today's WIB date; a stored value of another day counts again, so the count per day stays
   what it was for a returning reader.
4. `lib/blog.test.mjs`: `articleDate("2026-12-12T18:30:00Z")` = "13 Desember 2026"; `articleDate(null)` = "";
   `readers(134)` = "134 pembaca", `readers(1234)` = "1,2 rb pembaca", `readers(null)` = ""; `updatedDate` empty at 23 h and
   "15 Desember 2026" for 13 to 15 December; `shareHref("a", "Judul & isi", "whatsapp")` starts with `https://wa.me/?text=`
   and contains `utm_source%3Dwhatsapp`.
5. Backend: `Article.author_name` default and the fallback in `services.clean` become `"Tim Jejak Silsilah"`. Migration
   `0003_author_name`: `AlterField` plus `RunPython` that renames rows whose `author_name` is exactly "Tim Silsilah" (with
   `.update()`, so `updated_at` stays; reverse = the same the other way). A test: an article saved without an author
   answers "Tim Jejak Silsilah".

### 2.4 Acceptance
- `npm test` runs `blog.test.mjs`; `grep -rn "Intl\.\|toLocale\|bl-viewed" frontend/lib/blog.ts frontend/components/blog`
  prints nothing; `grep -rn '"Tim Silsilah"' backend/blog --include="*.py" --exclude-dir=migrations` prints nothing.

### 2.5 Verify
```sh
cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test blog
cd ../frontend && npm test && npm run typecheck
```

## Task 3: The index, its chrome and `blog.css` (commit 3)

### 3.1 What
`/blog` as Blog frames 1 and 3: title, category chips, one lead card, the grid, the call to start a tree, the footer.

### 3.2 Where
`frontend/app/(id)/blog/{layout, page}.tsx`, `frontend/components/blog/{BlogChrome, ArticleCard}.tsx`, new
`frontend/components/blog/BlogCoverFallback.tsx`, `frontend/components/blog/blog.css` (rewritten).

### 3.3 How
1. `layout.tsx` (phase 06 left it importing `tokens-legacy.css`, and perhaps `blog.css`): it now imports only
   `@/components/blog/blog.css` and renders its children. Delete the `tokens-legacy.css` import and every `.css` import in
   `components/blog/`. `tokens.css`, `ui.css`, `tree.css` and `landing.css` already come from `(id)/layout.tsx`.
2. `BlogChrome.tsx` exports `BlogShell({ children })` and `BlogCta()`; `BlogNav` and `BlogFooter` go. `BlogShell`:
   `<div className="bl"><PublicHeader locale="id" current="blog" />{children}<Footer locale="id" /></div>`, with `PublicHeader`
   from `@/components/chrome/PublicHeader` and `Footer` from `@/components/landing/Footer`, as 06 Task 8 used them in `BlogNav`
   and `BlogFooter`. Never `SiteHeader`: it brings the i18n runtime into the chunk (06 Task 5). The page's `<main id="isi">` is
   the header's skip target. The header shows "Blog" as current (`aria-current="page"`, §12.7). RSS stays reachable through the `alternates` link in the metadata; it has no footer row (the board).
3. `BlogCta`: a section (frame 1), not a full-width band: `h2` "Mulai pohon keluarga Anda"; text "Undang keluarga lewat
   WhatsApp, isi cabang masing-masing, dan simpan cerita leluhur untuk anak cucu. Gratis untuk {gratisPeople} orang dan
   {gratisGens} generasi." filled with `fill` and `priceVars(CATALOG, "id")` (`lib/prices.ts`, `lib/catalog-data.ts`), never
   typed numbers; the filled 56 button "Buat pohon keluarga, gratis" with `arrow-right` 20, rendered by the landing's
   `StartLink` (`components/landing/parts.tsx`, `locale="id"`, `className="btn btn-filled btn-lg"`), so a signed-in reader
   goes to `/trees`. It is the page's only filled button.
4. `page.tsx`, inside `BlogShell`, `<main id="isi" className="bl-main">`:
   - Head: `h1` "Blog Jejak Silsilah"; lede "Ditulis tim Jejak Silsilah.". Constants: `TITLE = "Blog Jejak Silsilah: cerita
     keluarga, adat, dan menelusuri leluhur"`, `DESCRIPTION` unchanged, RSS title "Blog Jejak Silsilah", `siteName:
     SITE_NAME`. `generateMetadata` is otherwise unchanged.
   - Chips: `<nav aria-label="Kategori">` with links. "Semua" first, then every category with `count > 0`; the count 14/400
     after the label; the current one has `aria-current="page"` and a `check` 16. Links, not `ChipGroup` buttons: each
     category is its own address and works without JavaScript.
   - `articles[0]` as the lead card when there is no category and the page is 1; the rest in the grid.
   - States: API down: `ErrorState`-like text without a retry button (server component): `h2` "Blog belum bisa dimuat", "Coba
     muat ulang halaman sebentar lagi."; no articles: `h2` "Belum ada artikel di sini", "Sementara itu, lihat cara kerja Jejak
     Silsilah." with a text link to `/#how`. Both left-aligned in a `.card`.
   - Pages: outline links "Lebih baru" (`arrow-left`) and "Lebih lama" (`arrow-right`) around "Halaman {page} dari
     {pages}" 14 `--muted`; hidden with one page.
   - `BlogCta`.
5. `ArticleCard`: an `<article>` whose whole surface is one `<Link className="bl-card" aria-labelledby={titleId}>`, so there is
   one tab stop per card, named by its title. Content: cover 16:9; `Tag` with the category; the title (`h2` on the index, `h3` under "Baca juga": prop `as`); the excerpt, 3 lines at most; the byline. `Byline` (exported here) renders
   each part in a `nowrap` span that carries its own " ·": `{author_name} ·`, `{articleDate} ·`, `{n} menit baca`, and, when
   `views` is not null, `· {readers}`.
6. `BlogCoverFallback({ label })`: a 16:9 field in `--accent-tint` with the category name at the bottom left, padding 24,
   Literata 600 28/34 in `--ink`, `aria-hidden` (the tag repeats it). No motif (BOARDS §12 G25).
7. `blog.css`, the whole index part (the article part comes with Task 4; delete everything the file had):

   ```css
   /* Blog (/blog), always light. Values from tokens.css; sizes as drawn on the board Blog. */
   .bl { min-height: 100dvh; display: flex; flex-direction: column; background: var(--bg); color: var(--ink); }
   .bl p, .bl ol, .bl ul { margin: 0; }
   .bl-main { flex: 1 0 auto; width: 100%; max-width: calc(var(--w-content) + 2 * var(--page-pad)); box-sizing: border-box; margin: 0 auto; padding: var(--s-7) var(--page-pad) var(--s-10); display: grid; align-content: start; gap: var(--s-6); }
   .bl-head { display: grid; gap: var(--s-3); }
   .bl-h1 { margin: 0; font: 600 34px/40px var(--font-serif); letter-spacing: -0.01em; text-wrap: balance; }
   .bl-lede { font-size: var(--t-lede); line-height: var(--lh-lede); color: var(--ink-soft); max-width: 60ch; }
   .bl-h2 { margin: 0; font: 600 var(--t-h2)/var(--lh-h2) var(--font-serif); text-wrap: balance; }

   /* The one row of the app that scrolls sideways, on phones only (spec-pages §1.11). */
   .bl-chips { display: flex; gap: var(--s-2); overflow-x: auto; margin: 0 calc(-1 * var(--page-pad)); padding: 0 var(--page-pad); scrollbar-width: none; }
   .bl-chips::-webkit-scrollbar { display: none; }
   .bl-chip { flex: none; display: inline-flex; align-items: center; min-height: 48px; text-decoration: none; }
   .bl-chip > span { display: inline-flex; align-items: center; gap: var(--s-2); min-height: 40px; box-sizing: border-box; padding: 0 var(--s-4); border: 1.5px solid var(--border-control); border-radius: var(--r-sm); background: var(--surface); color: var(--ink); font: 600 14px/18px var(--font-sans); white-space: nowrap; transition: border-color var(--dur-state) var(--ease-standard), background-color var(--dur-state) var(--ease-standard); }
   .bl-chip small { font: 400 14px/18px var(--font-sans); color: var(--muted); }
   .bl-chip:hover > span { border-color: var(--ink-soft); }
   .bl-chip[aria-current="page"] > span { border-color: var(--accent); background: var(--accent-tint); }

   .bl-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); gap: var(--s-5); }
   .bl-grid > article { display: grid; min-width: 0; }
   .bl-card { color: var(--ink); text-decoration: none; min-width: 0; display: flex; flex-direction: column; overflow: hidden; border: 1.5px solid var(--border-control); border-radius: var(--r-md); background: var(--surface); transition: border-color var(--dur-state) var(--ease-standard), background-color var(--dur-state) var(--ease-standard); }
   .bl-card:hover { border-color: var(--ink-soft); background: var(--surface-2); }
   .bl-card-cover { aspect-ratio: 16 / 9; background: var(--surface-2); }
   .bl-card-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
   .bl-cover-text { box-sizing: border-box; height: 100%; display: flex; align-items: flex-end; padding: var(--s-5); background: var(--accent-tint); color: var(--ink); font: 600 28px/34px var(--font-serif); }
   .bl-card-text { display: grid; gap: var(--s-2); justify-items: start; padding: var(--s-4) var(--s-5) var(--s-5); }
   .bl-card-title { margin: 0; font: 700 var(--t-h3)/var(--lh-h3) var(--font-sans); text-wrap: balance; }
   .bl-card.is-lead .bl-card-title { font: 600 var(--t-h2)/var(--lh-h2) var(--font-serif); }
   .bl-card-excerpt { color: var(--ink-soft); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
   .bl-byline { display: flex; flex-wrap: wrap; column-gap: 6px; font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); font-variant-numeric: lining-nums tabular-nums; }
   .bl-byline > span { white-space: nowrap; }

   .bl-pages { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--s-4); font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); }
   .bl-cta { display: grid; gap: var(--s-5); padding: var(--s-5); border: 1px solid var(--border); border-radius: var(--r-lg); background: var(--surface); }
   .bl-cta-text { display: grid; gap: var(--s-2); max-width: 640px; color: var(--ink-soft); }
   .bl-cta-text h2 { color: var(--ink); }

   @media (min-width: 760px) {
     .bl-chips { flex-wrap: wrap; margin: 0; padding: 0; }
     .bl-card.is-lead { border-radius: var(--r-lg); display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
     .bl-card.is-lead .bl-card-cover { aspect-ratio: auto; min-height: 340px; }
     .bl-card.is-lead .bl-card-text { align-content: center; gap: var(--s-3); padding: var(--s-7); }
     .bl-card.is-lead .bl-card-title { font: 600 var(--t-h1)/var(--lh-h1) var(--font-serif); letter-spacing: -0.005em; }
     .bl-cta { grid-template-columns: minmax(0, 1fr) auto; align-items: center; padding: var(--s-7) var(--s-8); }
   }
   @media (min-width: 1024px) {
     .bl-main { padding-top: var(--s-10); padding-bottom: var(--s-12); gap: var(--s-7); }
     .bl-h1 { font-size: 48px; line-height: 52px; }
   }
   ```

   The focus ring is the base one (`tokens.css`). In the lead card on a phone the title is Literata 600 22/28 (`--t-h2`), as frame 3 draws it.

### 3.4 Acceptance
- `grep -rn "gradient\|forest\|gold\|lp-\|uppercase\|@import" frontend/components/blog` prints nothing, and
  `grep -rn 'import "' frontend/components/blog` prints nothing.
- With JavaScript off, `/blog?kategori=tradisi` lists the two articles of that category and its chip is current.
- At 360 px the header has "Menu", and the menu reaches "Harga", "Tanya jawab", "Blog" and "Masuk"; only the chip row scrolls
  sideways (`document.documentElement.scrollWidth === innerWidth`).
- `curl -s http://127.0.0.1:3200/blog | grep -c "data-theme=\"light\""` is 1 or more.

### 3.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only blog,blog-kategori
```

## Task 4: The article (commit 4)

### 4.1 What
An article as Blog frames 2 and 4: a calm head, one share menu, the contents beside the text, the reading column, the share
box, "Baca juga".

### 4.2 Where
`frontend/app/(id)/blog/[slug]/page.tsx`, `frontend/components/blog/{ArticleToc, ShareButtons}.tsx`, new
`frontend/components/blog/ShareMenu.tsx`, `frontend/components/blog/blog.css`.

### 4.3 How
1. Page order inside `BlogShell` and `<main id="isi" className="bl-main">`: `<article>` (head, cover, body, share box), the
   kinship block (item 6), "Baca juga", `BlogCta`. JSON-LD, `generateMetadata` and `ReadTracker` stay; `title.absolute`
   becomes `${a.seo_title} · ${SITE_NAME}` (it already is) and the JSON-LD fallback image stays the article's card.
2. Head: breadcrumb `<nav aria-label="Lokasi halaman">` with an `<ol>`: "Blog" → `/blog`, the category →
   `/blog?kategori={key}`; `h1.bl-h1`; the excerpt as lede; a row with the `Byline` (plus, when `updatedDate(a)` is not
   empty, `· Diperbarui {date}`) and `ShareMenu`.
3. `ShareMenu({ slug, title })` (client): a native popover, like `components/landing/MenuSheet.tsx`. Not
   `components/ui/Menu.tsx`: its phone sheet is `Dialog`, which needs the i18n runtime.
   - Trigger: `<button type="button" className="btn" popoverTarget="bl-share">`, `share-2` 20 + "Bagikan" (outline 48).
   - `<div id="bl-share" className="bl-share-menu" popover="auto" role="group" aria-label="Bagikan ke">`: a
     `<p className="menu-caption">` "Bagikan ke"; four `<a className="menu-row" target="_blank" rel="noopener noreferrer">`
     "WhatsApp", "Facebook", "X", "Telegram" (`href` = `shareHref(slug, title, ch)`; a click calls `recordShare` and
     `hidePopover()`); `<div className="menu-rule" />`; `<button type="button" className="menu-row">` with `link` 20 "Salin
     tautan". The `menu-*` classes come from `ui.css`. Tab moves through the rows; Escape and a click outside close it, and
     Escape returns the focus to the trigger, all natively.
   - "Salin tautan" copies `shareUrl(slug, "copy")`, calls `recordShare(slug, "copy")` and closes the menu; the trigger then
     reads `check` "Tautan tersalin" for 2,200 ms (on failure "Gagal menyalin"), its words in a
     `<span aria-live="polite">`.
   - Place: `onBeforeToggle`, when `e.newState === "open"` and `matchMedia("(min-width: 760px)")` matches, writes the inline
     style of the popover from the trigger's `getBoundingClientRect()`: `position: absolute`, `inset: auto`, `margin: 0`,
     `top` = `rect.bottom + scrollY + 8` px, `left` = `Math.max(16, rect.right + scrollX - 240)` px. Below 760 it removes
     them and the CSS of step 9 makes it a bottom sheet.
4. `ShareButtons` (client) keeps only the end box: `<section aria-labelledby>` `h2` "Bagikan artikel ini" (20/26, 700), five
   outline 48 buttons with their words: the four links (`message-circle` before "WhatsApp"; the others words only, as the
   board), and `link` "Salin tautan". Where `navigator.share` exists, a sixth, first: `share-2` "Bagikan…" (channel
   `native`). No brand colour. The drawn SVG logos `WA`, `FB`, `X`, `TG` are deleted.
5. `ArticleToc`: `<nav aria-labelledby>` "Daftar isi" 14/600; rendered from 2 sections up (it was 3); no share buttons inside;
   the `read` class goes. The scroll logic stays (`READ_LINE` 140).
6. Category `tradisi`: between the article and "Baca juga", a `.card` with `Tag variant="contoh"` "Contoh", `h2` "Coba: apa
   panggilan Anda untuk mereka?", "Dilihat dari Citra, di Keluarga Besar Rahman." and the table of the landing's kinship
   section (`buildKinRows("id", COPY.id.kinship.pair)` from `lib/landing-fixture.ts`, markup and classes `ld-table ld-kin` of
   `KinshipSection.tsx`), then a text link "Coba di pohon contoh" → `/` (the landing's hero tree). `KinDemo` no longer exists; a static table keeps
   the page free of the tree's code.
7. "Baca juga" (`h2.bl-h2`): `a.related` as `ArticleCard as="h3"`, up to 3, in `.bl-grid`.
8. Missing article: `notFound()` as today (the global 404 of phase 06). API down: inside `BlogShell`, `h1` "Artikel belum bisa
   dimuat", "Coba muat ulang halaman sebentar lagi.", outline "Ke semua artikel".
9. CSS, appended to `blog.css`:

   ```css
   .bl-article { display: grid; gap: var(--s-6); min-width: 0; }
   .bl-article-head { display: grid; gap: var(--s-4); }
   .bl-crumbs ol { display: flex; flex-wrap: wrap; gap: var(--s-2); padding: 0; list-style: none; font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); }
   .bl-crumbs li { display: inline-flex; align-items: center; gap: var(--s-2); }
   .bl-crumbs a { display: inline-flex; align-items: center; min-height: 48px; color: var(--link); text-underline-offset: 3px; }
   .bl-byrow { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-3) var(--s-4); padding-top: var(--s-2); }
   .bl-cover { margin: 0; }
   .bl-cover img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: var(--r-md); }
   .bl-toc { display: none; }
   .bl-body { display: grid; gap: var(--s-7); min-width: 0; max-width: var(--w-read); }

   .bl-prose { display: grid; gap: var(--s-5); min-width: 0; font: 400 var(--t-read)/var(--lh-read) var(--font-serif); color: var(--ink); overflow-wrap: break-word; }
   .bl-prose > * { margin: 0; max-width: 66ch; }
   .bl-prose h2 { margin-top: var(--s-4); font: 600 var(--t-h2)/var(--lh-h2) var(--font-serif); scroll-margin-top: 96px; }
   .bl-prose h3 { margin-top: var(--s-2); font: 600 20px/28px var(--font-serif); scroll-margin-top: 96px; }
   .bl-prose > :first-child { margin-top: 0; }
   .bl-prose a { color: var(--link); text-decoration-thickness: 1px; text-underline-offset: 3px; }
   .bl-prose a:hover { color: var(--ink); }
   .bl-prose strong, .bl-prose em { font-style: normal; font-weight: 600; }
   .bl-prose ul, .bl-prose ol { padding-left: 1.3em; }
   .bl-prose li + li { margin-top: var(--s-2); }
   .bl-prose li::marker { color: var(--muted); }
   .bl-prose blockquote { padding-left: var(--s-4); border-left: 3px solid var(--border-control); color: var(--ink-soft); }
   .bl-prose blockquote p { margin: 0; }
   .bl-prose hr { width: 100%; height: 1px; border: 0; background: var(--border); }
   .bl-prose figure { max-width: none; }
   .bl-prose img { display: block; width: 100%; height: auto; border: 1px solid var(--border); border-radius: var(--r-md); }
   .bl-prose figcaption { margin-top: var(--s-2); font: 400 var(--t-small)/var(--lh-small) var(--font-sans); color: var(--muted); }

   .bl-share-menu { position: fixed; inset: auto 0 0; box-sizing: border-box; width: 100%; max-width: none; margin: 0; padding: var(--s-3) var(--s-3) calc(var(--s-4) + env(safe-area-inset-bottom, 0px)); border: 0; border-radius: var(--r-lg) var(--r-lg) 0 0; background: var(--float-surface); color: var(--ink); box-shadow: var(--shadow-float); }
   .bl-share-menu::backdrop { background: var(--scrim); }
   .bl-share-menu .menu-row { box-sizing: border-box; width: 100%; min-height: 48px; }

   .bl-share { display: grid; gap: var(--s-4); padding: var(--s-5); border: 1px solid var(--border); border-radius: var(--r-md); background: var(--surface); }
   .bl-share h2 { margin: 0; font: 700 var(--t-h3)/var(--lh-h3) var(--font-sans); }
   .bl-share-buttons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-2); }
   .bl-related { display: grid; gap: var(--s-5); }

   @media (min-width: 760px) {
     .bl-share-buttons { display: flex; flex-wrap: wrap; }
     .bl-share-menu { inset: 0; width: 240px; height: fit-content; margin: auto; padding: var(--s-2); border: 1px solid var(--border); border-radius: var(--r-md); }
     .bl-share-menu::backdrop { background: transparent; }
   }
   @media (min-width: 1024px) {
     .bl-article { gap: var(--s-7); }
     .bl-article-head, .bl-cover { margin-left: 304px; max-width: 800px; }
     .bl-columns { display: grid; grid-template-columns: 240px minmax(0, var(--w-read)); gap: 64px; align-items: start; }
     .bl-columns > .bl-body:only-child { grid-column: 2; }
     .bl-toc { position: sticky; top: 88px; display: grid; gap: var(--s-2); padding-top: var(--s-1); }
     .bl-toc > p { font: 600 var(--t-label)/var(--lh-label) var(--font-sans); color: var(--muted); }
     .bl-toc ol { padding: 0; list-style: none; }
     .bl-toc a { box-sizing: border-box; display: flex; align-items: center; min-height: 48px; padding: 4px 0 4px 13px; border-left: 3px solid var(--border); font-size: 16px; line-height: 22px; color: var(--ink-soft); text-decoration: none; transition: color var(--dur-state) var(--ease-standard), border-color var(--dur-state) var(--ease-standard); }
     .bl-toc a:hover { color: var(--ink); }
     .bl-toc a[aria-current="location"] { border-left-color: var(--accent); color: var(--link); font-weight: 600; }
   }
   ```

   `304px` = the 240 contents column + the 64 gap, so the head lines up with the prose.

### 4.4 Acceptance
- `curl -s http://127.0.0.1:3200/blog/mencatat-pernikahan-kedua` contains "Anak tetap di bawah kedua orang tuanya" and
  exactly one `<h1`.
- At 1440 the left edges of `h1`, cover and first paragraph are equal (±1 px); the first paragraph computes to 18 px / 30 px
  in Literata and is at most 66ch wide; at 390 `h1` is 34/40.
- `grep -rn "#25d366\|#1877f2\|#229ed9\|<svg" frontend/components/blog` prints nothing.
- `grep -rln "ui/Menu\|ui/Dialog\|lib/i18n\|SiteHeader" frontend/components/blog "frontend/app/(id)/blog"` prints nothing.
- Manual: at 1440 the "Bagikan" menu opens under its button, right edges level, and scrolls with the page; at 390 it is a
  bottom sheet with a scrim. "Salin tautan" in it shows "Tautan tersalin"; Escape closes the menu and returns focus; scrolling moves the
  green bar in "Daftar isi".

### 4.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only blog,blog-kategori,blog-article
```

## Task 5: Preview cards and the feed (commit 5)

### 5.1 What
The blog's two cards come from `ogCard`; the feed and the list have the full name.

### 5.2 Where
`frontend/app/(id)/blog/[slug]/opengraph-image.tsx`, new `frontend/app/(id)/blog/opengraph-image.tsx`,
`frontend/lib/og-image.tsx`, `frontend/lib/blog-server.ts`, `frontend/app/(id)/blog/rss.xml/route.ts`.

### 5.3 How
1. `[slug]/opengraph-image.tsx`, whole file (OG card 5; no cover, BOARDS §12 G11):

   ```tsx
   import { fetchArticle } from "@/lib/blog-server";
   import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og-image";

   export const size = OG_SIZE;
   export const contentType = OG_CONTENT_TYPE;
   export const alt = "Artikel di blog Jejak Silsilah";

   export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
     const { slug } = await params;
     const a = await fetchArticle(slug);
     if (!a || a === "missing") return ogCard({ label: "Blog", title: "Blog Jejak Silsilah" });
     return ogCard({ label: `Blog · ${a.category_label}`, title: a.title, titleLines: 3, foot: a.author_name });
   }
   ```
2. `blog/opengraph-image.tsx`: the same exports, `alt = "Blog Jejak Silsilah"`, and `ogCard({ label: "Blog", title: "Cerita
   keluarga, adat, dan leluhur", titleLines: 3, foot: "Ditulis tim Jejak Silsilah" })`. Keep the index's `openGraph` without
   an `images` field: the file supplies it (`opengraph-image.md`).
3. `lib/og-image.tsx`: `OG_FONTS`, `SERIF` and `SANS` lose `export` (their last outside user was the blog card); delete
   `fetchImageDataUrl` from `lib/blog-server.ts`.
4. `rss.xml/route.ts`: the channel `<title>` is "Blog Jejak Silsilah". Nothing else.

### 5.4 Acceptance
- Both PNGs are 1200 x 630 and at most 150 KB. The `og` check grades the `/blog` card, in the full run at the end of the part;
  measure the article's card here, with the QA stack up:
  ```sh
  OG=$(curl -s http://127.0.0.1:3200/blog/mencatat-pernikahan-kedua | grep -o 'property="og:image" content="[^"]*' | head -1 | sed 's/.*content="//; s/&amp;/\&/g; s#^https\{0,1\}://[^/]*##')
  curl -s "http://127.0.0.1:3200$OG" -o frontend/qa/out/og-article.png
  file frontend/qa/out/og-article.png      # PNG image data, 1200 x 630
  wc -c < frontend/qa/out/og-article.png   # at most 153600
  ```
- The text stays inside x 315-885. Compare with
  `docs/redesign/reference/boards/OG.jpg` card 5.
- `curl -s http://127.0.0.1:3200/blog | grep -c 'property="og:image"'` is 1 or more.
- `grep -rn "fetchImageDataUrl\|radial-gradient" frontend/lib frontend/app` prints nothing.

### 5.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only blog,blog-article
```

## Task 6: Part A screenshots (commit 6)

### 6.1 What
The end-of-part runs and the small JPEGs.

### 6.2 Where
`docs/redesign/shots/09/`.

### 6.3 How
Run the "end of Part A" line of the gate table, then `QA_PHASE=09 npm run qa -- --copy-shots --only
blog,blog-kategori,blog-article`. Paste `qa/out/report.md` into the PR.

### 6.4 Acceptance
- Six new JPEGs; the folder stays under 2 MB; the two gate runs and `QA_PHASE=09 npm test` end as the gate table says.

### 6.5 Verify
```sh
ls docs/redesign/shots/09/*.jpg | wc -l   # 6
```

---

# Part B: The backoffice

**Goal.** `/staf` on the system's parts: a light sidebar that also works on a phone, readable labels, states that never
speak by colour alone, and a support view that says why it is open and can be closed.

- **Branch:** `redesign/09-staff`. **Size:** L, 7 commits. **Board:** Staf 1-3.
- **Read:** spec-pages §1.13; `CLAUDE.md` "Backoffice (`/staf`)"; BOARDS §10.3; the render
  `docs/redesign/reference/boards/Staf.jpg` and the markup `docs/redesign/reference/canvas/Staf.dc.html`; every file under
  `frontend/app/(app)/staf` and `frontend/components/staff`; `backend/backoffice/{views, tests}.py`.
- The board's sidebar is light (`--surface`), not the dark green of spec-pages §0.1. The board wins.

## Task 7: End a support session, and say why it is open (commit 1)

### 7.1 What
"Akhiri sesi" needs an endpoint, and the support view needs the reason and two counts.

### 7.2 Where
`backend/backoffice/{urls, views, tests}.py`, `frontend/lib/api.ts`.

### 7.3 How
1. `SupportTreeView`'s answer gains `"reason": session.reason if session else ""` and `"counts": {"people": …,
   "generations": generation_count(tree)}` (`people.graph.generation_count`; people = not archived).
2. New view and URL `staff/trees/<int:pk>/support/end/`:

   ```python
   class SupportEndView(StaffView):
       """POST: close your own running support sessions on this tree now."""

       def post(self, request, pk):
           tree = get_object_or_404(Tree, pk=pk)
           now = timezone.now()
           ended = SupportSession.objects.filter(staff=request.user, tree=tree, expires_at__gt=now).update(expires_at=now)
           if ended:
               record(request.user, "tree.support_end", f'Mengakhiri sesi bantuan "{tree.name}"', tree)
           return Response(status=status.HTTP_204_NO_CONTENT)
   ```

   Call `record` with the arguments its definition in `backoffice/audit.py` takes (the reason is empty).
3. `lib/api.ts`: `staff.endSupport(id: number)` → `POST …/support/end/`; `supportView`'s type gains `reason: string; counts:
   { people: number; generations: number }`.
4. Tests in `PrivacyTests`: the view carries the reason; after `end/` the view answers 403 `support_closed` and the log has
   one `tree.support_end`; a second `end/` is 204 without a second line; another staff member's `end/` leaves the first
   one's session open; a non-staff account gets 403.

### 7.4 Acceptance
- The five tests above pass.

### 7.5 Verify
```sh
cd backend && .venv/bin/python manage.py test backoffice
```

## Task 8: The shell, the shared parts and `staff.css` (commit 2)

### 8.1 What
The sidebar of Staf frame 1, its phone form, and the staff parts rebuilt on the primitives.

### 8.2 Where
New `frontend/app/(app)/staf/layout.tsx`, `frontend/components/staff/StaffShell.tsx`, `frontend/lib/staff-format.ts`,
`frontend/lib/staff-format.test.mjs`. Changed `frontend/app/(app)/staf/(shell)/layout.tsx`,
`frontend/components/staff/{ui.tsx, useStaff.ts, staff.css}`, `frontend/app/(app)/staf/(shell)/blog/[id]/page.tsx` (its CSS
import goes).

### 8.3 How
1. `staf/layout.tsx`, a server component: imports `@/components/blog/blog.css` and `@/components/staff/staff.css`, renders
   `children`. No component imports a `.css` file afterwards.
2. `(shell)/layout.tsx` becomes `<StaffShell>{children}</StaffShell>`; today's code (the `useStaff` guard, `StaffContext`,
   the badges reloaded on every route change) moves to `StaffShell.tsx`.
3. Navigation, in this order (icons from lucide, 20, `--ink-soft`, the current one `--link`):

   | Group | Items (icon, count) |
   |---|---|
   | none | "Ringkasan" `house` · "Pengguna" `users` · "Pohon" `network` |
   | "Uang" | "Pembayaran" `credit-card` (`payments_pending`) · "Pesanan cetak" `printer` (`prints_to_produce`) · "Paket & langganan" `calendar` (`plans_expiring`) |
   | "Konten" | "Blog" `book-open` |
   | "Sistem" | "Sistem & log" `settings` |

   Counts are `CountBadge` with the labels "{n} transfer menunggu", "{n} pesanan siap produksi", "{n} paket segera
   berakhir". The current item has `aria-current="page"`. On `/staf/bantuan/*` "Pohon" is current.
   Foot: "{display name} · superadmin" or "· staf" 14 `--muted`, then "Ke aplikasi" `arrow-left` → `/trees`. No theme control
   here: the "Tema" row lives in the account menu and on `/akun` (§11.16).
4. From 1024: the 240 px `<nav aria-label="Menu staf">`, sticky, full height. Below: a 56 px bar with `Wordmark`, `Tag`
   "Staf" and an outline 48 button `menu` "Menu", which opens `Dialog title="Menu staf"` (a full-height sheet under 760) holding the
   same list and foot. A tap on a link closes it. So "Ke aplikasi" is two taps away.
5. While `user` is null: the shell's frame with `Skeleton` blocks, no text.
6. `lib/staff-format.ts` (pure, tested) takes over every formatter of `ui.tsx` and the WIB helpers of `useStaff.ts`:

   ```ts
   import { day, num, stamp } from "./format.ts";

   const WIB = 7 * 3_600_000; // UTC+7, no summer time
   /** The WIB calendar day of a timestamp, "2026-12-13". */
   const wibDay = (iso: string) => new Date(Date.parse(iso) + WIB).toISOString().slice(0, 10);

   export const n = (v: number | null | undefined) => (v == null ? "–" : num(v));
   export const rupiah = (v: number) => `Rp ${num(v)}`;
   export const rupiahShort = (v: number) => (v >= 1_000_000 ? `Rp ${num(v / 1_000_000, "id", 1)} jt` : rupiah(v));
   export const date = (iso: string | null | undefined) => (iso ? day(wibDay(iso)) : "–");
   export const dateTime = (iso: string | null | undefined) => (iso ? stamp(iso, "id", { wib: true }) : "–");
   /** A timestamp as a datetime-local value in WIB, "2026-12-02T08:00". */
   export const toWibInput = (iso: string | null) => (iso ? new Date(Date.parse(iso) + WIB).toISOString().slice(0, 16) : "");

   export function bytes(v: number | null | undefined): string {
     if (v == null) return "–";
     const units = ["B", "KB", "MB", "GB", "TB"];
     let i = 0;
     let x = v;
     while (x >= 1024 && i < units.length - 1) { x /= 1024; i++; }
     return `${num(x, "id", i ? 1 : 0)} ${units[i]}`;
   }

   /** "3 hari lalu", "kemarin", "dalam 5 hari"; a date from 45 days on; "belum pernah" without one. */
   export function ago(iso: string | null | undefined, now: Date = new Date()): string {
     if (!iso) return "belum pernah";
     const minutes = Math.round((Date.parse(iso) - now.getTime()) / 60_000);
     const m = Math.abs(minutes);
     const future = minutes > 0;
     if (m < 1) return "baru saja";
     if (m >= 45 * 1440) return date(iso);
     const [count, unit] = m < 60 ? [m, "menit"] : m < 1440 ? [Math.floor(m / 60), "jam"] : [Math.floor(m / 1440), "hari"];
     if (unit === "hari" && count === 1) return future ? "besok" : "kemarin";
     return future ? `dalam ${count} ${unit}` : `${count} ${unit} lalu`;
   }

   export type Trend = { dir: "up" | "down" | "flat" | "none"; text: string };
   /** The direction in words, never by colour (spec-pages §1.13). */
   export function trend(k: { value: number; before: number; change_pct: number | null }): Trend {
     if (k.value === k.before || k.change_pct === 0) return { dir: "flat", text: "sama" };
     if (k.change_pct == null) return { dir: "none", text: "" };
     return k.change_pct > 0 ? { dir: "up", text: `naik ${num(k.change_pct)}%` } : { dir: "down", text: `turun ${num(-k.change_pct)}%` };
   }
   ```

   Tests: `date("2026-12-12T18:00:00Z")` = "13 Des 2026"; `dateTime` of the same = "13 Des 2026, 01.00 WIB"; `toWibInput` =
   "2026-12-13T01:00"; `ago` for 30 s, 14 menit, 2 jam, kemarin, 3 hari, 60 days (a date), null, and "dalam 5 hari";
   `rupiahShort(2500000)` = "Rp 2,5 jt"; `bytes(2411725)` = "2,3 MB"; `trend` up, down, flat, none.
7. `ui.tsx` keeps its export names where pages use them, with new insides:

   | Export | Becomes |
   |---|---|
   | `Head` | `PageHeader` (`title`, `subtitle`, `actions`) |
   | `Filters` | `ChipGroup` (single choice, `aria-pressed`, counts in the chips). Choosing the current chip again changes nothing |
   | `Range` (new) | `SegmentedControl` labelled "Rentang waktu": "7 hari", "30 hari", "90 hari" |
   | `SearchBox` (new) | a `<label>` with `search` 20 inside an `Input` 48, at least 320 wide from 1024; props `value`, `onChange`, `placeholder`, `label` |
   | `KpiTile` | `label`, `value: string`, `note: ReactNode`, `alert?: boolean`; `Kpi` (new) wraps it: note "sebelumnya {before} · {icon} {trend.text}", icons 16 `trending-up`, `trending-down`, `minus`; with `dir: "none"` only "sebelumnya {before}". The note is a second `<dd className="bo-note">`, so the `<dl>` stays valid. `alert` adds `circle-alert` 16 + "Perlu dicek" in `--danger` before the note |
   | `Pager` | outline 40 buttons `arrow-left` "Sebelumnya", "Berikutnya" `arrow-right`; "Halaman {page} dari {pages}" |
   | `PlanPill` | `Tag` (neutral, whatever the plan; §11.20) |
   | `StatusPill` + maps | `PAY_STATUS`, `PRINT_STATUS`, `ARTICLE_STATUS` give `[word, status]`; `status` is a `StatusPill` status or `"neutral"` (a `Tag`). Payments: Menunggu pending, Lunas success, Gagal danger, Kedaluwarsa neutral. Prints: Menunggu bayar neutral, Siap produksi pending, Produksi info, Terkirim success, Batal neutral. Articles: Draf neutral, Terjadwal pending, Terbit success |
   | `ErrorNote` | `ErrorState level="section"` with `onRetry`; pages keep the thrown error (not `e.message`) in state |
   | `Table` (new) | `<div className="bo-table"><table role="table">`; `columns: { label; align?: "right"; hidden?: boolean }[]`, `children` rows built with `Row` and `Cell label` so a phone can show each row as a card |
   | `Empty` (new) | one sentence in a `.card` (`<p className="card">`); no icon, no button |
   | `Panel` (new) | `<section className="card bo-panel" aria-labelledby>` with an `h2` 20/26 |

   A form error of a staff action: `fieldErrors(e, t)` first, then the body's own strings (`e.data`, values that are
   strings, joined by a space: staff endpoints answer Indonesian sentences), then `humanizeError(e, t)`. One helper, `staffError(e,
   t)`, in `ui.tsx`.
8. `staff.css`, the whole shell and list part (the editor part comes with Task 11). Delete everything the file had, the
   `--bo-side` property included:

   ```css
   /* Backoffice (/staf). Follows the app's theme. Values from tokens.css; sizes as drawn on the board Staf. */
   .bo { min-height: 100dvh; background: var(--bg); color: var(--ink); }
   .bo p, .bo ul, .bo ol, .bo dl, .bo dd { margin: 0; }
   .bo ul, .bo ol { padding: 0; list-style: none; }
   .bo-side { display: none; }
   .bo-bar { position: sticky; top: 0; z-index: var(--z-sticky); box-sizing: border-box; height: var(--h-topbar); display: flex; align-items: center; gap: var(--s-3); padding: 0 var(--page-pad); background: var(--surface); border-bottom: 1px solid var(--border); }
   .bo-bar .btn { margin-left: auto; }
   .bo-nav { display: flex; flex-direction: column; gap: var(--s-5); }
   .bo-nav-group { display: grid; gap: 2px; }
   .bo-nav-group > p { padding: 0 var(--s-3) 6px; font: 600 var(--t-label)/var(--lh-label) var(--font-sans); color: var(--muted); }
   .bo-link { min-height: 48px; display: flex; align-items: center; gap: var(--s-3); padding: 0 var(--s-3); border-radius: var(--r-md); color: var(--ink); text-decoration: none; transition: background-color var(--dur-state) var(--ease-standard), color var(--dur-state) var(--ease-standard); }
   .bo-link > svg { flex: none; color: var(--ink-soft); }
   .bo-link > .count { margin-left: auto; }
   .bo-link:hover { background: var(--surface-2); }
   .bo-link[aria-current="page"] { background: var(--accent-tint); color: var(--link); font-weight: 700; }
   .bo-link[aria-current="page"] > svg { color: var(--link); }
   .bo-foot { display: grid; gap: var(--s-1); padding-top: var(--s-3); border-top: 1px solid var(--border); }
   .bo-foot > p { padding: 0 var(--s-3); font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); overflow-wrap: anywhere; }

   .bo-main { box-sizing: border-box; min-width: 0; max-width: var(--w-wide); padding: var(--s-6) var(--page-pad) var(--s-10); display: grid; align-content: start; gap: var(--s-5); }
   .bo-main.is-flush { max-width: none; padding: 0; display: flex; flex-direction: column; gap: 0; }
   .bo-crumb { justify-self: start; }
   .bo-tools { display: grid; gap: var(--s-3); }
   .bo-search { position: relative; display: flex; align-items: center; }
   .bo-search > svg { position: absolute; left: var(--s-4); color: var(--muted); pointer-events: none; }
   .bo-search .input { padding-left: 48px; }

   .bo-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-4); }
   .bo-kpi { min-width: 0; display: flex; flex-direction: column; gap: var(--s-2); padding: var(--s-4) var(--s-5); border: 1px solid var(--border); border-radius: var(--r-md); background: var(--surface); }
   .bo-kpi dt { font: 600 var(--t-label)/var(--lh-label) var(--font-sans); color: var(--muted); }
   .bo-kpi dd:not(.bo-note) { font: 700 var(--t-stat)/var(--lh-stat) var(--font-sans); letter-spacing: -0.01em; font-variant-numeric: lining-nums tabular-nums; overflow-wrap: anywhere; }
   .bo-note { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); font-variant-numeric: lining-nums tabular-nums; }
   .bo-note > span { display: inline-flex; align-items: center; gap: 4px; }
   .bo-alert { color: var(--danger); font-weight: 600; }

   .bo-grid2 { display: grid; gap: var(--s-4); align-items: start; }
   .bo-panel { min-width: 0; display: grid; gap: var(--s-3); padding: var(--s-5); }
   .bo-panel > h2, .bo-section > h2 { margin: 0; font: 700 var(--t-h3)/var(--lh-h3) var(--font-sans); }
   .bo-section { min-width: 0; display: grid; gap: var(--s-3); }
   .bo-small { font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); }
   .bo-todo { display: grid; column-gap: var(--s-8); }
   .bo-todo > li { min-height: 56px; box-sizing: border-box; display: flex; align-items: center; gap: var(--s-3); padding: var(--s-2) 0; border-top: 1px solid var(--border); }
   .bo-todo > li:first-child { border-top: 0; }
   .bo-todo > li > svg { flex: none; color: var(--ink-soft); }
   .bo-todo > li > svg.is-done { color: var(--success); }
   .bo-todo > li > svg.is-bad { color: var(--danger); }
   .bo-todo > li > div { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }

   .bo-facts { display: grid; gap: var(--s-2); }
   .bo-facts > div { display: grid; gap: 0 var(--s-4); }
   .bo-facts dt { color: var(--muted); }
   .bo-facts dd { min-width: 0; overflow-wrap: anywhere; font-variant-numeric: lining-nums tabular-nums; }
   .bo-list > li { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-1) var(--s-3); min-height: 48px; padding: var(--s-1) 0; border-top: 1px solid var(--border); }
   .bo-list > li:first-child { border-top: 0; }
   .bo-list > li > .bo-small { flex: 1 1 auto; }
   .bo-a { display: inline-flex; align-items: center; min-height: 48px; color: var(--link); text-underline-offset: 3px; }
   .bo-a.is-strong { font-weight: 600; color: var(--ink); }
   .bo-log { display: grid; gap: var(--s-1); font-size: var(--t-small); line-height: var(--lh-small); color: var(--ink-soft); overflow-wrap: anywhere; font-variant-numeric: lining-nums tabular-nums; }
   .bo-log summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
   .bo-log pre { margin: 0; font: 400 var(--t-small)/var(--lh-small) var(--font-code); white-space: pre-wrap; }
   .bo-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); }
   .bo-form { display: grid; gap: var(--s-4); }
   .bo-err { display: flex; align-items: center; gap: var(--s-2); font-size: var(--t-small); line-height: var(--lh-small); color: var(--danger); }
   .bo-pager { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--s-3); }

   /* Under 760 every row is a card; the explicit table roles keep its meaning. */
   .bo-table { position: relative; border: 1px solid var(--border); border-radius: var(--r-md); background: var(--surface); overflow: clip; }
   .bo-table table, .bo-table tbody { display: block; width: 100%; }
   .bo-table thead { position: absolute; clip-path: inset(50%); }
   .bo-table tbody tr { display: grid; gap: 2px; padding: var(--s-3) var(--s-4); border-top: 1px solid var(--border); }
   .bo-table tbody tr:first-child { border-top: 0; }
   .bo-table td { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 0 var(--s-3); align-items: center; padding: 0; overflow-wrap: anywhere; font-variant-numeric: lining-nums tabular-nums; }
   .bo-table td[data-label]::before { content: attr(data-label); font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); }
   .bo-table td:not([data-label]) { grid-template-columns: minmax(0, 1fr); }
   .bo-table td small { display: block; font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); }

   /* The chart's words are HTML, so they stay 14 px at every width. */
   .bo-chart { margin: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--s-1) var(--s-2); font-size: var(--t-small); line-height: var(--lh-small); color: var(--muted); font-variant-numeric: lining-nums tabular-nums; }
   .bo-chart .y { display: flex; flex-direction: column; justify-content: space-between; text-align: right; }
   .bo-chart .x { grid-column: 2; display: flex; justify-content: space-between; }
   .bo-chart svg { display: block; width: 100%; height: 180px; }
   .bo-chart svg * { vector-effect: non-scaling-stroke; }
   .bo-chart .grid { stroke: var(--border); stroke-width: 1; }
   .bo-chart .area { fill: var(--accent-tint); }
   .bo-chart .line { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linejoin: round; }
   .bo-meter { display: grid; gap: var(--s-3); }
   .bo-meter > li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px var(--s-3); font-variant-numeric: lining-nums tabular-nums; }
   .bo-meter .track { grid-column: 1 / -1; height: 8px; border-radius: var(--r-pill); background: var(--surface-2); overflow: hidden; }
   .bo-meter .track i { display: block; height: 100%; border-radius: inherit; background: var(--accent); }
   .bo-cards { display: grid; gap: var(--s-4); align-items: start; }
   .bo-address { padding: var(--s-3) var(--s-4); border-radius: var(--r-md); background: var(--surface-2); font-style: normal; overflow-wrap: anywhere; }

   @media (min-width: 760px) {
     .bo-grid2, .bo-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
     .bo-facts > div { grid-template-columns: 200px minmax(0, 1fr); }
     .bo-table table { display: table; border-collapse: separate; border-spacing: 0; }
     .bo-table tbody { display: table-row-group; }
     .bo-table thead { position: static; clip-path: none; }
     .bo-table tbody tr { display: table-row; }
     .bo-table th { padding: var(--s-3) var(--s-4); border-bottom: 1px solid var(--border); text-align: left; font: 600 var(--t-label)/var(--lh-label) var(--font-sans); color: var(--muted); }
     .bo-table td { display: table-cell; height: 48px; padding: var(--s-1) var(--s-4); border-bottom: 1px solid var(--border); vertical-align: middle; }
     .bo-table td[data-label]::before { content: none; }
     .bo-table tbody tr:last-child td { border-bottom: 0; }
     .bo-table .is-right { text-align: right; }
   }
   @media (min-width: 1024px) {
     .bo { display: grid; grid-template-columns: 240px minmax(0, 1fr); }
     .bo-bar { display: none; }
     .bo-side { position: sticky; top: 0; box-sizing: border-box; height: 100dvh; overflow-y: auto; display: flex; flex-direction: column; gap: var(--s-5); padding: var(--s-4) var(--s-3); background: var(--surface); border-right: 1px solid var(--border); }
     .bo-brand { display: grid; justify-items: start; gap: var(--s-1); padding: 0 var(--s-1); }
     .bo-brand > .tag { margin-left: 38px; }
     .bo-side .bo-foot { margin-top: auto; }
     .bo-main { padding: var(--s-7) var(--s-8) var(--s-10); gap: 28px; }
     .bo-tools { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
     .bo-search .input { min-width: 320px; }
     .bo-kpis { grid-template-columns: repeat(4, minmax(0, 1fr)); }
     .bo-todo { grid-template-columns: repeat(2, minmax(0, 1fr)); }
     .bo-todo > li:nth-child(2) { border-top: 0; }
   }
   @media (pointer: fine) { .bo-a { min-height: 40px; } }
   ```

### 8.4 Acceptance
- `npm test` runs `staff-format.test.mjs`; `grep -rn "Intl\.\|toLocale\|bo-side:" frontend/components/staff` prints nothing;
  `grep -rn 'import "' frontend/components/staff "frontend/app/(app)/staf/(shell)"` prints nothing.
- At 390 px as `staf`: "Menu" then "Ke aplikasi" lands on `/trees`; Escape closes the menu and focus returns to "Menu".
- Every staff page still opens (some look half-dressed until Tasks 9 to 11; that is expected inside this part).

### 8.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build
```

## Task 9: Ringkasan, Pengguna and Pohon (commit 3)

### 9.1 What
Staf frames 1 and 2, and the two lists.

### 9.2 Where
`frontend/app/(app)/staf/(shell)/{page, pengguna/page, pohon/page}.tsx`, new
`frontend/components/staff/SupportDialog.tsx`.

### 9.3 How
1. **Ringkasan**, in this order:
   1. `Head` "Ringkasan" with `Range` (default 30 hari) on the right. The date line goes: the board has none.
   2. Four `Kpi`: "Pengguna baru", "Pohon aktif", "Orang ditambahkan", "Pendapatan" (`rupiahShort`).
   3. `Panel` "Perlu Anda", an `<ul className="bo-todo">`. A row with work has its icon and an outline 40 link "Buka"; a row
      without has `check` (`is-done`) and no button:

      | Work | Icon | Done | Link |
      |---|---|---|---|
      | "Transfer menunggu konfirmasi · {n}" + small "tertua {ago}" | `credit-card` | "Tidak ada transfer menunggu" | `/staf/pembayaran` |
      | "Pesanan cetak untuk diproduksi · {n}" + small "{n} sedang diproduksi" | `printer` | "Tidak ada pesanan cetak baru" | `/staf/cetak` |
      | "Paket berakhir dalam 7 hari · {n}" | `calendar` | "Tidak ada paket yang segera berakhir" | `/staf/paket` |
      | "Pemilik tidak aktif 60 hari · {n}" | `user` | "Semua pemilik pohon aktif" | `/staf/pohon?filter=away` |
      | "Server perlu dicek" (`circle-alert`, `is-bad`) | | "Server sehat"; small "RAM bebas {n} MB · beban {x} · cadangan {ago}" in both | `/staf/sistem` |

      (The board writes 30 days for plans; the API counts 7, `EXPIRING_DAYS`. The words follow the number.) A `small` is
      `.bo-small`, on its own line.
   4. Section "Pohon terbaru" (`h2` 20/26): `staff.trees({ sort: "new" })`, the first 5. `Table` columns "Pohon" (strong link to
      the detail), "Pemilik", "Orang" (right), "Paket" (`PlanPill`), "Diubah" (`ago`), "Tindakan" (hidden heading): outline 40
      "Buka untuk bantuan" → `SupportDialog`; for a superadmin the link "Lihat pohon" → `/staf/bantuan/{id}`.
   5. `.bo-grid2`: "Pendaftaran per hari" and "Corong pendaftar {days} hari terakhir"; then "Paket aktif". Content unchanged.
      - Chart: `<figure className="bo-chart" role="img" aria-label="Pendaftaran per hari, {n} hari, tertinggi {max}">`: a
        column with the top value, half of it and 0; an SVG `viewBox="0 0 560 160" preserveAspectRatio="none"` with three
        grid lines, the area and the line (today's `x` and `y` math without the margins); a row with the first and the last
        day, `day(row.day)` (a plain date, no time zone).
      - Funnel: `.bo-meter` rows: label, "{n} · {pct}%" right, a track with the bar at `width: pct%`.
      - "Kelola paket" is a text link with `arrow-right` 20.
   Loading: `Skeleton` in the shape of the tiles and panels. Error: `ErrorNote` with a retry.
2. **SupportDialog** (`tree: { id, name }`, `open`, `onClose`): `Dialog width={440}` "Buka untuk bantuan"; the tree's name;
   `Field` "Alasan" with a `Textarea` (placeholder "mis. Pemilik minta dibantu memperbaiki urutan anak.", `maxLength` 300);
   14 `--muted` "Sesi 30 menit, tampilan Pembaca. Tercatat di log."; footer "Batal" and filled "Buka sesi", disabled with
   the reason "Tulis alasannya, minimal 5 huruf." until 5 characters. It calls `staff.openSupport`, then goes to
   `/staf/bantuan/{id}`. A refusal shows under the field (`staffError`).
3. **Pengguna:** `Head` "Pengguna", "Akun, cara masuk, pohon yang dimiliki dan diikuti"; `.bo-tools` with `Filters` (labels
   as today) and `SearchBox` ("Cari nama atau email", label "Cari pengguna"). Columns "Pengguna" (name link, `Tag` "Nonaktif"
   or "Staf", small "{username} · {email}"), "Masuk lewat", "Pohon", "Terakhir aktif", "Bergabung", "Paket". Empty: "Tidak ada
   pengguna yang cocok.".
4. **Pohon:** `Head` "Pohon", "Ukuran dan aktivitas, tanpa isi", with `SegmentedControl` "Urutkan": "Terbaru", "Terbesar";
   `Filters` as today; `SearchBox` "Cari nama pohon atau pemilik", label "Cari pohon". Columns "Pohon" (small "dibuat {ago}"),
   "Pemilik", "Orang" (small "dari {max}"; from 80 % of the limit `clock` 16 + "Hampir penuh" in `--pending`, at 100 % `lock`
   + "Penuh", never red, §11.10), "Anggota", "Diubah", "Paket". Empty: "Tidak ada pohon yang cocok.".

### 9.4 Acceptance
- `grep -rn 'role="tab"\|st-seg\|st-tab' "frontend/app/(app)/staf"` prints only files of Task 11.
- As `staf`: "Buka untuk bantuan" on Keluarga Besar Rahman with "abc" keeps "Buka sesi" disabled and says why; with a full
  reason it lands on `/staf/bantuan/{id}`, and the log on `/staf/sistem` has the line with that reason.
- No text of `/staf`, `/staf/pengguna` or `/staf/pohon` names a person inside a tree. `axe` reports no contrast violation on
  `staf` and `staf-pohon`.
- At 390 px each table row is a card; nothing scrolls sideways.

### 9.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only staf,staf-pohon
```

## Task 10: Details, payments, print orders, plans and system (commit 4)

### 10.1 What
The six remaining list and detail pages on the same parts. Same content, same actions.

### 10.2 Where
`frontend/app/(app)/staf/(shell)/{pengguna/[id], pohon/[id], pembayaran, cetak, paket, sistem}/page.tsx`;
`backend/backoffice/views.py` (`print_row`) only if phase 07 did not add the address fields.

### 10.3 How
1. **Every page:** `Head`, `Panel`, `.bo-facts`, `.bo-list`, `.bo-log` replace the old markup; the crumb is a text link with
   `arrow-left` ("Semua pengguna", "Semua pohon"); every date comes from `staff-format` (WIB); no `bo-sev` dot (an icon and a
   word instead). One filled button per screen state.
2. **Reasons and references move into dialogs**, so no row changes height: `Dialog width={440}` with one `Field`, "Batal" and
   the action. The action stays disabled until the text is long enough, and says why.

   | Page · action | Title | Field (placeholder) | Min | Button |
   |---|---|---|---|---|
   | Pengguna · "Nonaktifkan akun" | "Nonaktifkan {name}?" + "Akun keluar dari semua perangkat." | "Alasan" ("Tercatat di log") | 5 | danger "Nonaktifkan akun" |
   | Pengguna · "Aktifkan lagi" / "Jadikan staf" / "Cabut akses staf" | the action + " {name}?" | "Alasan" | 5 | filled, the action; "Cabut akses staf" danger |
   | Pembayaran · "Tandai lunas" | "Tandai {order_id} lunas" + "{rupiah} · {tree}" | "Referensi transfer" ("mis. BCA 12/3 a.n. Rina") | 3 | filled "Konfirmasi lunas" |
   | Pembayaran · "Tandai gagal" | "Tandai {order_id} gagal" | "Alasan" | 3 | danger "Tandai gagal" |
   | Cetak · "Isi resi & kirim" | "Kirim pesanan #{id}" + "Pembeli menerima email berisi nomor resi." | "Nomor resi" ("mis. JNE 0123…") | 4 | filled "Kirim & beri tahu pembeli" |
   | Cetak · "Batalkan" | "Batalkan pesanan #{id}?" | "Alasan" | 4 | danger "Batalkan pesanan" |

   On the page itself these are outline 40 buttons ("Tandai lunas", "Tandai gagal", "Isi resi & kirim", "Batalkan",
   "Mulai produksi"); a danger dialog colours only its button, never its title.
3. **Pohon detail:** 4 `KpiTile`: "Orang" ("batas {n}" / "tanpa batas"), "Generasi" ("{n} hubungan"), "Anggota" ("{n}
   Kontributor · {n} Pembaca"), "Penyimpanan" ("foto, dokumen, rekaman"). Facts as today with the role words: "Usulan
   Kontributor perlu disetujui" / "Kontributor langsung menulis"; "Nama orang" → "disembunyikan" with `lock` 16 (the striped
   bar goes). The lock panel: staff: `lock` "Buka untuk bantuan", "Tampil seperti Pembaca: data orang yang masih hidup
   disamarkan. Hanya bisa dilihat, berlaku 30 menit, dan tercatat di log bersama alasannya.", filled "Buka untuk bantuan" →
   `SupportDialog`, or filled "Lanjutkan (sampai {HH.MM} WIB)" while a session runs. Superadmin: `eye` "Pohon lengkap", today's
   text, filled "Lihat pohon lengkap". Recent sessions as `.bo-log`.
4. **Pembayaran:** head note "Pendapatan {n} hari" 14 and the sum in `--t-stat`; filter words "Menunggu", "Lunas", "Gagal /
   kedaluwarsa"; `SearchBox` "Cari order, pohon, pembayar". Columns "Order", "Pohon", "Untuk", "Jumlah" (right), "Waktu",
   "Tindakan" (hidden). "Pendapatan per produk" below.
5. **Cetak:** a card per order: `h2` 20/26 "#{id} · {product_name} × {quantity}", `StatusPill`, small "{tree} · {date} ·
   {rupiah}"; `.bo-address`: name and phone, "{address}", "{village}, {district}", "{city}, {province} {postal_code}" (empty
   parts and their commas left out), "Catatan: {notes}" (not italic); the poster options as facts (`options`: "Ukuran", "Arah",
   "Isi" and the other keys phase 07 stores, its own labels); "Resi {tracking} · dikirim {dateTime}". Actions per status as
   today. Empty: "Tidak ada pesanan dengan status ini.".
6. **Paket:** 4 tiles; "Berakhir dalam 30 hari" as `.bo-todo` in one column with `clock` and outline 40 "Kirim pengingat" /
   "Ingatkan lagi" (loading state instead of "Mengirim…"; success toast "Pengingat terkirim"); "Beri paket" form: `Field`s
   "Pohon" (the search list: a `listbox` of rows 48, arrow keys and Enter), "Paket" (`Select`), "Alasan", filled "Beri paket".
   A chosen tree shows as a row with a text button "Ganti". Success: toast with today's sentence.
7. **Sistem:** tiles "Rilis" (the 7 characters in `.code`), "RAM bebas", "Beban", "Cadangan terakhir" with `alert` in the cases
   that were red; numbers through `num(x, "id", 2)`. "Galat di browser pengguna" → "Gangguan di browser pengguna" ("galat" is
   not a word of this app, spec-pages §0.6). Log filters as `ChipGroup`.

### 10.4 Acceptance
- `grep -rn "Intl\.\|toLocale\|bo-pill\|bo-sev\|bo-mono\|autoFocus\|galat" -i "frontend/app/(app)/staf"` prints only files of
  Task 11.
- As a superuser made for the test, with `npm run qa:stack` up:
  `cd backend && env -u POSTGRES_DB SQLITE_PATH=qa.sqlite3 DJANGO_DEBUG=true .venv/bin/python manage.py createsuperuser --username super --email super@example.com`
  (type any password; the next run recreates the database, so the account is gone then). Mark `SIL-8F2KQ7` as
  failed with a reason, and the row leaves "Menunggu" with a log line.
- `staf-cetak` at 390 and 1440 shows "Tidak ada pesanan…" or cards whose address wraps inside the card.

### 10.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only staf,staf-pohon,staf-cetak
cd ../backend && .venv/bin/python manage.py test backoffice
```

## Task 11: The blog's desk (commit 5)

### 11.1 What
`/staf/blog` and the editor on the same parts; no `window.confirm` or `window.prompt` left.

### 11.2 Where
`frontend/app/(app)/staf/(shell)/blog/{page, [id]/page}.tsx`, `frontend/components/staff/staff.css`,
`frontend/components/staff/useStaff.ts`.

### 11.3 How
1. **List:** `Head` "Artikel blog", actions outline "Lihat blog" (`external-link`, new tab) and filled "Artikel baru" (`plus`).
   `Filters` "Semua", "Terbit", "Terjadwal", "Draf"; `SearchBox` "Cari judul atau alamat". Rows are a `.bo-list` in a card,
   each one link: thumbnail 72 x 48 (radius 6; `--accent-tint` without a cover), title 16/600 (two lines at most),
   small "{category} · {n} kata · diubah {dateTime}", "{n} baca · {n} bagi", and the article's `StatusPill` (scheduled: the time
   in small below). Empty without any article: `Empty` "Belum ada artikel. Tulis yang pertama: cerita keluarga, istilah
   kekerabatan, atau cara menelusuri leluhur." and no second button.
2. **Analytics:** `Panel` "Pembaca" with `Range`; 3 tiles; the bars as `.st-bars` (data heights in %, `role="img"`, no
   `title`); "Asal pembaca" as `.bo-meter`, "Paling dibaca" and "Dibagikan lewat" as `.bo-list`. The threshold form: `Field`
   "Tampilkan jumlah pembaca di publik mulai", outline "Simpan", toast "Tersimpan".
3. **Editor:** same logic and fields. `Field`, `Input`, `Textarea`, `Select` everywhere, labels always visible ("Judul",
   "Ringkasan", "Isi"); the title input is Literata 600 24/30 in a normal bordered field (a borderless input hides its
   focus). The format buttons are outline 40 (48 coarse) with words, because an icon alone is not allowed here (§6.4): "Judul
   bagian", "Sub-judul", "Tebal", "Miring", "Tautan", "Daftar", "Daftar bernomor", "Kutipan", "Pemisah", "Gambar" with their
   16 px icons, wrapping, in `role="toolbar"` (arrow keys move, one tab stop). Below 1024 "Tulis" and "Pratinjau" are a
   `SegmentedControl`; from 1024 both panes show.
4. **Dialogs:** delete: `ConfirmDialog` "Hapus “{title}”?", "Artikel hilang untuk selamanya. Ini tidak bisa dibatalkan.",
   danger "Hapus artikel". Image: after the file is chosen, `Dialog width={440}` "Teks alternatif gambar", `Field` "Apa yang
   terlihat di gambar?" with the help "Dibaca oleh pembaca layar dan mesin pencari.", "Batal" (nothing is uploaded), filled
   "Sisipkan gambar". Saves and uploads report through the toast; field errors stay under their fields. Leaving with unsaved
   text: `beforeunload` as today, and a click on "Semua artikel" asks with `ConfirmDialog` "Buang perubahan?", "Perubahan yang
   belum disimpan akan hilang.", danger "Buang".
5. Filled button of the editor: "Terbitkan", "Perbarui", "Jadwalkan" or "Perbarui jadwal"; "Simpan" is outline.
6. The search-result sample uses tokens, not Google's blue: address `--muted`, title `--link`, text `--ink-soft`, in
   Atkinson; its title ends in "· Jejak Silsilah".
7. `useStaff.ts`: `toWibInput`, `wibLabel`, `STATE_LABEL` are deleted in favour of `staff-format.ts` and `ARTICLE_STATUS`.
8. `staff.css`, appended:

   ```css
   /* ---- the blog's desk ---- */
   .st-article { width: 100%; display: grid; grid-template-columns: 72px minmax(0, 1fr); align-items: center; gap: var(--s-2) var(--s-4); padding: var(--s-2) 0; color: var(--ink); text-decoration: none; }
   .st-article:hover .st-article-title { color: var(--link); }
   .st-thumb { width: 72px; height: 48px; border-radius: var(--r-sm); background: var(--accent-tint); object-fit: cover; }
   .st-article-title { font-weight: 600; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
   .st-article-end { grid-column: 2; display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2) var(--s-3); }
   .st-bars { display: flex; align-items: flex-end; gap: 2px; height: 72px; }
   .st-bars > span { flex: 1; min-width: 2px; background: var(--accent); }
   .st-bars > span.is-zero { background: var(--border); }

   .st-editor { display: grid; gap: var(--s-6); }
   .st-editor-main { min-width: 0; display: grid; gap: var(--s-4); align-content: start; }
   .st-title-input { font: 600 var(--t-h2)/var(--lh-h2) var(--font-serif); min-height: 56px; }
   .st-tools { position: sticky; top: var(--h-topbar); z-index: var(--z-canvas-chrome); display: flex; flex-wrap: wrap; gap: var(--s-2); padding: var(--s-2) 0; background: var(--bg); }
   .st-panes { display: grid; gap: var(--s-5); }
   .st-body { min-height: 60vh; font-family: var(--font-code); resize: vertical; tab-size: 2; }
   .st-preview { padding: var(--s-5); border: 1px solid var(--border); border-radius: var(--r-md); background: var(--surface); }
   .st-panes.show-write .st-preview, .st-panes.show-preview .st-write { display: none; }
   .st-side { display: grid; gap: var(--s-4); align-content: start; }
   .st-cover { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: var(--r-md); }
   .st-serp { display: grid; gap: var(--s-1); padding: var(--s-3) var(--s-4); border-radius: var(--r-md); background: var(--surface-2); font-size: var(--t-small); line-height: var(--lh-small); color: var(--ink-soft); overflow-wrap: anywhere; }
   .st-serp b { font: 600 16px/24px var(--font-sans); color: var(--link); }

   @media (min-width: 760px) {
     .st-article { grid-template-columns: 72px minmax(0, 1fr) auto; }
     .st-article-end { grid-column: auto; justify-content: flex-end; }
   }
   @media (min-width: 1024px) {
     .st-editor { grid-template-columns: minmax(0, 1fr) 320px; }
     .st-tools { top: 0; }
     .st-panes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
     .st-panes.show-write .st-preview, .st-panes.show-preview .st-write { display: block; }
     .st-preview { max-height: calc(100dvh - 160px); overflow: auto; }
   }
   ```

### 11.4 Acceptance
- `grep -rn "window\.\(confirm\|prompt\)\|toLocale\|Intl\.\|st-tab\|st-seg\|eyebrow" "frontend/app/(app)/staf"
  frontend/components/staff` prints nothing.
- Manual, on the QA stack: new article → title, body with a heading, "Terbitkan" → it is first on `/blog` within 5 minutes
  (the blog's cache); schedule another for tomorrow 08.00: the pill says "Terjadwal" and shows 08.00 WIB; delete both.
- The preview's heading computes to Literata 600 24/30 (the same CSS as the public article).

### 11.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only staf-blog
```

## Task 12: The support view (commit 6)

### 12.1 What
Staf frame 3: the tree inside the backoffice, with its reason, its clock and a way to end it.

### 12.2 Where
Moved `frontend/app/(app)/staf/bantuan/[id]/page.tsx` → `frontend/app/(app)/staf/(shell)/bantuan/[id]/page.tsx` (`git mv`;
the address does not change). New `frontend/components/staff/SupportBar.tsx`. Changed `frontend/components/share/SupportView.tsx`,
`frontend/components/staff/{StaffShell.tsx, staff.css}`, `frontend/app/globals.css` (`.support-flag` goes).

### 12.3 How
1. `StaffShell` gives `<main>` the class `is-flush` on `/staf/bantuan/*`; the page is a column: `SupportBar`, then the tree area
   filling the rest (`flex: 1; min-height: 0`; the column is `100dvh` tall from 1024 and `calc(100dvh - var(--h-topbar))` below).
2. `components/share/SupportView.tsx` (05 Task 12: it loads `staff.supportView(id)` once and renders `ShareState` around a
   header of its own and `ShareView`): replace that header with `<SupportBar view={view} treeId={id} full={full} />`, `view` being
   the loaded answer, and its "Sesi bantuan belum dibuka atau sudah berakhir" block with the `StateScreen` of step 4; its
   wrapper fills the tree area of step 1. Delete the header's rules from `share.css` if nothing else uses them. `ShareState`'s
   `support` prop stays `{ backHref, full, expiresAt }`, so nothing else changes: no cover, no "Saya yang mana?", no kinship
   block, no join or correction entry, `privateMarks` and the member legend only with `full`. `ShareView.tsx` is not edited.
3. `SupportBar({ view, treeId, full })`, two rows:
   - Staff: `NoticeRow tone="pending"` with "**Sesi bantuan** · {tree} · tampilan Pembaca · sisa {n} menit" (rounded up, updated
     every 30 s from `expires_at`; under a minute "sisa kurang dari 1 menit") and the outline 40 action "Akhiri sesi"
     (`staff.endSupport`, then `/staf/pohon/{id}`). Not dismissible.
   - Superadmin (`full`): `NoticeRow tone="info"`: "**Pohon lengkap** · {tree} · termasuk data orang yang masih
     hidup · tercatat di log", action "Kembali ke pohon" → `/staf/pohon/{id}`.
   - Second row, 48 tall, `--surface`, 1 px bottom border, 14/20 `--ink-soft`: left "Alasan: {reason}" (staff only, one line
     with an ellipsis and a `title` under 760), right `eye` 16 "Hanya baca · {people} orang · {generations} generasi", 600.
   - One `h1`, visually hidden: "Pohon keluarga {tree}, hanya baca".
4. When `n` reaches 0, or the view answers 403 `support_closed`: `StateScreen` without the motif, `icon` `clock`, "Sesi bantuan
   berakhir", "Buka lagi dari halaman pohon, dengan alasan baru.", filled "Ke halaman pohon" → `/staf/pohon/{id}`. `SupportView`
   holds the timer and drops the loaded answer at that moment. Any other failure shows `ErrorState level="page"` with
   `onRetry`.

### 12.4 Acceptance
- Row `staf-bantuan` passes: the notice shows "Keluarga Besar Rahman" and "Alasan: Pemeriksaan QA"; living people read "Masih
  hidup"; no button named "Tambah", "Ubah" or "Bagikan" exists on the page.
- "Akhiri sesi" returns to the tree's page; opening `/staf/bantuan/{id}` again shows "Sesi bantuan berakhir"; the log has
  both lines.
- `/share/contoh-rahman` is unchanged: `QA_PHASE=08 npm run qa -- --only share-cover,share-tree,share-list,share-person`.
- `grep -rn "support-flag" frontend` prints nothing.

### 12.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only staf-bantuan,share-tree
```

## Task 13: Part B screenshots (commit 7)

### 13.1 What
The end-of-part runs and the JPEGs.

### 13.2 Where
`docs/redesign/shots/09/`.

### 13.3 How
The "end of Part B" line of the gate table, then `QA_PHASE=09 npm run qa -- --copy-shots --only
staf,staf-pohon,staf-cetak,staf-blog,staf-bantuan`. Look at `/staf` once in the dark theme by hand.

### 13.4 Acceptance
- Ten new JPEGs; both runs print `Gate passed.`; `QA_PHASE=09 npm test` passes.

### 13.5 Verify
```sh
ls docs/redesign/shots/09/staf*.jpg | wc -l   # 10
```

---

# Part C: Reuni, and the written standard

**Goal.** Reuni on the app's page frame, with one request per answer, a calendar file and an edit form; then `DESIGN.md` and
the `CLAUDE.md` section that keep every later change on the system.

- **Branch:** `redesign/09-reunions`. **Size:** M, 4 commits. **Board:** none for Reuni (compare with Pohon-saya and Anggota
  for the page frame, Kesalahan for its states).
- **Read:** spec-pages §1.9; DECISIONS §11.26; CONTRACTS §10; `07-app-pages.md` Tasks 8, 9 and 18 (header, states, "Kabari
  pemilik"); `backend/reunions/{views, serializers, tests}.py`; `frontend/app/(app)/trees/[treeId]/reunions/page.tsx`;
  `docs/redesign/DESIGN.md` and `docs/redesign/CLAUDE-SECTION.md` (both must exist; without them do Tasks 14 and 15, and
  say in the PR that Task 16 waits).

## Task 14: Names, links and the calendar file (commit 1)

### 14.1 What
The pure part of Reuni, tested, and attendees by display name.

### 14.2 Where
New `frontend/lib/reunion.ts`, `frontend/lib/reunion.test.mjs`. Changed `frontend/lib/{api, types}.ts`,
`frontend/lib/i18n.tsx`, `backend/reunions/{serializers, tests}.py`.

### 14.3 How
1. `lib/reunion.ts`:

   ```ts
   import { MONTHS, event } from "./format.ts";
   import type { Locale } from "./locale.ts";
   import type { Reunion } from "./types.ts";

   type Info = Pick<Reunion, "id" | "title" | "starts_at" | "location" | "description">;
   const HOURS = 3; // Reunion stores no end: the calendar entry lasts three hours.

   /** "20270412T030000Z" */
   const utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
   const span = (r: Info): [string, string] => {
     const t = Date.parse(r.starts_at);
     return [utc(t), utc(t + HOURS * 3_600_000)];
   };

   /** The date chip, in the device's zone like event(). */
   export function chip(iso: string, locale: Locale = "id"): { month: string; day: string; year: string } {
     const d = new Date(iso);
     return { month: MONTHS[locale].short[d.getMonth()], day: String(d.getDate()), year: String(d.getFullYear()) };
   }

   export const reunionUrl = (origin: string, treeId: number, id: number) => `${origin}/trees/${treeId}/reunions#r${id}`;
   export const mapsUrl = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

   /** Title, time, place and the link, as one WhatsApp message. `cta` ends in a colon. */
   export function whatsappText(r: Info, url: string, cta: string, locale: Locale = "id"): string {
     return [r.title, event(r.starts_at, locale), ...(r.location ? [r.location] : []), "", `${cta} ${url}`].join("\n");
   }

   export function googleCalendarUrl(r: Info, url: string): string {
     const q = new URLSearchParams({
       action: "TEMPLATE", text: r.title, dates: span(r).join("/"), location: r.location,
       details: [r.description, url].filter(Boolean).join("\n\n"),
     });
     return `https://calendar.google.com/calendar/render?${q}`;
   }

   const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
   /** RFC 5545: at most 75 octets a line, continued with a space. */
   function fold(line: string): string {
     const enc = new TextEncoder();
     const out: string[] = [];
     let cur = "";
     for (const ch of line) {
       if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ""; }
       cur += ch;
     }
     return [...out, cur].join("\r\n ");
   }

   export function icsFile(r: Info, url: string, now: Date = new Date()): string {
     const [start, end] = span(r);
     return [
       "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jejak Silsilah//Reuni//ID", "BEGIN:VEVENT",
       `UID:reuni-${r.id}@jejaksilsilah.id`, `DTSTAMP:${utc(now.getTime())}`, `DTSTART:${start}`, `DTEND:${end}`,
       `SUMMARY:${esc(r.title)}`, ...(r.location ? [`LOCATION:${esc(r.location)}`] : []),
       `DESCRIPTION:${esc([r.description, url].filter(Boolean).join("\n\n"))}`, `URL:${url}`, "END:VEVENT", "END:VCALENDAR", "",
     ].map(fold).join("\r\n");
   }

   /** The form's date and time fields ("2027-04-12", "10:00") from a timestamp, in the device's zone. */
   export function formWhen(iso: string): { date: string; time: string } {
     const d = new Date(iso);
     const two = (n: number) => String(n).padStart(2, "0");
     return { date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, time: `${two(d.getHours())}:${two(d.getMinutes())}` };
   }
   ```
2. Tests, with `process.env.TZ = "Asia/Jakarta"` first and `starts_at = "2027-04-12T03:00:00Z"` (a Monday): `chip` = `Apr`,
   `12`, `2027`; the WhatsApp text with a place is five lines, the second "Senin, 12 April 2027 · 10.00", and without a
   place four; the Google link has `dates=20270412T030000Z%2F20270412T060000Z`; the file has `DTSTART:20270412T030000Z`,
   ends in CRLF, escapes "Balai Desa, Klaten" to `Balai Desa\, Klaten`, and has no line over 75 octets for a 400-letter
   description; `formWhen` = `2027-04-12`, `10:00`.
3. `lib/api.ts`: `updateReunion(treeId, id, body: Partial<Reunion>)` → `PATCH /trees/{treeId}/reunions/{id}/` (the endpoint
   exists). Add a backend test: an owner's and an editor's `PATCH` of the title answer 200, a viewer's 403.
4. `backend/reunions/serializers.py`: the attendee's name is `display_name(r.user)` from `accounts/display.py` (05), never
   the username. `created_by_username` stays in the payload, unused. Test: an account without a name shows no username.
5. i18n, both dictionaries. Changed and new keys (EN in brackets):

   | Key | ID [EN] |
   |---|---|
   | `reunion.sub` | Rencanakan acara keluarga, mis. halal bihalal, arisan, atau reuni trah tahunan, dan lihat siapa yang datang. [Plan family gatherings, such as halal bihalal, arisan or the yearly trah reunion, and see who is coming.] |
   | `reunion.planSub` | Semua anggota pohon bisa menjawab, termasuk Pembaca. [Everyone in the tree can answer, Viewers included.] |
   | `reunion.upsellTitle` | Reuni ada di paket Paguyuban [Reunions come with the Paguyuban plan] |
   | `reunion.upsellText` | Rencanakan acara, kumpulkan jawaban hadir beserta jumlah tamu untuk konsumsi, dan simpan semua reuni di satu tempat. [Plan gatherings, collect answers with guest numbers for catering, and keep every reunion in one place.] |
   | `reunion.emptyText` | Rencanakan acara berikutnya dan bagikan ke grup keluarga. [Plan the next one and share it with the family group.] |
   | `reunion.emptyViewer` | Admin pohon akan menaruh acara berikutnya di sini. [The tree's admins will post the next one here.] |
   | `reunion.attended` | {n} menjawab datang [{n} said they were coming] |
   | `reunion.headcount` | {n} orang diperkirakan hadir, termasuk tamu [{n} people expected, guests included] |
   | `reunion.bringing` | Membawa tamu [Bringing guests] |
   | `reunion.lessGuests` / `reunion.moreGuests` | Kurangi tamu / Tambah tamu [One guest fewer / One guest more] |
   | `reunion.yourAnswer` / `reunion.saved` | Jawaban Anda / Jawaban disimpan [Your answer / Answer saved] |
   | `reunion.map` | Buka peta [Open map] |
   | `reunion.whatsapp` / `reunion.waCta` | Bagikan ke WhatsApp / Konfirmasi kehadiran di Jejak Silsilah: [Share to WhatsApp / Tell us if you are coming, on Jejak Silsilah:] |
   | `reunion.calendar` / `reunion.google` / `reunion.ics` | Tambah ke kalender / Google Calendar / Unduh file kalender (.ics) [Add to calendar / Google Calendar / Download calendar file (.ics)] |
   | `reunion.more` / `reunion.edit` / `reunion.delete` | Menu reuni / Ubah reuni / Hapus reuni [Reunion menu / Edit reunion / Delete reunion] |
   | `reunion.deleteTitle` / `reunion.deleteBody` | Hapus {title}? / Jawaban kehadiran ikut terhapus. [Delete {title}? / The answers are deleted too.] |
   | `reunion.fTitlePh` | mis. Halal bihalal Bani Rahman [e.g. Halal bihalal Bani Rahman] |
   | `reunion.fDesc` / `reunion.fDescPh` | Keterangan / Apa yang perlu dibawa, pakaian, arisan, narahubung… [Details / What to bring, dress code, arisan, contact person…] |
   | `reunion.save` | Simpan reuni [Save reunion] |
   | `reunion.error` | Reuni gagal dimuat. [Reunions could not be loaded.] |

   Unchanged: `title`, `plan`, `emptyTitle`, `past`, `countLine`, `areYouComing`, `rsvp.*`, `whoComing`, `fTitle`, `fDate`,
   `fTime`, `fPlace`. `reunion.create` goes in Task 15 with the page that uses it.

### 14.4 Acceptance
- `npm test` runs `reunion.test.mjs`; `register.test.mjs` passes; `python manage.py test reunions` passes.

### 14.5 Verify
```sh
cd frontend && npm test && npm run typecheck
cd ../backend && .venv/bin/python manage.py test reunions
```

## Task 15: The page (commit 2)

### 15.1 What
`/trees/{id}/reunions` rebuilt; the old header component disappears from the app.

### 15.2 Where
`frontend/app/(app)/trees/[treeId]/reunions/page.tsx`, new `frontend/components/reunions/{ReunionCard, ReunionForm}.tsx`,
`frontend/components/pages.css`, `frontend/lib/i18n.tsx` (one key), `frontend/app/globals.css` (deletions); removed
`frontend/components/TopBar.tsx` and the
files it was the last importer of.

### 15.3 How
1. **Frame:** `SiteHeader variant="app" back={{ label: tree.name, href: "/trees/{id}" }}`; `<main className="app-page
   page-content">`; `Breadcrumbs` "Pohon saya / {pohon} / Reuni"; `PageHeader` "Reuni", `reunion.sub`, action filled
   `calendar-plus` "Rencanakan reuni" for the owner and Kontributor on a plan with `entitlements.reunions`.
2. **Card** (`Card as="article"`, `id="r{id}"`, padding 20, 24 from 760, gap 16; `scroll-margin-top: calc(var(--h-topbar) +
   16px)`), top to bottom:
   - the date chip (64 wide, radius 10, 1 px `--border`: month 14/20 600 on `--accent-tint` in `--link`, day Literata 600
     24/30), `aria-hidden`; beside it `h2` (`--t-h2`) the title, `event(starts_at)` 16 `--ink-soft`, `map-pin` 16 + the
     place + text link "Buka peta" (new tab); for who may edit, `IconButton kind="more"` (`reunion.more`) with "Ubah reuni"
     (`pencil`) and "Hapus reuni" (`trash-2`, danger → `confirm`, then toast and reload);
   - the description, line breaks kept (`white-space: pre-line`), at most 68ch;
   - `reunion.headcount` 600 and `reunion.countLine` `--muted`, joined by " · ", `.tnum`;
   - `reunion.areYouComing` 14/600; `SegmentedControl label={reunion.yourAnswer}` "Datang", "Mungkin", "Tidak bisa", the
     chosen one with `check` 16. Choosing saves at once and shows the toast `reunion.saved`; a failure puts the old answer
     back and shows `humanizeError`. Without an answer nothing is chosen;
   - only for "Datang": `reunion.bringing`, an outline 48 button `minus` (`reunion.lessGuests`), the number (24 wide, centred,
     `aria-live="polite"`), an outline 48 button `plus` (`reunion.moreGuests`). 0 to 20. `plus` and `minus` with an
     `aria-label` are in §6.4's list;
   - outline `message-circle` "Bagikan ke WhatsApp" (`https://wa.me/?text=…`), outline `calendar-plus` "Tambah ke kalender" (a
     `Menu`: Google Calendar in a new tab; the file through a Blob named `reuni-{id}.ics`, type `text/calendar`);
   - a `<details>`: "Siapa yang datang ({n})" with `chevron-right` 20 that turns (colour and transform only, §7.1), rows 48:
     name, "Datang · +2" or "Mungkin" `--muted`. Hidden when nobody answered.
3. **Guests, one request per pause:** the count is local state. Each tap clears and restarts one 600 ms timer; when it ends
   `api.rsvp(treeId, id, { status: "yes", guests })` runs once with the last number. Leaving the page or changing the answer
   flushes the timer first. While a request runs, taps still count; answers that come back late never overwrite a newer number
   (keep a request counter in a ref).
4. **Past:** section `h2` (14/600 `--muted`) "Reuni sebelumnya", rows 48: "Nov 2026" (`chip` month and year) `.tnum`, the title,
   `reunion.attended` with `counts.yes` at the right. No controls.
5. **Form** (`Dialog` 560, title "Rencanakan reuni" or "Ubah reuni", `isDirty`): `reunion.planSub` as the first line for a new
   one; `Field`s Judul (200), Tanggal and Jam side by side from 760 (`type="date"`, `type="time"`; the only native date input
   that stays, because a reunion needs a real day), default 10:00, Tempat (300), Keterangan. Footer "Batal", filled "Simpan
   reuni". Errors through `fieldErrors`; a 402 opens the `UpgradeSheet` as everywhere.
6. **States:** loading: two card skeletons. Failed: `TreeState`; its generic case has the title `reunion.error`. No plan and
   no reunion: `EmptyState` with `reunion.upsellTitle`, `reunion.upsellText`, for the owner filled "Lihat paket" →
   `/trees/{id}/billing`, for others outline `message-circle` "Kabari pemilik lewat WhatsApp" with the text phase 07 uses for
   "Reuni & RSVP". A tree whose plan lapsed keeps its reunions visible and answerable; only "Rencanakan reuni" goes and an info
   row says `reunion.upsellTitle`. Plan, none upcoming: `EmptyState` "Belum ada reuni mendatang" with `reunion.emptyText`, for
   Pembaca `reunion.emptyViewer`; no second button (§3.8 rule 1).
7. A `#r{id}` in the address scrolls to that card once the list is drawn (no highlight, no motion under reduced motion).
8. `pages.css`, appended: the classes `rn-*` for the chip, the action rows (`flex-wrap`, gap 8) and the past rows. On a phone the
   three answers are one full-width segmented control and the two outline buttons stack, each full width.
9. Delete from `globals.css`: `.reunions` to `.reunion-past li`, `.date-chip*`, `.rsvp*`, `.guests*`, `.attendees*`, and every
   rule whose class no longer appears (`grep` each in `frontend/app` and `frontend/components`). Delete the key `reunion.create` from both dictionaries. Delete `TopBar.tsx`, then each
   file of the deletion rule with no importer left. `Feedback` and `Menu` stay.

### 15.4 Acceptance
- `grep -rnE "components/TopBar|\./TopBar\"" frontend/app frontend/components` prints nothing and
  `test ! -e frontend/components/TopBar.tsx` holds (`WorkspaceTopBar` stays); `grep -rn "toLocale\|rsvp-buttons\|date-chip"
  frontend/app frontend/components` prints nothing.
- In a throw-away Playwright script (not committed) on `reunions-bani`: "Datang", then five quick taps on "Tambah tamu" send
  exactly one further `POST …/rsvp/` with `guests: 5`; after a reload the number is 5.
- The downloaded file, imported into a calendar set to WIB, shows 10.00 to 13.00 on the right day (manual).
- Every `aria-label` on the page has letters: `document.querySelectorAll('[aria-label]')` has none that matches `/^[^\p{L}]+$/u`.
- `reunions` (locked) and `reunions-bani` pass every check; one filled button on each.

### 15.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa
```

## Task 16: DESIGN.md and the CLAUDE.md section (commit 3)

### 16.1 What
The standard moves from the plan into the repo (DECISIONS §11.26, CONTRACTS §10).

### 16.2 Where
New `DESIGN.md` at the repo root. Changed `CLAUDE.md`.

### 16.3 How
1. `cp docs/redesign/DESIGN.md DESIGN.md`. Do not rewrite it. The copy under `docs/redesign/` stays as the record.
2. Check it against what shipped, reading only these facts: the token names of `frontend/app/tokens.css`, the component files
   of `frontend/components/ui/`, the motion tokens, the breakpoints 760 and 1024, the two blog and staff lines of §7.3. If a
   name or value in `DESIGN.md` differs from the code, the code's value stands only when DECISIONS says the same; otherwise
   stop and describe it in the PR. Fix a wrong path in both copies.
3. `CLAUDE.md`: apply "Part 3 · UI, design and motion (phase 09 docs commit)" of `docs/redesign/CLAUDE-SECTION.md` as that
   file's "How to apply a section" says: edits 3.1 to 3.14 in order, each "Current" block replaced word for word by its "New"
   block (3.11 puts in the new section), then the "Check" at its end.
4. Part 3 covers every line of `CLAUDE.md` this phase makes wrong. Change nothing else in it.
5. No other file. No code in this commit.

### 16.4 Acceptance
- `cmp DESIGN.md docs/redesign/DESIGN.md` prints nothing.
- `grep -c "## UI, design and motion (every agent)" CLAUDE.md` prints 1; `grep -n "DESIGN.md" CLAUDE.md` prints at least one line.
- Every path named in the two new texts exists: for each back-quoted `frontend/…` or `backend/…` path, `test -e`.
- Neither file names an absolute path, a temporary folder or a person (read both once).
- `git show --stat HEAD` lists only `CLAUDE.md` and `DESIGN.md` (and `docs/redesign/DESIGN.md` if a path was fixed).

### 16.5 Verify
```sh
cmp DESIGN.md docs/redesign/DESIGN.md && git diff main --stat -- CLAUDE.md DESIGN.md
cd frontend && QA_PHASE=09 npm run qa
```

## Task 17: Part C screenshots (commit 4)

### 17.1 What
The whole gate at 09 and the JPEGs.

### 17.2 Where
`docs/redesign/shots/09/`.

### 17.3 How
`QA_PHASE=09 npm run qa`, then `QA_PHASE=09 npm run qa -- --copy-shots --only reunions,reunions-bani`.

### 17.4 Acceptance
- `Gate passed.`; four new JPEGs; the folder of the phase, `before/` included, is under 4 MB (2 MB per set).

### 17.5 Verify
```sh
ls docs/redesign/shots/09/reunions*.jpg | wc -l   # 4
```

---

# Part D: P2 extras (conditional)

> **Check first.** DECISIONS §11.31 puts two items in P2: the per-person preview card and the actions in the search. They are
> built only if the owner asks. Run `grep -n "| S6 |" docs/redesign/OWNER-INPUTS.md` and read the last column, "Your answer".
> If it is an empty `[ ]`, **do not build this part**: phase 09 is complete without it. Build it only when the owner wrote
> "yes" or "ya" there. Where CONTRACTS §5.1 row 27 and §11.2 name "09 Part D", they mean this answer; they need no edit.

**Goal.** A link to someone who has died previews with that person's name and years, and the workspace search also finds what
can be done, not only who is there.

- **Branch:** `redesign/09-extras`. **Size:** S, 3 commits. **Board:** OG 6 ("Mengenang"); none for the actions (the search
  dialog of Workspace is the base).
- **Read:** spec-share §1.1 "Per-person preview"; DECISIONS §9.1 (OG bullet), §11.13, §11.18, §11.21; spec-editor §2.4, §8.1,
  §8.2 (its theme, "Sesuaikan layar" and "Pusatkan pada saya" lines are void); `route.md` and `image-response.md` in the Next
  docs; `frontend/app/(app)/share/[token]/{page, opengraph-image}.tsx`, `frontend/lib/share-server.ts`,
  `frontend/components/tree-view/CommandPalette.tsx`, `frontend/components/workspace/{Workspace, WorkspaceTopBar}.tsx`.

## Task 18: The "Mengenang" card (commit 1)

### 18.1 What
`/share/{token}?p={id}` of a deceased person inside the link gets its own preview; everyone else keeps the tree's card.

### 18.2 Where
New `frontend/app/(app)/share/[token]/og/[personId]/route.tsx`. Changed `frontend/app/(app)/share/[token]/page.tsx`,
`frontend/lib/{share-server, types}.ts`, `backend/people/views.py` (`PublicShareSummaryView`), the share tests of
`backend/people/tests/`, `frontend/qa/routes.mjs`.

### 18.3 How
1. Backend: with `?p={id}` the summary adds `person`, only when the id is a number, in `share.allowed_person_ids()`, not
   archived, `is_living = false` and (from K17) not `is_placeholder`:

   ```python
   "person": {"name": person.name, "title_prefix": person.title_prefix, "title_suffix": person.title_suffix,
              "birth_date": person.birth_date, "death_date": person.death_date,
              "birth_date_precision": person.birth_date_precision, "death_date_precision": person.death_date_precision}
   ```

   In every other case the key is `null` and nothing tells the cases apart. Without `?p=` the key is absent. Tests: a deceased
   person inside; a living person, a person outside a branch link, an archived person, another tree's id and `?p=abc` all give
   `null` with status 200.
2. `getShareSummary(token, personId?)`: passes `?p=`; `cache()` keys on both arguments, so metadata and page must call it with
   the same ones. `PublicShareSummary.person?: (LifeFields-shaped fields, name, titles) | null`.
3. `route.tsx`:

   ```tsx
   import { familyTitle } from "@/lib/family-title";
   import { lifespan } from "@/lib/format";
   import { ogCard } from "@/lib/og-image";
   import { fullName } from "@/lib/people";
   import { getShareSummary } from "@/lib/share-server";

   /** The preview card of one person who has died. File-convention images cannot read ?p=, hence a route. */
   export async function GET(_req: Request, { params }: { params: Promise<{ token: string; personId: string }> }) {
     const { token, personId } = await params;
     const id = /^\d{1,9}$/.test(personId) ? Number(personId) : undefined;
     const s = id ? await getShareSummary(token, id) : null;
     if (!s?.person) return new Response(null, { status: 404 });
     const years = lifespan({ ...s.person, is_living: false });
     return ogCard({ label: "Mengenang", title: fullName(s.person), stats: /\d/.test(years) ? years : undefined, foot: `dari ${familyTitle(s.tree_name, "id")}` });
   }
   ```

   Without any known year there is no years line (never "wafat, tahun belum diisi" on a preview). No "Alm." (§11.18).
4. `generateMetadata`: when `?p=` gives a `person`: title `Mengenang {name} · {familyTitle}` (cut to 60 as 05 does), the same
   description, and `openGraph.images` and `twitter.images` = `[{ url: "/share/{token}/og/{id}", width: 1200, height: 630,
   alt: "Mengenang {name}" }]`. Otherwise nothing changes. The page stays noindex; `/share/:path*` already covers the route.
5. `routes.mjs`: the row `share-mengenang`, `/share/{share}?p={person:H. Bapak Rahman}`, no account, L, `from: 9`. The `og`
   check must fetch the page's own `og:image`; if it only knows the file-convention address, add this one to its list of cards
   (a list, not a rule).

### 18.4 Acceptance
- `curl -s "http://127.0.0.1:3200/share/contoh-rahman?p={id of H. Bapak Rahman}" | grep -o 'og:image" content="[^"]*"'` ends in
  `/og/{id}`; the PNG shows "Mengenang", "H. Bapak Rahman", "1940–2015" in Literata digits, "dari Pohon Keluarga Besar
  Rahman", at most 150 KB. Compare with `docs/redesign/reference/boards/OG.jpg` card 6.
- With Ahmad's id the `og:image` is the tree's card, and `/share/contoh-rahman/og/{Ahmad's id}` is 404.

### 18.5 Verify
```sh
cd backend && .venv/bin/python manage.py test people
cd ../frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only share-cover,share-person,share-mengenang
```

## Task 19: Actions in the search (commit 2)

### 19.1 What
Under the people it finds, the workspace search offers the matching actions.

### 19.2 Where
New `frontend/lib/palette-actions.ts`, `frontend/lib/palette-actions.test.mjs`. Changed
`frontend/components/tree-view/CommandPalette.tsx`, `frontend/components/workspace/{Workspace.tsx, workspace.css}`,
`frontend/lib/i18n-workspace.ts`.

### 19.3 How
1. `paletteActions(ctx: PaletteContext): PaletteAction[]`, pure. `PaletteAction { id: string; group: "person" | "tree" |
   "view"; key: string; vars?: Record<string, string>; words: string; shortcut?: string }` (`key` = i18n key, `words` = extra
   words that match). `PaletteContext { person: { name: string; isLiving: boolean; isPlaceholder: boolean } | null; canEdit:
   boolean; isOwner: boolean; view: TreeViewMode; people: number; archived: number }`.

   | Group | Actions: label (id, shortcut) | Shown when |
   |---|---|---|
   | person, heading "Tindakan untuk {name}" | Tambah orang tua untuk {name} (`add-parent`, O) · Tambah pasangan untuk {name} (`add-spouse`, P) · Tambah anak untuk {name} (`add-child`, A) · Tambah saudara untuk {name} (`add-sibling`, S) · Ubah {name} (`edit`, U) · Tandai {name} telah wafat (`deceased`, W) · Urutan lahir anak {name} (`birth-order`) · Gabungkan {name} dengan… (`merge`) · Arsipkan {name} (`archive`) | `canEdit` and a person; `deceased` only for a living one |
   | person | Sarankan koreksi untuk {name} (`suggest`) | a person and not `canEdit` |
   | person | Pusatkan pada {name} (`center`, C) · Buka profil {name} (`profile`, Shift Enter) | a person |
   | tree, heading "Pohon" | Tambah orang tanpa hubungan (`add-loose`) · Hubungkan dua orang (`connect`, from 2 people) · Impor & ekspor (`data`) · Orang yang diarsipkan (`archived`, when there are any) | `canEdit` |
   | tree | Usulan (`proposals`) · Tempat & asal (`places`) · Cetak (`print`) · Reuni (`reunions`) · Paket & pembayaran (`billing`) · Anggota (`members`) · Bagikan (`share`) | always |
   | tree | Ganti nama pohon (`rename`) | `isOwner` |
   | view, heading "Tampilan" | Tampilan: Garis keturunan / Semua / Leluhur / Keturunan (`view-…`, 1 to 4) | always, without the current one |
   | view | Lihat semua (`fit`, 0) · Ke Anda (`me`, Home) · Pintasan keyboard (`keys`, ?) | `me` with a claimed person |

   `{name}` is `fullName(p)`. Keys `palette.<id>` in both dictionaries (EN literal); where a menu already has the word, the
   same key. No delete, no theme, no language here: they are destructive or settings.
2. `Workspace` maps each `id` to the handler the `⋯` menu, the context bar, the panel and the keys already call, in one
   `Record<string, { run: () => void; icon: LucideIcon }>` with the icons those places use. Never a second implementation: a
   plan limit, approval mode and unsaved forms behave as from the menu. An action whose entry the menu disables is left out.
3. `CommandPalette` gains `actions?: { id; group; heading; label; words; shortcut?; icon; run }[]`. Pick mode and the share page
   pass none and stay as they are. Empty query: "Anda", "Terakhir dibuka", then "Tindakan untuk {name}" (at most 6 rows) when
   someone is selected. With a query: people first (at most 8), then at most 6 actions whose label or `words` contain every
   typed word (folded as `lib/person-search.ts` folds). Only `search.none` when both are empty.
   Rows: `.find-row` 48, `role="option"`, icon 20 `--ink-soft`, label 16/24 on one line, the key in `<kbd>` with a fine
   pointer. Group headings 14/600 `--muted`. Enter or a tap closes the dialog first, then runs on the next frame, so a dialog
   the action opens is not closed with it.
4. The placeholder stays "Cari nama…" (§9 row 27).
5. Tests: a viewer gets no structural action and no "Ubah"; a deceased person has no `deceased`; the current view is missing;
   one person in the tree hides `connect`; every `key` exists in both dictionaries; ids are unique.

### 19.4 Acceptance
- As `demo` with Ahmad selected: "tambah anak" + Enter opens the composer for Ahmad's child. As `citra`: "tambah" finds no
  action. "cit" still lists Citra first.
- Escape closes only the search; `npm run qa` rows `workspace*` still pass.
- `grep -rn "window.confirm" frontend/components/workspace frontend/lib/palette-actions.ts` prints nothing.

### 19.5 Verify
```sh
cd frontend && npm test && npm run typecheck && npm run build && QA_PHASE=09 npm run qa -- --only workspace,workspace-ahmad,workspace-citra,share-tree
```

## Task 20: Part D screenshots and the docs line (commit 3)

### 20.1 What
The last gate run, the JPEG of the new row, and the standard told about the two additions.

### 20.2 Where
`docs/redesign/shots/09/`, `DESIGN.md`, `docs/redesign/DESIGN.md`, `CLAUDE.md`.

### 20.3 How
1. `DESIGN.md`, two additions, the same in `docs/redesign/DESIGN.md`:
   - §9, at the end of the `SearchField` row's last cell: "; finds people first, then matching actions, which are the menu's own
     handlers (`lib/palette-actions.ts`)";
   - §11.8, at the end of the "OG images" bullet: ` The "Mengenang" card exists only for people who have died.`
2. `CLAUDE.md`, "API shape", the summary line: `GET /api/share/{token}/summary/` gains `?p={id}` (only a deceased person inside
   the link).
3. `QA_PHASE=09 npm run qa`, then `-- --copy-shots --only share-mengenang`.

### 20.4 Acceptance
- `Gate passed.`; `cmp DESIGN.md docs/redesign/DESIGN.md` prints nothing.

### 20.5 Verify
```sh
cd frontend && QA_PHASE=09 npm run qa
```

---

## Compare with the canvas

| Result | Board render (`docs/redesign/reference/boards/`) | Frame | Size |
|---|---|---|---|
| `blog` | `Blog.jpg` | "Pembaca blog · desktop · indeks · seluruh halaman"; "Pembaca blog · HP · indeks" | 1440, 390 |
| `blog-article` | `Blog.jpg` | "Pembaca blog · desktop · artikel · seluruh halaman"; "Pembaca blog · HP · artikel" | 1440, 390 |
| blog preview cards | `OG.jpg` | 5 "Artikel blog · kartu pratinjau" | 1200 x 630 |
| `staf` | `Staf.jpg` | "Staf · desktop · Ringkasan" | 1440 |
| the support dialog | `Staf.jpg` | "Staf · desktop · alasan bantuan" | 440 |
| `staf-bantuan` | `Staf.jpg` | "Staf · desktop · sesi bantuan, Keluarga Besar Rahman" | 1440 |
| "Mengenang" (Part D) | `OG.jpg` | 6 "Mengenang · kartu pratinjau (P2)" | 1200 x 630 |

Differences that are right: real numbers where the board writes "[n]"; the article's tree figure is not in the seed (the
Markdown subset has no trees); "Pohon terbaru" is followed by the charts, which the board leaves out; "Paket berakhir dalam 7
hari"; the staff foot also names the account. Reuni, the other staff pages and every staff page on a phone have no board.

## Done when

- [ ] `/blog` and its articles match the board at 390 and 1440, work without JavaScript, and have an `og:image`.
- [ ] `grep -rnE "linear-gradient|radial-gradient|uppercase|font-style: italic" frontend/components/{blog,staff} "frontend/app/(id)/blog" "frontend/app/(app)/staf"` prints nothing.
- [ ] On a phone, `/staf` has "Menu" and "Ke aplikasi" is two taps away; no table scrolls sideways.
- [ ] Every support session shows its reason and its remaining time and can be ended; the log has the start and the end.
- [ ] No `window.confirm`, `window.prompt`, `Intl.` or `toLocale` in the files of this phase.
- [ ] Five taps on "Tambah tamu" send one request; a reunion can be edited, shared and added to a calendar.
- [ ] `TopBar.tsx` is gone, with every legacy file that lost its last importer.
- [ ] `DESIGN.md` is at the repo root; `CLAUDE.md` has "UI, design and motion (every agent)".
- [ ] `QA_PHASE=09 npm run qa` prints `Gate passed.`; the PRs carry `qa/out/report.md` and the screenshots.
- [ ] Part D is built, or its PR does not exist because OWNER-INPUTS S6 has no "yes".

## Commits

Run the part's gate line before each commit; end each message with the attribution lines your session requires.

| Part | Subject | Tasks |
|---|---|---|
| A | `feat(qa): demo articles and reunions, phase 09 rows and before-shots` | 1 |
| A | `feat(blog): dates, counts and share links as tested functions; author Tim Jejak Silsilah` | 2 |
| A | `feat(blog): the index in the new look` | 3 |
| A | `feat(blog): the article, one share menu and worded share buttons` | 4 |
| A | `feat(blog): flat preview cards for the blog and its articles` | 5 |
| A | `docs(redesign): phase 09 screenshots (Part A)` | 6 |
| B | `feat(staf): a support session shows its reason and can be ended` | 7 |
| B | `feat(staf): light sidebar, phone menu and shared parts` | 8 |
| B | `feat(staf): Ringkasan, Pengguna and Pohon in the new look` | 9 |
| B | `feat(staf): details, payments, print orders, plans and system in the new look` | 10 |
| B | `feat(staf): the blog desk without browser prompts` | 11 |
| B | `feat(staf): the support view inside the backoffice` | 12 |
| B | `docs(redesign): phase 09 screenshots (Part B)` | 13 |
| C | `feat(reunions): calendar file, links and display names` | 14 |
| C | `feat(reunions): the page in the new look, editing, one request per answer` | 15 |
| C | `docs: DESIGN.md and the UI, design and motion rules in CLAUDE.md` | 16 |
| C | `docs(redesign): phase 09 screenshots (Part C)` | 17 |
| D | `feat(share): a preview card for people who have died` | 18 |
| D | `feat(workspace): the search also finds actions` | 19 |
| D | `docs(redesign): phase 09 screenshots (Part D) and the search rule` | 20 |

## Hand-off notes

- **10** may rely on: no importer of `TopBar`; `blog.css` and `staff.css` free of legacy tokens; no `font` helper exported by
  `lib/og-image.tsx`; every staff and reunion rule gone from `globals.css`; the rows of Task 1 (and `share-mengenang` after
  Part D). It still deletes `tokens-legacy.css`, what is left of `globals.css`, the wrappers of `lib/people.ts` and the
  legacy props of `BottomSheet`.
- `lib/staff-format.ts` (WIB dates, `ago`, `trend`) and `lib/reunion.ts` (`icsFile`, `googleCalendarUrl`) are pure and tested.
- From Part C on, `DESIGN.md` is the binding standard; `docs/redesign/DECISIONS.md` is the record of why.

## Values this phase chose

| Value | Choice | Why |
|---|---|---|
| Parts and their branches | A to D | four sessions |
| Part D conditional | built only if the owner's answer to OWNER-INPUTS S6 is yes | DECISIONS §11.31 says P2; the default is not to build it |
| Staff page titles | 32/38, phone 28/34 | the board and §4.5; spec-pages' 28/36 is older |
| No theme control in the backoffice | none | §11.16 keeps "Tema" in the account menu; the board shows none |
| Staff lists on a phone | each row a card | only the blog's chips may scroll sideways |
| Staff chart labels | HTML beside the SVG | SVG text shrinks under 14 px on a phone |
| "Pohon terbaru" | the 5 newest trees | the API's `sort=new` |
| "Paket berakhir dalam 7 hari" | not the board's 30 | it is what the API counts |
| Ending a session | `POST …/support/end/`, logged | the board's "Akhiri sesi" had no endpoint |
| Superadmin's notice | info tone, "Pohon lengkap · … · tercatat di log" | not a timed session; the board draws only staff |
| Editor tools with words | yes | §6.4 allows icons alone only for close, zoom, search, menu |
| `<em>` in articles | weight 600, upright | no italic anywhere (CONTRACTS §2.6) |
| "Daftar isi" from 2 sections | was 3 | the board's article has 2 |
| Kinship block on "Adat & kekerabatan" | the landing's static table | `KinDemo` was deleted in 06 |
| Blog reads, client side | `localStorage` with the WIB day as value | the contract's key, and the daily count stays true |
| Who may edit a reunion | the owner and every Kontributor | the API's rule today; spec-pages says creator and owner |
| Calendar length | 3 hours | spec-pages §1.9 |
| Demo reunions | in Bani Darmo, dated from today | Keluarga Besar Rahman is not on Paguyuban |

## Names this phase adds (for CONTRACTS.md)

- §1, part branches: 09 A `redesign/09-p2-and-docs` · B `redesign/09-staff` · C `redesign/09-reunions` · D `redesign/09-extras`.
- §4.2 modules: `lib/blog-share.ts`, `lib/staff-format.ts`, `lib/reunion.ts`; Part D `lib/palette-actions.ts`. `lib/api.ts`:
  `staff.endSupport`, `updateReunion`. `SupportBar` in `components/staff/`, rendered by 05's `SupportView`.
- §6.3: `POST /api/staff/trees/{id}/support/end/` → 204; `reason` and `counts` on `…/support/view/`; Part D `?p=` and `person`
  on the share summary. §6.5: `blog/0003_author_name`.
- §8.3: Part D `/share/[token]/og/[personId]`. `/staf/bantuan/[id]` moves into `(shell)`.
- §9.4: 7 demo articles, 2 reunions in Bani Darmo. §9.5: rows `blog-kategori`, `blog-article`, `staf-cetak`, `staf-blog`,
  `reunions-bani`; Part D `share-mengenang`; `staf-bantuan` opens a session first.
- §11.2 and §5.1 row 27: the two P2 items are 09 Part D's, only if OWNER-INPUTS S6 says yes.
