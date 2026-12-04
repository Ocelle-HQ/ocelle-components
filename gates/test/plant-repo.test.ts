import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  applyPairChanges,
  carriesConfiguration,
  checkWrapper,
  configurationSet,
  editBaseline,
  exceptionPlans,
  expandMarkers,
  licenceCopies,
  mayBeAbsent,
  moduleLinks,
  nodeModulesLinks,
  overridesText,
  parseCommits,
  parseDelta,
  parseOmit,
  rootExceptions,
  treeProblems,
} from "../lib/plant-repo.ts";

// The pure parts of gates/lib/plant-repo.ts (research.md R-10, contracts/plants.md): the configuration set copied
// into every temporary repository, the configuration a plant must not carry, and the records of commits.txt.
describe("configurationSet", () => {
  // Replaced by 030 (T006; research.md R-17, PLAN-TESTABILITY-1-003 (a)): the configuration set gains the release
  // inputs the pack-tree, readiness and workflow plants read, so the exact list of 002 and 006 grew; this test asserts
  // the whole new list, with the spec directories and the styles sheets the builder passes, instead of the old one.
  it("lists the root configuration, each package's manifest and tsconfig, the modules the configurations import, the token source, its overrides, the generator and the pair list (002 contracts/gates.md § Configuration set), the Storybook inputs (006), and the release inputs of 030 (research.md R-17)", () => {
    expect(configurationSet(["packages/tokens", "packages/elements"], ["specs/001-a", "specs/030-release-v1"], ["base.css", "prose.css"])).toEqual([
      "package.json",
      "pnpm-workspace.yaml",
      "tsconfig.base.json",
      "tsconfig.json",
      "eslint.config.ts",
      "eslint.test.config.ts",
      "stylelint.config.ts",
      "vitest.config.ts",
      "vitest.mutation.config.ts",
      "stryker.config.json",
      "stryker.elements.config.json",
      "vitest.mutation.elements.config.ts",
      "packages/tokens/package.json",
      "packages/tokens/tsconfig.json",
      "packages/elements/package.json",
      "packages/elements/tsconfig.json",
      "gates/eslint",
      "gates/stylelint",
      "packages/tokens/src/source.ts",
      "packages/tokens/src/overrides.ts",
      "packages/tokens/src/generate.ts",
      "packages/tokens/contrast/pairs.json",
      "packages/elements/src",
      "packages/elements/scripts/manifest.ts",
      "packages/elements/custom-elements-manifest.config.mjs",
      "packages/elements/custom-elements.json",
      // The Storybook workspace inputs a plant root holds since 006 (research.md R-16): the Node pin, the base
      // stylesheet and the fonts the stories read, and the workspace's manifest, configuration, scripts, stories,
      // baselines and container pin; never dist/, .generated/, .visual/, .cache/, test/ or node_modules/.
      ".node-version",
      "packages/styles/src/base.css",
      "packages/tokens/fonts",
      "storybook/package.json",
      "storybook/.storybook",
      "storybook/scripts",
      "storybook/stories",
      "storybook/baselines",
      "storybook/visual/container.json",
      // 030 (research.md R-17): the workflows and the shared action, gates/release/, the gap-table source, the root
      // licence files, the font licence the tokens identical entry names, each package's changelog, every stylesheet
      // of packages/styles/src/ (base.css once) and each spec's verification.md.
      ".github/workflows",
      ".github/actions",
      "gates/release",
      "specs/030-release-v1/sources/issue-1-gap-table.md",
      "LICENSE",
      "NOTICE",
      "THIRD_PARTY_NOTICES",
      "packages/tokens/fonts/OFL.txt",
      "packages/tokens/CHANGELOG.md",
      "packages/elements/CHANGELOG.md",
      "packages/styles/src/prose.css",
      "specs/001-a/verification.md",
      "specs/030-release-v1/verification.md",
    ]);
  });

  // 030 (research.md R-17): a spec directory may hold no verification.md (specs/003-base-styles has none), so it is
  // copied when present; every other release input must be in the repository.
  it("lets a spec's verification.md be absent, and no other release input of 030", () => {
    const set = configurationSet(["packages/tokens", "packages/styles"], ["specs/003-base-styles"], ["base.css"]);
    expect(set.filter((path) => mayBeAbsent(path)).slice(4)).toEqual(["specs/003-base-styles/verification.md"]);
    expect([".github/workflows", "gates/release", "LICENSE", "packages/styles/CHANGELOG.md", "specs/030-release-v1/sources/issue-1-gap-table.md"].filter((path) => set.includes(path) && !mayBeAbsent(path))).toHaveLength(5);
    expect([mayBeAbsent("specs/verification.md"), mayBeAbsent("specs/a/b/verification.md"), mayBeAbsent("specs/a/verification.mdx"), mayBeAbsent("xspecs/a/verification.md")]).toEqual([false, false, false, false]);
  });

  // Phase 2 review round 3 (O3-02): the spec dirs and the stylesheets default to none, so the set then holds no
  // verification.md and no stylesheet of packages/styles/src/ beyond the fixed entries.
  it("adds no spec verification.md and no stylesheet when none is given", () => {
    expect(configurationSet(["packages/tokens"])).toEqual(configurationSet(["packages/tokens"], [], []));
  });

  it("holds no built, generated, cached or installed Storybook directory, and not the exceptions file (made per root)", () => {
    const set = configurationSet([]);
    const outside = ["storybook/dist", "storybook/.generated", "storybook/.visual", "storybook/.cache", "storybook/node_modules", "storybook/test", "storybook/a11y-exceptions.json", "storybook"];
    expect(outside.filter((path) => set.includes(path))).toEqual([]);
    expect(set.filter((path) => path.startsWith("storybook/"))).toHaveLength(6);
  });

  // 005 research.md R-12: the element files the manifest gate and the element plants read; until the manifest
  // generator lands (phase 2), its script, configuration and manifest may be absent and are then not copied.
  // 006 research.md R-16: storybook/baselines may be absent too, before the first baselines are committed.
  it("lets only the manifest script, its configuration, the manifest and storybook/baselines be absent from the repository", () => {
    const set = configurationSet(["packages/tokens", "packages/elements"]);
    expect(set.filter((path) => mayBeAbsent(path))).toEqual([
      "packages/elements/scripts/manifest.ts",
      "packages/elements/custom-elements-manifest.config.mjs",
      "packages/elements/custom-elements.json",
      "storybook/baselines",
    ]);
    expect([mayBeAbsent("packages/elements/src"), mayBeAbsent("packages/elements/package.json"), mayBeAbsent("custom-elements.json")]).toEqual([false, false, false]);
  });
});

// 030 (research.md R-17, analysis C2): the pack-tree builder copies the root LICENSE and NOTICE into every package tree
// of a plant, and THIRD_PARTY_NOTICES into tokens and elements (the packages that ship it, R-04), unless the tree ships
// the file itself or the plant's omit.txt lists its tree path; so a plant holds no copy of a root file.
describe("licenceCopies and parseOmit (030 R-17)", () => {
  it("copies LICENSE and NOTICE into every package tree and THIRD_PARTY_NOTICES into tokens and elements, in package order", () => {
    expect(licenceCopies(["elements", "styles", "tokens", "other"], [], [])).toEqual([
      { from: "LICENSE", to: "packages/elements/LICENSE" },
      { from: "NOTICE", to: "packages/elements/NOTICE" },
      { from: "THIRD_PARTY_NOTICES", to: "packages/elements/THIRD_PARTY_NOTICES" },
      { from: "LICENSE", to: "packages/styles/LICENSE" },
      { from: "NOTICE", to: "packages/styles/NOTICE" },
      { from: "LICENSE", to: "packages/tokens/LICENSE" },
      { from: "NOTICE", to: "packages/tokens/NOTICE" },
      { from: "THIRD_PARTY_NOTICES", to: "packages/tokens/THIRD_PARTY_NOTICES" },
      { from: "LICENSE", to: "packages/other/LICENSE" },
      { from: "NOTICE", to: "packages/other/NOTICE" },
    ]);
  });

  it("copies no file the tree ships itself and none that omit.txt lists, by tree path", () => {
    expect(licenceCopies(["elements", "styles"], ["packages/elements/NOTICE", "packages/elements/dist/index.js", "packages/styles/LICENSE.md"], ["packages/styles/LICENSE", "packages/tokens/NOTICE", "LICENSE"])).toEqual([
      { from: "LICENSE", to: "packages/elements/LICENSE" },
      { from: "THIRD_PARTY_NOTICES", to: "packages/elements/THIRD_PARTY_NOTICES" },
      { from: "NOTICE", to: "packages/styles/NOTICE" },
    ]);
  });

  it("reads omit.txt as one tree path per line, trimmed, without blank lines and # comments; none without the file", () => {
    expect({ listed: parseOmit("packages/styles/LICENSE\n\n  # the tree leaves it out\n  packages/tokens/NOTICE  \r\n"), none: parseOmit(undefined) }).toEqual({
      listed: ["packages/styles/LICENSE", "packages/tokens/NOTICE"],
      none: [],
    });
  });
});

// The node_modules links of a plant root (research.md R-16): the root's node_modules and storybook/node_modules, the
// latter left out when the plant lists it in plant.json `unlinked` (the error-missing-dependencies plant).
describe("moduleLinks", () => {
  it("links node_modules and storybook/node_modules by default", () => {
    expect([moduleLinks(undefined), moduleLinks([])]).toEqual([
      ["node_modules", "storybook/node_modules"],
      ["node_modules", "storybook/node_modules"],
    ]);
  });

  it('leaves out only storybook/node_modules for unlinked ["storybook/node_modules"]', () => {
    expect(moduleLinks(["storybook/node_modules"])).toEqual(["node_modules"]);
  });
});

// The plan files the repository's exception entries name (research.md R-16, data-model.md § Exception): copied into an
// axe plant root with `exceptions: "repository"`, so the entries stay honoured there.
describe("exceptionPlans", () => {
  const entry = (plan: unknown, story = "a--b"): Record<string, unknown> => ({
    story,
    theme: "light",
    rule: "color-contrast-incomplete",
    selector: "td",
    reason: "r",
    sunset: "s",
    plan,
  });

  it("names no plan for no entries", () => {
    expect(exceptionPlans("[]")).toEqual([]);
  });

  it("names a plan once for two entries that name it, and each plan in the order of first naming", () => {
    const text = JSON.stringify([entry("specs/006-x/plan.md"), entry("specs/006-x/plan.md", "c--d"), entry("specs/001-y/plan.md")]);
    expect(exceptionPlans(text)).toEqual(["specs/006-x/plan.md", "specs/001-y/plan.md"]);
  });

  it.each([
    { name: "an absolute plan path", text: JSON.stringify([entry("/etc/plan.md")]), problem: /^a11y-exceptions\.json#0: plan \/etc\/plan\.md is not a path inside the root$/ },
    { name: "a plan path leaving the root", text: JSON.stringify([entry("specs/../../plan.md")]), problem: /^a11y-exceptions\.json#0: plan specs\/\.\.\/\.\.\/plan\.md is not a path inside the root$/ },
    { name: "a plan path that is the parent", text: JSON.stringify([entry("specs/x/plan.md"), entry("..")]), problem: /^a11y-exceptions\.json#1: plan \.\. is not a path inside the root$/ },
    { name: "text that is not JSON", text: "[", problem: /^a11y-exceptions\.json is not valid JSON/ },
    { name: "a file that is not a list", text: "{}", problem: /^a11y-exceptions\.json is not a list of exception entries$/ },
    { name: "an entry that is not an object", text: "[1]", problem: /^a11y-exceptions\.json#0 names no plan$/ },
    { name: "an entry without plan", text: JSON.stringify([{ story: "a--b" }]), problem: /^a11y-exceptions\.json#0 names no plan$/ },
    { name: "an entry with an empty plan", text: JSON.stringify([entry("specs/x/plan.md"), entry("")]), problem: /^a11y-exceptions\.json#1 names no plan$/ },
    { name: "an entry whose plan is not text", text: JSON.stringify([entry(3)]), problem: /^a11y-exceptions\.json#0 names no plan$/ },
  ])("fails the plant run on $name", ({ text, problem }) => {
    expect(() => exceptionPlans(text)).toThrow(problem);
  });

  it("keeps the JSON error of a file that is not JSON as the cause", () => {
    const error = (() => {
      try {
        exceptionPlans("[");
        return undefined;
      } catch (thrown) {
        return thrown as Error;
      }
    })();
    expect(error?.cause).toBeInstanceOf(SyntaxError);
  });

  it("accepts a plan path that only starts with two dots", () => {
    expect(exceptionPlans(JSON.stringify([entry("..plans/plan.md")]))).toEqual(["..plans/plan.md"]);
  });
});

// A plant root's storybook/a11y-exceptions.json (research.md R-16, data-model.md § Plant delta keys): [] unless the
// tree supplies one; with `exceptions: "repository"` the tree's entries, then the repository's, so a plant's own
// `#<index>` locations do not move.
describe("rootExceptions", () => {
  const own = { story: "p--own", theme: "dark", rule: "button-name", selector: "button", reason: "r", sunset: "s", plan: "specs/p/plan.md" };
  const repoEntry = { story: "base-styles--prose-document", theme: "light", rule: "color-contrast-incomplete", selector: "td", reason: "q", sunset: "t", plan: "specs/006/plan.md" };

  it("is an empty list when neither the tree nor the key supplies entries", () => {
    expect(rootExceptions(undefined, undefined)).toBe("[]\n");
  });

  it("keeps the tree's file byte for byte without the key", () => {
    const tree = '[ {"story":"x"} ]';
    expect(rootExceptions(tree, undefined)).toBe(tree);
  });

  it("appends the repository's entries after the tree's own, two-space JSON with a final newline", () => {
    const merged = rootExceptions(JSON.stringify([own]), JSON.stringify([repoEntry]));
    expect(merged).toBe(`${JSON.stringify([own, repoEntry], null, 2)}\n`);
  });

  it("holds the repository's entries alone when the tree supplies none", () => {
    expect(rootExceptions(undefined, JSON.stringify([repoEntry]))).toBe(`${JSON.stringify([repoEntry], null, 2)}\n`);
    expect(rootExceptions(undefined, "[]")).toBe("[]\n");
  });

  it.each([
    { name: "a tree file that is not JSON", tree: "[", repository: "[]", problem: /^the plant's storybook\/a11y-exceptions\.json is not a JSON list$/ },
    { name: "a tree file that is not a list", tree: "{}", repository: "[]", problem: /^the plant's storybook\/a11y-exceptions\.json is not a JSON list$/ },
    { name: "a repository file that is not JSON", tree: undefined, repository: "[", problem: /^the repository's storybook\/a11y-exceptions\.json is not a JSON list$/ },
    { name: "a repository file that is not a list", tree: "[]", repository: "null", problem: /^the repository's storybook\/a11y-exceptions\.json is not a JSON list$/ },
  ])("fails the plant run on $name with the key", ({ tree, repository, problem }) => {
    expect(() => rootExceptions(tree, repository)).toThrow(problem);
  });

  it("keeps the JSON error of a file that is not JSON as the cause", () => {
    const causes = [
      ["[", "[]"],
      [undefined, "["],
    ].map(([tree, repository]) => {
      try {
        rootExceptions(tree, String(repository));
        return undefined;
      } catch (thrown) {
        return (thrown as Error).cause;
      }
    });
    expect(causes.map((cause) => cause instanceof SyntaxError)).toEqual([true, true]);
  });
});

describe("nodeModulesLinks", () => {
  // 005 research.md R-12: lit is a dependency of @ocelle/elements only, so each package's own node_modules is linked
  // beside the root's.
  it("links the root node_modules and each package's own", () => {
    expect(nodeModulesLinks(["packages/tokens", "packages/elements"])).toEqual(["node_modules", "packages/tokens/node_modules", "packages/elements/node_modules"]);
    expect(nodeModulesLinks([])).toEqual(["node_modules"]);
  });
});

describe("carriesConfiguration", () => {
  it("names every gate configuration file a plant holds, anywhere in it", () => {
    const paths = [
      "plant.json",
      "tree/tsconfig.json",
      "tree/packages/tokens/tsconfig.build.json",
      "tree/eslint.config.ts",
      "tree/eslint.test.config.mjs",
      "tree/.eslintrc.json",
      "head/stylelint.config.js",
      "base/.stylelintrc",
      "tree/vitest.config.ts",
      "tree/vitest.mutation.config.ts",
      "tree/vitest.mutation.elements.config.ts",
      "tree/vite.config.mts",
      "tree/packages/elements/vitest.workspace.ts",
      "base/stryker.config.json",
      "base/stryker.elements.config.json",
      "base/stryker.conf.js",
      "tree/packages/tokens/src/x.ts",
      "tree/packages/tokens/package.json",
      "commits.txt",
      "tree/src/config.ts",
      "tree/src/tsconfig.ts",
    ];
    expect(carriesConfiguration(paths)).toEqual([
      "base/.stylelintrc",
      "base/stryker.conf.js",
      "base/stryker.config.json",
      "base/stryker.elements.config.json",
      "head/stylelint.config.js",
      "tree/.eslintrc.json",
      "tree/eslint.config.ts",
      "tree/eslint.test.config.mjs",
      "tree/packages/elements/vitest.workspace.ts",
      "tree/packages/tokens/tsconfig.build.json",
      "tree/tsconfig.json",
      "tree/vite.config.mts",
      "tree/vitest.config.ts",
      "tree/vitest.mutation.config.ts",
      "tree/vitest.mutation.elements.config.ts",
    ]);
  });

  it("names nothing in a plant of inputs only (only the control tsconfig)", () => {
    const inputs = ["plant.json", "tree/packages/tokens/src/x.ts", "commits.txt", "tree/packages/tokens/package.json"];
    expect(carriesConfiguration([...inputs, "tree/tsconfig.json"])).toEqual(["tree/tsconfig.json"]);
  });
});

describe("parseCommits", () => {
  it("reads the records of commits.txt: author, message, parent and merge", () => {
    const text =
      "author: Ada Example <ada@example.com>\n\nFirst\n\nSigned-off-by: Ada Example <ada@example.com>\n%%\n" +
      "author: Bob Example <bob@example.org>\nparent: 0\n\nSide\n%%\n" +
      "author: Ada Example <ada@example.com>\nmerge: 1 2\n\nMerge\n";
    expect(parseCommits(text)).toEqual([
      { author: "Ada Example <ada@example.com>", message: "First\n\nSigned-off-by: Ada Example <ada@example.com>" },
      { author: "Bob Example <bob@example.org>", message: "Side", parent: 0 },
      { author: "Ada Example <ada@example.com>", message: "Merge", merge: [1, 2] },
    ]);
  });

  it.each([
    { text: "", problem: "commits.txt holds no record" },
    { text: "\nNo header\n", problem: "record 1 has no author" },
    { text: "author: Ada <ada@example.com>\n", problem: "record 1 has no message" },
    { text: "author: Ada <ada@example.com>\n\n  \n", problem: "record 1 has no message" },
    { text: "author: Ada\n\nm\n", problem: "record 1: author must be Name <email>" },
    { text: "author: Ada <ada@example.com>\ncolour: red\n\nm\n", problem: "record 1: unknown header colour" },
    { text: "author: A <a@example.com>\n\nm\n%%\nauthor: A <a@example.com>\nparent: 2\n\nm\n", problem: "record 2: parent 2 is not an earlier record" },
    { text: "author: A <a@example.com>\nparent: x\n\nm\n", problem: "record 1: parent x is not an earlier record" },
    { text: "author: A <a@example.com>\n\nm\n%%\nauthor: A <a@example.com>\nmerge: 1 2\n\nm\n", problem: "record 2: merge 1 2 must name two different earlier records" },
    { text: "author: A <a@example.com>\n\nm\n%%\nauthor: A <a@example.com>\nmerge: 1 1\n\nm\n", problem: "record 2: merge 1 1 must name two different earlier records" },
    { text: "author: A <a@example.com>\n\nm\n%%\nauthor: A <a@example.com>\nmerge: 1\n\nm\n", problem: "record 2: merge 1 must name two different earlier records" },
    { text: "author: A <a@example.com>\nmerge: 0 0\n\nm\n", problem: "record 1: merge 0 0 must name two different earlier records" },
  ])("rejects $text", ({ text, problem }) => {
    expect(() => parseCommits(text)).toThrow(problem);
  });
});

// Plant deltas (002 contracts/gates.md § Configuration set, *Plant deltas*; data-model.md § Token overrides,
// § Contrast pair): a plant states its change of the token source, the pair list or the generator in delta.json, by
// key, never as a copy or a line-based patch. These are the pure parts; gates/test/integration/plant-repo.test.ts
// builds plants with them.
describe("parseDelta", () => {
  it("reads each part of a delta: token overrides, pair changes by key, the closed pair list replacement and the wrapped generator", () => {
    const delta = {
      tokens: [{ token: "color-ink-muted", light: "#6B655A" }, { add: { name: "radius-4", group: "shape", value: "4px" } }, { remove: "size-dot" }],
      pairs: [
        { key: ["light", "color-ink-muted", "color-inset"], set: { figure: "4.27" } },
        { key: ["dark", "color-ink", "color-sheet"], remove: true },
        { add: { theme: "light", fg: "color-ink", bg: "color-overlay", kind: "text", figure: "1", status: "checked", source: "computed" } },
      ],
      generator: "wrapped",
    };
    expect(parseDelta(JSON.stringify(delta))).toEqual(delta);
    expect(parseDelta('{"pairsList":"empty"}')).toEqual({ pairsList: "empty" });
    expect(parseDelta('{"pairsList":"not-json"}')).toEqual({ pairsList: "not-json" });
    expect(parseDelta('{"tokens":[],"pairsList":"empty","generator":"wrapped"}')).toEqual({ tokens: [], pairsList: "empty", generator: "wrapped" });
    expect(parseDelta("{}")).toEqual({});
    expect(parseDelta('{"exceptions":"repository"}')).toEqual({ exceptions: "repository" });
  });

  // 005 research.md R-06, R-12: the committed custom-elements manifest is in the configuration set, so the manifest
  // gate's breaking plant break-missing removes it by the closed delta part `manifest: "absent"`.
  it('reads manifest "absent", the one value of the manifest part, beside the other parts', () => {
    expect(parseDelta('{"manifest":"absent"}')).toEqual({ manifest: "absent" });
    expect(parseDelta('{"tokens":[],"manifest":"absent"}')).toEqual({ tokens: [], manifest: "absent" });
  });

  it.each([
    { text: "{", problem: /^delta\.json is not valid JSON/ },
    { text: "[]", problem: /^delta\.json is not an object$/ },
    { text: "null", problem: /^delta\.json is not an object$/ },
    { text: '{"tokenz":[]}', problem: /^delta\.json: unknown key tokenz$/ },
    { text: '{"tokens":{}}', problem: /^delta\.json: tokens must be a list of token overrides$/ },
    { text: '{"tokens":[{"token":1}]}', problem: /^delta\.json: tokens\[0\] is not a token override$/ },
    { text: '{"tokens":[{"add":{"group":"shape"}}]}', problem: /^delta\.json: tokens\[0\] is not a token override$/ },
    { text: '{"tokens":[{"remove":"a"},{"remove":2}]}', problem: /^delta\.json: tokens\[1\] is not a token override$/ },
    { text: '{"tokens":[3]}', problem: /^delta\.json: tokens\[0\] is not a token override$/ },
    { text: '{"pairs":"x"}', problem: /^delta\.json: pairs must be a list of pair changes$/ },
    { text: '{"pairs":[{"key":["light","a"],"set":{}}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[{"key":["light","a",3],"set":{}}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[{"key":["light","a","b"]}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[{"key":["light","a","b"],"set":[]}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[{"key":["light","a","b"],"remove":false}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[{"key":["light","a","b"],"set":{},"remove":true}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[{"add":"x"}]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    { text: '{"pairs":[null]}', problem: /^delta\.json: pairs\[0\] is not a pair change$/ },
    // pairsList is closed (operator decision R1-01 (c)): only "empty" or "not-json", never with pairs, and the free-text
    // pairsText of round 1 is a part the contract does not name.
    { text: '{"pairsList":"[]\\n"}', problem: /^delta\.json: pairsList must be "empty" or "not-json"$/ },
    { text: '{"pairsList":"Empty"}', problem: /^delta\.json: pairsList must be "empty" or "not-json"$/ },
    { text: '{"pairsList":""}', problem: /^delta\.json: pairsList must be "empty" or "not-json"$/ },
    { text: '{"pairsList":1}', problem: /^delta\.json: pairsList must be "empty" or "not-json"$/ },
    { text: '{"pairsList":null}', problem: /^delta\.json: pairsList must be "empty" or "not-json"$/ },
    { text: '{"pairsList":["empty"]}', problem: /^delta\.json: pairsList must be "empty" or "not-json"$/ },
    { text: '{"pairs":[],"pairsList":"empty"}', problem: /^delta\.json: pairs and pairsList exclude each other$/ },
    { text: '{"pairs":[{"key":["light","a","b"],"remove":true}],"pairsList":"not-json"}', problem: /^delta\.json: pairs and pairsList exclude each other$/ },
    { text: '{"pairsText":"[]\\n"}', problem: /^delta\.json: unknown key pairsText$/ },
    { text: '{"pairsList":"empty","pairsText":"[]\\n"}', problem: /^delta\.json: unknown key pairsText$/ },
    { text: '{"generator":"real"}', problem: /^delta\.json: generator must be "wrapped"$/ },
    // exceptions is closed (research.md R-16): only "repository".
    { text: '{"exceptions":"plant"}', problem: /^delta\.json: exceptions must be "repository"$/ },
    { text: '{"exceptions":true}', problem: /^delta\.json: exceptions must be "repository"$/ },
    { text: '{"exceptions":["repository"]}', problem: /^delta\.json: exceptions must be "repository"$/ },
    { text: '{"manifest":"missing"}', problem: /^delta\.json: manifest must be "absent"$/ },
    { text: '{"manifest":true}', problem: /^delta\.json: manifest must be "absent"$/ },
    { text: '{"manifest":null}', problem: /^delta\.json: manifest must be "absent"$/ },
  ])("rejects $text", ({ text, problem }) => {
    expect(() => parseDelta(text)).toThrow(problem);
  });
});

describe("treeProblems", () => {
  const src = "packages/tokens/src";

  it("accepts a tree of other files, and none", () => {
    expect([treeProblems(["packages/elements/src/x.ts"], undefined, []), treeProblems([], { tokens: [] }, [])]).toEqual([[], []]);
  });

  it("rejects the token source and the pair list in tree/, whatever the delta", () => {
    expect(treeProblems([`${src}/source.ts`, "packages/tokens/contrast/pairs.json"], { generator: "wrapped" }, [])).toEqual([
      "tree/ holds packages/tokens/src/source.ts; a plant changes the token source by delta.json tokens",
      "tree/ holds packages/tokens/contrast/pairs.json; a plant changes the pair list by delta.json pairs",
      'delta.json sets generator "wrapped" but tree/ holds no packages/tokens/src/generate.ts',
    ]);
  });

  it("accepts generate.ts only with a wrapped generator, and needs it then", () => {
    expect(treeProblems([`${src}/generate.ts`], undefined, [])).toEqual(['tree/ holds packages/tokens/src/generate.ts without generator "wrapped" in delta.json']);
    expect(treeProblems([`${src}/generate.ts`], {}, [])).toEqual(['tree/ holds packages/tokens/src/generate.ts without generator "wrapped" in delta.json']);
    expect(treeProblems([`${src}/generate.ts`], { generator: "wrapped" }, [])).toEqual([]);
    expect(treeProblems([], { generator: "wrapped" }, [])).toEqual(['delta.json sets generator "wrapped" but tree/ holds no packages/tokens/src/generate.ts']);
  });

  it('rejects the committed manifest in tree/ when the delta removes it, and accepts it otherwise (005 R-06)', () => {
    const manifest = "packages/elements/custom-elements.json";
    expect([treeProblems([manifest], undefined, []), treeProblems([manifest], {}, []), treeProblems(["packages/elements/src/x.ts"], { manifest: "absent" }, [])]).toEqual([[], [], []]);
    expect(treeProblems([manifest], { manifest: "absent" }, [])).toEqual([`tree/ holds ${manifest} and delta.json removes it with manifest "absent"`]);
  });

  it("accepts overrides.ts only when the delta has no tokens part", () => {
    expect([treeProblems([`${src}/overrides.ts`], undefined, []), treeProblems([`${src}/overrides.ts`], { pairs: [] }, [])]).toEqual([[], []]);
    expect(treeProblems([`${src}/overrides.ts`], { tokens: [] }, [])).toEqual(["tree/ holds packages/tokens/src/overrides.ts and delta.json has tokens; one of them sets the overrides"]);
  });
});

// 006 research.md R-11 (PLAN-FRESH-2-003): a plant edits or removes a repository baseline by delta.json `baselines`,
// applied to the current file, and never holds a copy of one in its tree/.
describe("parseDelta: baselines (006 research.md R-11)", () => {
  it("reads a list of baseline edits, one-pixel, reencode and remove", () => {
    const baselines = [
      { file: "tokens--colour.light.png", edit: "one-pixel" },
      { file: "tokens--colour.dark.png", edit: "reencode" },
      { file: "tokens--type.light.png", edit: "remove" },
    ];
    expect(parseDelta(JSON.stringify({ baselines }))).toEqual({ baselines });
    expect(parseDelta('{"baselines":[]}')).toEqual({ baselines: [] });
  });

  it.each([
    { text: '{"baselines":{}}', problem: /^delta\.json: baselines must be a list of baseline edits$/ },
    { text: '{"baselines":[{"file":"a--b.light.png","edit":"blur"}]}', problem: /^delta\.json: baselines\[0\] is not a baseline edit \(a file and one-pixel, reencode or remove\)$/ },
    { text: '{"baselines":[{"file":"a--b.light.png","edit":"remove"},{"edit":"remove"}]}', problem: /^delta\.json: baselines\[1\] is not a baseline edit/ },
    { text: '{"baselines":[{"file":"","edit":"remove"}]}', problem: /^delta\.json: baselines\[0\] is not a baseline edit/ },
    { text: '{"baselines":[{"file":1,"edit":"remove"}]}', problem: /^delta\.json: baselines\[0\] is not a baseline edit/ },
    { text: '{"baselines":[{"file":"a--b.light.png","edit":"remove","extra":1}]}', problem: /^delta\.json: baselines\[0\] is not a baseline edit/ },
    { text: '{"baselines":["a--b.light.png"]}', problem: /^delta\.json: baselines\[0\] is not a baseline edit/ },
    { text: '{"baselines":[{"file":"a--b.light.png","edit":"remove"},{"file":"a--b.light.png","edit":"one-pixel"}]}', problem: /^delta\.json: baselines lists a--b\.light\.png twice$/ },
  ])("rejects $text", ({ text, problem }) => {
    expect(() => parseDelta(text)).toThrow(problem);
  });
});

describe("treeProblems: repository baselines (006 research.md R-11)", () => {
  const repository = ["tokens--colour.light.png", "tokens--colour.dark.png"];

  it("refuses a tree/ file under storybook/baselines/ whose name the repository's storybook/baselines/ holds", () => {
    expect(treeProblems(["storybook/baselines/tokens--colour.dark.png", "storybook/baselines/own--a.light.png", "storybook/stories/own.stories.ts"], undefined, repository)).toEqual([
      "tree/ holds storybook/baselines/tokens--colour.dark.png; a plant changes a repository baseline by delta.json baselines",
    ]);
    expect(treeProblems(["storybook/baselines/own--a.light.png", "x/storybook/baselines/tokens--colour.dark.png"], undefined, repository)).toEqual([]);
  });

  it("refuses a delta.json baseline edit of a file the repository does not hold", () => {
    expect(treeProblems([], { baselines: [{ file: "tokens--colour.light.png", edit: "one-pixel" }, { file: "gone--story.light.png", edit: "remove" }] }, repository)).toEqual([
      "delta.json baselines: gone--story.light.png is not a repository baseline",
    ]);
    expect(treeProblems([], { baselines: [{ file: "tokens--colour.light.png", edit: "remove" }] }, [])).toEqual(["delta.json baselines: tokens--colour.light.png is not a repository baseline"]);
  });
});

describe("editBaseline (006 research.md R-11)", () => {
  /** A PNG file of a 3 × 2 image with distinct pixels, written by pngjs with the given options. */
  function source(options: Record<string, number>): Buffer {
    const png = new PNG({ width: 3, height: 2 });
    for (let at = 0; at < 6; at += 1) png.data.set([at * 40, 200 - at * 30, (at * 77) % 256, 255], at * 4);
    return PNG.sync.write(png, options);
  }
  const pixels = (file: Uint8Array): number[][] => {
    const data = PNG.sync.read(Buffer.from(file)).data;
    return Array.from({ length: data.length / 4 }, (_, at) => [...data.subarray(at * 4, at * 4 + 4)]);
  };

  it("one-pixel: inverts the RGB channels of the pixel at (0, 0) only, alpha kept", () => {
    const before = pixels(source({ deflateLevel: 6 }));
    const after = pixels(editBaseline(source({ deflateLevel: 6 }), "one-pixel"));
    expect(after[0]).toEqual([255, 55, 255, 255]);
    expect(before[0]).toEqual([0, 200, 0, 255]);
    expect(after.slice(1)).toEqual(before.slice(1));
  });

  it("one-pixel: writes the normalised encoding (RGBA, deflate level 9, filter 4)", () => {
    const edited = editBaseline(source({ deflateLevel: 1 }), "one-pixel");
    const png = PNG.sync.read(edited);
    expect(edited.equals(PNG.sync.write(png, { colorType: 6, inputColorType: 6, bitDepth: 8, deflateLevel: 9, filterType: 4 }))).toBe(true);
  });

  it("reencode: the same pixels in other bytes (deflate level 1, zlib's default strategy)", () => {
    const normalised = source({ colorType: 6, inputColorType: 6, bitDepth: 8, deflateLevel: 9, filterType: 4 });
    const edited = editBaseline(normalised, "reencode");
    expect(pixels(edited)).toEqual(pixels(normalised));
    expect(edited.equals(normalised)).toBe(false);
    expect(edited.equals(PNG.sync.write(PNG.sync.read(normalised), { colorType: 6, inputColorType: 6, bitDepth: 8, deflateLevel: 1, deflateStrategy: 0, filterType: 4 }))).toBe(true);
  });

  it("reencode: refuses a baseline it would write with the same bytes", () => {
    const levelOne = source({ colorType: 6, inputColorType: 6, bitDepth: 8, deflateLevel: 1, deflateStrategy: 0, filterType: 4 });
    expect(() => editBaseline(levelOne, "reencode")).toThrow("delta.json baselines: reencode gives the baseline's own bytes");
  });
});

describe("checkWrapper", () => {
  it.each([
    'export * from "./generate.real.ts";\n',
    "import x from './y.ts';\nexport * from './generate.real.ts'\nexport const a = 1;\n",
    'export * from "./generate.real.ts"; // the real generator\n',
  ])("accepts a wrapper that re-exports the real generator: %j", (text) => {
    expect(() => {
      checkWrapper(text);
    }).not.toThrow();
  });

  it.each([
    "export const css = 1;\n",
    'export * from "./generate.ts";\n',
    'export { css } from "./generate.real.ts";\n',
    '// export * from "./generate.real.ts";\n',
  ])("rejects a wrapper that does not: %j", (text) => {
    expect(() => {
      checkWrapper(text);
    }).toThrow('packages/tokens/src/generate.ts of a wrapped generator must re-export the real one: export * from "./generate.real.ts"');
  });
});

describe("applyPairChanges", () => {
  const a = { theme: "light", fg: "color-a", bg: "color-b", kind: "text", figure: "5.0", status: "checked", source: "computed" };
  const b = { ...a, theme: "dark" };
  const c = { ...a, fg: "color-c" };
  const text = `[\n  ${JSON.stringify(a)},\n  ${JSON.stringify(b)},\n  ${JSON.stringify(c)}\n]\n`;
  const list = (...entries: object[]): string => `[\n${entries.map((e) => `  ${JSON.stringify(e)}`).join(",\n")}\n]\n`;

  it("sets fields of the entry with the key, keeping its place, and writes one entry per line", () => {
    expect(applyPairChanges(text, [{ key: ["dark", "color-a", "color-b"], set: { figure: "4.27", status: "excluded", reason: "r" } }])).toBe(
      list(a, { ...b, figure: "4.27", status: "excluded", reason: "r" }, c),
    );
  });

  it("removes the entry with the key and appends an added entry, in the order of the changes", () => {
    const d = { ...a, fg: "color-d" };
    expect(applyPairChanges(text, [{ add: d }, { key: ["light", "color-a", "color-b"], remove: true }, { key: ["light", "color-d", "color-b"], set: { figure: "1" } }])).toBe(
      list(b, c, { ...d, figure: "1" }),
    );
  });

  it("writes an empty list as []", () => {
    expect(applyPairChanges(list(a), [{ key: ["light", "color-a", "color-b"], remove: true }])).toBe("[]\n");
  });

  it("returns the list rewritten one entry per line when there is no change", () => {
    expect(applyPairChanges(JSON.stringify([a, b]), [])).toBe(list(a, b));
  });

  it.each([
    { key: ["light", "color-x", "color-b"], problem: "delta.json pairs: key light/color-x/color-b matches no entry" },
    { key: ["sepia", "color-a", "color-b"], problem: "delta.json pairs: key sepia/color-a/color-b matches no entry" },
    { key: ["light", "color-a", "color-x"], problem: "delta.json pairs: key light/color-a/color-x matches no entry" },
  ])("fails naming a key that matches no entry: $key", ({ key, problem }) => {
    expect(() => applyPairChanges(text, [{ key: key as [string, string, string], remove: true }])).toThrow(problem);
    expect(() => applyPairChanges(text, [{ key: key as [string, string, string], set: {} }])).toThrow(problem);
  });

  it("fails naming a key that matches two entries", () => {
    expect(() => applyPairChanges(list(a, b, a), [{ key: ["light", "color-a", "color-b"], set: {} }])).toThrow("delta.json pairs: key light/color-a/color-b matches 2 entries");
  });

  it("keeps the JSON errors of delta.json and pairs.json as their causes", () => {
    const cause = (run: () => unknown): unknown => {
      try {
        run();
        return undefined;
      } catch (thrown) {
        return (thrown as Error).cause;
      }
    };
    expect([cause(() => parseDelta("{")), cause(() => applyPairChanges("{", []))].map((c) => c instanceof SyntaxError)).toEqual([true, true]);
  });

  it("fails on a pair list that is not a JSON list", () => {
    expect(() => applyPairChanges("{", [])).toThrow(/^pairs\.json is not valid JSON/);
    expect(() => applyPairChanges("{}", [])).toThrow("pairs.json is not a list");
  });
});

describe("overridesText", () => {
  it("writes an overrides.ts that exports the overrides, one per line from line 5", () => {
    expect(overridesText([{ token: "color-ink-muted", light: "#6B655A" }, { add: { name: "radius-4", group: "shape", value: "4px" } }])).toBe(
      [
        "// Token overrides written by the plant runner from the plant's delta.json (002 contracts/gates.md § Plant deltas).",
        'import type { TokenOverride } from "./generate.ts";',
        "",
        "export const overrides: readonly TokenOverride[] = [",
        '  {"token":"color-ink-muted","light":"#6B655A"},',
        '  {"add":{"name":"radius-4","group":"shape","value":"4px"}},',
        "];",
        "",
      ].join("\n"),
    );
  });

  it("writes an empty list", () => {
    expect(overridesText([]).split("\n").slice(3)).toEqual(["export const overrides: readonly TokenOverride[] = [", "];", ""]);
  });
});

// Op 023 (#60, plan.md *Plant form*): a tracked-tree plant holds the markers @SANDBOX_ROOT@ and @SANDBOX_HOME_USER@,
// which the builder expands to the sandbox paths, built here at run time, byte for byte in any file.
describe("expandMarkers (op 023)", () => {
  const root = "/" + "root";
  const home = "/" + "home/user";

  it("replaces every marker, several on one line, and keeps every other byte, placeholders and non-text bytes included", () => {
    const text = "a @SANDBOX_ROOT@/.local x @SANDBOX_HOME_USER@/ocelle-components @SANDBOX_ROOT@/b\n<pnpm store> <repo> <home>/.cache\n";
    const binary = Buffer.concat([Buffer.from([0, 255, 10]), Buffer.from("@SANDBOX_ROOT@/c"), Buffer.from([200, 0])]);
    expect({
      text: expandMarkers(Buffer.from(text)).toString("utf8"),
      binary: [...expandMarkers(binary)],
      none: expandMarkers(Buffer.from("SANDBOX_ROOT @SANDBOX_ROOT @SANDBOX_HOME@/x\n")).toString("utf8"),
    }).toEqual({
      text: `a ${root}/.local x ${home}/ocelle-components ${root}/b\n<pnpm store> <repo> <home>/.cache\n`,
      binary: [0, 255, 10, ...Buffer.from(`${root}/c`), 200, 0],
      none: "SANDBOX_ROOT @SANDBOX_ROOT @SANDBOX_HOME@/x\n",
    });
  });
});
