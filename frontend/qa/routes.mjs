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
];
