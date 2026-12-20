// node table.mjs out/orig/report.json out/report.json -> per-scenario counts (Semua | Garis | Leluhur)
import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, "utf8")));
const n = (o) => (o ? Object.entries(o).filter(([k]) => !k.startsWith("info-")).reduce((s, [, v]) => s + v, 0) : "-");
const kinds = (o) => (o ? Object.entries(o).filter(([k]) => !k.startsWith("info-")).map(([k, v]) => `${k} ${v}`).join(", ") : "");
console.log("| scenario | before Semua/Garis/Leluhur | after Semua/Garis/Leluhur | after: what remains |");
console.log("|---|---|---|---|");
for (const id of Object.keys(b)) {
  const x = a[id];
  const y = b[id];
  const f = (r) => (r ? `${n(r.all.issues)} / ${n(r.lineage.issues)} / ${r.pedigree ? n(r.pedigree.issues) : "-"}` : "(new)");
  console.log(`| ${id} | ${f(x)} | ${f(y)} | ${kinds(y.all.issues)}${y.pedigree && n(y.pedigree.issues) ? "; Leluhur: " + kinds(y.pedigree.issues) : ""} |`);
}
