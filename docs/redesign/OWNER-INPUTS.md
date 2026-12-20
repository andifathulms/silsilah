# What the redesign needs from you

For the owner of Jejak Silsilah. Tick a box when it is done, and write answers straight into the tables.

| Part | What it is | State |
|---|---|---|
| A · Decisions | the 24 decisions of the design | **Accepted with the canvas on 20 Dec 2026.** Nothing to answer; change one whenever you like |
| B · Values | legal, contact and payment facts only you know | **Open.** Needed before the last pull request of phase 06 |
| C · Reviews | three checks by a person | Open; only C2 has a date |
| D · Per phase | what you do for each pull request | Starts when the plan is committed |

**The one deadline: from phase 06 the production image build fails while any `{{OWNER_…}}` value is missing. Supply the
legal and payment values (B1-B15 and B23) before you merge the last pull request of phase 06 (Part D,
`redesign/06-legal-seo`), or production deploys stop until they are in.** The live site keeps running its last version,
but nothing new can go out, urgent fixes included.

---

## Part A: Decisions

`A{n}` is decision n of `DECISIONS.md` §10. Anything you leave alone goes ahead with the default in the table, and it can
still change later. To change one, write your choice in the last column and say so in the first message to the session that
runs the phase in "Affects". If that phase is already merged, ask for a small separate pull request.

| # | Decision | Default the plan uses | Alternatives | Affects | Your answer |
|---|---|---|---|---|---|
| A1 | Product name in the app | "Jejak Silsilah" everywhere; "Silsilah" only as the short name under the phone icon | "Silsilah" in the app, "Jejak Silsilah" only on the landing | 00, then every page | [x] accepted with the canvas, 20 Dec 2026 |
| A2 | Dark mode | Kept for the signed-in app: account menu, "Tema": "Ikuti perangkat · Terang · Gelap", following the device at first. The share tree follows the device. Landing, login and the other public pages are always light | Light only everywhere (half the checking) | 00, 03, 05 | [x] accepted with the canvas, 20 Dec 2026 |
| A3 | What Pembaca and public links see of marriages and adoptions | An ended marriage between two living people is left out; their children hang from both parents. Other ended marriages show as a plain "=", with no reason; "hingga {tahun}" only from a death. A living child shows one set of parents, with no adoption mark. The order of wives and children stays right | (a) every marriage as a plain "=", divorce and adoption marks hidden (a remarried living person then looks polygamous); (b) show divorce and adoption to everyone; (c) a setting per tree | 01, 02, 05 | [x] accepted with the canvas, 20 Dec 2026 |
| A4 | Photos on tree cards | No: cards show the gender shape; photos are in the panel, the sheet and the profile | A 32 px photo in place of the shape (slower on trees of 500 or more) | 02 | [x] accepted with the canvas, 20 Dec 2026 |
| A5 | Marks for "asuh" (foster) and "kembar" (twins) | Shown once the data exists, in phase 08 | Leave both out of this version | 08 | [x] accepted with the canvas, 20 Dec 2026 |
| A6 | Gold and brass | Gone everywhere: owner badges, plan chips, couple lines, cover | One thin brass line on the share cover only | 00 (05 for the cover line) | [x] accepted with the canvas, 20 Dec 2026 |
| A7 | Landing headline | "Buku silsilah keluarga Anda, kini bisa dibuka dari WhatsApp." | "Silsilah keluarga besar, jelas dibaca dari kakek-nenek sampai cucu." | 06 | [x] accepted with the canvas, 20 Dec 2026 |
| A8 | Icons | The current set (lucide), one line weight and three sizes | Draw our own set of about 60 icons (a project of its own) | 00 | [x] accepted with the canvas, 20 Dec 2026 |
| A9 | Taller tree cards (64 to 76 px) | Accepted: deep trees become about 10 % taller; wide trees fold at the same point as today | Keep 64 px and shrink the years line (the design rejects this: the text gets too small) | 02 | [x] accepted with the canvas, 20 Dec 2026 |
| A10 | Family words on the share page ("Kakek Anda") | Blood and spouse words from phase 05; in-law, step and foster words say "Belum terhubung" until phase 08 teaches them | Build the in-law words already in phase 05 | 05, 08 | [x] accepted with the canvas, 20 Dec 2026 |
| A11 | Do "Belum diketahui" people count toward the 50 of Gratis? | Yes, each is a person | Do not count them | 08 | [x] accepted with the canvas, 20 Dec 2026 |
| A12 | Role names in Indonesian | "Pemilik", "Kontributor", "Pembaca" everywhere | "Pemilik", "Editor", "Penonton" (today's words) | 00, then every page | [x] accepted with the canvas, 20 Dec 2026 |
| A13 | Mouse wheel on the tree | The wheel moves the tree; Ctrl or ⌘ with the wheel zooms | The wheel zooms | 02 | [x] accepted with the canvas, 20 Dec 2026 |
| A14 | Dates with a month but no day | Not in this version: a full date or "Hanya tahun" | Add "month and year" | 04 | [x] accepted with the canvas, 20 Dec 2026 |
| A15 | Rujuk (a divorced couple marries again) | One marriage, its dates edited | Two separate marriages | 04 | [x] accepted with the canvas, 20 Dec 2026 |
| A16 | Asking to join from a share link | On for every link; you can switch it off per link, and the admin approves each request | Off at first | 05 | [x] accepted with the canvas, 20 Dec 2026 |
| A17 | Regional call terms ("Biasa dipanggil") | Only the general Indonesian words; regional ones wait for review C1 | Show the regional words now | 05, 06, 07 | [x] accepted with the canvas, 20 Dec 2026 |
| A18 | Landing link to a real example tree | Used once you give one (B21); until then the link reads "Lihat cara kerjanya" | Never show an example tree | 06 | [x] accepted with the canvas, 20 Dec 2026 |
| A19 | Legal and payment values | You supply them (Part B). Local and test builds show the gaps; **the production build fails while one remains** | none | 06, 07 | [x] accepted with the canvas, 20 Dec 2026 |
| A20 | "Pilihan kami" on the Keluarga price card | Kept, as a neutral tag | Drop it | 06 | [x] accepted with the canvas, 20 Dec 2026 |
| A21 | "Natal" in the print offer | No: "Untuk hari raya dan setiap reuni" | Name the holidays | 06, 07 | [x] accepted with the canvas, 20 Dec 2026 |
| A22 | Buying Paguyuban | Both ways: pay directly, or ask first | Ask first only | 06, 07 | [x] accepted with the canvas, 20 Dec 2026 |
| A23 | May Pembaca of a Gratis tree propose new people? | No; they suggest corrections to details only | Yes, as a later change with its own rules | none now; the landing's "Siapa bisa apa" table (06) if it changes | [x] accepted with the canvas, 20 Dec 2026 |
| A24 | Names of the example family's founders | "H. Bapak Rahman" and "Hj. Ibu Siti" | The same names without titles | 00, 06 | [x] accepted with the canvas, 20 Dec 2026 |

### Smaller points the plan settled for you

The specs also asked these. They are not among the 24, so check them once. No answer means the default stays.

| # | Question | Default the plan uses | Alternative | Affects | Your answer |
|---|---|---|---|---|---|
| S1 | How the product speaks to people | "Anda" everywhere | "kamu" on the landing, as today | 00, 06 | [ ] |
| S2 | The landing promises "Tanpa iklan, selamanya." and "Kami tidak menjual data keluarga atau memakainya untuk iklan." Is that a lasting promise? | Kept; today's landing already says it | Softer words, or no promise | 06 | [ ] |
| S3 | May the landing say "Dicadangkan setiap hari."? | Not said. Backups run every night, but the server guide says they are kept on the same server only | Say it, best after a copy is also kept somewhere else | 06 | [ ] |
| S4 | "Alm." or "Almh." added to names automatically | Never; a name shows exactly as the family wrote it | A setting per tree, as later work | 02 | [ ] |
| S5 | "Untuk 1.000 keluarga pertama" on the Warisan card | Kept, with no counter; it matches the real limit | Drop the line | 06 | [ ] |
| S6 | Two extras: a "Mengenang" preview card per person, and commands inside the tree's search box | Not built. They are phase 09 Part D; skip that part | Write "yes" here, then run phase 09 Part D | 09 | [ ] |

---

## Part B: Values only you can supply

Nobody will invent these. Write each answer in the last column, in Indonesian and English where the table says "ID + EN".
The session that runs phase 06 Part D copies B1-B15 and B23 into the app.

- Legal text needs your or your adviser's approval (C2). The app's own sentences around it are already written.
- **Never write passwords or server keys in this file.** B16-B20 go straight into the server's settings, not here.

### B.1 Legal, contact and policy values (the production build waits for these)

All of them go into the `OWNER` object in `frontend/lib/legal-copy.ts`; phase 07 Part A moves B13-B15 and B23 to
`frontend/lib/owner-values.ts`. **Until all are filled, no production image is built once phase 06 Part D is merged.** In
local and test builds the page shows the placeholder text, and the legal pages carry the banner "Draf: wajib ditinjau
pemilik dan penasihat hukum sebelum terbit."; the footer hides the link to any page that still has a gap.

| # | Value | What to write | Where people see it | Your answer |
|---|---|---|---|---|
| B1 | `{{OWNER_LEGAL_NAME}}` | The person or company that runs Jejak Silsilah | Kebijakan privasi, "Siapa kami" | [ ] |
| B2 | `{{OWNER_ADDRESS}}` | A postal address you are willing to publish | Kebijakan privasi, Hubungi kami | [ ] |
| B3 | `{{OWNER_EMAIL}}` | A public contact address | Kebijakan privasi, Syarat dan ketentuan, Hubungi kami | [ ] |
| B4 | `{{OWNER_WA}}` | The WhatsApp number, digits only with country code (62812…) | Hubungi kami, "Chat lewat WhatsApp" | [ ] |
| B5 | `{{OWNER_HOURS}}` | When you answer, ID + EN. It completes "Kami membalas pada …" | Hubungi kami | [ ] |
| B6 | `{{OWNER_EFFECTIVE_DATE}}` | The date the policies start, ID + EN. It completes "Berlaku sejak …" | The legal pages | [ ] |
| B7 | `{{OWNER_PROCESSORS}}` | Who else handles the data, ID + EN: payment provider, server, email, photo storage | Kebijakan privasi, "Pihak lain yang memproses data" | [ ] |
| B8 | `{{OWNER_PDP_STATEMENT}}` | How someone uses their rights under UU No. 27 Tahun 2022, and how fast you answer, ID + EN | Kebijakan privasi, "Hak Anda" | [ ] |
| B9 | `{{OWNER_RETENTION_POLICY}}` | How long data and backups stay after a tree or account is deleted, ID + EN | Kebijakan privasi, "Penyimpanan dan penghapusan" | [ ] |
| B10 | `{{OWNER_CHANGE_NOTICE}}` | How you tell people the policy changed, ID + EN | Kebijakan privasi, "Perubahan kebijakan" | [ ] |
| B11 | `{{OWNER_LIABILITY}}` | The limit of your responsibility, ID + EN | Syarat dan ketentuan, "Batas tanggung jawab" | [ ] |
| B12 | `{{OWNER_GOVERNING_LAW}}` | Which law and court apply, ID + EN | Syarat dan ketentuan, "Hukum yang berlaku" | [ ] |
| B13 | `{{OWNER_REFUND_POLICY}}` | Refunds for plans, a cancelled patungan and prints, ID + EN | Kebijakan pengembalian dana, Syarat dan ketentuan, cancelling a patungan (07) | [ ] |
| B14 | `{{OWNER_SHIPPING_RULE}}` | Is shipping a print included or extra, ID + EN. It follows "Ongkos kirim:" | Syarat dan ketentuan, the print order form (07) | [ ] |
| B15 | `{{OWNER_DELIVERY_ESTIMATE}}` | How long a print takes to arrive, ID + EN. It follows "Perkiraan tiba:" | Syarat dan ketentuan, the print order form (07) | [ ] |
| B23 | `{{OWNER_PAYMENT_METHODS}}` | How people really pay in production, ID + EN: Midtrans (QRIS, transfer, card) or manual transfer. It follows "Cara bayar:" | Landing price section, the print order form (07). It also decides the landing's eighth question, "Bagaimana cara membayar?", which stays out until you answer | [ ] |

### B.2 Payment settings (on the server)

These go into `/srv/familylineage/.env` on the server once phase 07 Part A is deployed, followed by a new deploy. B16-B19
matter only for manual transfer, the fallback while `MIDTRANS_SERVER_KEY` is empty. Nothing here blocks a build. Tick when
set; do not write the values here.

| # | Setting | What to put | While it is missing | Done |
|---|---|---|---|---|
| B16 | `BANK_NAME` | The bank's name | The checkout leaves the row out. Without bank details and QRIS it says "Rincian transfer belum tersedia. Hubungi kami untuk menyelesaikan pembayaran." | [ ] |
| B17 | `BANK_ACCOUNT_NUMBER` | The account number | The same | [ ] |
| B18 | `BANK_ACCOUNT_HOLDER` | The name on the account | The same | [ ] |
| B19 | `QRIS_IMAGE_URL` | A public address of your QRIS picture | No QRIS picture on the checkout | [ ] |
| B20 | `PAYMENT_WHATSAPP` | The number for payment questions, digits only (62…); it may equal B4 | No "Kabari kami lewat WhatsApp" on the checkout and no "Tanya dulu lewat WhatsApp" for Paguyuban | [ ] |

### B.3 An example tree in production

Make one **fictional** tree in production and create a share link for the whole tree. The example family of the canvas is
ready to copy: 12 people, in `reference/canvas/BOARDS.md` §1.2 and §1.3. Enter them by hand, because the command that fills
the test data refuses to run in production. Never use a real family. One tree can serve both rows.

| # | Value | What to give | Where it goes | While it is missing | Your answer |
|---|---|---|---|---|---|
| B21 | `NEXT_PUBLIC_SHOWCASE_SHARE_PATH` | The path of the share link: `/share/…` | A GitHub repository variable, `SHOWCASE_SHARE_PATH`, that CI passes to the web image (06) | The landing's second link reads "Lihat cara kerjanya" and scrolls down | [ ] |
| B22 | `NEXT_PUBLIC_DEMO_SHARE_URL` | The full address: `https://jejaksilsilah.id/share/…` | The same way: repository variable `DEMO_SHARE_URL` (the line shows from phase 06 Part D on) | The login page leaves out "Lihat pohon keluarga contoh" | [ ] |

Both are fixed when the web image is built, so a change shows after the next build and deploy.

---

## Part C: Reviews

| # | Review | Who | Needed by | Until then | Done |
|---|---|---|---|---|---|
| C1 | Regional call terms: Jawa, Sunda, Batak, Minang, Bugis (tables in `specs/spec-landing.md` §3.7 and `specs/spec-structures.md` §4.3), including older and younger, father's and mother's side | One native speaker per region | No date | Only "Umum (Indonesia)" is offered; a region can be added later on its own | [ ] |
| C2 | The four legal pages in both languages, with your Part B text filled in | You and a legal adviser | **Before you merge phase 06 Part D** | The build check sees only missing values, not whether the text is right. Do not merge Part D before this review | [ ] |
| C3 | Real quotes from families who agreed to be quoted: the words, the name to show, and one line about them | You | No date | The landing has no testimonial section. It never shows invented ones | [ ] |

---

## Part D: What you do in each phase

### Once, before phase 00

- [ ] Commit `docs/redesign/` and `frontend/AGENTS.md` to `main`. They are not in git yet, and every session starts from
  an up-to-date `main`.
- [ ] Check that `CLAUDE-SECTION.md`, `README.md` and the phase files `00` to `10` are all in `docs/redesign/`.

### For every pull request

1. [ ] Open a fresh session in the repo and paste the README's prompt for the next part. One part, one session, one pull
   request, strictly in order.
2. [ ] Read the pull request description. It must show `Gate passed.` (phase 00 Part A shows passing tests and a build
   instead, because the gate does not exist yet). Answer any question it asks.
3. [ ] Compare its screenshots (`docs/redesign/shots/NN/`) with the boards below, on the
   [canvas](https://claude.ai/artifact/B8ieReWu8CUg6RBEjcVbUi) or in `docs/redesign/reference/boards/`. The example family
   is the same, so they should match closely.
4. [ ] Try it yourself at phone width.
5. [ ] Merge it, and only then start the next part.

Merging does not change the live site: you deploy with `sh scripts/deploy.sh` on the server. Between phases the app is a
mix of old and new looks. You may hold deploys and release several phases together.

### Per phase

| Phase | Pull requests | Compare with these boards | What else to do or expect |
|---|---|---|---|
| 00 Foundations | 2 | Fondasi, Merek | Old pages in new colours and fonts are expected |
| 01 Backend data | 3 | none | Almost nothing looks different. Pembaca and share links stop seeing some ended marriages (A3), and from the deploy of 01 B until phase 02 Part A is live one parent can be missing there. **Between 01 B and 01 C:** deploy 01 B, run the audit command from its pull request on the server, and give the "Totals" lines to the 01 C session (README §4) |
| 02 Tree | 6 | Struktur, Zoom, Keterangan, Gerak | Drag and zoom a large tree on your own phone |
| 03 Workspace | 2 | Workspace, Workspace-phone | Forms still open in their old windows |
| 04 Editor | 6 | Composer, Ubah, Mulai | Add, edit and archive someone yourself. Use a test tree |
| 05 Share, join, login | 5 | Share-phone, Share-desktop, Kekerabatan, Gabung, Masuk, OG | Send a share link to yourself on WhatsApp after deploying. B22 can be set from here |
| 06 Landing and legal | 4 | Landing, Landing-akhir, Landing-phone, OG | **Finish B1-B15, B23 and review C2 before merging Part D, or production deploys stop.** B21 can be set from here |
| 07 App pages | 6 | Pohon-saya, Anggota, Usulan, Paket, Profil, Kesalahan | After Part A is deployed, set B16-B20 on the server. Make one test payment before telling families |
| 08 Family cues | 4 | Kekerabatan, Struktur, Keterangan, Profil | In-law and step words now appear on the share page |
| 09 Blog, staff, Reuni | 3 | Blog, Staf, OG | Reuni has no board; judge it by its screenshots. Part D is skipped unless you chose it (S6) |
| 10 Final check | 2 | every board | Part A should change nothing you can see. Part B is the last look at the whole product, on phone and desktop, light and dark |
