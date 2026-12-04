# Phase 1 operator round 4 fix plan

| ID | Resolution | Failure evidence | Where |
| --- | --- | --- | --- |
| R4-01 | Planned | The exact required Code lint command reports `@typescript-eslint/no-unsafe-return` at the proxy forwarding return on the integrated candidate. [Hosted Code lint](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47261624826/job/144802201454) | `packages/elements/test/focusable-details.test.ts` |

1. Preserve the hosted failure and the local reproduction from `pnpm run gate:lint` on the round 4 base. The diagnostic names the return at line 63 in the retained CSSOM proxy. The test lint command uses a different rule configuration and cannot replace this receipt.
2. Limit the correction to an explicit `unknown` return type on the proxy `get` trap. Keep the forwarding getter body identical. The ordinary style lookup, receiver passed to `Reflect.get`, native method binding, and the two branches exposing an empty `::details-content` value retain the same behavior. The annotation is erased from the emitted JavaScript and adds no assertion or runtime branch.
3. Verify that the only test diff is the type annotation. Keep the original assertion lines and the previously signed phase, `fix-1` and `fix-2` red checkpoints. The lint failure and its matching green are the test-mechanics evidence for this round. A new behavior-only checkpoint would not supply evidence for this correction.
4. Run the exact `pnpm run gate:lint` and typecheck on the corrected tree. Run the canonical phase replay and require the original three assertions and both sets of two fix assertions to fail on their respective red and base paths, with the corrected candidate green. Retain the existing real dialog and drawer controls for omitted pseudo-element visibility, hidden and open panels, and painted `visible` and `auto` panels. Record the actual lint result and replay with the reviewed fix. Complete the registered hosted checks on the final integrated candidate.
