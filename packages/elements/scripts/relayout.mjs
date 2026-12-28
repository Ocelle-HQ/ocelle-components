// The relayout step of the co-location probe (065 RISK-001): after `tsc` has emitted the nested component tree into
// dist/components/<layer>/<tag>/, make the shipped dist/ the flat shape the exports map and the manifest name. Move
// every element module's emission up to dist/<tag>.*, then rewrite the relative specifiers the move invalidates — a
// moved module's shared-module specifier (`../../../x.js`) to its flat sibling `./x.js`, and a component-barrel
// specifier (`…/<layer>/<tag>/index.js`) to the barrel's public element module `./ocelle-<tag>.js`, whose surface
// equals the barrel's — in the moved modules and in the root modules that reach a slice element (dist/index.js and
// the root elements that register one), then remove dist/components/ entirely: the barrels are source-only APIs, no
// exports entry names them, and a barrel's index.js must never land on the root barrel's dist/index.js. The
// emissions tsconfig emits per module are <tag>.js, <tag>.js.map and <tag>.d.ts (tsconfig.base.json sets declaration
// and sourceMap and no declarationMap); a declaration map is moved when present and its `sources` re-rooted, so
// devtools keep finding the source from the flat location. Fails loudly on a missing emission, on two component
// modules claiming one destination, and on any relative specifier the rewrite cannot classify — it never guesses. A
// destination that already exists is overwritten, as tsc overwrites the root emissions of a rebuild. Runs between
// tsc and the vite browser build (vite reads src/, not dist/).
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, posix, relative, resolve as pathResolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const dist = join(packageDir, "dist");
const components = join(dist, "components");
const element = /^ocelle-[\w-]+$/;
const required = [".js", ".js.map", ".d.ts"];
const optional = [".d.ts.map"];

/** The module specifiers of an emitted module by position: a `from "…"`, a side-effect `import "…"` and an `import("…")`. */
const specifierPatterns = [
  { pattern: /(\bfrom\s*["'])([^"']+)(["'])/g, prefix: 1, specifier: 2, suffix: 3 },
  { pattern: /((?:^|[;\s])import\s*["'])([^"']+)(["'])/gm, prefix: 1, specifier: 2, suffix: 3 },
  { pattern: /(\bimport\s*\(\s*["'])([^"']+)(["']\s*\))/g, prefix: 1, specifier: 2, suffix: 3 },
];

/**
 * The flat specifier a relative specifier names from `sourceDir`, or undefined for a bare one (a package, untouched).
 * A component-barrel or element specifier names the flat element module; any other specifier must name a src-root
 * module, its flat sibling. Anything else throws: the rewrite never guesses.
 */
function classify(specifier, sourceDir, file) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return undefined;
  const resolved = posix.normalize(posix.join(sourceDir, specifier));
  const source = resolved.endsWith(".js") ? `${resolved.slice(0, -".js".length)}.ts` : resolved;
  if (!source.startsWith("src/")) throw new Error(`relayout: ${file}: the specifier "${specifier}" resolves outside src/`);
  if (!existsSync(join(packageDir, source))) throw new Error(`relayout: ${file}: the specifier "${specifier}" names ${source}, which does not exist`);
  const parts = source.slice("src/".length).split("/");
  if (parts[0] === "components") {
    const tag = parts[2];
    const name = basename(source, ".ts");
    if (parts.length !== 4 || !element.test(tag) || (name !== "index" && name !== tag)) {
      throw new Error(`relayout: ${file}: the specifier "${specifier}" resolves to ${source}, which is not a component module`);
    }
    return `./${tag}.js`;
  }
  if (parts.length !== 1) throw new Error(`relayout: ${file}: the specifier "${specifier}" resolves to ${source}, which is not a src-root module`);
  return `./${basename(source, ".ts")}.js`;
}

/** The same text with every relative specifier rewritten for a module emitted at `sourceDir`; bare ones and unchanged ones stay. */
function rewriteSpecifiers(file, sourceDir) {
  const text = readFileSync(file, "utf8");
  let out = text;
  for (const { pattern, prefix, specifier, suffix } of specifierPatterns) {
    out = out.replace(pattern, (match, before, each, after) => {
      const replacement = classify(each, sourceDir, file);
      return replacement === undefined || replacement === each ? match : before + replacement + after;
    });
  }
  if (out !== text) writeFileSync(file, out);
}

/** The map's `sources` (and `sourceRoot`) re-rooted for the map's new home in dist/, resolved against its old one. */
function rewriteMap(file, oldDir) {
  const map = JSON.parse(readFileSync(file, "utf8"));
  const rebase = (value) => relative(dist, pathResolve(oldDir, value)).split(sep).join("/");
  if (Array.isArray(map.sources)) map.sources = map.sources.map(rebase);
  if (typeof map.sourceRoot === "string") map.sourceRoot = rebase(map.sourceRoot);
  writeFileSync(file, JSON.stringify(map));
}

if (!existsSync(components)) {
  console.log(`relayout: no ${components}, nothing to relayout`);
} else {
  const moved = [];
  const movedFiles = new Set();
  const claimed = new Set();
  for (const layer of readdirSync(components, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    for (const tag of readdirSync(join(components, layer.name), { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
      const oldDir = join(components, layer.name, tag.name);
      for (const extension of [...required, ...optional]) {
        const emission = join(oldDir, `${tag.name}${extension}`);
        if (!existsSync(emission)) {
          if (!required.includes(extension)) continue;
          throw new Error(`relayout: ${tag.name}${extension} is missing from ${oldDir}`);
        }
        const destination = join(dist, `${tag.name}${extension}`);
        if (claimed.has(destination)) throw new Error(`relayout: two component modules claim ${destination}`);
        claimed.add(destination);
        moved.push({ file: destination, extension, oldDir, sourceDir: `src/components/${layer.name}/${tag.name}` });
        movedFiles.add(destination);
        renameSync(emission, destination);
      }
    }
  }
  for (const { file, extension, oldDir, sourceDir } of moved) {
    if (extension === ".js.map" || extension === ".d.ts.map") rewriteMap(file, oldDir);
    else rewriteSpecifiers(file, sourceDir);
  }
  // The root modules the barrels serve, in place: their component-barrel specifiers name the flat element modules.
  // The moved emissions are not revisited — their specifiers were rewritten above, from their component directory.
  for (const entry of readdirSync(dist, { withFileTypes: true }).filter((each) => each.isFile() && (each.name.endsWith(".js") || each.name.endsWith(".d.ts")))) {
    const file = join(dist, entry.name);
    if (!movedFiles.has(file)) rewriteSpecifiers(file, "src");
  }
  rmSync(components, { recursive: true, force: true });
  console.log(`relayout: moved ${moved.length} component emissions to dist/ and removed dist/components`);
}