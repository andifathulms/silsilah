import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutRanks } from "./ranks.ts";
import { computeTreeLayout, GEOMETRY_FULL, GEOMETRY_COMPACT } from "./tree-layout.ts";
import { rahmanRedacted } from "./test-fixtures/scenarios.mjs";

/** The redacted Rahman payload as the server sends it: ranks on the rows, coparents at the top level. */
function payload() {
  const { f, ranks } = rahmanRedacted();
  const people = f.people.map((p) => ({ ...p, sibling_rank: ranks.siblingRank[p.id] ?? null }));
  const relationships = f.rels.map((r) => (ranks.marriageRank[r.id] ? { ...r, marriage_rank: ranks.marriageRank[r.id] } : { ...r }));
  return { people, relationships, coparents: ranks.coparents, ranks };
}

test("§11.13 layoutRanks builds the engine's ranks from marriage_rank, sibling_rank and coparents", () => {
  const { people, relationships, coparents, ranks } = payload();
  assert.deepEqual(layoutRanks({ people, relationships, coparents }), ranks);
});

test("§11.13 the redacted Rahman payload keeps its order under both presets", () => {
  const { people, relationships, coparents } = payload();
  for (const geometry of [GEOMETRY_FULL, GEOMETRY_COMPACT]) {
    const L = computeTreeLayout(people, relationships, { geometry, ranks: layoutRanks({ people, relationships, coparents }) });
    const x = (n) => L.nodes.find((m) => m.person.name === n).x;
    assert.ok(x("Nadia") < x("Ahmad Rahman") && x("Ahmad Rahman") < x("Rina"), "Nadia left of Ahmad, Rina right");
    assert.ok(x("Budi") < x("Citra") && x("Eka") < x("Fajar"), "Budi before Citra, Eka before Fajar");
  }
});

test("layoutRanks without server fields is empty, so the engine orders by dates", () => {
  assert.deepEqual(layoutRanks({ people: [], relationships: [] }), {});
  assert.deepEqual(layoutRanks({ people: [{ id: 1, name: "A", sibling_rank: null }], relationships: [], coparents: [] }), {});
});
