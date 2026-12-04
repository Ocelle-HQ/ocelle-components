# Hosted Typecheck correction evidence

The [Typecheck job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47283604774/job/144874849316) for `57eecec65403357999e1b1c8cd1ee3def62153ae` exited `1` with one `TS2345` finding at `gates/test/ci-checks-contract.test.ts:102`. Sampled [Mutation shard jobs](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47283604774/job/144875050120) [reported the same diagnostic](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47283604774/job/144875050145) before generating a mutation report. The pinned local TypeScript 6.0.3 compiler reproduced that one diagnostic with the repository compiler options and the exact original test file.

The tested candidate was `5fbdec0d42e73b811d15fc639016efdb240d7966`, tree `448a797de7a00b8238aee294b13e7fdbd4375613`. The single test-only change gives `it.each` an explicit readonly two-field tuple type. The three row literals, their order, the test name template and the callback remain byte-identical. The paired TypeScript JavaScript output, with source maps disabled for the comparison, was byte-identical at SHA-256 `f5b86081c1f5ec20b40b793fc6444b460101c8136e18b6486e70613b0300f93e`. All 61 recorded assertion lines and their exact occurrences remain unchanged across the seven [canonical red checkpoints](tdd-check.json).

| Verification on the correction | Result |
| --- | --- |
| `pnpm run gate:typecheck` | Exit `0`, no type error in the files of `tsconfig.json` |
| Vitest `gates` project, `ci-checks-contract.test.ts` | Exit `0`, 107 tests passed |
| Code lint with the repository ESLint config on `ci-checks-contract.test.ts` | Exit `0`, zero errors or warnings |
| Test lint with the repository test ESLint config on `ci-checks-contract.test.ts` | Exit `0`, zero errors or warnings |

The prior canonical replay and review receipts retain their recorded revisions. Full hosted Mutation and all required checks for the final PR head remain open under [T011](../../tasks.md#phase-1-check-the-ci-contract-against-the-registry).

After integrating main `c105fc84`, the exact candidate `20ef29ac` passed full Typecheck and canonical replay. The seven replay groups preserved 41, 9, 2, 3, 1, 3 and 2 assertion identities. The final recorded head suite exited 0. [Canonical replay](tdd-check.json)
