# Phase 1 correction evidence

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| O3-01 | Extracted the bounded winding and contour calculation, combined disjointness and crossing checks, simplified the path decoder and reference cache, and made queued invalidation belong to a single connection. Added numerical, SVG, cache and reconnect witnesses. | These are behavior-preserving refactors and coverage witnesses. The stock implementation can pass stronger tests. Required Mutation decides the result. | Element source and the clip geometry, clip proof, custom clip and Canvas browser suites |
| O3-02 | Raised the keyboard-focused dock button above adjacent controls. Restoring all three prior spacings lost 11 of 14 focus checks. Keep the clearance and require T026 attribution and independent image review. | Both default and enlarged native keyboard ring samples failed on a966fd234 and passed on the rebuilt package. | [Signed assertions](red-fix-3.log) and the strict-CSP Canvas browser suite |

The preliminary review caught an incorrect document fallback for a foreign shadow root before integration. The retained iframe witness requires conservative rejection there. Source verification passed 298 tests in five clip, viewport and fit suites. The earlier component and viewport check passed 518 tests before geometry integration. The full phase replays and required hosted verdicts remain separate.

The only changed non-suite test input is the standalone benchmark CLI. No suite imports it. Both test scope files explicitly include the Canvas and Studio consumers, including touch, built, Storybook and package checks. The runner also selects all changed suites. T027 runs the benchmark separately. No CI suite is deferred or excluded.
