# Phase 2 operator round 3 fixes

| ID | Resolution | Red test | Where |
|---|---|---|---|
| R3-01 | fixed | This static typing correction uses the existing behavior reds. The 23 comparator tests passed, including the historical comparison and the earlier-attempt fault rows. | The five existing unsafe asymmetric matcher return or assignment expressions are typed `unknown` at their use sites. [Comparator tests](../../../../gates/test/mutation-compact-shadow.test.ts) · [Operator finding](round-3.md) |

The ordinary full repository `pnpm run gate:lint` exited 0 and checked 786 files with no finding. Before the fix, the Code ESLint rule identified exactly four unsafe assignments and one unsafe return in the comparator test.

Pinned TypeScript 6.0.3 emitted identical full-file JavaScript before and after the casts using the repository compiler options with declaration and source maps disabled for both inputs. The common SHA-256 is `d34b099bdfaf6fc7d77cf6d1d973869ef2d9faf3dab6281cf7339cc54930655c`. All 11 distinct recorded comparator assertion texts kept their exact line bytes and occurrence positions. The assertions above the amended matcher blocks remain at lines 202 and 241, each occurrence 1. [Phase 1 assertions](../phase-1/tdd-check.json) · [Phase 2 assertions](tdd-check.json)

The integrated phase replays and required hosted checks remain for the orchestrator on the signed candidate. The advisory measurement retains its original run and attempt identity.
