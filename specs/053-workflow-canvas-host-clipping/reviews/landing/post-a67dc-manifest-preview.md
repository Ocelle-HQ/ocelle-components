# Local Manifest check against the latest main preview

The archived Canvas subject `20986f73` and main `a67dcbe9ee18c51379820acb6bb32490f14ae07c` require a single changelog reconciliation. Retaining both entries produced private merge preview tree `422042d34672bbc73c0801ea9d3af84fbed992fc`, with changelog blob `5b3e349f`. The preview preserves the original implementation and test bytes and the landed Manifest changes.

The stock Manifest gate ran on the preview tree using Node 26.13.0 and dependencies provisioned for the same lockfile blob `7b883ac9dbdd3866f907a7102f401575bb1f1a69`. It reported 52 elements checked with no finding, native exit 0, and empty stderr. The qualified follow-up used the stock explicit root argument from outside the preview checkout. Its wrapper exited 0 and verified checkout removal. Stdout SHA-256 is `9bb3d08ac3eb0217e9f4a91352886f10361837352f233cb4ad30a5fa5695cf60`.

This is a local integration observation. The phase replay and any landing candidate still depend on the exact #111 integration and its resulting current-main basis. No public PR head, phase status or required CI result changed.
