# Phase 3 scoped capture

- Tested branch commit `72e67b6b54a9a60ee5b5385c307afa0aac6cb648` and tree `91cc6d0aaffc901c8676e285a0f2b842bbb87b52`
- Scope contains the four signed-off appearance and profile story IDs in both themes.
- Run 46449196133, attempt 1, used the pinned Docker and Podman capture. Each output was 1280 × 800.
- This run checked out the exact feature commit on a scratch branch. At the time, the draft PR had merge conflicts against its advanced stacked base, so this preliminary receipt contains no PR merge parents. The pinned artifact, tested commit and Git blobs were reconciled before publishing the files.
- The first capture rejected a visible fallback font for the appearance symbol. The corrected appearance symbol uses a token-styled shape. Seven browser tests and the exact ordinary host Mutation passed after the correction.

[Capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46449196133/job/141954731340) · [Artifact ingestion](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46449864132/job/141957119311) · [Ordinary host Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46449212135/job/141954787012)

| Baseline | SHA-256 |
| --- | --- |
| `elements-ocelle-anchored-popover--appearance-closed.light.png` | `3127fe7c8396351c61d4718feb9f2bcb6ece9cd1739b96002047b3f75fb02ffd` |
| `elements-ocelle-anchored-popover--appearance-closed.dark.png` | `7882671fdeaa2c174257b792494a3613c3becc52a3ffbf7a98f60ea307629f69` |
| `elements-ocelle-anchored-popover--appearance-open.light.png` | `c369a6a0357e7a4a5b536dd8a1cfd2b47c2b4143110047cad618a1f1077a65d5` |
| `elements-ocelle-anchored-popover--appearance-open.dark.png` | `23160a6c8a3235f6e047dd95c657add1de7ef136f1630db42e92d063e3cb0d95` |
| `elements-ocelle-anchored-popover--profile-closed.light.png` | `9a12f4a8aeb9f9b72eab77488961b710f7b72d9e64def33e1dd8a268d887bbf9` |
| `elements-ocelle-anchored-popover--profile-closed.dark.png` | `6f60560725b15eca17135461ff2c22497dcada06af1511f8554c4107aab0cca8` |
| `elements-ocelle-anchored-popover--profile-open.light.png` | `4d0f7a347c8465f93e475f7d1c81ded0d0f2b096e3cbeb71ebb57e03feb73a95` |
| `elements-ocelle-anchored-popover--profile-open.dark.png` | `79d5bd38ab233208c89bb98e126393fba01106ace02320597707ac00a79aba22` |

The corrected accessible profile label produced byte-identical baselines in a separate scoped run on both pinned engines. [Re-capture comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46452156518/job/141965282477)

Image pin `mcr.microsoft.com/playwright@sha256:ee15712262f017b8157421b212b12099146645f44b1bc5c0514cbbe6a229b1d0` for `linux/amd64`. The successful capture step took 105 seconds, from 2026-11-30T15:21:00Z through 2026-11-30T15:22:45Z.

## Live PR capture

PR #108 used signed head `828af9d81e2294ca19ea854c79b21f6e4545c549` and base `e7658048a82d24714f8e395d814a396d2db9e0d2` on `pilot/036-audited-tooling-base`. The tested merge `ebf604fadc775ab83ea24b22faf3a8441e5eb88b` has those parents in base, head order. The tested merge and feature head share tree `a1c4ea40db17d05d42ea34f48f4b7820a072548e`.

Run 46472422477, attempt 1, used Docker and Podman at `mcr.microsoft.com/playwright@sha256:ee15712262f017b8157421b212b12099146645f44b1bc5c0514cbbe6a229b1d0` for `linux/amd64`. The scoped capture step took 94 seconds (2026-11-30T17:22:04Z through 2026-11-30T17:23:38Z).

The artifact contains exactly the eight requested 1280 × 800 PNGs. The verification job checked each SHA-256 and matched every PNG byte for byte to its Git blob on the tested merge. Capture reported zero writes. Uploaded artifact `15402624637` has archive digest `sha256:6aa306b8fe565b90ef2b052d9cdf9b8530198eb686c0d7c9dde6ebef91fd97cd`. [Live capture](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472422477/job/142037547971) · [Artifact verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46473006763/job/142039610347)

| Baseline | Live SHA-256 | Tracked Git blob |
| --- | --- | --- |
| `elements-ocelle-anchored-popover--appearance-closed.light.png` | `3127fe7c8396351c61d4718feb9f2bcb6ece9cd1739b96002047b3f75fb02ffd` | `472eadd1e4d5c63deb5d06f875e867c8151f1d71` |
| `elements-ocelle-anchored-popover--appearance-closed.dark.png` | `7882671fdeaa2c174257b792494a3613c3becc52a3ffbf7a98f60ea307629f69` | `8eee2694876b97235e577c54d94b024945d4e502` |
| `elements-ocelle-anchored-popover--appearance-open.light.png` | `c369a6a0357e7a4a5b536dd8a1cfd2b47c2b4143110047cad618a1f1077a65d5` | `759d42be7c9693b34b2e4476654099c1462413d7` |
| `elements-ocelle-anchored-popover--appearance-open.dark.png` | `23160a6c8a3235f6e047dd95c657add1de7ef136f1630db42e92d063e3cb0d95` | `f9003183d9b6fd9632d5432d7f1054b5fc43e2c5` |
| `elements-ocelle-anchored-popover--profile-closed.light.png` | `9a12f4a8aeb9f9b72eab77488961b710f7b72d9e64def33e1dd8a268d887bbf9` | `124cf4f313822b8f132124912302aa44f06a8c2c` |
| `elements-ocelle-anchored-popover--profile-closed.dark.png` | `6f60560725b15eca17135461ff2c22497dcada06af1511f8554c4107aab0cca8` | `ccb90fc0b241f47ba54dc72ff03a155a208de4a6` |
| `elements-ocelle-anchored-popover--profile-open.light.png` | `4d0f7a347c8465f93e475f7d1c81ded0d0f2b096e3cbeb71ebb57e03feb73a95` | `51eb4b6bd9321ef74475aac6ec7cff2eb8fe6ad5` |
| `elements-ocelle-anchored-popover--profile-open.dark.png` | `79d5bd38ab233208c89bb98e126393fba01106ace02320597707ac00a79aba22` | `38bcc9d94e28ea4f59a385a9d44e9e6e337b4e4b` |
