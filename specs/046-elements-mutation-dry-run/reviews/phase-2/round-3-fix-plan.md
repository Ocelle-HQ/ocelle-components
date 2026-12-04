# Phase 2 operator round 3 remediation plan

Resolve R3-01 on `6607e1400ec8d2e387c26af608a120c0b5de19cb`. The completed Code lint job failed on tested head `8296edae1be9f8c26082b110c2451860f28ca78c`. The checkout still contains the same comparator test bytes. A single-file run of the repository Code ESLint configuration reproduced the five diagnostics. [Operator finding](round-3.md) · [Hosted Code lint job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47269207977/job/144827357735)

## Type-only correction

Edit `gates/test/mutation-compact-shadow.test.ts`. Use `as unknown` on the five existing asymmetric matcher results at the unsafe assignment or return boundaries.

| Diagnostic location | Existing matcher result to type |
|---|---|
| 207:24 | Outer `expect.arrayContaining` assigned to the invalid-timing comparison's `histories`. |
| 244:11 | Outer `expect.arrayContaining` assigned to the earlier-attempt report's `histories`. |
| 245:27 | `expect.objectContaining` returned by the existing job mapping callback. |
| 247:47 | `expect.arrayContaining` assigned to the rejected comparison's `history`. |
| 248:46 | `expect.any(String)` assigned to the historical failure's `problem`. |

This preserves all matcher calls, argument values, nesting, report assertions and fixture selection. The behavior scope is the existing comparator test and its existing asymmetric matchers. Record the operator's type-only resolution in `round-3-fixes.md` with the lint proof and original red references.

The verification proof compares the entire emitted JavaScript of the original and amended test with pinned TypeScript 6.0.3 and the same repository compiler options, with declarations and source maps disabled for both comparison inputs. A read-only trial of the five casts passed Code ESLint with zero findings and emitted identical JavaScript, SHA-256 `d34b099bdfaf6fc7d77cf6d1d973869ef2d9faf3dab6281cf7339cc54930655c`. Repeat the comparison on the signed candidate. Keep the recorded anchor lines byte-for-byte, including their single occurrences at lines 202 and 241, and verify all historical anchors in the affected comparator file the same way. The operator finding concerns static lint, so the existing behavior reds remain the replay evidence.

## Verification and landing

1. Run the real full repository Code lint command `pnpm run gate:lint` on the integrated candidate. The scoped trial provides a quick check of the proposed syntax. Run the existing comparator suite with its original historical button control and all earlier-attempt fault rows.
2. Replay the integrated candidate through the normal phase checker with the preserved upstream pin `715cfec2a5b5ba1508dd53a670e12daa6984867e` and the checked-in phase scopes. Phase 2 must recover the 17 original and eight fix-1 assertions followed by a passing head across the four files in `test-scope.txt`. Phase 1 retains its recorded eight original, four fix-1 and thirteen fix-3 assertions and its existing canonical head scope. The two corrected test blocks are also exercised by the phase 1 assertion history. Record both judgments against the actual replay revision. [Phase 1 replay](../phase-1/tdd-check.json) · [Phase 2 replay](tdd-check.json) · [Phase 2 scope](test-scope.txt)
3. Keep the already-running advisory measurement attached to its own revision and attempt and preserve its receipts. The final signed candidate still requires its ordinary hosted Code lint and the remaining required checks. Keep the advisory and required Mutation routes and their decision policies intact.
