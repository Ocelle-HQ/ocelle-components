# Implementation Plan: Restore Storybook config diagnostics and update CI contracts

- **Branch** `codex/31-storybook-gate-diagnostics`
- **Date** 2026-12-04
- **Specification** [spec.md](spec.md)

## Prove the diagnostic at both boundaries

Use `gates/test/storybook-build.test.ts` and the original ASCII and Unicode logs in `gates/test/fixtures/storybook-build/`. Both logs contain the `MainFileEvaluationError` wrapper, its `Original error:` block, the generic `Error: Transform failed with 1 error:` preamble and the actionable `Expected identifier but found ";"` detail. Strengthen the existing classified and gate-result assertions so the old wrapper alone fails. Preserve the competing story-finding assertion. Add controls for an absent or empty original block, generic framing without a detail and unrelated output outside the recognized block. Require the exact single-line output or an equally strict comparison that rules out terminal controls, extra lines and stack frames. Keep existing signal and preflight assertions.

Use the real `gates/bin/storybook-build.ts` path in `gates/test/integration/storybook-build.test.ts` with the existing invalid `main.ts` fixture. Assert exit 2, empty stdout, one clean stderr cause, its configuration path and the actual syntax text. Exercise `TERM=linux` and unset `TERM` using the test file's existing terminal controls where they apply. Preserve the two real story-syntax controls with exit 1 and their exact file, finding and summary. Sign only the two runnable test paths and run `.specify/extensions/story/scripts/red.sh 1 phase` before changing source or the Plant descriptor. The focused result must name the missing diagnostic assertions from the original terminal recordings and the real process. Setup, build dependency and unrelated story-count errors are unusable as red evidence.

## Correct the gate and its planted witness

Change `gates/lib/storybook-build.ts`. Reuse the existing ANSI and terminal-line cleanup and current signal and config-error recognition. Read the associated `Original error:` block, bound it to the recognized diagnostic and prefer the concrete syntax message after generic transform framing. Stop on a stack frame, a new block or unrelated output rather than passing it through as a cause. Prefer the recognized wrapper when reliable original detail is absent. Verify the existing signal precedence, CLI preflight, valid-index handling and story findings. No changes are needed in `gates/bin/storybook-build.ts` or in Visual and Axe gate entry points.

Require the useful detail in `gates/plants/storybook-build/error-config-unreadable/plant.json` using its existing cause comparison and keep the current fixture and `expect: "error"`. Match the Storybook gate and Plant contract wording to the new evidence. Run the actual placed Plant on corrected source. If an ordinary affected run selects every Plant because it sees shared source, keep its full `--list` receipt and use an isolated scratch candidate. Commit the candidate as the scratch baseline, make a harmless untracked change inside this Plant and use the real `--affected HEAD` path to judge exactly the case. Record both the selected case and its verdict. Full hosted Plants still runs against the integrated candidate. [Standing CI-first decision](../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)

## Reconcile the live command contracts

In `specs/001-repository-foundation/contracts/ci-checks.md`, replace only the command in the Content security row with `pnpm --filter "./packages/*" -r build && pnpm run gate:csp`. In `specs/001-repository-foundation/contracts/gate-cli.md`, document the same package build before `csp` and its `packages/*/dist/` scope. State the default full Plants run with its registry and structural checks, plus these hosted modes on the current route.

| Invocation | Observable result |
| --- | --- |
| `pnpm --silent run gate:plants -- --plan` | Prints one JSON array of numbered shards. |
| `pnpm run gate:plants -- --shard <k>` | Judges the assigned cases and writes `storybook/.visual/plant-shards/<k>.json`. The whole-set registry and structural checks run at verdict. |
| `pnpm run gate:plants -- --verdict <dir>` | Runs the whole-set checks and validates the reports against the recomputed partition, including complete coverage and outcomes. Missing, malformed, mismatched, skipped or unrun reports or cases make the check unable to run. |

Verify command text against `.github/workflows/ci.yml`, `gates/bin/plants.ts` and `gates/README.md`. Run the real current `--plan` and use a small disposable root with the existing integration fixture shape for a real shard report and verdict. Observe both a complete report set and the missing-report exit 2. Use a fixture with deliberate structural findings if useful and distinguish its exit 1 from the missing-report exit 2. Exercise the default inventory path on that bounded root or through the real integration control. Keep modes and report semantics independent of a fixed shard count. Record the live comparison and exit receipts alongside the placed case.

## Shared edits and verification

- T001 owns the entire Storybook integration-test edit in this op. Its edit is confined to the invalid-config block. PR #108 at `ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db` changes the successful-build story count in the same file. Preserve the story count belonging to the integrated tree. Verify the config red assertions and the successful-build control independently after integration. [PR #108](https://github.com/Ocelle-HQ/ocelle-components/pull/108)
- T004 owns the two foundation contracts for this op. PR #131 at `56f278cb6eb65f1eb5a83e3f4224ecdafb28ebc2` adds the checked table's job-ID column and counts. Retain its effective table and reconcile only the Content security command cell. When that checker is present, run its normal exact workflow/contract inventory check. T004 also rechecks the effective Plants route with mission 056's T001 and T023 owners before integration. Keep its workflow and CI documentation decisions in that mission. If mission 056 has landed, match the active invocation and stage roles. Keep other mission 056 work outside this op. [PR #131](https://github.com/Ocelle-HQ/ocelle-components/pull/131) · [Issue #48](https://github.com/Ocelle-HQ/ocelle-components/issues/48)
- Run `.specify/extensions/story/scripts/tdd-check.sh 1` and retain the intended assertions in the signed red and when the final tests overlay the base. Retain the corrected-head result, the actual placed Plant and the documented live CLI comparison. Run Typecheck, changed-file Code lint and Test lint and precise changed-source Mutation when available. Retain independent phase review and all required hosted checks for the final integrated PR.

## Constitution Check

This internal op preserves CSP enforcement, gate verdict policy and the required CI inventory. It has one bounded behavior change under Principle VIII with a real-process fixture and a Plant. The contracts are checked against actual commands and their output. No new public surface or principle exception is required.
