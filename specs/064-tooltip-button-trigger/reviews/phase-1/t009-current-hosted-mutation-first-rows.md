# T009 current hosted Mutation rows

Independent review verified attempt 1 of run 47477834407 on head `3d5cb2edf03a760dd177d7b56967af18cc13562d`, synthetic checkout `09dd69701fceecfce656c2dfb39c93ad50b09748` with ordered parents bba4a28d and the PR head.

The [replacement Tooltip shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/job/145541567851) passed the same `ocelle-tooltip.ts:461-515,tooltip-button.ts:1-30` selector that previously failed with three surviving findings. Both stock runs reported 25 changed-line mutants, 13 compile errors, and zero timeouts. The current report has zero surviving findings. The live source and stock configuration remained the same while the baseline grew from 4,223 to 4,225 tests. The native logs do not identify an exact killed ID for each formerly reported finding. The current official log SHA-256 is `d780fe3e981f5c9b976b425403e91fdc03771b57be339a0156ac831f302e8bbe`.

The [existing Button shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/job/145541567843) also passed. Its 30 changed-line mutants, 15 compile errors, and zero timeouts match the previous stock result. Four other Mutation rows and their aggregate were still pending at this observation. Whole required CI, independent phase approval and Phase 2 remain open.
