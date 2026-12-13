# Phase 1 landing correction, round 3

| ID | Resolution | Behavior evidence | Where |
| --- | --- | --- | --- |
| L1-01 | fixed | The signed test-only checkpoint `1fa7439331467ec53961cd0270b12828521e3568` passed six selected integration cases with the original source blob `627dd331eb2dbd5f6ad087a9ed189459046e8d25`. The same cases passed after the explicit comparison. The original behavior passes on both inputs. | [Changed-path order](../../../../gates/bin/plants.ts#L713) · [Approved correction plan](round-3-sort-plan.md) |

The real Git fixtures verify the order in which the tracked diff and untracked scan encounter each path, then verify the complete CLI exit and streams. `Z-order-probe.txt` selects the full inventory ahead of the changed tracked `a-order-probe.txt`. For the supplementary Unicode case, the untracked path beginning with `U+10000` wins over the tracked path beginning with `U+E000`, as their UTF-16 code units require. In the mixed fixture, native descriptor proof leaves `zz-order-probe.txt (not mapped)` as the exact fallback cause. Without descriptor observation, the exact cause is `vitest.config.ts (not mapped)`. The earlier positive still selects the exact four root Vitest reader families. [CLI witnesses](../../../../gates/test/integration/plants.test.ts#L510)

The comparator returned the same ordering as the default sort for 144 pairs covering case, punctuation, prefixes, repeated values, composed and decomposed text, and the supplementary/BMP boundary. Equal strings compare as `0`. Deduplication and subsequent comparison and fallback logic keep their original behavior.

```bash
pnpm exec vitest run --project gates-integration gates/test/integration/plants.test.ts -t 'path first when combining|preserves the first full fallback|four actual root Vitest readers|narrowly only when the opened input'
```

Typecheck and scoped Code and Test ESLint passed. The eight original and three fix-1 red assertion identities and ledger remain unchanged. The integrated five-file canonical replay and exact hosted Code lint, Sonar, Plants and Mutation remain due. [Affected listing](plants.md) · [Original red ledger](red-commits) · [Hosted finding](../landing/round-1.md)
