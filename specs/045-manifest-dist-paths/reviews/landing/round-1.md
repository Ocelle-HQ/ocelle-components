---
phase: landing
round: 1
verdict: approved
base: 4b43c8458872da0466ebadd47484501dcd4c0091
head: 26d8f9d
reviewer: reviewer-renata
---

# Landing review, round 1 for PR #142 (issue #27, 045-manifest-dist-paths)

Scope: the integrated diff `git diff origin/main...HEAD`. The merge base is 4b43c84, which is the main tip merged in d5ef6c5.
This is a fresh second opinion. It also checks the #134 merge resolution in `packages/elements/scripts/manifest.ts`,
`packages/elements/test/node/manifest.test.ts` and `gates/test/integration/manifest.test.ts` (acbe5e6).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | note | CI run 47378338706, SonarCloud Code Analysis ("D Reliability Rating on New Code") | This red check is unclassified, and its issue list is not reachable from this container. A D reliability rating means at least one critical bug on new code. The most likely candidate in the diff is the changed production line `gates/bin/manifest.ts:108`, `for (const message of messages.sort()) …`. Because that line was edited for FR-008a, Sonar counts it as new code, and an argument-less `Array.prototype.sort()` is Sonar's rule S2871 (Bug, Critical). The other argument-less `.sort()` additions are in test code (`packages/elements/test/node/manifest.test.ts`, around the added `asked: [...new Set(calls)].sort()` and `paths … .sort()`). The behaviour is correct either way: the values are strings, and the default sort is code-unit order and deterministic. So this is a hypothesis about the check, not a defect I can show. | The orchestrator classifies the red check (ocelle-land step 3) from the real issue list before handing off. If it is S2871 at line 108, either give an explicit compare (the code-unit order the generator's `byCodePoint` uses) through a test-first fold, or record it as a false positive with the operator. Do not merge on a red check whose cause is unknown. |
| L1-02 | note | packages/elements/scripts/manifest.ts:114-121 (`shippedPath`) | A declaration-file reference is not rejected. Probed directly: `shippedPath("./types.d.ts", "src/ocelle-a.ts", () => true)` returns `dist/types.d.js`, and `src/a.d.ts` does the same. tsc emits no such file, so the manifest would name a file that does not ship, and the generator would not fail closed (FR-003 forbids only non-`.ts`, outside and missing). It is latent: `packages/elements/src` holds no `.d.ts` today. `test/build/manifest-paths.test.ts` ("names … a file in the packed list") is the backstop in CI. | None for this PR. If a `.d.ts` source is ever added under src/, reject it in `shippedPath` with the *not a .ts source* message, test first. |
| L1-03 | note | committed packages/elements/custom-elements.json, `inheritedFrom` / `superclass` of the form-control and overlay elements | Every reference now names a shipped file (75 `inheritedFrom`, 5 `superclass`, all `dist/…js`, all in the packed list per the build test). `dist/form-control.js` and `dist/overlay.js`, though, are neither modules of the manifest (the internal bases are dropped, which predates this PR and is #134/op 063 design) nor subpaths of the `exports` map. A tool that resolves `inheritedFrom.module` inside the manifest still finds nothing. This PR does not make it worse, and the reference is now at least a real file. | None. It is recorded for the design lens on the public artifact. |

There are no blocking findings.

## Correctness and fail-closed behaviour

- **Mapping order matches contracts/manifest-paths.md.** The order is: resolve (`./`/`../` against `dirname(from)`, everything else against the package root), read `src/<p>.js` as `.ts`, then outside, then not `.ts`, then missing. `exists` is asked only after the first two checks, so `generate()` never probes outside the package.
  - I probed `/src/../../x.ts` (rejected as outside), `src/../src/a.ts` (gives `dist/a.js`), and `./a.mts`, `src/a.tsx` and `src/a.json` (each rejected as not `.ts`).
  - The existence check is memoised once per source in `normalise`.
- **Package specifiers.** `withPackages` moves only named re-exports whose module is not `./`, `../`, `/` or `src/`.
  - `export * from "lit"` already arrives as `package` (research R-02a), so it never reaches `shippedPath`.
  - `../outside.ts` stays a module and is rejected. The O4-01 test pins this, and it kills the line-131 Regex mutant.
- **Definition exports.** There is one per tagged element declaration, placed after the other exports. An analyzer-written definition for the same tag is kept instead of a duplicate. The committed manifest has 52 modules and 52 definitions. Every module reference starts with `dist/`, and the only package is `lit` (audited by script).
- **Gate exit contract.**
  - A mapping error throws inside `generate`, which is a promise chain, so the throw becomes a rejection. `run` turns that into `manifest: could not run: <message>`, exit 2. The `break-outside-reference` plant pins it.
  - `stale` and `no-description` give exit 1.
  - `sourcePath` throws on any non-`dist/<p>.js` path. If that were ever reachable, it would propagate out of `manifestFindings` to `main`'s could-not-run, exit 2. That is fail-closed.
- **Real repository.** `node gates/bin/manifest.ts` gives `manifest: 52 elements checked, no finding`, exit 0.
- **Overlap with other gates.** The only other reader of the committed manifest is `gates/stylelint/token-lists.ts` (`manifestProperties`), which reads `cssProperties` only and does not depend on paths. No gate duplicates the new checks.
- **FR-012.** `packages/elements/package.json` and `gates/lib/plant-repo.ts` have an empty diff against `origin/main` (both two-dot and three-dot).

## Merge resolution against #134

- **`scripts/manifest.ts`.** Against `origin/main`, the only changes are the new functions (`shippedPath`, `sourcePath`, `withPackages`, `shipped`, `shippedModule`), the `exists` parameter of `normalise`, and its argument in `generate`. `selectSources`, `manifestSources`, `inheritedOriginPlugin` and `nearestOrigin` are byte-identical to main.
  - The provenance plugin compares `inheritedFrom.module` with raw `src/` paths during `packageLinkPhase`, before `normalise` rewrites them, so the two features compose in the right order.
  - Nothing in `scripts/manifest.ts` changed after the merge (d5ef6c5..HEAD touches only tests and review files).
- **`packages/elements/test/node/manifest.test.ts`.**
  - Every `it(` title on main survives at HEAD except two, which were renamed, and both renames are stronger:
    - "keeps … inheritedFrom … as given" became "rewrites … inheritedFrom … to the shipped path".
    - The overlay test now matches both `overlay.ts` and `overlay.js`.
  - Counts: 73 → 105 `it(` and 184 → 234 `expect(`, with no `skip`, `only` or `todo`.
  - Every removed `src/…` expectation in the #134 chain, override and alias tests reappears with its `dist/…js` counterpart (`dist/helpers/grand.js`, `dist/helpers/ocelle-internal.js`, `dist/grand.js`, `dist/helpers/base.js`). No `toEqual` became a `toMatchObject`.
- **`gates/test/integration/manifest.test.ts` (acbe5e6).** It has 11 `it(` and 14 `expect(` both before and after.
  - The committed manifests the gate compares now carry `dist/` paths and the definition export. Since the gate must exit 0 against them, this pins the shipped form more tightly than before.
  - The two raw-CLI tests keep the analyzer's `src/` and `/src/` expectations through `rawModules`. That is correct, because the raw CLI is not normalised.
  - The stale-origin test still expects its stale finding.
  - Nothing was weakened.

## Test quality

- The phase-1 red evidence and `tdd_check: pass` were recorded before the merge (df459c9). The operator kept the pre-merge evidence, so I did not replay it.
- The O4-01 coverage test has hand-applied-mutant evidence, accepted in phase-1 round 5 (R5-01). I reread it: it is not vacuous, and it asserts `exists` is never called.
- The reported mutation run on `scripts/manifest.ts` has 164 mutants, no survivor and no equivalent-mutant records. The diff adds no `Stryker disable`, `eslint-disable` or `@ts-` suppression. I did not rerun mutation, as instructed.
- `gates/test/manifest.test.ts` replaces a throwing helper with an `expect(found, …).toBeDefined()` plus `?? {}` fallback. The test still fails when the module is absent, so this is not weaker. The new FR-008a test uses a hand-built `dist/` manifest, so it is not vacuous at red.
- `plant-runner.test.ts` raises the pinned counts from 12 to 15 manifest plants and from 253 to 256 others. These are aggregate counts, and the three new plants are named.

## Accessibility and security

- **Accessibility.** No runtime element code changed, so there is no accessibility surface.
- **Security.** The generator runs only at build and check time. Path resolution is lexical: `posix.join`/`normalize`, then an `src/` prefix test before any filesystem probe. No reference can make `existsSync` look outside `packages/elements/src`.

## Documentation

- The CHANGELOG entry is MINOR and describes the path change, the definition exports and the failing generator.
- The README sentence holds: every `dist/ocelle-*.js` element module has its `./ocelle-*.js` subpath in `exports`.
- The gates/README row lists the three new plants and the new exit-2 cause.

## CI and plants

- **Plants.** Run 47378338706 passed all 77 shards on d5ef6c5, including the 73 axe and visual plants that phase 1 deferred to CI (R2-02, R3-01). Since d5ef6c5, only tests and review files changed, with no plant tree, gate or generator change, so that verdict still covers the head.
- **Unit test shard 4 and Mutation** were PR defects. They were fixed in acbe5e6 and f591709, and I verified both locally (below).
- **SonarCloud:** see L1-01.
- **CI on acbe5e6** is still running. The landing must quote it green before hand-off.

## Checks run (Node v26.13.0)

- `vitest run --project elements-node` on `manifest.test.ts`, `changelog.test.ts` and `readme.test.ts`: 3 files, 1417 passed.
- `vitest run --project gates` on `gates/test/manifest.test.ts` and `gates/test/plant-runner.test.ts`: 120 passed.
- `vitest run --project gates-integration` on `gates/test/integration/manifest.test.ts`: 11 passed.
- `node gates/bin/manifest.ts`: exit 0, 52 elements, no finding.
- A script audit of the committed manifest: 52 modules, 196 module references, 52 definitions, no non-`dist/` path, packages `["lit"]`.
- A direct probe of `shippedPath` and `sourcePath` edge cases (L1-02).
- Not run, as instructed: mutation, plants, `tdd-check.sh`, `heavy`.

## Verdict

**Approved.** There is no blocking finding. Before hand-off, the orchestrator must:

- classify the SonarCloud red (L1-01);
- see CI on the final candidate green.
