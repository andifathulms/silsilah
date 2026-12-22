// The poster's arithmetic (07 Task 29): paper fit, legibility, the URL, who is on the poster and the preview labels.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rahman } from "./test-fixtures/scenarios.mjs";
import { computeTreeLayout, GEOMETRY_FULL } from "./tree-layout.ts";
import { fromQuery, MAX_SCALE, posterPeople, pointText, previewLabels, readability, sheetFit, toQuery } from "./poster.ts";

const DEFAULTS = {
  isi: "semua", dari: null, gen: null, ukuran: "a2", arah: "auto", judul: "Keluarga Besar Rahman", sub: "",
  tahun: true, foto: false, panggilan: false, qr: true,
};

test("poster: a 1000 x 700 layout on A2 auto without a QR code lies landscape at 0.5114 mm per px", () => {
  const f = sheetFit({ width: 1000, height: 700 }, "a2", "auto", false);
  assert.equal(f.landscape, true);
  assert.equal(f.w, 594);
  assert.equal(f.h, 420);
  assert.ok(Math.abs(f.scale - Math.min(574 / 1000, 358 / 700)) < 1e-9);
  assert.ok(Math.abs(f.scale - 0.5114) < 0.001, String(f.scale));
  assert.ok(Math.abs(f.namePt - 23.2) < 0.1, String(f.namePt));
  assert.equal(readability(f.namePt), "good");
  assert.equal(pointText(f.namePt, "id"), "23,2");
  assert.equal(pointText(9, "id"), "9,0");
});

test("poster: a QR code takes 24 mm of footer instead of 14", () => {
  const f = sheetFit({ width: 1000, height: 700 }, "a2", "mendatar", true);
  assert.ok(Math.abs(f.scale - Math.min(574 / 1000, 348 / 700)) < 1e-9);
  const tall = sheetFit({ width: 1000, height: 700 }, "a2", "tegak", true);
  assert.equal(tall.landscape, false);
  assert.ok(Math.abs(tall.scale - Math.min(400 / 1000, 522 / 700)) < 1e-9);
});

test("poster: a small tree is capped at 0.8 mm per px; a very wide one on A4 is too small", () => {
  assert.equal(sheetFit({ width: 100, height: 76 }, "a1", "auto", true).scale, MAX_SCALE);
  const wide = sheetFit({ width: 20000, height: 1500 }, "a4", "auto", false);
  assert.equal(readability(wide.namePt), "tooSmall");
});

test("poster: the limits 7 and 5 fall on the right side", () => {
  assert.equal(readability(7), "good");
  assert.equal(readability(6.99), "small");
  assert.equal(readability(5), "small");
  assert.equal(readability(4.99), "tooSmall");
});

test("poster: fromQuery(toQuery(o)) gives o back", () => {
  const sets = [
    { ...DEFAULTS },
    { ...DEFAULTS, isi: "keturunan", dari: 3, gen: 2, ukuran: "a1", arah: "tegak", sub: "Bani Rahman · 1940–2026", panggilan: true, qr: false },
    { ...DEFAULTS, isi: "leluhur", dari: 12, ukuran: "a4", arah: "mendatar", judul: "Leluhur Hana", tahun: false, foto: true },
  ];
  for (const o of sets) {
    const q = toQuery(o, DEFAULTS);
    assert.deepEqual(fromQuery(new URLSearchParams(q), DEFAULTS), o);
  }
  assert.deepEqual(toQuery(DEFAULTS, DEFAULTS), {});
  assert.deepEqual(toQuery({ ...DEFAULTS, tahun: false }, DEFAULTS), { tahun: "0" });
});

test("poster: values that are not valid give the defaults; titles are cut at 80", () => {
  assert.deepEqual(fromQuery(new URLSearchParams("ukuran=a9&gen=0&dari=abc&arah=miring&isi=semuanya&qr=ya"), DEFAULTS), DEFAULTS);
  assert.equal(fromQuery(new URLSearchParams({ judul: "x".repeat(120) }), DEFAULTS).judul.length, 80);
});

const names = (f, ids) => [...ids].map((id) => f.people.find((p) => p.id === id).name).sort();
const idOf = (f, name) => f.people.find((p) => p.name === name).id;

test("poster: Keturunan of Ahmad holds his descendants and their partners, no founder", () => {
  const f = rahman();
  const o = { ...DEFAULTS, isi: "keturunan", dari: idOf(f, "Ahmad Rahman") };
  const { ids, generations } = posterPeople(f.people, f.rels, o);
  assert.deepEqual(names(f, ids), ["Ahmad Rahman", "Budi", "Citra", "Eka", "Fajar", "Gita", "Hana", "Nadia", "Rina"]);
  assert.equal(generations, 3);
  const two = posterPeople(f.people, f.rels, { ...o, gen: 2 });
  assert.ok(two.ids.has(idOf(f, "Gita")), "Gita stays beside Budi");
  assert.ok(!two.ids.has(idOf(f, "Hana")), "Hana goes");
  assert.equal(two.generations, 3);
});

test("poster: Leluhur of Hana holds her parents, Budi's parents and the founders", () => {
  const f = rahman();
  const o = { ...DEFAULTS, isi: "leluhur", dari: idOf(f, "Hana") };
  const { ids, generations } = posterPeople(f.people, f.rels, o);
  assert.deepEqual(names(f, ids), ["Ahmad Rahman", "Budi", "Gita", "H. Bapak Rahman", "Hana", "Hj. Ibu Siti", "Nadia"]);
  assert.equal(generations, 4);
  assert.deepEqual(names(f, posterPeople(f.people, f.rels, { ...o, gen: 2 }).ids), ["Budi", "Gita", "Hana"]);
});

test("poster: the whole tree, pending people left out", () => {
  const f = rahman();
  const people = [...f.people, { ...f.people[0], id: 99, name: "Kirana", _pending: 5 }];
  const rels = [...f.rels, { ...f.rels.find((r) => r.type === "parent_child"), id: 99, person_a: idOf(f, "Citra"), person_b: 99, _pending: 5 }];
  const { ids, generations } = posterPeople(people, rels, DEFAULTS);
  assert.equal(ids.size, 12);
  assert.equal(generations, 4);
});

test("poster: no two preview labels overlap on the Rahman layout at k 0.5", () => {
  const f = rahman();
  const layout = computeTreeLayout(f.people, f.rels, { geometry: GEOMETRY_FULL });
  const byId = new Map(f.people.map((p) => [p.id, p.name]));
  const k = 0.5;
  const width = (s) => s.length * 8;
  const labels = previewLabels(layout, k, byId, width);
  assert.ok(labels.length > 0 && labels.length <= 40);
  const boxes = labels.map((l) => {
    const w = width(byId.get(l.id)) + 14;
    return { l: l.x - w / 2, r: l.x + w / 2, t: l.y - 12, b: l.y + 12 };
  });
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    assert.ok(a.l >= 0 && a.t >= 0 && a.r <= layout.width * k && a.b <= layout.height * k, "inside the sheet");
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      assert.ok(!(a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t), `${byId.get(labels[i].id)} / ${byId.get(labels[j].id)}`);
    }
  }
  // The founder heads the most descendants: his label comes first.
  assert.equal(byId.get(labels[0].id), "H. Bapak Rahman");
});
