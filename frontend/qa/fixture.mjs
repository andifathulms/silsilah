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
    throw new Error(`no tree named "${name}" in the QA seed`);
  });
}
function personId(name) {
  return cached(`person:${name}`, async () => {
    const people = await listAll("demo", `/trees/${await treeId(RAHMAN)}/people/`);
    const hit = people.find((p) => fullName(p) === name);
    if (!hit) throw new Error(`nobody named "${name}" in ${RAHMAN}`);
    return hit.id;
  });
}

/** "/trees/{tree}?p={person:Ahmad Rahman}" → "/trees/1?p=3". */
export async function resolvePath(path) {
  let out = path;
  for (const [all, kind, arg] of path.matchAll(/\{(tree|share|person)(?::([^}]+))?\}/g)) {
    const value = kind === "share" ? SHARE : kind === "tree" ? await treeId(arg ?? RAHMAN) : await personId(arg);
    out = out.replace(all, String(value));
  }
  return out;
}
