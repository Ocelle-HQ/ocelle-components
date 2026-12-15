# #56 Phase 1 stock Mutation observation

GitHub Actions run `47398254929` attempt 1 failed the stock Mutation check on synthetic checkout `db7240f6731f155270aac0ecb8bdcde55743283d`, which merges published source `4220196aa1d7252a5470d9b0dd647d244a3ccbbb` into historical main `7200ba9edcbdebe26fcfe2486a7831e60caf93ad`. The authoritative job log records checkout and reaches stock diagnosis in job `145269793523`. Stryker's initial suite passed 4,221 tests in 2,057.677 seconds. The stock gate exited 1 after reporting nine survivors among 30 mutants with 15 compile errors, zero timeouts and zero zero-mutant entries. The connector also shows three other visible stock shards cancelled, and the historical Plants and Visual observations retain their own green verdicts. The current-main private canonical replay on `e3e9031d163db397cc74ea4a6721a1384fd6bb39` is separate. [Mutation job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47398254929/job/145269793523)

| Original source | Survivors |
| --- | --- |
| `ocelle-button.ts:596` validity guard in `describe` | ConditionalExpression → `false` |
| `ocelle-button.ts:597` exact identity de-duplication in `describe` | ConditionalExpression → `true`, ConditionalExpression → `false`, EqualityOperator → `this.#supplement.node !== node` |
| `ocelle-button.ts:601` release body | BlockStatement → `{}` |
| `ocelle-button.ts:602` exact owner/node refusal in `undescribe` | ConditionalExpression → `true`, ConditionalExpression → `false`, EqualityOperator → `this.#supplement.node === node` |
| `ocelle-button.ts:604` request for release render | CallExpression → `;` |

The three visible peer job logs independently bind the same synthetic checkout. Their total observed log intervals were about 4,512 seconds, consistent with the normal 75-minute Elements job cap. Each ends with a generic GitHub cancellation and supplies no final stock Mutation verdict. The checkout SHA and cancellation time are available for each. The connector listing is limited to the first page.

| Job | UTC setup to cancellation observation |
| --- | --- |
| [145269793576](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47398254929/job/145269793576) | 18:30:01.370 to 19:45:13.094 |
| [145269793586](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47398254929/job/145269793586) | 18:30:01.135 to 19:45:13.060 |
| [145269793596](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47398254929/job/145269793596) | 18:30:00.266 to 19:45:12.388 |

The affected button source is byte-identical between the exact synthetic checkout and the current private replay input. The historical jobs establish their own tested verdicts. The current replay and exact hosted mutation remain distinct.

T007 owns the button capability and T008 owns caller-side checks. Settled Phase 1 includes obsolete cross-root refresh and older-owner transfer controls through the tooltip caller. These controls can reject before the live button capability branch. Separate test-first return planning should account for exact reached button boundary transitions while preserving those controls. Use the existing private capability from the normal source harness if a test-only checkpoint can exercise it with actual connected author/native elements and retain normal scheduling, count and identity. Cases to evaluate are invalid connected receiver versus valid attachment, repeated same owner and exact node versus changed node, wrong owner/node release versus matching release, and actual native references after the normal scheduled release render. Establish whether stock assertions already observe branch-specific state or schedule events before asserting equivalence. Retain the old nine files and settle historical and any new red/green identities independently. No production, shared Driver, Phase 2, or published branch changes follow from this observed output alone. Keep T009 open.
