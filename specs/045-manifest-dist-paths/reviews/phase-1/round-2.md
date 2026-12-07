---
phase: 1
round: 2
verdict: changes_requested
base: bd232e11b4f73d5c445b0e19b2f5dc7f83116c09
head: 9a73dae5e69bb12ba9a64dbb67ee09dfa152eeb1
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | specs/045-manifest-dist-paths/tasks.md:55 | T018 is still `- [ ]`. The review procedure requires every task of `## Phase 1:` to be ticked, so R1-01 is resolved only for T001-T017. Every local part of T018 is now done and verified: `gate:manifest`, typecheck, lint, the elements-node, elements-build and gates projects, mutation with no survivor (see Checks run), and FR-012 (package.json and plant-repo.ts unchanged). The only part not done locally is the 73 axe and visual plants of SC-004. `plants.md` defers them to CI under the operator ruling (a), and R2-02 accepts that deferral. T018 can be ticked now, provided the deferral stays visible. | Tick T018 as `- [X]`. Add a short note on the task naming the deferral: the 73 `axe/` and `visual/` plants are deferred to CI's Plants check on the PR under operator ruling (a), see `reviews/phase-1/plants.md`, and landing quotes that verdict. |
| R2-02 | note | specs/045-manifest-dist-paths/reviews/phase-1/plants.md | The record meets the ruling as relayed. Its base equals `base.sha`. Its selection statement matches the `--affected … --list` output I got (`every plant, by packages/elements/scripts/manifest.ts (not mapped)`, 329 of 329). Shards 1-4 each judge 64 plants, every plant as expected, exit 0, for 256 in all. The 73 deferred names match `gates/plants/axe/*` and `gates/plants/visual/*` exactly (checked with `diff`). The record states the landing condition: the ocelle-land pass quotes CI's verdict, and there is no merge if it is red. The run was at 9053102, and commits after it change only review files. By the skill's letter, a record that judges a narrower set than the selection is blocking. I accept it only because of the operator ruling, which reached me through the orchestrator and which I cannot check myself. | At landing, quote CI's Plants verdict for the 73. |
| R2-03 | note | specs/045-manifest-dist-paths/reviews/phase-1/plants.md ("Why none of the 73 reads the changed code") | The evidence holds. I found no axe or visual plant that reads the changed code: the generator (`scripts/manifest.ts`), the committed `custom-elements.json` or `gates/bin/manifest.ts`. Checks: (1) No file under `gates/plants/axe` or `gates/plants/visual` mentions `custom-elements` or `scripts/manifest`. (2) `storybook/.storybook` and `storybook/scripts` (`swatches.ts`, `externalise.ts`) do not read the manifest, and the framework is `@storybook/html-vite`, which does not consume `customElements`. The only story hits are prose strings in `dialog.stories.ts:44` and `drawer.stories.ts:56`. (3) The package `build` script is `tsc` with `include: ["src"]` plus vite, and does not run `manifest`. (4) `gates/lib/plant-repo.ts:65-73` copies the manifest files into plant repositories, but only the manifest gate and the element plants read them. The changed test files are not read by these plants either. | none |
| R2-04 | note | specs/045-manifest-dist-paths/reviews/phase-1/round-1-fixes.md | The orchestrator reports one more survivor, at `manifest.ts:151` (`withPackages`), killed the same way. The fix record does not mention it. My mutation run shows no survivor anywhere, so nothing is open. The record is just incomplete. | Optional: add the :151 line to the fix record. |
| R2-05 | note | packages/elements/scripts/manifest.ts:146-161 | As in round 1, 61 compile-error mutants and 9 timeouts are reported. Most of the `withPackages` and walk mutants are compile errors, so those lines rest mainly on the unit tests, which do exercise them, including the new R1-05 test. These are reports, not findings. | none |

## Test quality

- **TDD check.** `tdd-check.json` (at 9a73dae, head c206022): status `pass`, no problems. The final tests exit 1 on base and on scaffold, and 0 on head. The red commit is still c8ec52d, and its evidence is unchanged.
- **Fix tests (9053102), in packages/elements/test/node/manifest.test.ts:2260-2289.** I read each one. They are additions only: nothing earlier is changed, skipped or loosened.
  - `:2262`: pins `new Error(\`${input} is not a shipped dist/<p>.js path\`)` for `src/x.ts`, `dist/x.json` and `dist/x.js.map`. This kills R1-03, the empty message, and R1-04, the regex without `$`.
  - `:2269`: a `{ module, package }` named re-export (`./x.ts` with `package: "pkg"`) and a mixin with both keys (`keep.ts`, `lit`). It asserts they are kept as given and that `exists` is asked only about `src/ocelle-a.ts`. Under the R1-05 mutant, `./x.ts` asks about `src/x.ts` and throws, and `keep.ts` throws as outside `src/`, so the test fails.
  - `:2283`: a stray raw definition export (`ocelle-gone`) is kept, mapped to `dist/`, after the generated definition. This kills R1-06.

  None is red against the code, which was already correct. These are test additions for mutation coverage, not behavioural fixes, so no `fix-1` red commit is required. The fix record says each fails against the mutant applied by hand. My mutation run confirms that.
- **Mutation.** I ran `pnpm run gate:mutation -- --base bd232e11b4f73d5c445b0e19b2f5dc7f83116c09`: exit 0, `175 mutants on the changed lines of 2 files, none survived; 9 timeouts, 61 compile errors, 0 zero-mutant entries; 0 equivalent records`. Lines :133, :134, :161 and :182 no longer appear as survivors or timeouts.

## Checks run

All on head 9a73dae, with Node v26.13.0 first on PATH and `OCELLE_CHROMIUM_PATH=/opt/pw-browsers/chromium`. The worktree was clean apart from this file.

- `gate:manifest`: 52 elements, no finding.
- `gate:typecheck`: no type error.
- `gate:lint`: 775 files, no finding.
- `gate:test-lint`: 590 files, no finding.
- `gate:prefix`: 879 files, no finding.
- `gate:sandbox-paths`: no sandbox path.
- `vitest run --project elements-node --project gates --project elements-build`: 95 files, 4699 tests passed.
- `gate:mutation` (above): exit 0.
- `gate:plants -- --affected bd232e1… --list`: 329 of 329 selected, which matches `plants.md`.
- **Full `pnpm test`:** not run again. It exceeded my 1700 s limit in round 1. As the orchestrator directed, I rely on the three projects that cover this change (elements-node, elements-build, gates) plus the gates above. The full suite and the 73 axe and visual plants are left to the PR's required CI checks, which the landing pass must quote.
- Visual and axe gates: not run here. This phase changes no element, story, style or baseline (R2-03).

## Earlier findings

- **R1-01:** partly resolved. T001-T017 are ticked at tasks.md:15-53. T018 is still open (R2-01).
- **R1-02:** resolved under operator ruling (a). `plants.md` exists, with the right base and selection and exit 0 for the 256 plants it ran. The 73 axe and visual plants are deferred to CI with evidence that holds (R2-02, R2-03).
- **R1-03:** resolved. manifest.test.ts:2262 pins the message. Mutation shows no survivor.
- **R1-04:** resolved. `dist/x.json` and `dist/x.js.map` are rejected at manifest.test.ts:2262. Mutation shows no survivor.
- **R1-05:** resolved. manifest.test.ts:2269. Mutation shows no survivor.
- **R1-06:** resolved. manifest.test.ts:2283. Mutation shows no survivor.
- **R1-12** (note): done. gates/bin/manifest.ts:8-12 now names the source-module location and the unmappable-reference exit 2.
- **R1-07, R1-08, R1-09, R1-10, R1-11, R1-13** (notes): no action required. R1-13 was declined because the line is a red assertion line, which is acceptable.
