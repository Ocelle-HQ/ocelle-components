---
analyzed_at: 2026-12-04T09:23:39Z
head: a7675ca03da82656d758f827d6a0a2e45214f480
critical: 0
high: 0
medium: 4
low: 6
coverage: 100
---

## Specification Analysis Report

Facts checked against the tree at HEAD: the committed manifest has 52 modules, 52 own-class exports with `src/` paths, 12 re-exports with `./` paths (1 + 11), 75 `inheritedFrom` with `src/` paths, 5 `superclass` with `/src/` paths and 47 `lit` package references. Every export has kind `js` and none is a definition export. `gates/bin/manifest.ts:106` builds the `no-description` location from the generated manifest's `element.path`. `fullManifestOverlays` is at `gates/test/manifest.test.ts:22-31` and the plant count pin is `others: 253` (`gates/test/plant-runner.test.ts:757`). `gates/plants/manifest/` holds 12 plants. The `scaffold.sh` and `red.sh` scripts and `buildPackage()` all exist. The line references in plan.md's existing-test inventory point at the lines they describe.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| A1 | Ambiguity (red validity) | MEDIUM | `tasks.md:35` (T009), `plan.md:118-122` | T009 asks for a test that "a generated manifest with `dist/` paths" gives the `no-description` location `packages/elements/src/<name>.ts`. At the red commit the scaffold generator still writes `src/` paths, and the current gate turns those into `packages/elements/src/<name>.ts`. A test that regenerates through `generate()` would therefore pass at red and prove nothing. Only a fixture manifest with `dist/` paths, passed to `manifestFindings`, fails on main for the right reason (`packages/elements/dist/...`). That is the case plan.md:121-122 describes. | In T009, say that the test passes a hand-built fixture manifest with a `dist/<name>.js` module path and an undescribed member to `manifestFindings`. Do not have it regenerate. |
| I1 | Inconsistency | MEDIUM | `spec.md:200-201` (SC-003), `plan.md:106-107,157-159`, `tasks.md:32,36` (T006, T010) | SC-003 says "the generator's new tests … fail on the current main before the change". The plan and tasks both record the new two-run byte-identity test as a characterisation test that passes on main. As written, SC-003 cannot be met by the planned tests. | Change SC-003 so it excludes the recorded characterisation test (SC-005 determinism), or state in the plan that SC-003 does not cover that test. |
| C1 | Coverage gap | MEDIUM | `spec.md:85-92` (US3 scenario 4), `spec.md:202-203` (SC-004), `tasks.md:57` (T018), `quickstart.md:79-81` | SC-004 requires "the full plant run is green", and US3 scenario 4 requires that the three `style-lint` plants keep their outcomes. T018 runs only `gate:plants --affected <phase-base> --list` "then run them". It gives no command for that, and `gates/bin/plants.ts` has no `--only` flag. A change to the manifest selects every `manifest` plant (gates/README.md:102), but not necessarily the `style-lint` plants. Quickstart step 5 runs the full `pnpm run gate:plants`, but no task does. | Add the full `pnpm run gate:plants` run to T018, or at least name the three `style-lint` plants and the exact command that runs the affected set. |
| U1 | Underspecification (untested clause) | MEDIUM | `spec.md:141-143` (FR-002 "any other module reference"), `research.md:18-22` (R-01), `tasks.md:20` (T005) | R-01 chooses a generic walk so that keys like `mixins`, and keys the analyzer adds later, are rewritten too. The T005 fixtures cover only `path`, export, re-export, `inheritedFrom` and `superclass.module`. A per-key implementation, which R-01 rejects, would pass every planned test and would survive mutation of the walk. | Add a T005 fixture with a `{ module }` under a key the list does not name (for example `mixins[]`, or an unknown nested key) and assert that it is rewritten to `dist/`. |
| P1 | Inconsistency (task markers) | LOW | `tasks.md:16,77` (T002) | T002 is marked `[P]`, but it edits `packages/elements/test/node/manifest.test.ts`, the file T004-T007 also edit, and the Dependencies section says those tasks run in order. | Remove `[P]` from T002, or order it before T004. |
| T1 | Terminology drift | LOW | `tasks.md:8,19-33` | The Phase 1 heading says "User Story 1" but the phase covers US1, US2 and US3. The definition-export tasks (T005 and T006, which hold the US2 content) are tagged `[US1]`, so no task carries `[US2]`. | Tag the definition-export tasks `[US2]` (or `[US1, US2]`) and retitle the phase "US1, US2, US3". |
| T2 | Terminology drift | LOW | `tasks.md:46` (T014), `plan.md:133` | The tasks write the preflight argument as `--base <phase-base-sha>`, while the plan writes `--base <full-phase-base-sha>`. | Use the plan's wording "full SHA" in T014 if the preflight needs a full SHA. |
| C2 | Coverage gap | LOW | `spec.md:178-179` (FR-012), `tasks.md:73` (T021) | Only T018, in Phase 1, confirms that `packages/elements/package.json` and `gates/lib/plant-repo.ts` are unchanged. T021, the Phase 2 verify step, does not check again, although Phase 2 edits files that sit next to `package.json`. | Add the FR-012 unchanged check to T021. |
| A2 | Ambiguity | LOW | `spec.md:157-161` (FR-004, FR-006), `contracts/manifest-paths.md:26-28` | When a raw manifest already holds a definition export for a tag, FR-004 keeps exactly one. FR-006 places definition exports after the analyzer's exports, but it does not say whether the kept raw export stays in its raw position or moves there. | State which position the kept export takes, and assert it in the T005 "keeps exactly one" fixture. |
| C3 | Coverage gap | LOW | `spec.md:130-131` (Edge Cases, ordering "stable across … locales"), `tasks.md:32` | No task exercises locale independence. The two-run test runs in one locale. This existing behaviour (code-point sort) is unchanged here. | Optional: note that the code-point sort is the existing guarantee, or add a fixture whose path order differs between code-point and locale-aware collation. |

### Coverage summary

| Requirement key | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T002, T006, T008, T011, T012 | Module paths `dist/<name>.js` |
| FR-002 | Yes | T004, T005, T011 | Three input forms, `.js` reading, subdirectories, package step 0; the generic-walk clause is untested (U1) |
| FR-003 | Yes | T004, T007, T011, T015 | Three causes with their own messages, `exists` not called, gate exit 2 shown by `break-outside-reference` |
| FR-004 | Yes | T005, T006, T011 | One definition export per tag, checked against the `define()` call, raw duplicate kept once |
| FR-005 | Yes | T005, T006, T008 | Type-only re-exports kept, module mapped |
| FR-006 | Yes | T005, T006, T012 | Module order, exact ordered exports of icon and workflow canvas, two-run identity |
| FR-007 | Yes | T012, T018 | Regenerated, never hand-edited, gate passes |
| FR-008 | Yes | T015, T016, T018 | `fail-source-path`, `fail-no-definition` |
| FR-008a | Yes | T009, T013, T014 | Location from `sourcePath`; `fail-undescribed-*` copies regenerated |
| FR-009 | Yes | T014, T016, T018 | 8 overlays regenerated; `style-lint`, `break-not-json` and `fail-stale-property` left unchanged; full plant run not a task (C1) |
| FR-010 | Yes | T001, T002-T010 | Scaffold, then the tests-only red commit proven by `red.sh` |
| FR-011 | Yes | T019, T020 | Changelog Unreleased MINOR entry, README sentence |
| FR-012 | Yes | T018 (Phase 1 only) | Not checked again in Phase 2 (C2) |
| FR-013 | Yes | T008 | Clean build, packed list, `dist/` prefix, counts |
| SC-001 | Yes | T008 | Counts 52/52/12/52/75/5/47 match the committed manifest at HEAD |
| SC-002 | Yes | T005, T006, T008 | 52 of 52 |
| SC-003 | Yes | T010 | Conflicts with the characterisation test (I1) |
| SC-004 | Yes | T015, T016, T018 | Full plant run not a task (C1) |
| SC-005 | Yes | T006, T012 | Two-run identity |

### Constitution alignment issues

None. The plan's Constitution Check holds:

- VII: the change is MINOR and the changelog records it (FR-011).
- VIII: the scaffold commit comes before a tests-only red commit. The plants are gate proofs written in green, with the reason given, and the plan explains why they cannot be red-proven. The changed source is mutation-tested.
- "Gates are proven": every new failure mode has a plant.

Principle VI (named consumer) was raised and settled in spec check SPEC-1-11. The spec names #27, the 1.0.0 release #11 / pull request #121, and the generic tools that read the manifest.

A1 carries a Principle VIII risk: a test that passes vacuously at red. Fixing the wording as recommended removes that risk.

### Unmapped tasks

None. T001 (scaffold), T010 (red seal), T018 and T021 (verify) are process tasks. Each serves FR-010 or the requirements of its phase.

### Metrics

- Total requirements: 19 (14 FR, including FR-008a, and 5 SC)
- Total tasks: 21
- Coverage: 100% (19 of 19 requirements have at least one task)
- Ambiguity count: 2 (A1, A2)
- Duplication count: 0
- Critical issues count: 0

### Next actions

- No CRITICAL or HIGH findings: the feature may proceed to implementation.
- Before the Phase 1 red commit, edit tasks.md by hand:
  - T009: name the fixture manifest with `dist/` paths (A1).
  - T018: add the full `pnpm run gate:plants` run, or the explicit `style-lint` plants and command (C1).
  - T005: add a fixture with a non-listed `{ module }` key (U1).
- Change SC-003 in spec.md so it excludes the recorded characterisation test (I1), for example with `/speckit-specify` refinement or a direct edit.
- The LOW items (P1, T1, T2, C2, A2, C3) are optional wording and marker fixes.

No extension hooks are registered (`.specify/extensions.yml` has `hooks: {}`).
