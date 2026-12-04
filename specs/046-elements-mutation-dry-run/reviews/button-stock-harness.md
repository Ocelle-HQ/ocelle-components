# Isolated #55 stock Mutation evidence harness

The comparison pins source `7200ba9edcbdebe26fcfe2486a7831e60caf93ad` and tree `ba3661ab304c0b62835f965fcbbc2c3d9a767b58` to the landed #131 state. It uses the literal original comparison base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f`. The current Elements job policy is 75 minutes, and the locked Stryker Elements initial-test deadline is 45 minutes. Keep both caps and the ordinary test scope.

The ordinary planner on the clean pinned tree emitted 622 rows, 621 cuts, and stdout SHA-256 `c56e71afa6080ac8a81dd1cd1ac93f839a23e08e395cc094fd55feed81ee0c20`. Check the full plan digest and all three pre-enumerated rows before the matrix starts.

| Arm | Ordinary row ordinal, 1-based | Exact requested and effective selectors | Changed lines |
| --- | ---: | --- | ---: |
| `button-1` | 236 | `packages/elements/src/ocelle-button.ts:601-630` | 30 |
| `button-2` | 237 | `packages/elements/src/ocelle-button.ts:631-660` | 30 |
| `button-3` | 238 | `packages/elements/src/ocelle-button.ts:661-674,packages/elements/src/ocelle-code-block.ts:1-30` | 44 |

The last row retains the Code block sibling from the ordinary planner. The comparison measures actual job workload, including its initial setup and any sibling work.

## Trust and execution

The dedicated workflow accepts a push only to `ci/issue-55-stock-7200ba9e`, with read-only contents permission. Evaluate the proof branch separately from the required workflow. The plan job verifies the exact payload checkout and admits only the dedicated workflow, helper, test and this record as proof-branch changes from the payload. Every job uses the original pinned checkout and shared setup. The helper is read from the proof workflow commit into runner scratch. The stock matrix runs exactly `pnpm run gate:mutation -- --base "$BASE" --files "$FILES"` and preserves the ordinary process verdict.

Recover the run and full current-attempt hosted job inventory through GitHub. Expect one plan job and the three arm jobs. Bind both plan and arm receipts to their exact proof workflow commit, run, attempt, payload, tree, literal base, full plan digest and expected arm. Match each artifact ID and service digest to the corresponding upload in the authoritative job log. Use comparable runner image and architecture, exact pinned runtime and matching setup/cache conditions. Use authoritative job start and completion times for setup-inclusive wall time.

Each stock job records the exact command, tool and input pins, actual gate exit, and regular bounded stdout, stderr and selected Mutation report. The report is checked against the exact admitted effective scope before redacted files are saved. The capture records SHA-256 of raw bytes and redacted artifacts separately. Absent, nonregular, oversized or out-of-scope reports make the evidence incomplete. A cancelled job, missing upload or incomplete receipt cannot qualify. Keep the two historic attempts and their 45-minute timings separate.

The claim requires two complete hosted attempts with all three arm jobs and stock gate exits green. The slowest setup-inclusive passing arm must be at most 3,000 seconds under SC-005. If source inputs advance, rederive the exact button mapping and plan before publishing the diagnostic. This proof branch carries no production behavior change and is intended for separate hosted evidence.

## Local verification

The signed test-only checkpoint `346e7e874` produced five failures against the neutral helper. The same tests pass with the implementation and cover exact standard plan admission, mixed row validation, bounded regular file capture, failure-preserving verdicts and real receipt refusal for missing or out-of-range reports. Local workflow YAML parsing and Bash syntax checks passed. In a separate checkout at the pinned payload, the actual plan step ran through pinned pnpm and emitted exactly the three admitted rows. A local shell rehearsal of arm 1 used a canned gate report to verify the argv, unchanged input hashes and receipt wiring. Hosted timing and stock Mutation evidence remain pending.
