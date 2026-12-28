// The relayout step of the co-location probe (065 RISK-001): after `tsc` has emitted the nested component tree into
// dist/components/<layer>/<tag>/, move every element module's emission up to the flat shipped path the exports map and
// the manifest name, then remove dist/components/ entirely. The emissions tsconfig emits per module are <tag>.js,
// <tag>.js.map and <tag>.d.ts (tsconfig.base.json sets declaration and sourceMap and no declarationMap); a
// declaration map is moved when present. The barrel's index.* emissions are removed with the tree: they are
// source-only APIs (no exports entry names them) and a barrel's index.js must never land on the root barrel's
// dist/index.js, which would corrupt the "." entry point. Fails loudly on a missing emission or on two component
// modules claiming one destination; a destination that already exists is overwritten, as tsc overwrites the root
// emissions of a rebuild. Runs between tsc and the vite browser build (vite reads src/, not dist/).
import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const components = join(dist, "components");
const required = [".js", ".js.map", ".d.ts"];
const optional = [".d.ts.map"];

if (!existsSync(components)) {
  console.log(`relayout: no ${components}, nothing to relayout`);
} else {
  const claimed = new Set();
  for (const layer of readdirSync(components, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    for (const tag of readdirSync(join(components, layer.name), { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
      const tagDir = join(components, layer.name, tag.name);
      for (const extension of [...required, ...optional]) {
        const emission = join(tagDir, `${tag.name}${extension}`);
        if (!existsSync(emission)) {
          if (!required.includes(extension)) continue;
          throw new Error(`relayout: ${tag.name}${extension} is missing from ${tagDir}`);
        }
        const destination = join(dist, `${tag.name}${extension}`);
        if (claimed.has(destination)) throw new Error(`relayout: two component modules claim ${destination}`);
        claimed.add(destination);
        renameSync(emission, destination);
      }
    }
  }
  rmSync(components, { recursive: true, force: true });
  console.log(`relayout: moved ${claimed.size} component emissions to dist/ and removed dist/components`);
}