// lib/register.test.mjs: "Anda" everywhere and the role words Pemilik / Kontributor / Pembaca (spec-pages §0.6,
// DECISIONS §11.16), in every Indonesian string of the dictionaries and the landing copy; and both dictionaries hold
// the same keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadDicts } from "../qa/dicts.mjs";
import { report } from "../qa/enforce.mjs";

const BAD = [
  [/\b[Kk]amu\b|(keluarga|pohon|milik|jumlah|pesanan|akun|diri|orang tua|akses|pertama|mengundang)mu\b/, 'says "kamu"/"-mu": use "Anda"'],
  [/\bpenonton\b/i, 'says "penonton": use "Pembaca"'],
  [/\beditor\b/i, 'says "editor": use "Kontributor"'],
];
const { en, id, files } = loadDicts();

test("register: every Indonesian dictionary string", () => {
  assert.ok(files.length >= 6, `found only ${files.join(", ")}`);
  const fails = [];
  for (const [key, text] of Object.entries(id)) {
    for (const [re, why] of BAD) {
      if (typeof text === "string" && re.test(text)) {
        const bad = report("register", "lib/i18n.tsx", 0, `${key} ${why}: "${text}"`);
        if (bad) fails.push(bad);
      }
    }
  }
  assert.deepEqual(fails, []);
});

test("register: the Indonesian half of lib/landing-copy.ts", () => {
  const lines = readFileSync(new URL("./landing-copy.ts", import.meta.url), "utf8").split("\n");
  const start = lines.findIndex((l) => /^ {2}id:|const (id|copyId)\b/.test(l));
  assert.ok(start > 0, "lib/landing-copy.ts: no Indonesian block");
  const english = lines.findIndex((l, i) => i > start && /^const copyEn\b/.test(l));
  const end = english < 0 ? lines.length : english;
  const fails = [];
  for (let i = start; i < end; i++) {
    for (const [re, why] of BAD) {
      if (re.test(lines[i])) {
        const bad = report("register", "lib/landing-copy.ts", i + 1, why);
        if (bad) fails.push(bad);
      }
    }
  }
  assert.deepEqual(fails, []);
});

test("register: both dictionaries hold the same keys", () => {
  assert.deepEqual(Object.keys(en).filter((k) => !(k in id)), [], "missing in Indonesian");
  assert.deepEqual(Object.keys(id).filter((k) => !(k in en)), [], "missing in English");
});
