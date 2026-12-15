# T026 focus and layout evidence

Both phases approved product head `d6e3ea0030b96e7cee377ab3e6f9ae178ccd0a23`. The [hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49433499709/job/152164354280) verified merge `1121280b0c07e4e9f112dbd3701d8f695ede60ad`, main `b843a430f7bac08aca55b9797c2560acf5ab153e` first and that product head second. Tree `251b733fb31aa67e2bb7415249700a5a44f6c588`. [Capture and observation scripts](https://github.com/Ocelle-HQ/ocelle-components/tree/4645fca346845f59a1266c0100de3f33d43d08a3/visual-140) used the same build in both engines.

| Evidence | Verified SHA-256 |
| --- | --- |
| [Docker ZIP](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49433499709/artifacts/16830831317) | `7ec3a3012ae099cf2c971b0f37548d81c70a052667ffa2b1d615214b7eea1f7c` |
| [Podman ZIP](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49433499709/artifacts/16831725459) | `e7377a50df43dd1a1302a716f77dcce898de510376f411888deb68763969b09c` |
| Storybook build inventory | `4d96334bbb9f9687713241611d9b151dba3a19509c5e350489150b45a64d70b2` |
| Chromium executable | `d34f5d1962280380a576c40cd50139f11d0ed0cfb17f69dad37e8cc8fd2b73fa` |

Every file matched its corresponding 3,388-entry manifest. Both engines matched the repository container pin, architecture, lockfile, browser and toolchain. All PNGs agreed byte for byte across engines. Each stock image matches the untouched diagnostic capture and the previous proposed bytes. Each engine reached 164 controls in each of the default and enlarged outline passes. Every sampled stroke was complete and in the viewport. Restoring the old padding clips rings.

### Attribution

Navigator padding increased from 8 to 9 pixels on both block sides. The relationships list reserves 6 instead of 4 pixels on each side. The zoom dock now reserves 5 pixels below its controls instead of 4 at the default tokens. The two footer controls share a flex line when space permits. Either sibling can determine its height, so restoring a single control can leave pixels unchanged until the other sibling also shrinks. The table gives the changed pixels from the original to stock, followed by the pixels changed from stock by each independent reversal and the number of native focus checks per profile. Counts overlap and are not additive. The full per-channel counts, bounds, geometry, clicks, focused screenshots and hashes are in each archive under observations.

Reversing all three declarations reproduced 20 originals exactly. Two combined-state controls differed only in text antialiasing at x=179, on five light and fifteen dark pixels. Comparing the original list content in [172,304) × [460,630) with stock two pixels lower yields zero differences across all 22,440 pixels in each theme, including every residual. The restoration itself introduced that edge difference.

Reduced motion runs Follow before capture. The original spacing blocks Follow under the corrected outline proof. Keeping internal room while restoring external height for the click reproduces the original camera y=51 instead of y=48 and yields zero residual pixels in both themes. The two engine summaries differ only in the light pre-settle Follow button's left and width (833.53125 and 50.46875 versus 831 and 53) in both early controls. Both right edges are 884. The same control, map, requests, resulting cameras, settled geometry and pixels agree. The complete JSON summaries therefore differ even though the captures match.

| Path in storybook/baselines | Changed | Navigator | Dock | Relationships | Focus | Stock SHA-256 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| elements-ocelle-workflow-canvas--arranging.dark.png | 27017 | 20482 | 766 | 4775 | 7 | `432956ce37cbc25de54803b0cce44b8fd828b97daa0cb8330249d1a06233efb3` |
| elements-ocelle-workflow-canvas--arranging.light.png | 26553 | 20192 | 771 | 4592 | 7 | `8c9e8ad342274fa79b829dbabf42aa96ee98ffc9ec7b3401acdea56818ca5577` |
| elements-ocelle-workflow-canvas--branching.dark.png | 25081 | 18565 | 766 | 4895 | 7 | `4e302086010f6340855667205bda35e167cec0e34b49e5631236be13d37b065c` |
| elements-ocelle-workflow-canvas--branching.light.png | 24618 | 18276 | 771 | 4709 | 7 | `f1e28e3f445dc901d9efa7e7cc56b1ff14b14510778e232f57739de3edbfaffe` |
| elements-ocelle-workflow-canvas--combined-state.dark.png | 20635 | 17193 | 766 | 2670 | 7 | `a1f9bf03f95d1b177563ef70c73d866abed99ad091751db8c4143568cc1d725d` |
| elements-ocelle-workflow-canvas--combined-state.light.png | 20168 | 16820 | 771 | 2577 | 7 | `2fdd8194e51abca16ffc0546896bdf8a7510a0f291799201dec5dae00c6787ac` |
| elements-ocelle-workflow-canvas--empty.dark.png | 5539 | 4773 | 766 | 0 | 3 | `9305c120383f554da3e8680f82ed3d37fb775275153e436ffb7ee599e58fb4bd` |
| elements-ocelle-workflow-canvas--empty.light.png | 5501 | 4730 | 771 | 0 | 3 | `6cc8ddab90d14245f6336e30f8ff671473b87fddf1ee43aa15e5255e0046b436` |
| elements-ocelle-workflow-canvas--named-connections.dark.png | 34791 | 27461 | 766 | 5551 | 7 | `b0199096540266760d3fac3a74a61ec3593843ec68b1cd59f6e310e6e1cc53be` |
| elements-ocelle-workflow-canvas--named-connections.light.png | 34095 | 26938 | 771 | 5366 | 7 | `d2aae1be8d1c0f16ff11d24bcaa85ba2e71c30b2b810cc21facf772382a915df` |
| elements-ocelle-workflow-canvas--narrow-focus.dark.png | 10678 | 6628 | 766 | 3284 | 7 | `c73a339b06a8f6a705937859c1cea46b1dad3470fdc484d69f9bdafeb42426aa` |
| elements-ocelle-workflow-canvas--narrow-focus.light.png | 10407 | 6467 | 771 | 3169 | 7 | `26db3523aa9bcda73a98463d6a9f16ffb7fff6acdcc80235b90070cc197f35f5` |
| elements-ocelle-workflow-canvas--read-only.dark.png | 21262 | 15035 | 766 | 4730 | 6 | `1f1bd15cf60a8081ab17ab60726bb4a6e9d150a9d2c6fd0e5dcb9c7de3bd2944` |
| elements-ocelle-workflow-canvas--read-only.light.png | 20858 | 14797 | 771 | 4552 | 6 | `d0120cba8ef39a7613685e6cf6b381c4a5440b3f37612880d13111b29e21521a` |
| elements-ocelle-workflow-canvas--reduced-motion.dark.png | 15863 | 12205 | 766 | 4645 | 7 | `302684a214b42500e71f3bd163af8a255dcd53c0861ebff8aadd040c7d9ab790` |
| elements-ocelle-workflow-canvas--reduced-motion.light.png | 15559 | 12061 | 771 | 4465 | 7 | `21f0aaef9bb350dc9ab82344357d7f4b2dae00bc3eddcb659a196c086f038750` |
| elements-ocelle-workflow-canvas--rejected-connection.dark.png | 26248 | 24724 | 1363 | 0 | 5 | `d66ee5136e5d75ea1247674a8b18b53cf6a89b57e2ff2c2e1e3e9fc1aef69bc2` |
| elements-ocelle-workflow-canvas--rejected-connection.light.png | 25757 | 24233 | 1366 | 0 | 5 | `3ee0eab0f3748850f91d6c52c4bd555fcda54dcf929c8e8851e94d4a1d480bdb` |
| workflow-studio-authoring--journey.dark.png | 33650 | 29725 | 767 | 3158 | 7 | `41ab2a67e7bf359b75d21aba03899d7472afecd94388344a8be5157365f97c7d` |
| workflow-studio-authoring--journey.light.png | 33072 | 29233 | 771 | 3068 | 7 | `8fbb5ada8016f8f3536dc5abc515dbc86f9376918dd50525094ba8153fde5663` |
| workflow-studio-run-inspection--journey.dark.png | 26476 | 21922 | 767 | 3787 | 7 | `5fde39250656f13e2447832e16ea0207c670e733c4c0f3b0d2f3298f917b9134` |
| workflow-studio-run-inspection--journey.light.png | 25967 | 21530 | 771 | 3666 | 7 | `bb77938423ab77159d46b16b99175087e363fa55970abb7491d3cea783ba5992` |
| workflow-studio-software-delivery--journey.dark.png | 47618 | 29470 | 768 | 17380 | 12 | `51d8987e5c7d3330842c0e6c816b356537b42db76ea8a347d1a1201054f98b97` |
| workflow-studio-software-delivery--journey.light.png | 46731 | 29148 | 771 | 16812 | 12 | `8901390a620ee3926dd947e9eba1ce0852c218ca9b984255f73e35ebfbd6bced` |

## Original observation plan and prerequisites

This plan is based on `c9f4c0c25e95d573134490425bedd436f2b88805` and the signed scope in [T026](../../tasks.md) and the [round 2 plan](../phase-1/round-2-fix-plan.md#visual-disposition). The [artifact comparison](visual-artifact-comparison.md) identifies the affected images and authenticates the historical captures. Begin hosted observation after exact T024 integrated replay and independent Phase 1 approval. Record the approved product head, upstream, tested merge SHA, tree and ordered parents before capture. Any later change to the tested tree requires a fresh identity check and candidate capture.

## Stock capture and controls

Use the approved candidate's unmodified Storybook build, strict-CSP server and normal capture helpers. Record the lockfile and checked-in pin digests, built file inventory and digest, runner architecture, browser executable/version, Node and pnpm versions, container image ID and digest, and engine version. The archived Visual pin is Playwright `v1.64.1-noble`, digest `sha256:ee15712262f017b8157421b212b12099146645f44b1bc5c0514cbbe6a229b1d0`, `linux/amd64`, Node `26.13.0` and `chromium_headless_shell-1248`. Verify those pins against the approved checkout and collect independent Docker and Podman inspect evidence and raw results. Keep their output directories and receipts distinct. Use the same built bundle and stock settings in both engines, with exact layout observations collected inside each pinned image.

For each story/theme, first collect the stock no-injection screenshots in both engines with the ordinary focused capture helper. Compare with the exact tracked baseline blob. Use a fresh page and context for every diagnostic arm and hold story args, theme, viewport, DPR, font readiness, pointer, scroll, reduced-motion state, camera, selected state and settle routine fixed. On the unchanged build, the `current` diagnostic arm performs stock setup with no CSS change and must reproduce the corresponding stock PNG byte for byte before attributing any differences.

| Arm | Disposable CSSOM change on the same served bundle |
| --- | --- |
| `navigator` | Restore `.navigator` block padding to `var(--ocelle-space-2)`. |
| `zoom-dock` | Restore `.zoom-dock` block-end padding to `var(--ocelle-space-1)`. |
| `relationships` | Restore `.relationships` block padding to `var(--ocelle-space-1)`. |
| `all` | Apply the three declarations together. |

The counterfactuals change only focus-room layout. Keep host clip paths and filter behavior, element tree, interaction handlers, content and token defaults intact. Record every applied selector count, actual computed value and host identity. An absent control in a story needs evidence of absence and no layout attribution. Compare tracked baseline to stock, stock to each single treatment and `all`, then `all` to baseline. Keep per-channel pixel comparisons and changed-pixel counts, bounds, dimensions and residual regions. Treat overlapping single-treatment regions as interactions requiring explanation. Record no observed effect when the dock's computed padding and pixels agree.

Under ordinary pre-input capture and after native Tab reaches each affected present control, record host, canvas, map, navigator, dock and relationship rectangles, computed block-side padding, relevant clipping ancestors and transformed paint area, viewport containment, focused identity, computed outline width/offset/style and screenshot. On representative focused cases, capture at the default tokens and the already established larger-outline witness, clearly distinguishing the larger-outline witness from stock image comparison. Expected navigator 8 to 9 px per block side, relationship list +2 px per block side, and zoom-dock clearance of 5 px by default and 8 px with a larger outline are hypotheses to verify. Use focused pixels and clip evidence alongside geometry to confirm the full painted ring. An outline estimate alone cannot establish visible paint. Check that the corresponding controls still receive focus and that the clip/filter state, story and input identities match between arms.

## Image inventory and evidence

Use both light and dark for each of the 12 exact entries below. Begin with arranging, narrow-focus, combined-state and the three journey controls. Expand the same observations to the remaining entries before any per-path approval.

| Category | Exact story IDs |
| --- | --- |
| Workflow Canvas | `elements-ocelle-workflow-canvas--arranging`, `elements-ocelle-workflow-canvas--branching`, `elements-ocelle-workflow-canvas--combined-state`, `elements-ocelle-workflow-canvas--empty`, `elements-ocelle-workflow-canvas--named-connections`, `elements-ocelle-workflow-canvas--narrow-focus`, `elements-ocelle-workflow-canvas--read-only`, `elements-ocelle-workflow-canvas--reduced-motion`, `elements-ocelle-workflow-canvas--rejected-connection` |
| Workflow Studio | `workflow-studio-authoring--journey`, `workflow-studio-run-inspection--journey`, `workflow-studio-software-delivery--journey` |

For each `storybook/baselines/<story>.<theme>.png`, pair the tracked Git blob and its SHA-256 with Docker and Podman stock image SHA-256 values, historical candidate digest, and both engines' CSSOM evidence. Include dimensions, treatments, applied node counts, pre-input and focused PNG digests, layout JSON digests, difference bounds, residual classification and candidate disposition. Publish a manifest binding output files and their SHA-256 hashes to engine, arm, story/theme, candidate, server and build identifiers. Independently download the run artifacts, verify service archive digests and manifest entries, and confirm the hosted checkout SHA and pins from runner records. Keep direct references to the run, job and separate engine artifacts. Preserve raw payloads for review.

Use a historical proposed image only when the exact current candidate produces those same bytes in both engines and the reviewed layout explanation accounts for the changed regions. If current bytes differ from the historical proposal, only authenticated current stock captures from both engines can support a replacement. A diagnostic screenshot never supplies baseline bytes. Missing engine, unmatched capture, absent relevant focus evidence, unaccounted differences or incomplete provenance leaves the affected path open. Independent review owns the per-path disposition before any baseline write.

## Prepared inputs and limits

The existing scratch `capture-focused.mjs` (SHA-256 `e6d41b0ada675ddcfbf5e36df683bde09ec44e1c9a9d718ac0582e9699cd9682`) calls the stock two-engine helper, validates the container pin and writes engine-labelled per-image hashes. `observe-layout.mjs` (SHA-256 `07520c0b41ae1d86ea23bd94752b22187d886bafdd10bb19468ff198ec49be2e`) prepares fresh CSSOM arms and records pre-input pixels and geometry. Its diagnostic output currently estimates the ring box, captures only the pre-input PNG, and attempts only the first visible matching control. For review, supplement those gaps with trusted input to each applicable control, focused screenshot payloads, and matching clip/paint evidence inside the corresponding stock engine. Host-enforced image identity and pinned executable evidence are required as well as the script's environment check. Preserve the scripts and record the exact support inputs actually used.

This plan authorizes no hosted execution or workflow changes. No files outside this disposition were adjusted. Keep ordinary required Visual, Unit, Mutation, Accessibility and Plants checks, the Visual inventory and byte comparison, the seeded Plant expectations, and all baseline files intact during observation. The final candidate requires the complete required hosted verdicts.
