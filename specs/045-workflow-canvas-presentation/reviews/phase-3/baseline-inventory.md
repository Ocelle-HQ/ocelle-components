# Phase 3 baseline inventory

The integrated capture used exact source `150028be930b9bce2bfc13f9f7f21d8dc7cde663` from current main `0275440b71e11ed0245c11ebb6404760f365aa60` and the final visual source `66b5dafe55037f0c2865a48fc20db448900be2b2`. The pinned Chromium captures agreed byte for byte in Docker and Podman. The normal receipt records the exact image digest, capture driver and all 24 file hashes. [Normal capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47152070614/artifacts/15750155873)

| Story IDs | Light and dark results | Baseline ownership |
| --- | --- | --- |
| `elements-ocelle-workflow-canvas--` Arranging, Branching, Combined State, Empty, Named Connections, Narrow Focus, Read Only, Reduced Motion and Rejected Connection | All 18 match the committed phase baselines. | Existing files. |
| `workflow-studio-authoring--journey`, `workflow-studio-run-inspection--journey` | All four captures differ from current main. | These journeys are present on current main. Use the measured files for the integrated proof and landing. |
| `workflow-studio-software-delivery--journey` | Two new 1280 × 908 captures. | Both files are committed on the feature branch. |

The exact visual Plant delta changes `color-ink` in light to `#5A1E1E`. Applied to the integrated capture parent, it changed 22,163 Software delivery light pixels. Both pinned engines produced the normal dark hash. The existing Plant expectations gain just `workflow-studio-software-delivery--journey/light`. [Changed-token capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47152077509/artifacts/15750535407)

The feature branch built 432 stories. Its two themes yield 864 baselines and positive Axe runs. The unlabelled negative Axe fixture adds both themes for 866 runs. The empty-index fixture uses a metadata-only Software delivery registration so the built index still has zero entries. Four heavy count-only tests are assigned to the exact full Unit shards and companion gate runs in T016. [Branch Storybook build](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47152070319/job/144415941872)
