# Phase 4 review corrections

The advisory command verifies one completed producer. It has no effect on required job selection, scoring or promotion. The earlier live qualification applies to its recorded module blobs only. The current modules have changed since then. #40 remains open for eligibility and first-use measurement.

## R1-01 — Mutation

The [previous run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47857262162) reported 20 findings in nine shards. We recovered the signed oversized inventory page, receipt fallback and UTF-8 commits. Additional tests exercise metadata types, page totals, upload order and incomplete archive regions. The parser reads local entries and the directory through separate bounded views and requires exact cursor equality. Truncated reads still fail at the public boundary. Both transport and offline validation use the same record checks.

The [next run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49094201822/job/151017473545) left a single survivor. Emptying the receipt parser's catch returned the same undefined value. Commit `2851015a` uses one fallback after the catch. No exclusion, timeout, threshold or equivalent record changed.

The [required run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49095603421) checked merge `3d7da5f76cd18f33af087b34101aa035a6867833` of main `a588e5b19a449ebad38f9cae537f3f69cd51617f` and head `2851015a2f6a32fec011b11005c1744b6c598966`. Its tree `46ef3ec40e7582b44babe0da68c232756a3fd528` matches the head. The 22 Mutation shards reported no survivors across 1,488 mutants, with 454 compile errors and eight individual timeouts.

We repeated the eight timed-out replacements in a disposable checkout. Five failed assertions on size or decoding. The empty encoding stopped module loading with a RangeError. Removing either the stream size guard or its body left a reader waiting. In an additional finite control with prefetch disabled, the stream closed on one extra read. Both mutations failed the expected rejection reason. The restored implementation passed. These checks explain the timeouts independently of the hosted classifications.

## R1-02 — Phase checks

[Plants](plants.md) lists selection from the recorded base. On `2851015a`, Typecheck passed. Code lint checked 850 files and Test lint checked 651. All 330 tests in the five scoped files passed. [Sonar](https://github.com/Ocelle-HQ/ocelle-components/runs/151022157163) and all 19 required checks passed. The Unit plan and six reports matched all seven published digests. The repository verifier accepted 453 files and 15,783 tests for the tested merge. The optional full comparison was skipped.

## Canonical replay

The file-wide inflater mock rewrote the missing import on the pre-scaffold base. The stock runner rejected the resulting absolute path at `7002b1ea`. The two local spies in `feb5f2e4` restore the original binding after each observation. The unchanged assertions still require the exact limit and refusal before inflation.

The [replay](tdd-check.json) on `2851015a` reused the verified producer result and ran the base, scaffold and current checkout fresh. The base reported the expected missing modules. The scaffold reached the same 140 identities as signed producer `b606efb3`. All five current files passed.

## Uncut phase-base check

The local invocation at `7002b1ea` exited 2 without a report. The [isolated run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49094589350/job/151018563158) on the same revision classified 1,518 mutants. It found the same single receipt fallback as required CI.

The [repeat](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49095629037/job/151021873224) verified the exact head and tree above and phase base `34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346` on a clean checkout. The standard plan printed 85 shards including other work already on main. The ordinary gate selected all three changed verifier modules once each with no cuts. Actions lines 1–250, attempt lines 1–177 and provenance lines 1–267 passed. All 7,055 initial tests passed. Of 1,517 mutants, none survived. The report lists seven timeouts, 472 compile errors and no equivalent records.

```sh
pnpm run gate:mutation -- --base 34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346 --files gates/lib/mutation/first-use-actions.ts,gates/lib/mutation/first-use-attempt.ts,gates/lib/mutation/first-use-provenance.ts
```
