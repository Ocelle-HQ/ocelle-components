# Gates

Every merge gate of this repository (FR-020): what it checks, how to run it, the check it reports on pull requests,
and the planted defects that prove it can fail (FR-025). The contracts are in
`specs/001-repository-foundation/contracts/` (`gate-cli.md`, `plants.md`, `ci-checks.md`).

## How a gate runs

Each gate is `pnpm run gate:<id>` from the repository root, backed by `gates/bin/<id>.ts`, with one exit contract:

| Exit | Meaning |
|---|---|
| 0 | checked, nothing found (one summary line) |
| 1 | defects found: one line per finding, `<location>: <gate-id>: <rule>: <message>`, then a summary |
| 2 | could not run (missing tool or browser, unreadable or unparsable input, invalid configuration): one line naming the cause and the fix |

Every gate but the plant job takes `--root <dir>`, which sets the repository root and the tool's working directory
and changes nothing else. The registry of gates is `gates/gates.json`; the FR-020 list is in `gates/lib/registry.ts`.

## The gates

| Gate id | Check (CI) | Command | Checks (FR-028) | Plants (`gates/plants/<id>/`) |
|---|---|---|---|---|
| `typecheck` | Typecheck | `pnpm run gate:typecheck` | repository TypeScript, strict mode | implicit `any` in package source, gate source and element test code; pass: a strict file, an excluded fixture; breaking: a missing `/// <reference>` (TS6053) |
| `lint` | Code lint | `pnpm run gate:lint` | repository TypeScript (ESLint, `strictTypeChecked`) | a floating promise in package source and gate source; pass: a voided promise, an excluded fixture; breaking: a file that does not parse |
| `style-lint` | Style lint | `pnpm run gate:style-lint` | the styles of FR-024 (token-only), and since 002 every `var(--ocelle-…)` reference to a name that is neither a token of `packages/tokens/src/source.ts` nor a custom property `packages/elements/custom-elements.json` declares (exact name; 002 FR-010); in `packages/styles/**/*.css` a line height must be an `--ocelle-line-height-*` token or a CSS-wide keyword, and a `font` shorthand there must state one (003 FR-002); since 005 `scale` takes only the bare numbers `-1` and `1`, and any function in its value is raw, and the unit `lh` passes only as `1lh`, as the whole value or once per `calc()` expression as an operand of `+` or `-` beside an `--ocelle-*` token, and `aspect-ratio` takes only the bare number `1` as its whole value (005 R-03); since 013 `grid-template-columns` takes the tracks `fit-content(<percentage>)` and `minmax(0, <flex>)` (013 R-10), with no other argument, nothing nested and no `repeat()`; and `transform` takes `translateX(<percentage>)`, in a rule or in `@keyframes`, and `animation-iteration-count` a bare positive integer, one per comma-separated item (013 R-10, the progress sweep), any other translate, function or number staying raw; since 009 the arguments of `linear-gradient()` are classified as at the top level of a value, and every other gradient function is raw whole (009 contracts/gates.md) | a raw value in an element `css` template, in stylesheets of `elements/src`, `styles/src` and `styles/` outside `src/`, one per FR-024 reject class; a misspelt token (`var(--ocelle-color-canvs)`), a misspelt element property (`var(--ocelle-button-gpa)`); the six `packages/styles` line-height fail plants (`fail-styles-literal-line-height`, `fail-styles-percent-line-height`, `fail-styles-calc-line-height`, `fail-styles-normal-line-height`, `fail-styles-font-without-line-height`, `fail-styles-other-token-line-height`); the three `scale` fail plants (`fail-scale-factor`, `fail-scale-length`, `fail-scale-calc`); the four `lh` fail plants (`fail-lh-multiple`, `fail-lh-multiple-calc`, `fail-lh-calc-factor`, `fail-lh-calc-twice`); the two `aspect-ratio` fail plants (`fail-aspect-ratio-other` with `aspect-ratio: 2`, `fail-aspect-calc` with `aspect-ratio: calc(2)`); the two grid-track fail plants (`fail-fit-content-length` with `fit-content(200px)`, `fail-minmax-auto` with `minmax(auto, 50%)`); the two sweep fail plants (`fail-translate-length` with `translateX(8px)`, `fail-iteration-count-fraction` with `animation-iteration-count: 2.5`); pass: the ten allowed values (nine in `styles/src`; the unitless line height, `pass-line-height`, in `elements/src`), `pass-styles-line-height-token`, `pass-scale-mirror` (`scale: -1 1`), `pass-one-line` (`block-size: 1lh`), `pass-one-line-calc` (`padding-block: calc((var(--ocelle-icon-size) - 1lh) / 2)`), `pass-aspect-square` (`aspect-ratio: 1`), `pass-grid-fit-content` (`grid-template-columns: fit-content(50%) minmax(0, 1fr)`), `pass-translate-percentage` (`transform: translateX(-175%)` and `translateX(175%)` in `@keyframes`), `pass-iteration-count` (`animation-iteration-count: 3`), a story, element test code, token definitions, real tokens, a declared element property; the four gradient fail plants (`fail-gradient-hex`, `fail-gradient-angle`, `fail-gradient-length`, `fail-radial-gradient`) and `pass-linear-gradient-tokens`; breaking: a stylesheet that does not parse, an element property with a token's full name |
| `unit-tests` | Unit tests | `pnpm run gate:unit-tests` (`pnpm test`) | every test file | a failing test in `tokens`, `styles`, a colocated test, `gates`, and `elements` in Chromium; pass: a passing test alone in each project, a failing fixture not run; breaking: a file that throws while loading, no test file |
| `test-lint` | Test lint | `pnpm run gate:test-lint` | all test code (FR-010) | the seven FR-010 patterns of SC-004, an assertion-free colocated element test and gate test; pass: a real assertion, an excluded fixture; breaking: a file that does not parse |
| `mutation` | Mutation testing | `pnpm run gate:mutation -- --base <sha>` | changed package source and gate source lines, and since 002 `storybook/scripts/`, `storybook/.storybook/` and `storybook/stories/` (not `*.stories.ts`); since 005 the changed files are split by configuration: element source (`packages/elements/src/**`) runs under `stryker.elements.config.json` (the in-process `elements` project alone), every other file under `stryker.config.json`, one Stryker run per non-empty group, results merged (005 research.md R-12), the 007 report lines of both runs too | an unchecked covered line, a line no test runs, a record without a reason, `// Stryker disable all`, a survivor in gate source, `fail-element-source-survivor`, `fail-element-source-no-coverage` (a new element module no test imports; Stryker's browser-mode runner reports its mutant `Survived`, the node projects `NoCoverage`), `fail-mixed-survivors` (a gate-source and an element-source survivor, both reported); pass: a fully checked change (no report line), a reasoned record (listed), a test-only change, a `CompileError`-only change (its `compile-error` report line), a type-only change (its `zero-mutants` report line, on a real Stryker run with no mutant), `pass-element-source`; breaking: a `--base` that does not resolve (the plant's `plant.json` `base`), a failed dry run, a failed dry run of a type-only change with no mutant. Report lines, not findings (007): `timeout`, `compile-error` and `zero-mutants` lines and their counts in the summary, the lines of both runs in the changed files' order |
| `csp` | Content security | `pnpm --filter "./packages/*" -r build && pnpm run gate:csp` | built output of the three packages only (`packages/*/dist/`); since 006 (FR-020) no Storybook file | each FR-021 construct, a `style` attribute after a newline, `<svg/onload=>`, `(0, eval)(s)`; pass: `<script src>`, `setTimeout(fn, 0)`, `retrieval(x)`, `isFunction(x)`, an inline script in source, `pass-storybook-out-of-scope` (an inline script in `storybook/dist/index.html` and a `style` attribute in a story's markup, outside the scope); breaking: a `.js` file that does not parse |
| `prefix` | Prefix | `pnpm -r build && pnpm run gate:prefix` | package source, test code and built output of the three packages; since 002 the Storybook workspace (below); a font declaration is matched across lines, up to its `;` or `}`, and reported at the line where it starts (006 research.md R-10) | `<sk-button>`, `<SK-Button>`, `--sk-color` in test code, an `sk-select` event in `dist/`, `monospace`, `Menlo`, `Menlo, monospace` in `storybook/.generated/swatches.css`, `fail-storybook-html-multiline-monospace` (a `font-family:` in an inline `<style>` of `storybook/dist/iframe.html` whose value ends in `monospace` on the next line); pass: `task-list`, `desk-row`, `--risk-level`, a name outside the packages; breaking: invalid UTF-8 |
| `config-copies` | Story config copies | `pnpm run gate:config-copies` | the two story configuration copies (FR-006) | one setting differs, a narrowed `test_pathspec`; pass: equal copies; breaking: a copy missing |
| `pins` | Install and pins | `pnpm run gate:pins` | manifests, lockfile, version pins, `pnpm-workspace.yaml`; an `allowBuilds` entry set to `true` is a finding unless it is one of the two approved install scripts, `rs-module-lexer@2.9.0` and `fsevents@2.3.3` (005 research.md R-16, operator decision 2026-11-10), each at its one version. Residual risks: on a platform without a native binding, `rs-module-lexer`'s script would `npm install` its wasm fallback outside the lockfile and the release-age policy (Linux, macOS and Windows have bindings); on macOS an install compiles `fsevents` with `node-gyp`, which needs a C/C++ toolchain and may fetch Node's headers from nodejs.org. The `fsevents` script runs only on macOS, where the repository has no runner, so its run is unverified | every pins fail plant of `contracts/plants.md` (lockfile, ranges, `workspace:` forms, version pins, release age, install scripts, hoisting), with `fail-allow-builds-unpinned-approval` (`rs-module-lexer: true`), `fail-allow-builds-unpinned-fsevents` (`fsevents: true`) and `fail-allow-builds-other-version` (`"rs-module-lexer@2.9.1": true`); pass: a matching workspace with `workspace:0.0.0`, and `pass-approved-build` (the two approved entries); breaking: a `package.json` that is not JSON |
| `signoff` | Sign-off | `pnpm run gate:signoff -- --range <base>..<head>` | the commits of the pull request (FR-023) | no trailer, a mismatched trailer; pass: an agent signing off itself, an unsigned merge; breaking: an empty range |
| `contrast` | Contrast | `pnpm run gate:contrast` | since 002: every pair of `packages/tokens/contrast/pairs.json` in both themes (WCAG 2.x, from the token values the root's generator resolves): its recorded figure at the figure's precision, its threshold (text 4.5:1, non-text 3:1, unrounded; disabled ink exempt), and the required pairs derived from the intended grounds of `packages/tokens/src/source.ts` (002 FR-016, FR-017, FR-021); `--print` lists the required pairs with their ratios | `text-below-threshold`, `non-text-below-threshold`, `figure-mismatch`, `unknown-token`, `missing-required-pair`, `excluded-without-reason`, `required-pair-excluded`, `not-opaque`; pass: `repository-values`, `exempt-disabled-ink`; breaking: `empty-list`, `unparsable-list`, `source-throws`, `exempt-not-disabled-ink` |
| `brand-rules` | Brand rules | `pnpm run gate:brand-rules` | since 002: rules (a) to (g) of 002 FR-019 on the token source, the stylesheet the root's generator makes from it and the excluded ochre pair of the pair list: no monospace font token, `color-link` apart from `color-accent` and at 4.5:1 on canvas and sheet, the closed radius set, decorative rules below 3:1, dark chrome, reduced motion at 0ms for every motion duration of the token source (012 changed 002's rule (f), which named two) except a token whose name ends in `-delay` and that carries `delay: true`, with every motion duration a literal `<number>ms` value (a misplaced marker or a non-`ms` motion duration is a finding; 012 plan decision 29, phase 4 round 2), nothing that defeats forced colours | `a-monospace`, `b-link-equals-accent`, `b-ochre-pair-not-excluded`, `c-extra-radius`, `c-wrong-value`, `d-rule-as-boundary`, `e-light-chrome`, `f-motion-not-zero`, `f-motion-spin-missing`, `f-delay-marker-misplaced`, `f-motion-not-ms`, `g-forced-colours-override`; pass: `repository-values`, `g-system-colour-mapping`; breaking: `source-throws`, `generator-throws`, `source-invalid` |
| `manifest` | Custom-elements manifest | `pnpm run gate:manifest` | since 005 (#17, the first element feature; FR-009): the committed `packages/elements/custom-elements.json` (module paths and references are the shipped `dist/<p>.js` files, and each element has a `custom-element-definition` export) against the manifest `packages/elements/scripts/manifest.ts` generates from `packages/elements/src/ocelle-*.ts` (the analyzer `@custom-elements-manifest/analyzer` 0.11.0 in process, then normalised), key order aside: a `stale` finding per differing element member (`<element>.<kind>.<name>`), per element in one manifest only, or one for the whole file; a `no-description` finding at the element's module per public property, attribute, event, slot, CSS part or CSS custom property without a description; exit 2 when the manifest is missing or not JSON, no element module can be analysed, or a module reference cannot be mapped to a shipped `dist/` module (`manifest: could not run: <module>: reference "<reference>" …`) | `fail-stale-property`, `fail-lost-attribute`, `fail-undescribed-property`, `fail-undescribed-attribute`, `fail-undescribed-event`, `fail-undescribed-slot`, `fail-undescribed-css-part`, `fail-undescribed-css-property`, `fail-source-path`, `fail-no-definition`; pass: `pass-repository`, `pass-reordered`; breaking: `break-not-json`, `break-missing`, `break-outside-reference` |
| `storybook-build` | Storybook build | `pnpm run gate:storybook-build` | since 006 (FR-001, FR-002): the Storybook workspace's build through its own build script, run as `pnpm --config.verify-deps-before-run=false --dir storybook run build` with `CACHE_DIR=<root>/storybook/.cache`; findings at the file the build names, the story file the indexer cannot read, or `storybook/dist/index.json` when the built index holds no story; an unreadable configuration (`storybook/.storybook/main.ts` that Storybook cannot evaluate) and a build ended by a signal exit 2 (could not run) | `fail-syntax-error`, `fail-unresolved-import`, `fail-not-csf`, `fail-empty-index`; pass: `pass-repository`, `pass-type-error-only`; breaking: `error-missing-dependencies`, `error-no-build-script`, `error-config-unreadable` |
| `visual` | Visual regression | `pnpm run gate:visual -- --engine both --remove-docker-image` | since 006 (FR-003 to FR-012, FR-026 to FR-028, FR-030, FR-031): every story of the built Storybook index in light and dark, captured twice in the pinned linux/amd64 container (`storybook/visual/container.json`; docker and podman in CI) and compared byte for byte with `storybook/baselines/`: `nondeterministic`, `missing-baseline`, `differs`, `stray-baseline`, and the render, `font`, `network`, `io`, `closed-shadow-root` and `pointer-target` checks; the baselines are written by `pnpm run visual:update` (`storybook/README.md`) | `fail-one-pixel`, `fail-token-changed`, `fail-same-pixels-other-bytes`, `fail-missing-baseline`, `fail-stray-baseline`, `fail-random`, `fail-below-fold`, `fail-overflow-changed`, `fail-popover-changed`, `fail-hover-style-changed`, `fail-press-style-changed`, `fail-pointer-target-below-fold`, `fail-pointer-target-missing`, `fail-closed-shadow-root`, `fail-render-throws`, `fail-throws-on-load`, `fail-other-font`, `fail-input-system-font`, `fail-font-file-missing`, `fail-font-not-loaded`, `fail-network`, `fail-same-origin-fetch`, `fail-xhr`, `fail-websocket`, `fail-beacon`, `fail-cache-api`, `fail-clipboard-write`, `fail-exec-copy`, `fail-cookie`, `fail-indexeddb`, `fail-local-storage`, `fail-session-storage`, `fail-storage-property`, `fail-storage-left-by-worker`; pass: `pass-repository`, `pass-animation-and-caret`, `pass-below-fold`, `pass-focus-below-fold`, `pass-hover-and-press`, `pass-input-font`, `pass-overflow-and-popover`, `pass-second-render`, `pass-unused-face`; breaking: `error-no-engine`, `error-host`, `error-index-pin`, `error-tag-pin`, `error-build-fails` |
| `axe` | Accessibility | `pnpm run gate:axe` | since 006 (FR-013 to FR-016, FR-029): every story of the built Storybook index in light and dark, in the host browser with the capture's context options: axe-core 4.14.0 with the FR-016 rule set on the whole document less Storybook's harness nodes, one finding per serious or critical node of a violation or an incomplete result (`<rule>-incomplete`), the `empty`, `outside-root`, `closed-shadow-root`, `pointer-target` and render checks, and the exceptions of `storybook/a11y-exceptions.json` honoured only with their plan's Complexity Tracking row (`stale-exception`, `unrecorded-exception`); an entry's `plan` must be a feature plan, `specs/<feature>/plan.md`, or the gate exits 2 | `fail-unlabelled-button`, `fail-two-low-contrast`, `fail-incomplete`, `fail-open-shadow-unlabelled`, `fail-closed-shadow-root`, `fail-empty`, `fail-no-box`, `fail-outside-root`, `fail-hover-near-fold`, `fail-hover-reveals-unlabelled`, `fail-pointer-target-below-fold`, `fail-render-throws`, `fail-throws-on-load`, `fail-stale-exception`, `fail-unrecorded-exception`, `fail-excepted-second-node`; pass: `pass-repository`, `pass-minor-only`, `pass-excepted`, `pass-excepted-incomplete`, `pass-excepted-shadow`, `pass-second-render`; breaking: `error-build-fails`, `error-bad-exceptions`, `error-exception-plan-not-a-plan` |
| `sandbox-paths` | Sandbox paths | `pnpm run gate:sandbox-paths` | since op 023 (#60): every tracked file of the checkout (`git grep -E -I -z`, binary by content alone: git reads no attribute from any `.gitattributes`, the user or the system, so none exempts a file), `gates/plants/` and `gates/test/fixtures/` included, but the four allowed files of `gates/lib/sandbox-paths.ts`: no line may match the sandbox-path rule (`sandboxPathRule`, the rule of `ops/023-public-repo-hygiene/op.md`); one finding per line at `path:line`, which never echoes the line and names the fix, `tooling/speckit/bin/redact-sandbox-paths.sh --in-place`; a branch in flight from before op 023 is redacted when it lands, by the sanctioned landing step of `/ocelle-land` (step 2.9), with `redact-sandbox-paths.sh --verify HEAD` as its proof that the commit is only the redaction; a root that is not the top of a git work tree, or tracks no file, exits 2; plants of the `tracked-tree` form | `fail-store-and-repo-root`, `fail-file-url-in-json`, `fail-allowed-name-elsewhere`, `fail-gitattributes-diff`; pass: `pass-near-misses`, `pass-allowed-files`, `pass-binary-file`; breaking: `error-no-tracked-file` |
| `architecture` | Architecture | `pnpm run gate:architecture` | since 076 (#151): the migrated component tree of `packages/elements/` against `packages/elements/architecture/inventory.json` and the declaration-surface baseline `packages/elements/architecture/public-api-baseline.json` — placement (R1), private imports (R2), layer direction (R3), cycles (R4), undeclared edges (R5), the shared boundary (R6), barrel export sets (R7) and inventory freshness (R8); the element module's static imports are the edge model, and side-effect imports of element modules are registration edges exempt from R3. What the gate does not prove: runtime-only composition, dynamic tag creation and host-provided behaviour (issue #151; `specs/076-ands-m01-component-architecture/contracts/architecture-gate.md`) | `fail-placement`, `fail-private-import`, `fail-layer-direction`, `fail-cycle`, `fail-undeclared-edge`, `fail-shared-boundary`, `fail-barrel`, `fail-inventory-stale`, `error-missing-inventory`, `pass-repository`, `pass-shared-usage` |
| `plants` | Plants | `pnpm run gate:plants` (CI: `pnpm run gate:plants -- --verdict storybook/.visual/plant-shards` after the helper jobs `plants-plan` and `plants-shard`) | `gates/plants/`, the registry and the current CI contract | registry plants in `gates/plants/plants/`: missing entry or CI job, required check row/name/ID drift, stale count, missing helper, and the CI workflow policy cases for `--skip-container`, `--shard` and `--affected`. Passing controls cover a matching inventory and the three plant jobs (`pass-split-plant-jobs`). |

The plant job (`gates/bin/plants.ts`) checks that `gates/gates.json`, the gate jobs of `.github/workflows/ci.yml`
and the FR-020 list are one set. It checks the current CI contract's required names, helper IDs and counts against
those inputs. It then runs every plant through its gate in normal mode on
a temporary repository built from the plant and the repository's own configuration (only the inputs are swapped;
since 002 the configuration set also holds the token source `packages/tokens/src/source.ts`, its overrides
`overrides.ts`, the generator `generate.ts` and the pair list `packages/tokens/contrast/pairs.json`, so a plant sees
the real token source and carries only the files it changes), and fails when a fail plant is not caught with exactly its expected findings, a pass plant is not accepted, a
breaking plant is not reported as "could not run" for the cause it names, a gate lacks a fail, pass or breaking plant, a `plant.json` is
missing or invalid, or a plant carries gate configuration.

**The `tracked-tree` form (op 023, #60).** The plants of `sandbox-paths` are git checkouts: the builder copies the
plant's `tree/` into an empty directory, replaces the markers `@SANDBOX_ROOT@` and `@SANDBOX_HOME_USER@` with the
sandbox paths they stand for (built at run time, so no plant file holds one), and commits the result by Plant Base. It
copies no configuration set and links no `node_modules`; an empty or missing `tree/` gives a checkout that tracks no
file.

A plant may set `"form"` to run in a form other than its gate's (076 #151: `unit-tests/error-no-test-file` is a
tracked tree, because a repo-tree overlay can neither delete the test files nor carry the vitest configuration the
rule of the same name forbids).

**The split plant job (006 plan decisions 23 and 24).** `gate:plants` has three modes besides the single run (every
plant in one process, the registry check first), which stays what runs locally:
- `--plan` prints the shard numbers as one JSON line, `[1,2,…,n]`. The first shards hold the other plants (every
  plant of the gates other than `visual` and `axe`, and the registry's plants), sorted by `<gate>/<case>` and dealt in
  turn over shards of at most 80; then come the `visual` plants by name in groups of at most 1, one plant per shard,
  then the `axe` plants the same way (`plantShards`, `otherShardSize` and `shardSize` in `gates/lib/plant-runner.ts`).
  The approved sizes: 80, approved by the operator (006 plan decision 30), and **1** (012 research.md R-13, 012 plan
  decision 15; it was 3, approved by decision 30 up to its split count of 25 stories). Size 1 is the last
  lever: a plant is never split, so no lower size remains, and a `visual` shard's time still grows with every
  repository story. Its split count, **76 stories** (put to the operator at 012 phase 1's review and accepted at
  phase 2: 012 tasks.md T067; 012 reviews/phase-2/notes.md, "Story count", "decided by the operator: proceed"), is
  exceeded: the repository holds **194 stories** after main b594b7e (009) was merged, in 77 shards (4 + 48 + 25).
  Measured on CI run 44298568583 on ac2d73a (attempt 1, all 148 jobs green; 012 reviews/phase-6/round-4.md O4-01):
  the plant gate step peaks at **524 s** (shard 39), none at or over 570 s, and totals 24972 s, **6.94 Plants
  runner-hours** per CI run; the shard job's wall time, runner setup included, peaks at **692 s** (shard 21), with 29
  shards over 570 s, and totals 34745 s, **9.65 runner-hours** over the 77 shard jobs. Before 009's merge (171 stories,
  76 shards: 3 + 48 + 25), CI run 44098238937 (012 reviews/phase-6/ci-run.md) measured a gate step of at most 516 s
  (shard 40), 22953 s in all (6.38 runner-hours), and a job wall time of at most 862 s (shard 33), 34810 s in all
  (9.67 runner-hours), the excess being runner setup that day. The triage record for a plant design whose shard time
  does not grow with the story count is pending (operator, 2026-11-17, 012 phase 6 round 2 O2-01: offered as a
  follow-up issue) (006 plan.md, Complexity Tracking, "Plant roots hold every repository story").
- `--shard <k>` judges only shard `k`'s plants as the single run would, with no registry or structural check, prints
  `plants: shard <k> of <n>: <m> plants judged, every plant as expected`, and writes the report
  `storybook/.visual/plant-shards/<k>.json` whatever its exit.
- `--verdict <dir>` runs the registry check and the structural checks of the whole set, recomputes the partition, and
  exits 2 for a shard with no report, a report that is not one or names another plan, a report whose plants are not
  exactly its shard's, and a skipped or not-run plant. Otherwise it prints the reports' problem lines, or the single
  run's summary line.

**A phase's plants (op 016).** `--affected <base>` is a mode of its own, for a phase's local run only: it reads the
paths changed since `<base>` (`git diff --name-only --no-renames <base>` against the working tree, plus untracked
files that are not ignored), runs the registry check and the structural checks of the whole set, judges only the
plants those paths select (`affectedPlants` in `gates/lib/plant-runner.ts`), notes each on stderr
(`note: affected: <gate>/<case>, by <path>`), and says in its summary that it is not the Plants check; with `--list`
it prints the same selection and judges no plant. Each path is tried against these classes in order. Paths no plant
reads (`specs/**` except feature plans and the current CI contract, `ops/`, `triage/`, `knowledge/`, `.claude/`, `.specify/`, `tooling/`, `gates/test/`,
`gates/README.md`, test directories and top-level `*.md` files) select nothing. A path in
`gates/plants/<gate>/<case>/` selects that plant and every plant whose `baselinesOf` names it. `gates/bin/<gate>.ts`
selects that gate's plants, and those of each gate whose entry imports it (`gateEntryImports`: today `brand-rules`
imports `gates/bin/prefix.ts`; a test reads every gate entry's imports and pins the pairs). The CI workflow, current
CI contract and three shared inputs of `gates/plants/plants/pass-matching/` select every registry plant. A contract
override in another case selects that case. Repository content (stories, the Storybook configuration and scripts, baselines,
`storybook/a11y-exceptions.json`, plans, package source, token files and the element manifest) selects
`repositoryContentPlants`, the fixed list of plants whose expectation names repository content; an element path
(`packages/elements/src/`, `packages/elements/custom-elements.json`) also selects every `manifest` plant, and a token
path (one under `packages/tokens/`) every `contrast`, `brand-rules` and `style-lint` plant. A test pins every
`visual`, `axe`, `manifest`, `contrast` and `brand-rules` case, so a new one must be classified there.

An edit to the existing root `vitest.config.ts` selects Typecheck, Code lint, Unit tests and Mutation. For the
root, elements, tokens, styles and Storybook package manifests, Plants compares the resolved base blob with the
effective working file. Validated formatting-only edits and independent description changes avoid a full selection.
An elements manifest that only adds new literal `./ocelle-*.js` exports pointing to the same basename under
`./dist/` selects those four families plus Custom-elements manifest, Storybook build, Visual and Accessibility.
All existing export keys, order and targets must remain intact. Changes to dependencies, scripts, package identity,
existing export targets or conditions, and missing, unreadable or unfamiliar inputs keep the full fallback.
These manifest and root Vitest comparisons require Linux descriptor-relative access and location observations.
When the checkout cannot provide that proof, the affected path selects the full inventory.
Independent README, CHANGELOG and test paths keep their existing behavior. When registered, Pack contents also
receives applicable packaged descriptions, exports and docs, and Release readiness receives package changelogs.

Every other path, shared gate source (`gates/lib/`, `gates/gates.json`, `gates/bin/plants.ts` and the other non-gate entries,
`gates/eslint/`, `gates/stylelint/`) and anything unmapped, selects the full set. Known limit: token values,
`base.css`, the fonts and element source also reach the visual plants' own stories and the `unit-tests` and `mutation`
plants, which the selection leaves out; only CI's full set judges those. The registry check fails (`affected-in-ci`)
when a step of any of the three CI plant jobs passes `--affected`.

On a Docker-only development machine, use `OCELLE_VISUAL_ENGINE=docker pnpm run gate:plants -- --affected <base>` with the phase's recorded base. In `reviews/phase-<N>/plants.md`, retain that exact command with the resolved base, exit and output, and record that no Podman comparison was run. The required hosted Plants check runs the full set with both engines.

In CI the job `plants-plan` ("Plants plan") prints the plan. The matrix job `plants-shard` ("Plants shard") first
prints the free disk (`df -h /`), removes the runner's unused toolsets and prints it again, then judges one shard each under both engines and uploads its report
(`plant-shard-<k>`), and on failure its captures (`plants-<k>`). The job `plants` ("Plants", the required check) runs
after them, always: it downloads every report and gives the verdict. `plants-plan` and `plants-shard` are the plant
job's helper jobs, not gates. The registry check fails (`skip-container-in-ci`) when a step of any of the three jobs
passes `--skip-container`, and (`shard-in-plant-check`) when a step of `plants` passes `--shard` or `--plan`, since
the required check would then judge one shard or none. Every mode prints each plant's time on stderr,
`note: plant time: <gate>/<case>: <seconds> s`, and the summary line is unchanged.

**Plant deltas and keyed locations (002).** A `repo-tree` plant never carries a copy of the token source or the pair
list, nor a line-based patch of them: it states its change in `delta.json`, by key, so a change to a neighbouring
token or entry cannot break it (002 contracts/gates.md § Configuration set). `tokens` is a list of token overrides
(`{ "token": "color-ink-muted", "light": "#6B655A" }`, `{ "add": { … } }`, `{ "remove": "<name>" }`), written as the
`overrides` list of the tree's `packages/tokens/src/overrides.ts`, which `source.ts` applies to its records; `pairs`
sets fields of, removes or appends pair-list entries by key `(theme, fg, bg)`; `pairsList` replaces the whole pair
list with one fixed text, for a breaking plant whose input is a list that cannot be checked: `"empty"` writes the text
`"[]\n"`, `"not-json"` the fixed text `"[\n  {\"theme\":\"light\",\n"` (both as JSON strings; the second does not
parse as JSON); any other value, a delta with both `pairs` and `pairsList`, and any part not named here are errors, so no plant
carries a copy of the list or other free text (operator decision R1-01 (c)); since 005, `manifest: "absent"` (its one
value) removes the committed `packages/elements/custom-elements.json`, which the configuration set holds, for the
manifest gate's breaking plant `break-missing` (a tree then must not hold the manifest); `generator: "wrapped"`
moves the real `generate.ts` to `generate.real.ts` before the plant's `tree/` places a `generate.ts` that must
`export * from "./generate.real.ts"` and may shadow one function. A plant's `tree/` must not hold `source.ts` or
`pairs.json`, holds `generate.ts` only with `generator: "wrapped"`, and holds `overrides.ts` only without `tokens`;
an unknown token name or pair key, or a broken rule of these, fails the plant job naming the plant. A `contrast` or
`brand-rules` fail plant writes each expected location by key: `packages/tokens/contrast/pairs.json#<theme>/<fg>/<bg>`
(the line of that entry), `packages/tokens/src/source.ts#<name>` (the line of the token's record),
`packages/tokens/src/overrides.ts#<name>` (a token only an override adds) or `packages/tokens/dist/tokens.css#<text>`
(the first line holding the text in the stylesheet the plant tree's generator makes); the plant runner resolves each
to `<path>:<line>` in the plant's built tree before judging, and a key that resolves to no line (or a token or pair
key to two) fails the plant job naming it.

A plant's `plant.json` holds only what the plant expects (`expect`, `why`, `findings`, `records`, `cause`) and, for a
fail or breaking plant that presents its gate another base than its temporary repository's base commit, `base`: the
plant runner puts it in place of `{base}` in the gate's plant command. Every breaking plant names its `cause`, a
substring of a line the gate prints on its error output when it exits 2, so a breakage for another reason fails the
plant job; `cause` on a fail or pass plant, and `base` on a pass plant (which could then pass vacuously), make the
`plant.json` invalid (contracts/plants.md). The mutation plant `error-unresolvable-base` uses it to present
a `--base` that does not resolve in the temporary repository (contracts/plants.md, mutation row). It is an input of
the gate, like the plant's files, not gate configuration.

The mutation gate exits 2 rather than pass changed code it did not check. That covers a changed path Stryker cannot
take verbatim as a `mutate` input, checked before Stryker runs, and a `mutate` entry Stryker reports it did not read
(`Glob pattern "<entry>" did not result in any files.`). Stryker 10.1.1 never reads a file under a folder named
`node_modules`, `.git`, `.next`, `.nuxt`, `.svelte-kit` or `.stryker-tmp`, in any case. The cause names each such
path or entry (contracts/gate-cli.md, mutation row; phase 3 round 12, O12-01). It also covers a file Stryker's type
checker rejects itself (mission 019, gate gap rule (c); contracts/gate-cli.md, mutation row, amendment 2026-11-19):
every mutant on the file's changed lines (a `--files` entry's ranges in a shard run) is a CompileError, and all of
them carry one diagnostic of the file's own path (same line and TS code, read from Stryker 10.1.1's
`<path>(<line>,<col>): error TS<code>: <message>` lines) on a line none of them spans. The cause is
`Stryker's type checker rejects <path> itself, not its mutants: <path>(<line>,<col>): error TS<code>`, with the hint
to fix that type error (an explicit type often does). Such an exit 2 wins over other files' findings. A CompileError
outside such a failure (a mutant the checker rejects for its own change) stays invalid and passes, as before. A
changed file that Stryker read but its report does not list has no mutant on its changed lines and passes.

Each ordinary Mutation run classifies the report from its own child process. After the child exits, the gate publishes
the complete report at the existing diagnostic path, `reports/mutation/mutation.json` or
`reports/mutation/mutation-elements.json`. Concurrent runs can replace the same diagnostic file as they finish.
A child that produces no report still causes its own run to exit 2.

Since mission 007 (2026-11-10, `specs/007-mutation-gate-strictness/contracts/mutation-output.md`), the gate also prints
what no test was seen killing on changed lines, after the equivalent records and before the findings: one
`<path>:<line>: mutation: timeout: <mutator>: replaced by <replacement>` line per Timeout mutant, one
`<path>:<line>: mutation: compile-error: ...` line per CompileError mutant, and one
`<entry>: mutation: zero-mutants: no mutant on the changed lines` line per entry with no mutant on its changed lines
(the path, or the `--files` entry as given, `path:start-end` for a range). Its summary counts the three, also when
zero. These are reports to read, not findings: they change no exit code, and the plant judge never counts them as
findings; a mutation plant may assert them with `reports` in its `plant.json` (contracts/plants.md). A `--files` list
that names one file more than once is exit 2, since one file's entries never share a shard.

## Authoring a component (076, #151)

Since mission 076 a component lives in `packages/elements/src/components/<layer>/<tag>/`, where `<layer>` is one of
`atoms`, `molecules`, `organisms` or `templates` (the layer recorded in `packages/elements/architecture/inventory.json`).
`pnpm run gate:architecture` checks the tree against that inventory and the declaration-surface baseline under rules R1–R8
(`specs/076-ands-m01-component-architecture/contracts/architecture-gate.md`):

- **Layout (R1):** the definition `<tag>.ts`, the styles `<tag>.styles.ts`, the barrel `index.ts` and the co-located
  `*.test.ts` / `*.stories.ts` all sit in the component directory; shared modules sit in `src/shared/`; no
  component-specific file may live outside its component directory.
- **Barrel (R7):** the barrel's export set equals the CEM-declared element class plus the public members of the committed
  declaration-surface baseline (`architecture/public-api-baseline.json`). Adding a public member is a reviewed-PR change:
  update the baseline in the same PR; until then the baseline is frozen migration evidence.
- **Edges (R3–R6):** implementation edges flow downward or skip levels; every cross-component edge is declared in
  `architecture/inventory.json` (`declaredEdges`) with its kind and a justification, and same-layer edges always require
  declaration; `src/shared/**` imports no component; no directed cycle among components.
- **Inventory (R8):** every exported element appears exactly once, with `layer`, `dir`, `owned`, `imports` and
  `composition`; a stale inventory is a finding, so adjust it in the same PR as the tree change.
- **Styles:** extracted per component into `<tag>.styles.ts`; the stylelint token rules govern the values.
- **Tests and stories:** co-located as `<tag>.test.ts` and `<tag>.stories.ts`; Storybook composition stories that are not
  elements may stay in the Storybook workspace.

Known conflicts are escalated, not exempted: the overlay→icon edge and the three component→component `@internal` member
imports are recorded in issue #151 with their owners and decisions. A new conflict takes the same path — record it in
issue #151 and the mission reviews, take the operator's decision, and only then change gate, inventory or plants; never
exempt a violation inside a plant.

## Reproduce hosted text rasterization in pixel tests

On Linux, after `pnpm run setup:online`, use the verified reference from a completed Unit test shard observation:

```sh
node tooling/speckit/bin/pixel-text.ts run --reference <hosted-pixel-text.json>
```

The command checks the browser revision and bytes, the vendored Schibsted Grotesk sample, and an independent screenshot
before running the exact Link, Copy field, Segmented choice, Listbox and Tabs pixel cases in both harnesses. It also
runs the separate LCD link guard. It reports the actual executable, raster arguments and observed mode on a profile
failure. If `OCELLE_CHROMIUM_PATH` points at a wrapper that disables LCD text, use the matching raw Playwright pin or
unset the override to use the stock headless launch. The command applies the RGB fontconfig to its own run only.

On a same-repository PR, `<!-- verify-pixel-text-profile -->` runs a small diagnostic in Unit test shard 0. Use the
`Pixel text observation` JSON from the completed observation step. Check the tested SHA against the Unit plan and
the run and attempt against GitHub's job metadata. Record the numeric job ID as `host.jobId` in the saved reference.
An ambient grayscale receipt is a grayscale reference. To run independent LCD compatibility coverage, use
`node tooling/speckit/bin/pixel-text.ts run --profile lcd-compat`. This mode proves its own rendering and makes no
claim about the current hosted mode.

The ordinary Unit tests and Mutation launches keep their existing settings. Visual regression uses its own required
pinned Docker and Podman capture and committed baselines.

## The Storybook scope of `prefix` (002 FR-023, 006 FR-022)

The Storybook (`storybook/`, a private workspace, nothing of it published) is not a CSP target (006 FR-020, operator
decision Q1 (a)): the `csp` gate reads the packages' built output only, the Storybook page is served under no CSP,
and the post-build step `storybook/scripts/externalise.ts` moves only the `<style>` elements of the built HTML
entries out (inline scripts stay), so Storybook's multi-line vendor monospace stack stays out of the HTML the prefix
gate reads. Each element package proves run-time strict CSP in its own browser tests (Deferred gates, below). 002's two
Storybook exceptions to constitution IV are closed by 006 (002 plan.md, Complexity Tracking).

The `prefix` gate keeps the Storybook scope 002 gave it; it is coverage, not an exception:

| Gate | Storybook files in scope (outside `node_modules`) | Rules |
|---|---|---|
| `prefix` | every covered text file below `storybook/` except `storybook/dist/`, which contributes its top-level `storybook/dist/*.html` only (the HTML entries as `externalise.ts` leaves them), not the bundles | as for the packages. The Storybook UI theme (`.storybook/manager.ts`, `fontBase` and `fontCode`) is checked by `storybook/test/unit/theme.test.ts`, and rendered fonts by the run-time test `storybook/test/integration/render.test.ts`, which uses the gate's exported `monospaceFamilies` |

## Required checks on `main`

The workflow that runs on a pull request is the pull request's own `ci.yml`, so only a list kept outside the branch
makes a gate block the merge. The ruleset (or branch protection) on `main` requires exactly these twenty checks
(main's fifteen since 005, since 006 Storybook build, Visual regression and Accessibility; 006 plan decision 31; since
op 023 Sandbox paths, and since 076 Architecture, which the operator adds to the ruleset after the merge):

1. Typecheck
2. Code lint
3. Style lint
4. Unit tests
5. Test lint
6. Mutation testing
7. Content security
8. Prefix
9. Story config copies
10. Install and pins
11. Sign-off
12. Contrast
13. Brand rules
14. Custom-elements manifest
15. Storybook build
16. Visual regression
17. Accessibility
18. Sandbox paths
19. Architecture
20. Plants

A change to this set is a change to the ruleset, which the operator makes. The jobs `mutation-plan` and
`mutation-shard` serve the Mutation testing check and are not required themselves. `mutation-plan` splits the changed
files into entries, a file of more than 60 changed lines into line-range entries `path:start-end` of at most 60
changed lines, and fills them into shards of at most 10 entries and 250 changed lines (FR-013); two entries of one
file never share a shard, so no shard holds more than 60 changed lines of one file, while an entry may share a shard
with other files' entries. The entry bound is 60 changed lines, down from 120 (operator decision, 2026-11-05, phase 5
round 6 of mission 002: the shard `packages/tokens/src/generate.ts:121-240` held 264 mutants and took 670 s; research.md
R-08). A cut is the boundary between two consecutive entries of one file. A mutant whose node
spans a cut (starts in one entry of a file and ends in the next) is mutated in no shard, since Stryker mutates a node
only when it lies wholly inside one `mutate` range; the smaller mutants inside it, each within one entry, still are.
This is an accepted limit (operator decision, phase 3 round 10, O10-02; research.md R-08, "Cuts, an accepted limit").
Amendment 2026-11-11 (mission 007, spec FR-014): the entry bound is now 30 changed lines, for every file. A file of
more than 30 changed lines is split into entries of at most 30 changed lines, so no shard holds more than 30 changed
lines of one file; the 10-entry and 250-line shard bounds and the rule that two entries of one file never share a
shard stand (operator decision, 2026-11-11, "30-line entries, all files": with the TypeScript checker on, three of
the four 60-line entries of `packages/tokens/src/source.ts` took 188 s, 251 s and 283 s on the sandbox against
mission 007's bound of 176 s; `specs/007-mutation-gate-strictness/evidence/README.md`).
`--plan` reports the number of shards and of cuts it made on stderr, in one line,
`mutation: plan: <s> shards, <c> cuts within files (...)`, and the JSON on stdout stays the one array the job
reads. Each `mutation-shard` job passes its shard's entries unchanged to `--files` and runs under a 10-minute limit, or 75 minutes when its entries include `packages/elements/src/` source, whose Stryker dry run may take up to 45 minutes (op 015; mission 010 operator rounds 6 and 8; mission 018 landing decision L-01), or 40 minutes when its entries include `gates/` source (mission 076 phase 8 round 2, operator decision "fix": the two gates-side groups cancelled at the 10-minute cap on CI run 50534852085, the plant-repo group being one entry no shard bound can shrink; the measurement and the derivation of 40 are recorded in the ci.yml comment). `.github/workflows/cache.yml`
(cache warming on `main`) is not a gate.

### Mutation comparison trial

A same-repository pull request can include `<!-- verify-mutation-shadow -->` in its description to run the
comparison. The workflow verifies the preserved #94 tree, then runs the two standard 30-line ranges and their
grouped 60-line range. It reports baseline and total times, compares mutants by source location, operation and
replacement, and reports any added mutants that span the original cut. Missing receipts and differing standard
verdicts fail the comparison.

The opt-in `--shadow-grouped` option pairs adjacent element ranges in the plan. With `--files`, it emits a
comparison receipt for the selected range. The required mutation workflow continues to use its standard planner.

### Exact element mutation compaction trial

An explicitly opted-in same-repository pull request with `<!-- verify-mutation-compact-shadow -->` runs the
historical canvas and chrome pairs and the two historical button samples in mission 046. The optional
`--shadow-compact-elements --plan` pairs compatible, distinct-file element-only jobs. It preserves each original
entry, existing cut, 10-entry limit and 250-changed-line limit. `--shadow-compact-elements --files <entries>`
runs the full elements selection and records both the requested entries and effective Stryker ranges. Any raw
mutant outside an effective range invalidates the receipt.

The hosted comparison checks the exact run, attempt, artifacts, job conclusions, selected source range and
coverage witnesses before comparing the complete mutant outcomes. The button samples retain their historical
45-minute limit. A missing or failed job leaves headroom unresolved. Paired measurements are advisory and cannot
establish full required-check savings. The required Mutation testing check continues to use the standard plan.

### Mutation initial test runs

Each mutation invocation reports an observed Stryker initial test result on stderr with the configuration name.
A completed baseline names the test count and duration. A confirmed deadline names the configured limit and, where
the logger provides usable timestamps, the seconds between startup and completion. Failed tests and indeterminate
causes have separate diagnostics. The mutation report still determines the verdict, and a failed initial run with
no report still exits 2.

## Deferred gates (FR-026)

These gates of the constitution are not delivered by this feature; each is delivered with the issue named:

| Gate | Delivered by |
|---|---|
| Remote loads in built output (constitution IV, beyond FR-021) | the first element feature |

The Storybook build, visual regression and accessibility gates, deferred to #10 by 001, are delivered by 006 (The
gates, above). The `@ocelle/elements` run-time strict-CSP browser test was delivered by mission 005 (#17):
`packages/elements/test/browser/serve.ts` serves every element page with constitution IV's header and a
`securitypolicyviolation` collector, as `packages/tokens/test/browser/serve.ts` does, so it has no row here (006 plan.md
decision 33). Since 006 the Storybook no longer observes CSP (006 research.md R-10).
