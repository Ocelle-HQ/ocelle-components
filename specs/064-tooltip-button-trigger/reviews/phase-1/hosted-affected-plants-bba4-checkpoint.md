# Independent hosted affected Plants checkpoint

I verified 15 of the 21 affected Plants cases in the completed shard artifacts from CI run `47466401713` on PR #145. The checked merge was `5064ce6f549ef36e29ea5f91c2c60d332af3d34c`, tree `c1789bf58b59019381112d9e4240fa244085938d`, with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6`. The latter was the GitHub run's PR head. [CI run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713)

The exact local affected census against the first parent named 21 of 331 cases, all selected by `packages/elements/src/ocelle-button.ts`. I compared it with the original ZIPs returned for the first four completed hosted Plants shards. Each ZIP matched GitHub's artifact ID, SHA-256 and size and contained only the corresponding shard JSON. All four JSON reports named their exact shard out of 77, with empty skipped and not-run lists. Every intersecting case reported `asExpected: true` and an empty diagnostic list.

| Shard | Job ID | Artifact ID | ZIP SHA-256 | Affected cases |
| --- | ---: | ---: | --- | --- |
| 1 | 145504374436 | 15910237187 | `a5fd3c4069b7768d0617355ed50a28acc15fedf9ed8fd5f244687344921c4eb1` | `manifest/fail-lost-attribute`, `manifest/fail-undescribed-css-property`, `manifest/pass-reordered`, `storybook-build/pass-repository` |
| 2 | 145504374362 | 15909921278 | `5db6d934d0b976d529c381b498dfec01bc668bc20f6888658a1a18dc5c59f45c` | `contrast/repository-values`, `manifest/fail-stale-property`, `manifest/fail-undescribed-event`, `manifest/pass-repository` |
| 3 | 145504374358 | 15910212583 | `4e80b9c74d821e4fb6e5b66060b473ae8337ca1803bef2c5f69c6b7fc07efd5a` | `brand-rules/repository-values`, `manifest/break-missing`, `manifest/fail-undescribed-attribute`, `manifest/fail-undescribed-property` |
| 4 | 145504374357 | 15909736445 | `cc578dc7819e8598a91ffe1d5fc1041c274680568532683fa27d242736f6a0ed` | `manifest/break-not-json`, `manifest/fail-undescribed-css-part`, `manifest/fail-undescribed-slot` |

The independently reconstructed intersection matches the retained intersection JSON, SHA-256 `c48fd7b7c3ef63936f4ba9aaeb7a9ecbc5018a4a6acaac99c7b04e3ec5416935`. The run was still in progress at review. Six affected cases remain unverified in this checkpoint: `axe/pass-repository`, `visual/fail-missing-baseline`, `visual/fail-one-pixel`, `visual/fail-same-pixels-other-bytes`, `visual/fail-token-changed` and `visual/pass-repository`. This receipt supplies only the named hosted outcomes. The required Plants aggregate and the other landing gates remain due.
