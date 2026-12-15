# Follow placement sensitivity

T030 `4340bdd4` uses two rendered curved pockets centered at the same off-center point. On `508b9ddc8f4be9e6660cda4e6edb75d29b697eda`, the wider pocket accommodated the entire outline and transferred native focus after host acceptance. The narrower pocket kept the initiator focused and produced the expected finite provisional framing. Both earlier source-browser Reveal and Follow cases continued to pass. [Shared Chromium and lint proof](../phase-1/round-3-mutation-proof.md)

With only the `workflow-canvas-viewport.ts:480` search loop predicate replaced by `false`, the complete-fit case reached its placement assertion and missed the expected center by 138 CSS pixels. The narrower provisional control passed unchanged. The receipt SHA-256 is `6f835276c5cadf6af30de09461dfd9981544d27ff1d66afcc4b6216f8e2cafbd`. The source file was restored to its signed bytes. The corresponding ordinary stock Mutation judgment and the canonical Phase 2 replay remain due.

## Integrated placement controls on 14 December

The [previous Reveal selector](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49084275587/job/150986167815) passed on `4bfd8dadc`. Commit `894348a13` adds outline and reference-box controls to the remaining viewport groups. All 44 placement tests passed in isolation and within the combined 557 source tests. Forcing the two search decisions at 547 and 577 changed the expected proposal from 310 to about 278.337 and from 304 to 604 respectively. Of 40 isolated replacements, 33 triggered assertion failures. The polygon check at 212, disconnected geometry at 317 and five finiteness controls at 327 and 330 still passed. These remain open for stock classification. [Combined evidence](../phase-1/round-3-mutation-proof.md)

## Integrated verification

At `d6e3ea0030b96e7cee377ab3e6f9ae178ccd0a23` the placement, navigator, Reveal, Follow and viewport suites passed in the 22-suite Phase 2 replay. All 17 pre-implementation assertions reproduced. All 40 hosted mutation shards including the final viewport range passed on merge `1121280b0c07e4e9f112dbd3701d8f695ede60ad`. See the [shared evidence](../phase-1/round-3-mutation-proof.md#integrated-verification) and [aggregate verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49424718008/job/152160921281). T026 retains the Visual, Unit and Plants integration checks.
