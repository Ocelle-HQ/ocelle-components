# T026 independent image review

**Approved for the 24 stock images listed below.** This review covers the product at `d6e3ea0030b96e7cee377ab3e6f9ae178ccd0a23`, tested against `b843a430f7bac08aca55b9797c2560acf5ab153e` in merge `1121280b0c07e4e9f112dbd3701d8f695ede60ad` with tree `251b733fb31aa67e2bb7415249700a5a44f6c588`. I reviewed the captures before any baseline edits. Only the named stock digests may be used. The final tree still needs fresh required checks.

## Independent checks

I verified the [Docker archive](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49433499709/artifacts/16830831317) SHA-256 `7ec3a3012ae099cf2c971b0f37548d81c70a052667ffa2b1d615214b7eea1f7c` and [Podman archive](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49433499709/artifacts/16831725459) SHA-256 `e7377a50df43dd1a1302a716f77dcce898de510376f411888deb68763969b09c`. I recalculated all 3,388 entries per engine. All 2,196 PNG paths match byte for byte across engines. I checked each proposed stock file against both manifests, the current diagnostic arm and the tracked original digest. The [capture job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49433499709/job/152164354280) used build `4d96334bbb9f9687713241611d9b151dba3a19509c5e350489150b45a64d70b2`.

Each engine recorded 164 native keyboard stops in each of the current and enlarged arms. All enabled visible controls were reached, visibly focused and inside the viewport. In both the full-page and native viewport screenshots, samples through the middle of all four sides contained all three default or five enlarged stroke pixels, including fractional CSS scales. These checks sample the strokes. They do not claim to measure every pixel around rounded corners.

The table counts changed pixels relative to the original. N, Z and R count changed pixels affected by reverting the navigator, zoom dock or relationship list spacing separately. J counts the rest, which depend on the combined geometry or camera. The side effects of a combined change include different available map height and a different edge of the footer. For every ordinary row the combined spacing reversal exactly reproduces the original, including J. A zero count for R gives no relationship pixel attribution. The stops column counts each profile separately.

## Two special cases

- **Combined state.** Reversing the spacing after render leaves five light and fifteen dark pixels at x = 179, along the left edge of wrapped relationship text. I compared all 22,440 pixels in the original rectangle from (172,460) to (304,630), excluding its right and bottom boundaries, with the stock capture two rows lower. All matched, including every residual. The delivered text is translated by the additional two pixels of padding. The isolated repaint differences belong to the diagnostic arm only.
- **Reduced motion.** The story activates Follow before normal observation. Reverting the old padding too early prevents Follow. Keeping the necessary internal clearance while restoring the original external height at the click yields the original y = 51 request instead of y = 48. The final camera control reproduces both original images exactly. Docker and Podman differed on the light transient click rectangle in the two early controls. Width was 50.46875 versus 53 with the same right edge, changing left and x together. Both engines reached the same target, viewport and captured pixels. I accept this transient geometry difference for these diagnostic controls. It changes neither the stock evidence nor the final camera result.

## Per-path decisions

All paths are relative to `storybook/baselines/`. Each decision applies to the listed SHA-256 in both engines.

| Path | Decision | Changed | N | Z | R | J | Stops | Stock SHA-256 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `elements-ocelle-workflow-canvas--arranging.dark.png` | Approve, spacing verified | 27017 | 20482 | 766 | 4689 | 1080 | 7 | `432956ce37cbc25de54803b0cce44b8fd828b97daa0cb8330249d1a06233efb3` |
| `elements-ocelle-workflow-canvas--arranging.light.png` | Approve, spacing verified | 26553 | 20192 | 771 | 4519 | 1071 | 7 | `8c9e8ad342274fa79b829dbabf42aa96ee98ffc9ec7b3401acdea56818ca5577` |
| `elements-ocelle-workflow-canvas--branching.dark.png` | Approve, spacing verified | 25081 | 18565 | 766 | 4797 | 953 | 7 | `4e302086010f6340855667205bda35e167cec0e34b49e5631236be13d37b065c` |
| `elements-ocelle-workflow-canvas--branching.light.png` | Approve, spacing verified | 24618 | 18276 | 771 | 4628 | 943 | 7 | `f1e28e3f445dc901d9efa7e7cc56b1ff14b14510778e232f57739de3edbfaffe` |
| `elements-ocelle-workflow-canvas--combined-state.dark.png` | Approve, translation verified | 20635 | 17193 | 766 | 2666 | 10 | 7 | `a1f9bf03f95d1b177563ef70c73d866abed99ad091751db8c4143568cc1d725d` |
| `elements-ocelle-workflow-canvas--combined-state.light.png` | Approve, translation verified | 20168 | 16820 | 771 | 2575 | 2 | 7 | `2fdd8194e51abca16ffc0546896bdf8a7510a0f291799201dec5dae00c6787ac` |
| `elements-ocelle-workflow-canvas--empty.dark.png` | Approve, spacing verified | 5539 | 4773 | 766 | 0 | 0 | 3 | `9305c120383f554da3e8680f82ed3d37fb775275153e436ffb7ee599e58fb4bd` |
| `elements-ocelle-workflow-canvas--empty.light.png` | Approve, spacing verified | 5501 | 4730 | 771 | 0 | 0 | 3 | `6cc8ddab90d14245f6336e30f8ff671473b87fddf1ee43aa15e5255e0046b436` |
| `elements-ocelle-workflow-canvas--named-connections.dark.png` | Approve, spacing verified | 34791 | 27461 | 766 | 4984 | 1580 | 7 | `b0199096540266760d3fac3a74a61ec3593843ec68b1cd59f6e310e6e1cc53be` |
| `elements-ocelle-workflow-canvas--named-connections.light.png` | Approve, spacing verified | 34095 | 26938 | 771 | 4819 | 1567 | 7 | `d2aae1be8d1c0f16ff11d24bcaa85ba2e71c30b2b810cc21facf772382a915df` |
| `elements-ocelle-workflow-canvas--narrow-focus.dark.png` | Approve, spacing verified | 10678 | 6628 | 766 | 3284 | 0 | 7 | `c73a339b06a8f6a705937859c1cea46b1dad3470fdc484d69f9bdafeb42426aa` |
| `elements-ocelle-workflow-canvas--narrow-focus.light.png` | Approve, spacing verified | 10407 | 6467 | 771 | 3169 | 0 | 7 | `26db3523aa9bcda73a98463d6a9f16ffb7fff6acdcc80235b90070cc197f35f5` |
| `elements-ocelle-workflow-canvas--read-only.dark.png` | Approve, spacing verified | 21262 | 15035 | 766 | 4669 | 792 | 6 | `1f1bd15cf60a8081ab17ab60726bb4a6e9d150a9d2c6fd0e5dcb9c7de3bd2944` |
| `elements-ocelle-workflow-canvas--read-only.light.png` | Approve, spacing verified | 20858 | 14797 | 771 | 4508 | 782 | 6 | `d0120cba8ef39a7613685e6cf6b381c4a5440b3f37612880d13111b29e21521a` |
| `elements-ocelle-workflow-canvas--reduced-motion.dark.png` | Approve, camera verified | 15863 | 7440 | 766 | 4581 | 3076 | 7 | `302684a214b42500e71f3bd163af8a255dcd53c0861ebff8aadd040c7d9ab790` |
| `elements-ocelle-workflow-canvas--reduced-motion.light.png` | Approve, camera verified | 15559 | 7303 | 771 | 4419 | 3066 | 7 | `21f0aaef9bb350dc9ab82344357d7f4b2dae00bc3eddcb659a196c086f038750` |
| `elements-ocelle-workflow-canvas--rejected-connection.dark.png` | Approve, spacing verified | 26248 | 24724 | 1354 | 0 | 170 | 5 | `d66ee5136e5d75ea1247674a8b18b53cf6a89b57e2ff2c2e1e3e9fc1aef69bc2` |
| `elements-ocelle-workflow-canvas--rejected-connection.light.png` | Approve, spacing verified | 25757 | 24233 | 1359 | 0 | 165 | 5 | `3ee0eab0f3748850f91d6c52c4bd555fcda54dcf929c8e8851e94d4a1d480bdb` |
| `workflow-studio-authoring--journey.dark.png` | Approve, spacing verified | 33650 | 29725 | 767 | 3158 | 0 | 7 | `41ab2a67e7bf359b75d21aba03899d7472afecd94388344a8be5157365f97c7d` |
| `workflow-studio-authoring--journey.light.png` | Approve, spacing verified | 33072 | 29233 | 771 | 3068 | 0 | 7 | `8fbb5ada8016f8f3536dc5abc515dbc86f9376918dd50525094ba8153fde5663` |
| `workflow-studio-run-inspection--journey.dark.png` | Approve, spacing verified | 26476 | 21922 | 767 | 3787 | 0 | 7 | `5fde39250656f13e2447832e16ea0207c670e733c4c0f3b0d2f3298f917b9134` |
| `workflow-studio-run-inspection--journey.light.png` | Approve, spacing verified | 25967 | 21530 | 771 | 3666 | 0 | 7 | `bb77938423ab77159d46b16b99175087e363fa55970abb7491d3cea783ba5992` |
| `workflow-studio-software-delivery--journey.dark.png` | Approve, spacing verified | 47618 | 29470 | 768 | 17380 | 0 | 12 | `51d8987e5c7d3330842c0e6c816b356537b42db76ea8a347d1a1201054f98b97` |
| `workflow-studio-software-delivery--journey.light.png` | Approve, spacing verified | 46731 | 29148 | 771 | 16812 | 0 | 12 | `8901390a620ee3926dd947e9eba1ce0852c218ca9b984255f73e35ebfbd6bced` |
