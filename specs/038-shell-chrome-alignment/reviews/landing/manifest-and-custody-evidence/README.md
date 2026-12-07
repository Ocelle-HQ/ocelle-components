# Integrated manifest and custody checks

Verification ran on draft PR #150 head `cd5342ceac17311ca7d39d0e63e5dab36d8df89b`, integrated with main `a67dcbe9ee18c51379820acb6bb32490f14ae07c`. Stock regeneration reproduced the committed public manifest byte for byte. The public gate checked 52 elements with no finding, and all ten manifest overlays matched their declared outcomes. The source-only outside-reference and invalid JSON fixtures both returned their declared exit-2 causes under the stock Plant judge.

Sign-off passed on the 40 commits in the exact landing range. Sandbox paths checked 7,979 tracked files and found no prohibited path. The earlier red and green results are preserved separately. Draft PR #150 runs required CI on the exact GitHub merge tree.

[Draft landing PR](https://github.com/Ocelle-HQ/ocelle-components/pull/150) · [Required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47723698834)
