---
triage_ref: triage/072-mutation-first-use-and-button-headroom.md
target: specs/046-elements-mutation-dry-run
issues: [40]
decision: fold
landing: RESCOPE
scope: a2-advisory-producer-verification
in_scope: [40]
out_of_scope: [11, 27, 33, 55, 66]
semver: none
status: proposed
---

# Motion to deliver A2 producer verification separately

Under the approved [triage 072](../../../triage/072-mutation-first-use-and-button-headroom.md), propose a small advisory delivery with one maintained read-only entry for authenticating a completed Actions mutation producer. The collection serves a repeated concrete maintainer question in A3 preparation: whether the exact S3 cut had zero mutations in the separate control and in the combined arm, and whether the companion S1 outcomes actually match. Keep the #40 assignment, claim and open status. This motion proposes a technical scope under the existing triage. It records no new operator approval. [Scope and lifecycle proposal](a2-only-partial-scope-proposal.md) · [Issue #40](https://github.com/Ocelle-HQ/ocelle-components/issues/40)

## Repeatable evidence task

The earlier A3 analysis used three authenticated Chrome producer archives from run `47274170666/1` on provider head `5832e8b7eb28027cd96d681337ec23b9cd573e71`. The two ordinary predecessors and C1 had the exact expected selectors, with zero S3 mutants. The approved deployed qualification subsequently authenticated one of those producers in the same process, using the reviewed collector's original archive and artifact endpoints. [Earlier comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47274170666/attempts/1) · [Deployed qualification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47468624769/job/145511507146)

For the same A3 question, independently repeat the complete job-log and immutable artifact association on a different comparison, run `47287558938/1`, provider head `6e04d68374bf906ae34306cbfce11cadaaf8b31a`, repository ID `1442951599` and workflow ID `440480346`. The API confirmed the tested merge `714aadfeb9d01057713eccc68e95ea57a13f3ab0`, tree `8899b8f26e65eeab4943bc3721167562dac6d1ea`, with ordered parents `c105fc846ff00d4d4ca9b106d3e378fc0f16bbfb` and the provider head above. The tested workflow blob is `87173b8c2b5f25c7faee74edf5dbcbbf46548cc1`. The historical sampled source remains `f44991a3c626614aa9ff20adc5128c7112a4e699`, tree `8bdd5714ae38efe8b79f7117d458988bbf4c584c`, base `b67940a47436a0cc97df09596743fe69c4b24ba0`. The original exact-attempt log ZIP SHA-256 is `02738e6af0ff49b936ee6a38fa4be597c4742d87a04a22283c80500c3a9d9352`. [Independent comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47287558938/attempts/1)

| Row | Job / artifact | Exact complete log member | Published and checked ZIP SHA-256 |
| --- | --- | --- | --- |
| S1 | `144887911025` / `15821431548` | `7_chrome-first.txt` | `9037505671d79b22169098b2a425cbad54a73678b66951c6e048dff90e5fc1ee` |
| S3 | `144887911069` / `15820386964` | `3_chrome-second.txt` | `a49188948b11d274acd7d445fcbf39d6a965a6a7bedf2db3949a7de7f694c7cb` |
| C1 | `144887911031` / `15821306219` | `8_chrome-candidate.txt` | `e0e75bf1c841166e475c024dfcd6d778a02ff506da9cbd2d15b913a06fd7f0be` |

Each API job and upload step 6 succeeded. Its complete log matched the two checkouts, scoped upload name, digest, numeric artifact ID and byte size. The immutable ZIPs also matched API size and digest bytes before extraction. Direct local artifact delivery failed on this attempt; the GitHub connector delivered the original ZIPs by ID. Both S3 and C1 reported the explicit zero entry `ocelle-button.ts:224-253`. S1 and C1 matched the same 30 icons identities and statuses within the two effective icon ranges. This second collection was a manual verification and does not extend the first observer's deployed same-process qualification. Both comparisons remain historical evidence on the same sampled #110 source and give no fresh admission or first-use credit.

## Proposed exact delivery boundary

Use the maintained manual entry in the scope proposal and only the three byte-preserved A2 modules with their relevant tests. The entry accepts one independently reviewed producer manifest, authenticates the Git and Actions inputs, obtains the original attempt and artifact bytes with bounded read-only access, and returns a small verified result or a fixed refusal. It must remain usable for the same repeated comparison task without relying on scratch scripts or manually joining steps across runs. Its token comes from the approved caller context and stays on the GitHub API origin. The exact deployed file blobs and workflow remain evidence inputs, separate from candidate source or any future scoring.

The partial owns no workflow, scheduling, production scoring, ledger projection, source selection, retry or admission change. No status or timing from either archived run can qualify a future candidate. If the maintained entry cannot preserve the exact module behavior, trust boundary, and distinctly authenticated source and carrier identities, retain the archive evidence and stop the standalone delivery.

The new advisory follow-on starts on a fresh linear branch rooted at current main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Preserve the archived sequence and red identities, establish test-first entry-point behavior, run the exact canonical unit replay, and get independent phase review. Apply the approved fold process and replay the folded commits as applicable. Before landing, reconcile scoped typecheck, lint, ordinary tests, Mutation and affected Plants as applicable. Require independent integrated review and normal required CI on the exact candidate through `ocelle-land`. Any PR uses `Refs #40` and leaves the issue open.

This motion contains no implementation or workflow change and records no new runtime, gate or landing acceptance.
