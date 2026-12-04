# Verify mutation dry-run changes

1. Install with pinned Node and pnpm using `pnpm install --frozen-lockfile`. Use the pinned Playwright Chromium for affected browser tests.
2. Run `pnpm exec vitest run --project gates gates/test/mutation-shards.test.ts gates/test/mutation-split.test.ts gates/test/mutation-report.test.ts`. Check the added comparison cases and diagnostic fixtures.
3. Use `pnpm run gate:mutation -- --base <base> --plan` to verify the control. For one compatible pair, run the two standard selectors independently and their exact union with three isolated outputs and consistent runtime settings. Confirm identical mutant identities, outcomes and gate verdicts. Repeat for the seeded survivor and confirm both verdicts block.
4. Use matched hosted arms to prove timing and variant coverage, with the control and candidate using the same base, tested tree and image. Record the comparison, both aggregate initial-run times, critical path, and the slowest job's headroom. Keep the faster path advisory if parity, failure handling or savings remain unproved.
