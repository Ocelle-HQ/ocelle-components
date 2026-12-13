# Remaining affected Plants Git and ordering findings

Required run `47298013735` tested PR head `a048af679e1b1514c70ad46b0b34867647985823` against main `3b61feff1b9fd686c0890a696f38a1bc7516bc38` on synthetic merge `b6c68d3ccb2021c7fdd182ca9ca4231500a1cc9c`. The current run reports four survivors. The two cancelled jobs below have separate job-cap evidence. [Required run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735)

| Exact selector | Terminal evidence |
| --- | --- |
| `gates/bin/plants.ts:698-727` | Mutation exited 1 with four survivors, 91 mutants, zero timeouts and 22 compile errors. The survivors are line 705 `ConditionalExpression` replaced by `false`, line 705 `Regex` with `[\Da-f]{64}`, line 716 `ConditionalExpression` replaced by `false`, and line 717 `EqualityOperator` replaced by `left <= right`. The official annotation is “Process completed with exit code 1.” [Job 144922522437](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522437) |
| `gates/bin/plants.ts:770-771,gates/lib/affected-manifests.ts:1-30` | The Mutation step succeeded at 08:40:15 UTC and printed no survivors among 56 mutants, with 25 mutant timeouts, 15 compile errors and one equivalent record. The required job concluded cancelled. The official annotation is “The job has exceeded the maximum execution time of 10m0s.” [Job 144922522493](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522493) |
| `gates/lib/affected-manifests.ts:31-60` | The Mutation step and job concluded cancelled without a verdict. The official annotations are “The operation was canceled.” and “The job has exceeded the maximum execution time of 10m0s.” [Job 144922522521](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522521) |

## Git resolution coverage

Add two ordinary cases to `gates/test/plants-affected-inputs.test.ts` through the existing `changedInputs` entry. Both cases should pass on untouched behavior.

- Isolate the exit-status condition. Return a genuinely resolved, valid lowercase object ID on stdout with a controlled nonzero result from only the Git resolution call. Assert the exact `--affected phase-base does not resolve to a commit; pass the phase's base.sha` result and that `rev-parse` is the sole Git command. Delegate other calls to native Git on a disposable repository so a bypass reaches ordinary affected reads. The pinned instrumenter identifies both the full guard and its exit-status term as line-705 spans. Preserve the existing successful-but-invalid identity controls.
- Initialize a real disposable repository with `git init --object-format=sha256`. Tag a real base, save and modify a supported tracked manifest, and let the existing reader resolve and compare the file with no mocked Git output. Independently assert a valid 64-character lowercase object ID containing a decimal digit. Require the exact changed path, the pinned base on the real diff and tree reads, the known manifest comparison where the descriptor capability probe succeeds, and the conservative result where it is unavailable. The exact line-705 regex replacement rejects the genuine decimal digit. Keep the existing accepted 40-character ID and mocked 64-character descriptor cases.

Record untouched green and the individual named assertion failures under pinned replacements for both line-705 `false` spans and the exact bad 64-character regex. Sign the test-only return. A behavior change requires a reached assertion red before implementation.

## Explicit UTF-16 ordering

After deduplication, the sort contains each path only once. Both comparison variants match the current comparator on distinct strings. Changing `<` to `<=` also preserves equal results under the existing guard. Forcing the equality guard false returns 1 for an equal pair, so keep an explicit reflexive comparator without depending on which pairs V8 calls. The pinned instrumenter emits the useful `>=` variant at the same line and operator as `<=`. The equality guard also has a distinguishable always-true counterpart. Keep those live behaviors covered.

Use the built-in Node `Buffer` comparison of precomputed UTF-16 big-endian keys. Encode each distinct path once as UTF-16LE and swap each two-byte unit before sorting. The unsigned byte comparison then orders the original UTF-16 code units, including prefixes, surrogate pairs and equal strings. Emit the original strings. Preserve explicit sorting for the prior Sonar finding, the Set deduplication and the unchanged order-sensitive Git diagnostics. Keep the change local to path ordering in `gates/bin/plants.ts`.

The pinned Node probe agrees with the existing comparator across 529 ordered pairs and 25 complete lists containing case, punctuation, prefixes, BMP and supplementary units, lone surrogates and long common prefixes. Run the existing real CLI order and descriptor fallback controls before and after the structural change. Enumerate the revised lines with the pinned instrumenter and run each relevant exact replacement. Report any new survivor with its measured disposition. Do not change the Git validation, path identity checks or gate configuration to clear these residues.

## Integrated acceptance

Retain the 8+3 historical phase assertions, the exact one-line trim correction and its 211-input comparison, and the existing descriptor and manifest controls. Run the ordinary affected suites, full Code lint and Typecheck, canonical phase replay and independent review. Require a completed, green hosted matrix on the exact new PR and base. If a job hits the cap again, record its full selector, whole-job duration, step conclusion and any terminal Mutation output as a separate availability finding. Keep the required ceilings, thresholds, selected coverage projects and gate behavior.
