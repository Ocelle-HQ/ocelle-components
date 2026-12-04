# Phase 1 verification

- Phase base `d3e130edeb91e6e82e6d746600af36e35a05940d`. The signed test-only commit `d76241c7fb0d9a7858d0d63be3cc1696edea94ef` recorded 41 intended assertion failures across four of the six selected suites. The red run covered the live contract, standalone registry fixtures, required verdict, affected selection and the real CLI. [Recorded red run](red-phase.log)
- The story TDD check passed on a signed implementation snapshot in an isolated worktree. The recorded red replay produced the same 41 assertions and exited 1, the final tests on the phase base exited 1, and the final head exited 0. The checker reported no problems.
- The five focused gate suites passed all 289 tests. The two Plants integration suites passed all 11 tests. Typecheck and the changed-file Code and Test ESLint checks passed. The sandbox-path check passed.
- The Unit test inventory planned 401 project/file pairs across six shards of 62, 63, 65, 74, 70 and 67.
- The scoped Mutation gate selected `gates/lib/ci-checks-contract.ts:183-187`, covering both authoritative count comparisons. It exited 0 with all 11 mutants killed, zero timeouts, and zero compile errors. Full hosted Mutation remains required.
- The full affected list selected 331 plants and judged none. The registry-only affected run judged all 13 registry plants as expected, including the original eight controls and the five seeded contract cases. Full hosted Plants remains required. [Affected Plants receipts](plants.md)
- The live contract documents 18 gate IDs, 19 required check names and seven helpers. An expanded comparison using the three planned release rows, 21 gate IDs, 22 required check names and the same seven helpers passed with escaped pipes in the describing cells.
