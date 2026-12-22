// qa/routes.mjs: the rows under the gate (CONTRACTS §9.5). A phase appends the rows it brings under the gate and never
// renames or removes one.
//
// id       name of the screenshots and of `--only`
// path     may hold {tree}, {tree:<name>}, {share}, {person:<display name>} (qa/fixture.mjs)
// as       seed account, or null for a visitor
// themes   "L" light, "D" dark
// from     first phase (0-10) that runs the row
// skip     checks that do not apply
// status   expected HTTP status (default 200)
// before   async ({ context, call }) => {}: before the page opens (cookies, data)
// steps    async (page, { viewport }) => {}: after it has loaded; ends in the state to check
import { createHash } from "node:crypto";
import { SHARE, openSupport } from "./fixture.mjs";
import { WEB } from "./stack.mjs";

export const ROUTES = [
  { id: "qa-gallery", path: "/qa", as: null, themes: ["L", "D"], from: 0, skip: ["one-filled", "one-h1"] },
  { id: "qa-tree-full", path: "/qa/tree?tree=rahman&audience=member&preset=full", as: "demo", themes: ["L", "D"], from: 2 },
  { id: "qa-tree-compact", path: "/qa/tree?tree=rahman&audience=member&preset=compact", as: "demo", themes: ["L"], from: 2 },
  { id: "qa-tree-public", path: "/qa/tree?tree=rahman&audience=public&preset=auto", as: null, themes: ["L", "D"], from: 2 },
  { id: "qa-tree-leluhur", path: "/qa/tree?tree=rahman&audience=member&view=ancestors&start=Hana", as: "demo", themes: ["L"], from: 2 },
  { id: "qa-tree-ikhtisar", path: "/qa/tree?tree=rahman&audience=member&view=all&k=0.5", as: "demo", themes: ["L"], from: 2 },
  { id: "qa-tree-600", path: "/qa/tree?tree=uji9&audience=member&view=all&folds=none", as: "demo", themes: ["L"], from: 2 },
  { id: "workspace", path: "/trees/{tree}", as: "demo", themes: ["L", "D"], from: 3 },
  { id: "workspace-ahmad", path: "/trees/{tree}?p={person:Ahmad Rahman}", as: "demo", themes: ["L", "D"], from: 3 },
  { id: "workspace-budi", path: "/trees/{tree}?p={person:Ahmad Rahman}", as: "budi", themes: ["L"], from: 3 },
  { id: "workspace-citra", path: "/trees/{tree}?p={person:Dewi Rahman, S.Pd.}", as: "citra", themes: ["L"], from: 3 },
  {
    id: "workspace-inbox",
    path: "/trees/{tree}",
    as: "demo",
    themes: ["L"],
    from: 3,
    // Desktop: "Usulan" in the top bar. Phone: "Usulan (2)" is a row of the ⋯ sheet (BOARDS §12 G6).
    steps: async (page, { viewport }) => {
      if (viewport === "phone") await page.locator('[data-testid="more-button"]').first().click();
      await page.locator('[data-testid="inbox-button"]').first().click();
      await page.locator('[data-testid="inbox"]').waitFor();
    },
  },
  {
    id: "composer-child",
    path: "/trees/{tree}?p={person:Ahmad Rahman}",
    as: "demo",
    themes: ["L"],
    from: 4,
    // Desktop: the context bar's "Anak". Phone: the sheet to half (its handle), then "Anak" in the add footer.
    steps: async (page, { viewport }) => {
      if (viewport === "phone") {
        await page.locator('[data-testid="person-sheet"] .detent-handle').click();
        await page.locator('[data-testid="sheet-add-footer"]').getByRole("button", { name: "Anak", exact: true }).click();
      } else {
        await page.locator('[data-testid="context-bar"]').getByRole("button", { name: "Anak", exact: true }).click();
      }
      const composer = page.locator('[data-testid="composer"]');
      await composer.waitFor();
      await composer.locator("textarea").first().fill("Gilang");
    },
  },
  {
    id: "edit-person",
    path: "/trees/{tree}?p={person:Ahmad Rahman}",
    as: "demo",
    themes: ["L"],
    from: 4,
    // "Ubah" in the panel (phone: in the person sheet), then the edit view's "Nama".
    steps: async (page, { viewport }) => {
      const where = viewport === "phone" ? '[data-testid="person-sheet"]' : '[data-testid="person-panel"]';
      await page.locator(where).getByRole("button", { name: "Ubah", exact: true }).click();
      await page.getByLabel("Nama", { exact: true }).waitFor();
    },
  },
  {
    id: "onboarding",
    // The kit creates the empty tree as demo, once per run (qa/fixture.mjs); the guided start asks for the first name.
    path: "/trees/{tree:Pohon QA kosong}?mulai=saya",
    as: "demo",
    themes: ["L"],
    from: 4,
    steps: async (page) => {
      await page.getByLabel("Nama", { exact: true }).waitFor();
    },
  },
  { id: "login", path: "/login", as: null, themes: ["L"], from: 5 },
  { id: "login-register", path: "/login?mode=register", as: null, themes: ["L"], from: 5 },
  { id: "login-forgot", path: "/login/lupa", as: null, themes: ["L"], from: 5 },
  { id: "share-cover", path: "/share/{share}", as: null, themes: ["L"], from: 5 },
  {
    id: "share-tree",
    path: "/share/{share}",
    as: null,
    themes: ["L", "D"],
    from: 5,
    // A second visit: the cookie of a cover already left (lib/share-seen.ts), so the tree shows at once.
    before: async ({ context }) => {
      const key = createHash("sha256").update(SHARE).digest("hex").slice(0, 10);
      await context.addCookies([{ name: "silsilah_seen", value: key, url: `${WEB}/share/` }]);
    },
  },
  { id: "share-list", path: "/share/{share}?v=daftar", as: null, themes: ["L"], from: 5 },
  { id: "share-person", path: "/share/{share}?p={person:Dewi Rahman, S.Pd.}", as: null, themes: ["L"], from: 5 },
  { id: "join", path: "/join", as: null, themes: ["L"], from: 5 },
  { id: "join-code", path: "/join/RAHMA7K4PQ9", as: null, themes: ["L"], from: 5 },
  { id: "join-expired", path: "/join/RAHMA5MX2TC", as: null, themes: ["L"], from: 5 },
  { id: "join-gita", path: "/join/RAHMAH3NW2D", as: "gita", themes: ["L"], from: 5 },
  { id: "landing-id", path: "/", as: null, themes: ["L"], from: 6 },
  { id: "landing-en", path: "/en", as: null, themes: ["L"], from: 6 },
  { id: "legal-privasi", path: "/privasi", as: null, themes: ["L"], from: 6 },
  { id: "legal-ketentuan", path: "/ketentuan", as: null, themes: ["L"], from: 6 },
  { id: "legal-pengembalian-dana", path: "/pengembalian-dana", as: null, themes: ["L"], from: 6 },
  { id: "legal-kontak", path: "/kontak", as: null, themes: ["L"], from: 6 },
  { id: "legal-en-privacy", path: "/en/privacy", as: null, themes: ["L"], from: 6 },
  { id: "legal-en-terms", path: "/en/terms", as: null, themes: ["L"], from: 6 },
  { id: "legal-en-refunds", path: "/en/refunds", as: null, themes: ["L"], from: 6 },
  { id: "legal-en-contact", path: "/en/contact", as: null, themes: ["L"], from: 6 },
  { id: "not-found", path: "/tidak-ada", as: null, themes: ["L"], from: 6, status: 404 },
  {
    id: "trees",
    path: "/trees",
    as: "demo",
    themes: ["L", "D"],
    from: 7,
    /** The three trees of the board first; `demo` also owns Uji 1-9 and Pohon QA kosong. */
    async before({ context, treeId }) {
      const ids = await Promise.all(["Keluarga Besar Rahman", "Bani Darmo", "Trah Wiryo"].map(treeId));
      await context.addInitScript((v) => localStorage.setItem("silsilah_last_trees", v), JSON.stringify(ids));
    },
  },
  { id: "person", path: "/trees/{tree}/person/{person:Ahmad Rahman}", as: "demo", themes: ["L", "D"], from: 7 },
  { id: "person-citra", path: "/trees/{tree}/person/{person:Ahmad Rahman}", as: "citra", themes: ["L"], from: 7 },
  { id: "person-family", path: "/trees/{tree}/person/{person:Ahmad Rahman}#keluarga", as: "demo", themes: ["L"], from: 8 },
  { id: "cue-asuh", path: "/qa/tree?tree=uji4&audience=member&preset=full&view=all&folds=none&selected=Rudi", as: "demo", themes: ["L"], from: 8 },
  { id: "cue-kembar", path: "/qa/tree?tree=uji5&audience=member&preset=full&view=all&folds=none&selected=Aqil", as: "demo", themes: ["L"], from: 8 },
  { id: "cue-placeholder", path: "/trees/{tree:Pohon QA belum diketahui}?p={person:Ayah Rizal}", as: "demo", themes: ["L"], from: 8 },
  { id: "anggota", path: "/trees/{tree}/anggota", as: "demo", themes: ["L"], from: 7 },
  { id: "usulan", path: "/trees/{tree}/usulan", as: "demo", themes: ["L"], from: 7 },
  { id: "billing", path: "/trees/{tree}/billing", as: "demo", themes: ["L"], from: 7 },
  { id: "print", path: "/trees/{tree}/print", as: "demo", themes: ["L"], from: 7 },
  { id: "pay", path: "/pay/patungan-rahman", as: null, themes: ["L"], from: 7 },
  { id: "checkout", path: "/checkout/SIL-8F2KQ7", as: "demo", themes: ["L"], from: 7 },
  { id: "akun", path: "/akun", as: "demo", themes: ["L", "D"], from: 7 },
  { id: "blog", path: "/blog", as: null, themes: ["L"], from: 9 },
  { id: "blog-kategori", path: "/blog?kategori=tradisi", as: null, themes: ["L"], from: 9 },
  { id: "blog-article", path: "/blog/mencatat-pernikahan-kedua", as: null, themes: ["L"], from: 9 },
  { id: "staf", path: "/staf", as: "staf", themes: ["L"], from: 9 },
  { id: "staf-pohon", path: "/staf/pohon", as: "staf", themes: ["L"], from: 9 },
  { id: "staf-cetak", path: "/staf/cetak", as: "staf", themes: ["L"], from: 9 },
  { id: "staf-blog", path: "/staf/blog", as: "staf", themes: ["L"], from: 9 },
  /** The support view needs an open session: the fixture opens one, once per run (09 Task 1). */
  { id: "staf-bantuan", path: "/staf/bantuan/{tree}", as: "staf", themes: ["L"], from: 9, before: () => openSupport() },
  /** The locked state: Keluarga Besar Rahman is not on Paguyuban. */
  { id: "reunions", path: "/trees/{tree}/reunions", as: "demo", themes: ["L"], from: 9 },
  { id: "reunions-bani", path: "/trees/{tree:Bani Darmo}/reunions", as: "demo", themes: ["L"], from: 9 },
];
