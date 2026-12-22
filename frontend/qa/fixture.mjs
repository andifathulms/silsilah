// qa/fixture.mjs: signs the seed accounts in and turns the placeholders of qa/routes.mjs into real addresses
// (CONTRACTS §9.4, §9.5). Everything here comes from backend/people/management/commands/seed_demo.py.
import { API } from "./stack.mjs";

export const PASSWORD = "demopass123";
export const RAHMAN = "Keluarga Besar Rahman";
export const SHARE = "contoh-rahman";
/** Owns "Bani Darmo", "Trah Wiryo" and "Keluarga besar (contoh)". */
export const GENERATED_OWNER = "surya";

const tokens = new Map();
/** The token of a seed account (cached). */
export async function tokenFor(username) {
  if (!tokens.has(username)) {
    tokens.set(username, (async () => {
      const res = await fetch(`${API}/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: PASSWORD }),
      });
      if (!res.ok) throw new Error(`login as ${username}: ${res.status} ${await res.text()}`);
      return (await res.json()).token;
    })());
  }
  return tokens.get(username);
}

/** One API call as a seed account; returns the JSON body. */
export async function call(username, path, { method = "GET", body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Token ${await tokenFor(username)}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} as ${username}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? null : res.json();
}
/** Every page of a list endpoint. */
export async function listAll(username, path) {
  const out = [];
  for (let next = path; next;) {
    const data = await call(username, next);
    if (Array.isArray(data)) return data;
    out.push(...data.results);
    next = data.next ? data.next.slice(data.next.indexOf("/api/") + 4) : null;
  }
  return out;
}

const fullName = (p) => [p.title_prefix, p.name].filter(Boolean).join(" ") + (p.title_suffix ? `, ${p.title_suffix}` : "");
const once = new Map();
const cached = (key, make) => once.get(key) ?? once.set(key, make()).get(key);

/** Tree id by name, as the account that owns it: demo, or surya for the generated trees. A number after "Uji" matches
 *  "Uji 9 · 600 orang". */
export function treeId(name) {
  return cached(`tree:${name}`, async () => {
    for (const user of ["demo", GENERATED_OWNER]) {
      const hit = (await listAll(user, "/trees/")).find((t) => t.name === name || (/^Uji \d+$/.test(name) && t.name.startsWith(`${name} `)));
      if (hit) return hit.id;
    }
    if (name === "Pohon QA kosong") return (await call("demo", "/trees/", { method: "POST", body: { name } })).id;
    if (name === PLACEHOLDER) return placeholderTree();
    throw new Error(`no tree named "${name}" in the QA seed`);
  });
}
/** BOARDS §1.7 `placeholder`: Rizal, his mother Wati and "Ayah Rizal", a father nobody has identified. Made once per
 *  run as `demo`, with one change request. */
export const PLACEHOLDER = "Pohon QA belum diketahui";
async function placeholderTree() {
  const id = (await call("demo", "/trees/", { method: "POST", body: { name: PLACEHOLDER } })).id;
  const year = (y) => ({ birth_date: `${y}-01-01`, birth_date_precision: "year" });
  const ops = [
    { action: "create_person", temp_ref: "new:1", payload: { name: "Wati", gender: "female", ...year(1960) } },
    { action: "create_person", temp_ref: "new:2", payload: { name: "Ayah Rizal", gender: "male", is_placeholder: true } },
    { action: "create_person", temp_ref: "new:3", payload: { name: "Rizal", gender: "male", ...year(1985) } },
    { action: "create_relationship", payload: { type: "parent_child", person_a: "new:2", person_b: "new:3", is_biological: true } },
    { action: "create_relationship", payload: { type: "parent_child", person_a: "new:1", person_b: "new:3", is_biological: true } },
  ];
  await call("demo", `/trees/${id}/change-requests/`, { method: "POST", body: { ops, note: "" } });
  return id;
}

/** A support session for `staf` on a tree (Keluarga Besar Rahman by default), opened once per run: the database is new
 *  in every run, and `/staf/bantuan/{tree}` shows the tree only while a session is open. */
export function openSupport(name = RAHMAN) {
  return cached(`support:${name}`, async () => {
    await call("staf", `/staff/trees/${await treeId(name)}/support/`, { method: "POST", body: { reason: "Pemeriksaan QA" } });
  });
}

/** A person by full name, in the tree a path names (Keluarga Besar Rahman when it names none). */
function personId(name, tree = RAHMAN) {
  return cached(`person:${tree}:${name}`, async () => {
    const people = await listAll("demo", `/trees/${await treeId(tree)}/people/`);
    const hit = people.find((p) => fullName(p) === name);
    if (!hit) throw new Error(`nobody named "${name}" in ${tree}`);
    return hit.id;
  });
}

/** "/trees/{tree}?p={person:Ahmad Rahman}" → "/trees/1?p=3". A `{person:…}` is looked up in the tree the path names. */
export async function resolvePath(path) {
  let out = path;
  const tree = /\{tree:([^}]+)\}/.exec(path)?.[1] ?? RAHMAN;
  for (const [all, kind, arg] of path.matchAll(/\{(tree|share|person)(?::([^}]+))?\}/g)) {
    const value = kind === "share" ? SHARE : kind === "tree" ? await treeId(arg ?? RAHMAN) : await personId(arg, tree);
    out = out.replace(all, String(value));
  }
  return out;
}
