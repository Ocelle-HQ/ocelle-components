# Phase 2 operator round 5 dispatch proof

T010 exposes the existing dispatcher at `bdc8f0b01fb4832ee47dc4a29ac81c7dd985c661`, paired against `5b0003c573ef169ed93f0ffe215e8de308b5a06b`. Direct execution and the new importable function use the same mode validation, commands, process environment, Git requests, receipt I/O, streams and exit status. Passing explicit arguments through the function allows the ordinary test process to reach those operations. Importing alone is silent. This commit changes the calling boundary and carries a paired equivalence witness. New behavior changes require the test-only red described in the plan. [Operator approval](operator-round-5.md) · [Remediation plan](round-5-fix-plan.md)

## Paired command results

Ran both sides with Node `26.13.0`. The existing hosted fixture supplied exact historical diff and identity inputs for direct `matrix` and `compare`. The direct `collect` witness additionally controlled the process responses at the Git and Mutation-child boundary. The actual command handled the streams, parsed the synthetic receipts and wrote the output. This was a bounded CLI comparison and made no hosted claim.

| Direct case | Exit on each revision | Matched evidence |
| --- | ---: | --- |
| Eight-arm matrix | 0 | 709 stdout bytes, empty stderr, all eight arms |
| Matrix with wrong event head, missing runtime, unknown mode, and incomplete collect invocation | 2 each | Exact stderr bytes and empty stdout |
| Two-attempt comparison | 0 | 11,364 stdout bytes, empty stderr, three matched results, eleven Git requests using `/usr/bin/git` |
| Comparison with malformed earlier receipt or cancelled earlier job | 2 each | Exact comparison JSON, empty stderr |
| Comparison with wrong run metadata | 2 | 61 stderr bytes, empty stdout |
| Collect with child exit 0 or 1 and a completed receipt | 0 each | Exact Git and Mutation requests, 23 stdout and 32 stderr bytes including blank lines and terminal newlines, exact written receipt bytes with the child's respective verdict |
| Collect with a malformed receipt | 2 | Exact requests and stream framing with the existing appended diagnostic |
| Module import | 0 | No stdout or stderr |

The raw captures preserve both streams as base64 and keep statuses, signals, requests and written receipt bytes. `cmp` found the 13-case direct records byte-identical with SHA-256 `54c9a0db74f613c6d7b05848b25996493a83d2540c2449b8b3b8560c184717c9`. The imported-call cases separately matched physical `matrix` with default process arguments, physical `compare` with explicit arguments, and physical invalid-mode exit 2 with explicit arguments. The expanded record SHA-256 is `d3e41a0f90f1e4f3e8457cc3ac67a92eb1d62e8816a1c0553ac65d6ea1baa042`. The retained scratch evidence is `ocelle-tools/pr127-t010-cli-pair.mts` and `ocelle-tools/pr127-t010-cli-{baseline,candidate,in-process}.json`.

`pnpm exec vitest run --project gates gates/test/mutation-compact-shadow.test.ts` passed 23 tests at the base and dispatcher commit. `pnpm exec eslint gates/bin/mutation-compact-shadow.ts` exited 0 on the extracted dispatcher. The hosted 544-row finding receipt and revision-bound advisory evidence remain the inputs for later work. The focused and paired results here establish only T010. [Existing comparator suite](../../../../gates/test/mutation-compact-shadow.test.ts)
