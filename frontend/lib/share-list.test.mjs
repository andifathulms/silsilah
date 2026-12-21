// lib/share-list.test.mjs: "Daftar" on the public link (board Share-phone, frame "Daftar").
import { test } from "node:test";
import assert from "node:assert/strict";
import { roman, shareList } from "./share-list.ts";
import { build } from "./test-fixtures/kin-build.mjs";

function list(tree, audience = "full") {
  const t = build(tree, audience);
  const parentsOf = (id) => {
    const edges = t.relationships.filter((r) => r.type === "parent_child" && r.person_b === id);
    const kinds = edges.map((r) => r.nonbio_kind ?? "");
    const primary = kinds.includes("adopted") ? "adopted" : kinds.includes("") ? "" : "raised";
    return edges.filter((r) => (r.nonbio_kind ?? "") === primary).map((r) => r.person_a);
  };
  const kept = new Set(t.relationships.map((r) => `${r.person_a}:${r.person_b}`));
  const full = build(tree).relationships.filter((r) => r.type === "spouse" && !kept.has(`${r.person_a}:${r.person_b}`));
  const coparents = full.map((r) => ({ person_a: r.person_a, person_b: r.person_b, marriage_rank: { [r.person_a]: 1, [r.person_b]: 1 } }));
  for (const r of t.relationships) if (r.type === "spouse") r.marriage_rank = { [r.person_a]: r.id, [r.person_b]: r.id };
  const text = (b) => `${t.name[b.head]}: ` + b.unions.map((u) => `${u.partner ? t.name[u.partner] : "-"} [${u.children.map((c) => `${t.name[c.id]}${c.nth ? `#${c.nth}` : ""}${c.family ? "+" : ""}`).join(", ")}]`).join(" | ");
  const gens = shareList(t.people, t.relationships, coparents, parentsOf);
  return { t, gens, lines: gens.map((g) => [roman(g.n), g.decade, g.people, ...g.blocks.map(text)]) };
}

test("share-list: Keluarga Besar Rahman on the public link", () => {
  assert.deepEqual(list("rahman", "public").lines, [
    ["I", 1940, 2, "Bapak Rahman: Ibu Siti [Ahmad Rahman#1+, Dewi Rahman#2]"],
    ["II", null, 4, "Ahmad Rahman: Nadia [Budi#1+, Citra#2] | Rina [Eka#1, Fajar#2]"],
    ["III", null, 5, "Budi: Gita [Hana]"],
    ["IV", null, 1],
  ]);
});

test("share-list: three wives and an earlier husband keep every family together", () => {
  const { lines } = list("uji1");
  assert.deepEqual(lines[0].slice(3), [
    "Abdullah: Siti Aminah [Ahmad#1, Aisyah#2] | Fatimah [Hasan+] | Khadijah [Zainab#1, Ali#2, Ibrahim#3]",
    "Fatimah: Umar [Yusuf]", // she has two families, so both blocks read from the person they share
  ]);
});

test("share-list: one recorded parent, cousins who married, adoption", () => {
  assert.ok(list("uji7").lines[1].includes("Siti Rohmah: - [Ilham]"));
  assert.equal(list("uji4").lines[0].slice(3).join(" / "), "Rahmat Hidayat: Nur Fadilah [Putri Rahmawati#1+, Rudi#2] / Tono:  / Sari: ");
});

test("share-list: everyone is in the list, once as a child at most, and the counts add up", () => {
  for (const tree of ["uji1", "uji2", "uji3", "uji4", "uji5", "uji6", "uji7", "rahman"])
    for (const audience of ["full", "public"]) {
      const { t, gens } = list(tree, audience);
      const kids = gens.flatMap((g) => g.blocks.flatMap((b) => b.unions.flatMap((u) => u.children.map((c) => c.id))));
      const heads = gens.flatMap((g) => g.blocks.flatMap((b) => [b.head, ...b.unions.map((u) => u.partner)])).filter((x) => x != null);
      assert.equal(new Set(kids).size, kids.length, `${tree}: a child twice`);
      assert.equal(new Set([...kids, ...heads]).size, t.people.length, `${tree} ${audience}: someone is missing`);
      assert.equal(gens.reduce((n, g) => n + g.people, 0), t.people.length);
    }
});
