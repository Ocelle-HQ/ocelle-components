# Round 3 current-main replay

The signed merge `86fbee00b33aad59af8b3f31c7278449fb78a84b` integrates main `c105fc846ff00d4d4ca9b106d3e378fc0f16bbfb`. The story base command pinned that upstream before the ordinary phase 1 replay at exact head `c12b191cdb5492ea64e54efd3ff2ead85b85d8c3`. The replay selected the nine runnable gates files in the replay-base test diff, including the native setup and workflow-evidence suites. [Replay pin](replay-upstream.sha) · [Canonical receipt](tdd-check.json)

The four historical checkpoints and their final-test overlays were freshly executed. Each retained the exact assertion identities in the previous signed receipt, including project, file, named test, assertion text and occurrence, and helper identity where present.

| Checkpoint | Historical red | Final tests on integrated checkpoint base |
| --- | ---: | ---: |
| Phase | 34 | 34 |
| Fix 1 | 4 | 4 |
| Fix 2 | 3 | 3 |
| Fix 3 | 1 | 1 |

All nine selected files were green on the integrated head in 156.759 seconds. The canonical check recorded pass, head exit 0, and no replay problems. [Recorded reds](red-commits) · [Head receipt](check-head.log)

T013 remains open. The independently authenticated original shard still lacks the received child status, stderr and ledger values needed to attribute its fixture-only failure. The isolated historical checkout and plan were prepared. The original shard includes the Docker Visual integration and its pinned image was absent from the local cache, so the full historical replay remains unstarted under the host disk limit. T014 and T015 remain open for the pilot and exact hosted evidence. [Historical failure diagnosis](round-3-unit-evidence.md)

Full local Typecheck at `0d3b5057` exited 0 with no findings. The hosted diagnostic candidate uses the existing Unit parity marker to collect the complete Unit plan and shard results. The historical T013 failure cause remains unverified.

## Exact representative pilot follow-up

The draft's exact hosted candidate reported one remaining uncovered mutation for the ordinary pilot selector. Pinned Stryker 10.1.1 identifies it as the empty-string fallback after splitting the workspace package path. A nonempty string separator always yields a first segment, including when the relative path is empty. The fallback replacement left the ordinary behavior intact. The actual delimiter replacement reached the expected manifest key assertion. [Typed pilot](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47295882196/job/144915435326)

Commit 8577f91a makes the same first segment available without an optional fallback. The empty, direct and nested path outputs matched byte for byte. The pinned instrumenter retains the delimiter replacement at the same source span and the ordinary workspace package case failed at its existing named assertion under that replacement. The selector remains at the same source lines. A fresh exact standard Mutation pilot judgment and the broader typed findings remain pending.

## Thirty findings on the first integrated candidate

The [ordinary run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367) tested merge `2eaf239db28b545b0b4bbfb16df04cf00a460479` from `9b8bb4fe` against `803de702`. The table retains each reported row and links its exact selector. The logs supply lines without columns. The last column locates the follow-up at `aca42298`. Each control uses a focused fault or a proof that the old expression had redundant alternatives. No suppression, threshold or runner limit changed.

| Prior line and job | Operator and verdict | Replacement | Follow-up line and witness |
| --- | --- | --- | --- |
| [story-evidence.ts:600](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607551) | ConditionalExpression Survived | `false` | 605–607 · restored object identity |
| [story-evidence.ts:610](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607551) | ConditionalExpression Survived | `true` | 617 · executable consumer |
| [story-evidence.ts:610](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607551) | StringLiteral Survived | `""` | 617 · executable consumer |
| [story-evidence.ts:740](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607539) | MethodExpression Survived | `selected.every(({ file }) => file === path)` | 748 · membership after inventory validation |
| [story-evidence.ts:740](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607539) | MethodExpression Survived | `check.selection.changed` | 748 · membership after inventory validation |
| [story-evidence.ts:740](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607539) | ConditionalExpression Survived | `true` | 748 · membership after inventory validation |
| [story-evidence.ts:756](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607539) | ConditionalExpression Survived | `true` | 764 · cleanup without checkout |
| [story-evidence.ts:766](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607539) | ConditionalExpression Survived | `false` | 774 · JSON omission |
| [story-evidence.ts:1342](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607506) | ConditionalExpression Survived | `true` | 1350 · ordinary red |
| [story-evidence.ts:1344](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607506) | MethodExpression Survived | `helpers?.entries.every(entry => entry.label === label)` | 1352 · mixed helper declarations |
| [story-evidence.ts:1344](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607506) | ConditionalExpression Survived | `true` | 1352 · mixed helper declarations |
| [story-evidence.ts:431](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607534) | ArrayDeclaration Survived | `["Stryker was here"]` | 431–438 · require both mandatory captures |
| [story-evidence.ts:432](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607534) | ConditionalExpression Survived | `false` | 431–438 · validate each path segment |
| [story-evidence.ts:432](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607534) | StringLiteral Survived | `"Stryker was here!"` | 431–438 · validate each path segment |
| [test-evidence.ts:375](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607577) | StringLiteral NoCoverage | `""` | 381 · typed invalid reason |
| [test-evidence.ts:400](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607577) | ConditionalExpression Survived | `true` | 406 · control missing-module rejection |
| [story-evidence.ts:665](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607565) | CallExpression Survived | `;` | 672 · held snapshot verification |
| [story-evidence.ts:562](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607602) | StringLiteral Survived | `""` | 568 · checkout root key |
| [story-evidence.ts:589](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607602) | CallExpression Survived | `;` | 595 · descriptor release on both exits |
| [story-evidence.ts:640](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607587) | ObjectLiteral Survived | `{}` | 647 · input digest |
| [story-evidence.ts:646](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607587) | ArrayDeclaration Survived | `["Stryker was here"]` | 653 · first transcript entry |
| [story-evidence.ts:700](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607706) | CallExpression Survived | `;` | 707 · post-discovery check |
| [story-evidence.ts:1478](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | StringLiteral NoCoverage | `""` | 1486 · producer scope |
| [story-evidence.ts:1608](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | StringLiteral NoCoverage | `""` | 513–514 · installed dependency root |
| [story-evidence.ts:1478](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | ConditionalExpression Survived | `false` | 1486 · producer scope |
| [test-evidence.ts:310](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | ConditionalExpression Survived | `false` | 316 · invalid control state |
| [test-evidence.ts:310](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | BooleanLiteral NoCoverage | `true` | 316 · invalid control state |
| [test-evidence.ts:312](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | ConditionalExpression Survived | `true` | 318 · control test identity |
| [test-evidence.ts:313](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607569) | ConditionalExpression Survived | `true` | 319 · control case location |
| [story-evidence.ts:282](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48999157367/job/150711607540) | StringLiteral Survived | `""` | 282 · audited fixture paths |

Both tracked record forms require the two captures on a successful match. Missing separators and malformed records still fail. Splitting an empty path yields one empty component, already rejected. The control map starts as the candidate. A repeated path sees the restored parent, which cannot match a distinct new object while the parent matches the declared old object. An exhaustive comparison over three object names and sequences of one to four swaps matched in 66,420 cases.

Both arms must match their selected file inventories before classification consults changed-file membership. Keeping the changed paths intact preserves every query for a verified file. JSON omits an undefined causal property. Every invalid classification already carries its reason, which the narrowed result type now checks.

Hand-applied faults exercised audited paths, mixed declarations, control identity, tracked verification, cleanup, the receipt key, transcript and installed dependency root. The descriptor witness verifies a real open handle, then checks cleanup on both successful substitution and refusal of a hard link. The integrated run passed 799 tests in 23 files, scoped Code and Test lint, and Typecheck. Independent review cleared this delta for hosted verification after cold replay. The ordinary hosted run remains necessary.
