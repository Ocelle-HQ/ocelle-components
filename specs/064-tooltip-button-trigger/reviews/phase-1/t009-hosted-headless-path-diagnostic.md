# T009 hosted headless executable path diagnostic

GitHub Actions run 47505284425 attempt 1 used carrier `d1e4f54cd6b17ee2c95a123ce1abf7808048d28a` on its separate inventory diagnostic branch. The carrier is a direct child of subject `09dd69701fceecfce656c2dfb39c93ad50b09748`, tree `7f328c90868237a11392a23257eb1ef4cfc43f38` with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

| Carrier file | Git blob | SHA-256 |
| --- | --- | --- |
| `.github/workflows/tooltip-provisioning-evidence.yml` | `82fd658d3e990ca4cfef3d8b0719a750340da516` | `3382e0c0a36ca32d8449b8954aee57a311cedbe3a72336b7b116921f0eebdf6b` |
| `.github/probes/tooltip-provisioning-evidence.py` | `f906860fd7207d70c68616c43152cd8dc170753b` | `5db0b27c945a4ded3bd378cc5a391c8c0ac40491dfdc4e2895919dc2fbca2492` |
| `.github/probes/tooltip-provisioning-resources.py` | `1b2295d8e1bd61e9523a648d4322b0e6ba6c4a40` | `64c5a70e478c8824700114864ae66aebdbef2b78a020a0fe47c1277159c177f2` |

Official job 145628057924 passed the exact workflow/subject precheck and both pinned tool action steps on Ubuntu 24.04 image version `20261129.29.1`. Its measurement step logged `Tooltip provisioning evidence declined stage=online-inventory check=headless-installed-path.` at 09:39:16.4813282 UTC. The label follows a successful supervised online stock command and the earlier package, registry and Chromium checks. The headless browser's installed-path check stopped this attempt before its size, ELF and digest validation, FFmpeg inventory, or offline setup.

The carrier's hardcoded headless path used the full Chromium directory segment `chrome-linux64`. The locked Playwright 1.64.1 registry's Linux x64 executable tokens at `playwright-core/lib/coreBundle.js:34177–34181` give `chrome-headless-shell-linux64/chrome-headless-shell`. Its Ubuntu 24.04 archive and stock Chromium alias agree at lines 34259 and 35198–35204. The independent browser reference receipt records that exact archive member, 207,474,000 bytes and SHA-256 `4fa61f0ba0b4f89b7bec242c32ca16d3bccf69dbfef0651924a9ba8fede5f9d6`. That reference establishes the expected path and reference fingerprint. It does not record an actual installed copy on this hosted runner.

Upload was skipped and GitHub lists zero artifacts. The connector-decoded job log SHA-256 is `f87151ef949d6a5eedb994687754bebb64e63ede24d8290ed41b4eb3e5fa4c9f`. The provider summaries and exact log are retained with their digests. No complete tool manifest, offline success, Mutation or required CI result was produced.
