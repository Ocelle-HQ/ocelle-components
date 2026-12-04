// The analyzer's configuration for its CLI (`cem analyze`), with the settings scripts/manifest.ts uses through the
// analyzer's API (005 research.md R-06; reviews/phase-2/spike.md § 2): the element modules and their reachable internal
// bases (op 063), the Lit plugin, and exact declaration provenance. The CLI's own output is the raw manifest; the committed
// custom-elements.json is the one scripts/manifest.ts normalises (`pnpm --filter @ocelle/elements run manifest`), which
// drops the internal bases' modules, keeps what an element inherits from them with `inheritedFrom` (no fold), and which
// the manifest gate compares.
import { fileURLToPath } from "node:url";
import { manifestSources } from "./scripts/manifest.ts";

const { sources, provenance } = manifestSources(fileURLToPath(new URL(".", import.meta.url)));

export default {
  globs: sources.map(({ fileName }) => fileName),
  plugins: [provenance],
  litelement: true,
  packagejson: false,
};
