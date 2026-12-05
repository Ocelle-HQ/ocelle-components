# Physical Chromium controls for SVG rectangle radius caps

The two focused viewport cases passed on private test candidate `71d6409c7f9b5294b0c9a1055436cda0f5d9e2b6`, tree `395e3ef0df5b0115cbf9429a3eb2e08fb491a8f4`. Its initial exact stock result had JSON SHA-256 `4dd53bd760667752be8ced86785681c01d00164de85f6784739292a21c2690f7`. A separate four-arm run used Node 26.13.0, Vitest 5.0.5, pinned Chromium and one worker. Each arm ran both named radius-cap cases and skipped the other 114. [Previous automatic-radius controls](t029-bba4-auto-radius-physical.md)

The physical substitutions match the coordinates and stock source bytes of the earlier hosted T029 survivors. The ZIP SHA-256 is `4773128f7f6a463383d95c44978b718b77c453109c88abbe43582f800412ac3d` and the checked two-row map SHA-256 is `e6dbe5a26df2b561b96beda0d40fc1a4dba8b09cc35eb76208d6f01720ed991a`. Columns in `packages/elements/src/workflow-canvas-custom-clip.ts` are one-based with exclusive ends.

| Arm | Exact substitution | Exit | Oversized rx | Oversized ry | Raw JSON SHA-256 |
| --- | --- | ---: | --- | --- | --- |
| Stock | None | 0 | Pass | Pass | `b797d0ecfbb347e61ab116915424197aaed34985cc2fe3951d4d26d6c56aa79c` |
| ID 30 | Line 698, columns 23–32, `width / 2` to `width * 2` | 1 | Fail | Pass | `b9fb9d68f3eb4c0a8f6ad3db27809fa1e37bfbc4e2738d5434abd33d77c6d499` |
| ID 34 | Line 699, columns 23–33, `height / 2` to `height * 2` | 1 | Pass | Fail | `2ec3ad53e2c721f9f0314058676b469c8ef42be9c00441995cd643e93d864b4d` |
| Restored stock | None | 0 | Pass | Pass | `d8d4941605c0077f4d3de5624f7e44badf04f20178576d43580320e68cfdb167` |

Each variant preserved the computed radius and native hit controls and failed only its own measured-outline assertion. Both produced `[false, false]` where native clipping supports `[true, false]`. The other axis passed in each arm. The stock source SHA-256 `1b5384cb5befda2815356d1275142b78c3f0b2aeaebb12a78f1b8eec5788aa32` matched both restorations. The dedicated checkout returned to its prior clean detached revision. A preflight verified detached-child adoption and pidfd cleanup before the first arm. The launcher SHA-256 is `a449d4fc797814ea366785a49c354276e33c090d57dc46e529e4b4025dde09fe` and its acceptance record SHA-256 is `1dcd4026d2bcff04a3284620b34183c0094083695d5bdc91e8de25eda8f4b6d0`. GitHub main `bba4a28d` and PR #140 head `e1c30560` matched before and after.

The local controls establish sensitivity to these two exact arithmetic replacements. An ordinary hosted Mutation run, the remaining T029 rows, canonical evidence and required CI remain outstanding.
