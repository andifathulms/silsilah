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
export const ROUTES = [
  { id: "qa-gallery", path: "/qa", as: null, themes: ["L", "D"], from: 0, skip: ["one-filled", "one-h1"] },
  { id: "qa-tree-full", path: "/qa/tree?tree=rahman&audience=member&preset=full", as: "demo", themes: ["L", "D"], from: 2 },
  { id: "qa-tree-compact", path: "/qa/tree?tree=rahman&audience=member&preset=compact", as: "demo", themes: ["L"], from: 2 },
  { id: "qa-tree-public", path: "/qa/tree?tree=rahman&audience=public&preset=auto", as: null, themes: ["L", "D"], from: 2 },
  { id: "qa-tree-leluhur", path: "/qa/tree?tree=rahman&audience=member&view=ancestors&start=Hana", as: "demo", themes: ["L"], from: 2 },
  { id: "qa-tree-ikhtisar", path: "/qa/tree?tree=rahman&audience=member&view=all&k=0.5", as: "demo", themes: ["L"], from: 2 },
  { id: "qa-tree-600", path: "/qa/tree?tree=uji9&audience=member&view=all&folds=none", as: "demo", themes: ["L"], from: 2 },
];
