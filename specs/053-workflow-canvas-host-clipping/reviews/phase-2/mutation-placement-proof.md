# Follow placement sensitivity

T030 `4340bdd4` uses two rendered curved pockets centered at the same off-center point. On `508b9ddc8f4be9e6660cda4e6edb75d29b697eda`, the wider pocket accommodated the entire outline and transferred native focus after host acceptance. The narrower pocket kept the initiator focused and produced the expected finite provisional framing. Both earlier source-browser Reveal and Follow cases continued to pass. [Shared Chromium and lint proof](../phase-1/round-3-mutation-proof.md)

With only the `workflow-canvas-viewport.ts:480` search loop predicate replaced by `false`, the complete-fit case reached its placement assertion and missed the expected center by 138 CSS pixels. The narrower provisional control passed unchanged. The receipt SHA-256 is `6f835276c5cadf6af30de09461dfd9981544d27ff1d66afcc4b6216f8e2cafbd`. The source file was restored to its signed bytes. The corresponding ordinary stock Mutation judgment and the canonical Phase 2 replay remain due.
