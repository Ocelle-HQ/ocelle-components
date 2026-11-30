# Phase 3 scoped capture

- Tested branch commit `72e67b6b54a9a60ee5b5385c307afa0aac6cb648` and tree `91cc6d0aaffc901c8676e285a0f2b842bbb87b52`
- Scope contains the four signed-off appearance and profile story IDs in both themes.
- Run 46449196133, attempt 1, used the pinned Docker and Podman capture. Each output was 1280 × 800.
- This run checked out the exact feature commit on a scratch branch. The draft PR is currently unmergeable against its advanced stacked base, so this receipt contains no PR merge parents. The pinned artifact, tested commit and Git blobs were reconciled before publishing the files.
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
