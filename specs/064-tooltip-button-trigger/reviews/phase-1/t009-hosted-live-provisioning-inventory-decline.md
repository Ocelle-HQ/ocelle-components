# T009 hosted live provisioning inventory decline

GitHub Actions run 47504801414 attempt 1 used carrier `f2d94168ac34de0c13bfd3a12f61fd5ae05ff780` on its dedicated branch creation push. This three-file carrier is a direct child of subject `09dd69701fceecfce656c2dfb39c93ad50b09748`, tree `7f328c90868237a11392a23257eb1ef4cfc43f38` with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

| Carrier file | Git blob | SHA-256 |
| --- | --- | --- |
| `.github/workflows/tooltip-provisioning-evidence.yml` | `1be7893147ae533c8b2653a25ed485e0ef514cb7` | `0856c8a51d01e1b4dc5e25a9bd6bf1655d0b13543b1c5686111d835142257158` |
| `.github/probes/tooltip-provisioning-evidence.py` | `0aa893a8786e735af425d726d9af6f928487fd83` | `afd442f4b9532423b9dea2060f3763de675cc68e0cb5dcaac87a1468bafeacdd` |
| `.github/probes/tooltip-provisioning-resources.py` | `1b2295d8e1bd61e9523a648d4322b0e6ba6c4a40` | `64c5a70e478c8824700114864ae66aebdbef2b78a020a0fe47c1277159c177f2` |

Official job 145626547128 passed the exact workflow/subject precheck and both pinned tool action steps on Ubuntu 24.04 image version `20261129.29.1`. Its measurement step logged `Tooltip provisioning evidence declined stage=setup check=online-package-inventory.` at 09:33:37.7640432 UTC. That literal can be reached only after the private online stock setup wrapper returns success. The exact wrapper requires native exit 0, scoped leader and resource checks while live, bounded pipe capture, descendant drain, and a final resource/time check. Thus this attempt passed the online wrapper before entering the package and browser inventory. Neither the underlying failing inventory check nor the private setup streams appear in the official log. Offline configuration and offline setup follow the failing inventory and were not reached.

The final upload was skipped and GitHub lists zero artifacts. The connector-decoded job log SHA-256 is `882753b633f37d1eb4aeb5b39976aff1f95e7f3d01658fadb507ca6eefb5f622`. The provider summaries and exact log are committed with their digests. This attempt supplies no complete runtime pin manifest, offline success, Mutation result or required CI result.
