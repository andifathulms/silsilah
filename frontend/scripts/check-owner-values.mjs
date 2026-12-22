// Fails while any {{OWNER_…}} placeholder is left in the web app's source (DECISIONS §10 #19, §11.23).
// CI runs it with REQUIRE_OWNER_VALUES=1 before it builds the production images; without the variable it only lists them.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const found = new Map();
for (const dir of ["app", "components", "lib"]) {
  for (const name of readdirSync(join(root, dir), { recursive: true })) {
    if (!/\.(ts|tsx)$/.test(name)) continue;
    const file = join(root, dir, name);
    for (const m of readFileSync(file, "utf8").matchAll(/\{\{(OWNER_[A-Z_]+)\}\}/g)) {
      found.set(m[1], new Set([...(found.get(m[1]) ?? []), relative(root, file)]));
    }
  }
}
for (const [name, files] of found) console.log(`${name}  ${[...files].join(", ")}`);
if (found.size && process.env.REQUIRE_OWNER_VALUES === "1") {
  console.error(`\n${found.size} owner values are missing. Fill them in frontend/lib/legal-copy.ts and frontend/lib/owner-values.ts (docs/redesign/OWNER-INPUTS.md Part B).`);
  process.exit(1);
}
console.log(found.size ? `\n${found.size} owner values still open (allowed here).` : "No owner values missing.");
