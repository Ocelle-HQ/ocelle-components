---
triage: 066
issues: [31]
decision: op
target: "storybook-gate-diagnostics"
in_scope: [31]
out_of_scope: [10, 27, 28, 30, 32, 34, 48, 66, 86]
semver: none
spec_prompt: "For #31 and triage 066, expose the actionable underlying error when Storybook cannot evaluate its config, correct the documented package-only CSP build and document the live Plants shard modes."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T04:40:39Z
---

# Triage 066: Storybook gate diagnostics and CI contract notes

## Issues read

Issue #31 carries L2-01 and L2-02 from the landing review of mission 006. The first identifies stale Content security commands in two contracts and missing Plants CI modes in the gate CLI contract. The second asks for the underlying configuration error in the Storybook gate's exit-2 diagnostic. Both remain on main at `715cfec2a5b5ba1508dd53a670e12daa6984867e`. [Issue #31](https://github.com/Ocelle-HQ/ocelle-components/issues/31) · [Mission 006 landing review](../specs/006-storybook-workbench/reviews/landing/round-2.md)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #31 / L2-01 and L2-02 | Landing follow-up | In scope | The reported command and CLI documentation drift remains, and both recorded terminal modes still lose the underlying config diagnostic. [Issue #31](https://github.com/Ocelle-HQ/ocelle-components/issues/31) |
| #10 / PR #24, mission 006 | Merged Storybook workbench | Prior work, outside this op | Established package-only CSP and the operator-selected configuration error classification. That exit-2 rule and existing Storybook, Visual and Axe gate scopes stand. [PR #24](https://github.com/Ocelle-HQ/ocelle-components/pull/24) · [Storybook gate contract](../specs/006-storybook-workbench/contracts/gates.md) |
| #32 and #28 / PR #131, op 055 | Checked CI registry contract | Out of scope, shared document | At `56f278cb6eb65f1eb5a83e3f4224ecdafb28ebc2`, the open PR adds the required-check job-id column and counts, and still renders the stale Content security command. Reconcile the single command cell against the integrated table. The registry checker, counts and fixtures belong to op 055. [PR #131](https://github.com/Ocelle-HQ/ocelle-components/pull/131) |
| #48 and #34 / mission 056 | Hosted Plants scaling | Out of scope, coordinate | T001 reconciles the checked CI contract and T023 assigns the workflow owner the corresponding CI docs at rehearsal. Document the live CLI and reconcile the wording against any subsequently integrated route. Work allocation, evidence verification, cleanup and rollout belong to mission 056. [Issue #48](https://github.com/Ocelle-HQ/ocelle-components/issues/48) · [Issue #34](https://github.com/Ocelle-HQ/ocelle-components/issues/34) |
| #66 | Local affected selection | Out of scope | Its changed-path mapping is independent of the documented hosted plan, execution and verdict invocations. [Issue #66](https://github.com/Ocelle-HQ/ocelle-components/issues/66) |
| #86 / PR #108 | Anchored popover pilot | Out of scope, shared test file | At `ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db`, the integration-test diff changes only the expected count in the passing whole-repository build. The unreadable-config test block and gate parser are outside that diff. [PR #108](https://github.com/Ocelle-HQ/ocelle-components/pull/108) |
| #27 and #30 | Parallel manifest and run-summary work | Out of scope | Shipped custom-elements manifest paths and run-summary index conflicts have separate owners. [Issue #27](https://github.com/Ocelle-HQ/ocelle-components/issues/27) · [Issue #30](https://github.com/Ocelle-HQ/ocelle-components/issues/30) |

## Decision

**Op, semver none.** One phase covers the local Storybook diagnostic correction and the associated follow-up documentation. The workflow and gate exit codes already define the expected behavior, and the improvements need no package API or CI policy decision. The shared files have independent owners and changes, so the open PRs do not cover #31's diagnostic or its complete documentation scope.

## Scope

1. In the Content security entry of `contracts/ci-checks.md` and the `csp` entry of `contracts/gate-cli.md`, record the package-only build in `.github/workflows/ci.yml:218–226`, `pnpm --filter "./packages/*" -r build`. The CI command then runs `pnpm run gate:csp`. `gates/README.md:30` confirms the scanner scope is `packages/*/dist/`. Keep the correction local to the Content security row, including when integrating the checked table.
2. In the `plants` row of `contracts/gate-cli.md`, document the full default run and the three hosted invocations in `.github/workflows/ci.yml:359–423`. `--plan` prints the shard numbers as JSON, `--shard <k>` judges the assigned cases and writes their report, and `--verdict <dir>` checks the complete set of reports and their outcomes. Follow `gates/bin/plants.ts:257–274,378–397` and `gates/README.md:59–86` for the current invocation and result of each mode.
3. Teach the Storybook build gate to include the first useful underlying evaluation diagnostic in its single stderr cause for `storybook/.storybook/main.ts`. Calling the exact main classifier with the checked-in ASCII and Unicode `config-unreadable` recordings returned exit 2 with the same truncated `Storybook couldn't` wrapper. Both recordings already contain `Original error:` followed by `Error: Transform failed with 1 error:` and the actionable syntax text `Expected identifier but found ";"`. The checked-in `syntax-error` control still produced exit 1 with one story-file finding. Preserve the configuration path, exit 2, empty stdout and one clean diagnostic line. Retain the recognized-wrapper fallback when the underlying text is absent, and keep the signal, preflight and normal story-finding behavior.
4. Update the recorded-output tests and real unreadable-config integration test test-first, asserting the actual syntax detail in both recorded terminal forms and through the real gate. Strengthen the existing `error-config-unreadable` Plant's substring assertion so the old wrapper alone cannot satisfy it. Reconcile the gate contract's wording and its matching Plant description with that evidence. The existing integration helper and Plant already supply an invalid config fixture. The scope is the config-error assertion block, independent of PR #108's successful-build story count.

## Risks and open questions

- The logger wraps the diagnostic and emits terminal decoration. Use the existing line cleaning and the observed original-error block. A generic transform preamble alone would still hide the syntax error, while copying arbitrary continuation lines could embed a stack frame or path. Exercise the missing-detail fallback and preserve the diagnosed story-file failure as a control.
- The Plants CLI could not be invoked in this triage checkout because its `pngjs` dependency was absent. Its flag and workflow observations are from the exact pinned source and the checked-in gate README. The Storybook diagnostic was reproduced directly using the current classifier and the two original recorded command outputs.

## What would change this decision

Remove an individual correction from the op if it lands independently and the integrated baseline demonstrates the expected wording or diagnostic. Recheck the live Plants route if mission 056 lands before the docs are integrated.
