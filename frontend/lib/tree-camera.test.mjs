// The camera math of components/tree-view/camera.ts (DECISIONS §8.6, §11.6, §7.4; spec-editor §3 minus its voids).
import { test } from "node:test";
import assert from "node:assert/strict";
import { levelFor, zoomAbout, centreCam, openingCam, fitCam, minimalPan, clampK, TreeCamera, K_MIN, K_MAX } from "../components/tree-view/camera.ts";

test("§8.6 levels: Baca from 0.9, Ikhtisar below, with the 0.85 / 0.95 hysteresis", () => {
  assert.equal(levelFor(1, "baca"), "baca");
  assert.equal(levelFor(0.86, "baca"), "baca");
  assert.equal(levelFor(0.85, "baca"), "ikhtisar");
  assert.equal(levelFor(0.94, "ikhtisar"), "ikhtisar");
  assert.equal(levelFor(0.95, "ikhtisar"), "baca");
  assert.deepEqual([clampK(0.1), clampK(3)], [K_MIN, K_MAX]);
});

test("zooming about a point keeps that point still", () => {
  const c = zoomAbout({ x: 10, y: 20, k: 1 }, 1.25, 200, 100);
  const world = (cam, px, py) => [(px - cam.x) / cam.k, (py - cam.y) / cam.k];
  assert.deepEqual(world(c, 200, 100).map((v) => Math.round(v * 1e6) / 1e6), world({ x: 10, y: 20, k: 1 }, 200, 100));
  assert.equal(zoomAbout({ x: 0, y: 0, k: 1.9 }, 5, 0, 0).k, 2, "clamped at 2.0");
});

test("§8.6 opening frame: the start card centred horizontally, its centre at 40 % of the safe height, k 1", () => {
  const safe = { x: 0, y: 64, w: 1000, h: 600 };
  const c = centreCam({ x: 300, y: 500, w: 184, h: 76 }, safe, 1);
  assert.deepEqual([(300 + 92) * c.k + c.x, (500 + 38) * c.k + c.y, c.k], [500, 64 + 240, 1]);
});

test("§12.17 opening frame: a pan of at most 40 px so nothing in view is cut; exactly centred when none helps", () => {
  const safe = { x: 0, y: 0, w: 390, h: 600 };
  const start = { x: 500, y: 300, w: 148, h: 64 }; // on screen 121-269, 208-272
  const c = centreCam(start, safe, 1);
  const right = { x: 628, y: 400, w: 148, h: 64 }; // 249-397: 7 px past the right edge
  const left = { x: 352, y: 400, w: 148, h: 64 }; // -27-121
  const below = { x: 500, y: 650, w: 148, h: 64 }; // 558-622: 22 px past the bottom edge
  assert.deepEqual(openingCam(start, [start], safe, 1), c, "nothing cut: no pan");
  assert.deepEqual(openingCam(start, [start, right], safe, 1), { ...c, x: c.x - 7 });
  assert.deepEqual(openingCam(start, [start, right, below], safe, 1), { ...c, x: c.x - 7, y: c.y - 22 });
  assert.deepEqual(openingCam(start, [start, left, right], safe, 1), c, "cut on both sides: no pan helps");
});

test("opening frame: no empty canvas on one side while people are cut on the other", () => {
  const safe = { x: 0, y: 0, w: 1000, h: 600 };
  const start = { x: 1000, y: 0, w: 184, h: 76 }; // the founder: on screen 408-592, 202-278
  const c = centreCam(start, safe, 1);
  const row = (y, xs) => xs.map((x) => ({ x, y, w: 184, h: 76 }));
  const leftHeavy = [start, ...row(156, [400, 618, 836, 1054])]; // left edge at -192, right edge at 646
  assert.deepEqual(openingCam(start, leftHeavy, safe, 1), { ...c, x: c.x + 192 }, "the whole row shows");
  const deep = [start, ...row(156, [1000]), ...row(312, [1000]), ...row(468, [1000])]; // bottom at 746
  assert.deepEqual(openingCam(start, deep, safe, 1), { ...c, y: c.y - 146 }, "the fourth generation shows");
  const founders = openingCam(start, [start, ...row(156, [1000]), ...row(2000, [1000])], safe, 1);
  assert.equal(start.y + founders.y, 0, "never past the top edge");
});

test("§8.6 Lihat semua: fits up to k 1, floors at 0.2 centred on the tree's middle, and reports the raw fit", () => {
  const safe = { x: 0, y: 0, w: 1000, h: 800 };
  assert.equal(fitCam({ x: 0, y: 0, w: 500, h: 400 }, safe).cam.k, 1, "never zooms in past 1");
  const big = fitCam({ x: 0, y: 0, w: 20000, h: 3000 }, safe);
  assert.equal(big.cam.k, 0.2);
  assert.ok(big.fitK < 0.2);
  assert.deepEqual([10000 * big.cam.k + big.cam.x, 1500 * big.cam.k + big.cam.y], [500, 400]);
});

test("minimal pan: none when the card is inside the margin, else just enough", () => {
  const safe = { x: 0, y: 0, w: 800, h: 600 };
  const cam = { x: 0, y: 0, k: 1 };
  assert.equal(minimalPan(cam, { x: 100, y: 100, w: 184, h: 76 }, safe, 48), cam);
  assert.deepEqual(minimalPan(cam, { x: 700, y: 100, w: 184, h: 76 }, safe, 48), { x: -132, y: 0, k: 1 });
});

test("TreeCamera: one write per frame, a 400 ms move lands exactly, stop() keeps the partial position, reduced motion jumps", () => {
  let t = 0;
  const frames = [];
  const writes = [];
  const settled = [];
  const host = { now: () => t, raf: (cb) => frames.push(cb), caf: () => {}, apply: (c) => writes.push(c), settle: (c) => settled.push(c), reduced: () => false };
  const cam = new TreeCamera(host);
  cam.set({ x: 1, y: 1, k: 1 });
  cam.set({ x: 2, y: 2, k: 1 });
  assert.equal(frames.length, 1, "two sets in one frame: one frame");
  frames.shift()(t);
  assert.deepEqual(writes.at(-1), { x: 2, y: 2, k: 1 });
  cam.animateTo({ x: 102, y: 2, k: 1 }, 400);
  for (t = 0; t <= 400; t += 100) frames.shift()(t);
  assert.deepEqual(writes.at(-1), { x: 102, y: 2, k: 1 });
  assert.deepEqual(settled.at(-1), { x: 102, y: 2, k: 1 });
  t = 1000;
  cam.animateTo({ x: 502, y: 2, k: 1 }, 400);
  t = 1200;
  frames.shift()(t);
  assert.equal(cam.stop(), true);
  assert.ok(cam.cam.x > 102 && cam.cam.x < 502, "stopped part-way");
  const quick = new TreeCamera({ ...host, reduced: () => true });
  quick.animateTo({ x: 9, y: 9, k: 1 }, 400);
  assert.deepEqual(quick.cam, { x: 9, y: 9, k: 1 }, "reduced motion: at once");
  assert.equal(quick.flingFrom(2, 0), false, "no inertia under reduced motion");
});
