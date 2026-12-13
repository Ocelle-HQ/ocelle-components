# Implementation Plan — Reject shell runner errors as red evidence

## Reproduction

A lightweight replay on `80f96048` used the current installed and source shell scripts independently in scratch Git repositories with `focused_runner` unset. Each repository used base, scaffold, a test-only red and a green head. Both copies returned the same results.

| Input | Observed on both copies |
| --- | --- |
| Valid red test exit 1 | `red.sh` recorded the test-only commit |
| Usage error, test exit 2 | `red.sh` incorrectly recorded the commit |
| Setup exit 1 | The tests never ran. `red.sh` still recorded the commit as red |
| Valid recorded red, final base and scaffold exits 2, head exit 0 | Wrapper exit 0, JSON `pass` and no problems |
| Valid recorded red, final base and scaffold exits 1, head exit 0 | Wrapper exit 0 and JSON `pass` |

Triage separately reproduced the current Sign-off usage result and verified the range on a synthetic main merge. Supply the exact tested range explicitly when comparing an integrated branch, such as `origin/main..HEAD` when that ref is the integrated main. CI keeps its PR base and head inputs. The earlier plant-repo hook failed once and passed on rerun. Its test-body timeout is distinct from the cleanup hook. Revisit the hook when pinned evidence isolates a reproducible cleanup failure. [Approved triage details](../../triage/058-story-fallback-red-evidence.md)

## Approach

- Put the red tests in `gates/test/integration/story-redaction.test.ts`. Reuse its disposable Git harness and installed/source parameterization. Add cases in the fallback section. Keep the focused section and structured code under #111's existing ownership.
- In both `common.sh` copies, classify setup separately from the test command. On setup failure keep the original status in the redacted diagnostic, expose invalid evidence as 2 and avoid executing the tests. Preserve the test command's numeric status when setup and log capture succeed. Keep existing fail-fast prerequisite behavior and ensure a tool failure while capturing evidence cannot become red.
- In both `red.sh` and `tdd-check.sh` copies, accept assertion exit 1 as the sole shell red status. Keep exit 0's existing vacuity diagnostics on red lanes and report invalid statuses with lane and exit. Preserve the red ledger, redaction and JSON fields. An invalid lane disqualifies the replay even if head succeeds. Normal check completion still exits 0 and writes and prints matching JSON with status `fail`. Existing prerequisite failures keep their separate process exit. Retain the current unavailable and exempt outcomes and `null` for absent optional evidence.
- Preserve the optional scaffold case when the shell base and scaffold genuinely fail. The configured focused runner owns the exception for its positively identified pre-scaffold missing module. It may accept base 3 paired with scaffold 1. The shell fallback has no equivalent classification. Preserve ancestor checks, green head and split between the two runner paths.
- Document the shell status contract in `tooling/speckit/README.md` and in the comments of both `story-config.yml` copies. Keep their setting values. Add `OCELLE_VISUAL_ENGINE=docker pnpm run gate:plants -- --affected <base>` to the existing affected Plants section of `gates/README.md`. Use the precise phase base and record the actual command, exit and output in `plants.md`, with an explicit statement that the local run made no Podman comparison. Keep the selector and the hosted workflow unchanged.

## Test-first proof

In the disposable fixture, pin a test-only assertion red with successful setup, a passing head, and an actual tested Git base and scaffold. Make every negative independent so a correct status in a different lane cannot hide it.

- **Recording** Verify that usage exit 2 and setup exit 1 produce `red: false` and `recorded: false`, keep existing red entries byte-for-byte and preserve a redacted diagnostic. Use a fixture marker to prove tests did not run after failed setup. Confirm a failing assertion records successfully and a success does not.
- **Replay** Supply an otherwise valid review with independent exit 2 cases for recorded red, final base and final scaffold. Exercise raw shell exit 3 on base even with valid scaffold red, and a representative command failure such as 127. Require numeric lane results, a lane-specific problem and matching stdout and on-disk JSON with `fail`, while the completed wrapper and the head each exit 0.
- **Controls** Include full assertion red through base and scaffold with green head, and verify the no-scaffold record keeps a null field. Use the existing redaction, no-redactor and focused evidence controls in `gates/test/integration/story-redaction.test.ts` and the missing-module replay controls in `gates/test/story-phase.test.ts`. Keep the focused tests and their assertions intact.

Commit tests first and run the canonical phase red recorder. The fallback integration assertions must fail because invalid cases are wrongly credited. After changing both copies, pass the same tests, shell syntax checks, mirror comparisons and the full phase replay. Run the affected Plants command for the exact base and retain its actual output. Required checks run on the final integrated PR.

## Constitution Check

- Principle VIII applies to both entry points and to replay against the final tests. Existing redaction and review evidence remain auditable.
- The op changes one behavior and associated documentation in a single phase. No package surface, version, required workflow or scope exception is needed.
