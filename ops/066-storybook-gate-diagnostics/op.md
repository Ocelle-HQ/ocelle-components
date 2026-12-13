---
op: 066
triage: triage/066-storybook-gate-diagnostics.md
issues: [31]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 066: Restore Storybook config diagnostics and update CI contracts

## Intent

Give contributors the cause of a failed Storybook configuration evaluation directly in the gate output. Correct the Content security build command and describe the Plants modes currently used by CI. [Issue #31](https://github.com/Ocelle-HQ/ocelle-components/issues/31) · [Approved triage](../../triage/066-storybook-gate-diagnostics.md)

## Acceptance

- Both checked-in terminal recordings and the real invalid-config build name `storybook/.storybook/main.ts` and include `Expected identifier but found ";"` in one clean stderr cause, with exit 2 and empty stdout. The gate keeps the recognized wrapper when the original detail is unavailable. A real story-file syntax failure still produces its existing exit-1 finding and summary.
- The invalid-config Plant requires the actionable cause. Its strengthened expectation and the two Storybook contracts agree with the observed gate output.
- The two foundation contracts show `pnpm --filter "./packages/*" -r build` for Content security. The gate CLI contract describes the full default Plants run and matches the live `--plan`, `--shard <k>` and `--verdict <dir>` invocations and outputs. Compare against the workflow and actual CLI before review.

## Constitution principles touched

Principle IV keeps the existing strict-CSP scan scope. Principle V keeps the Storybook verdict contract. Principle VII records `none` for this internal correction. Principle VIII requires a signed behavior red, independent canonical replay, changed-source Mutation and a verifiable Plant expectation.
