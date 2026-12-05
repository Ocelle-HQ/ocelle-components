# T009 hosted provisioning attempt 1

The advisory provisioning run 47500035055 attempt 1 used carrier `c75808afe90aff523625b1d41d6e6cce10a0c757` on its dedicated branch creation push. The carrier is a direct child of subject `09dd69701fceecfce656c2dfb39c93ad50b09748` with tree `7f328c90868237a11392a23257eb1ef4cfc43f38` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

| Carrier file | Git blob | SHA-256 |
| --- | --- | --- |
| `.github/workflows/tooltip-provisioning-evidence.yml` | `9d410fd69fa24b439db54b252c66d13635524c10` | `3a3ee797e61db17e2916f5e795c0147bc766f1e1592a3a5b021d357b8c4c6d9e` |
| `.github/probes/tooltip-provisioning-evidence.py` | `0433f5787dbf8aef2b24c46fd3a6b525d9d0f9d3` | `4725aa64a1a5d34e2fdb542ccc6323e9a33541926b9af9a0721f351c5ab0d6e1` |

GitHub job 145611744248 authenticated the exact workflow and subject in its precheck, then the pinned pnpm and Node action steps succeeded. The provider reported ubuntu-24.04 image version `20261129.29.1` and the pnpm action exposed `/home/runner/setup-pnpm/node_modules/.bin/bin` as its updated bin directory. The private measurement step started at approximately 08:37:32 UTC and emitted a generic decline at 08:37:39.5959427 UTC. Its internal failing check, the status of the fresh stock setup and any observed browser/runtime digests remain unknown.

The final upload step was skipped, and the official run artifact list was empty. The connector-decoded job log SHA-256 is `32972cac455ca7723f04c7b65c20df93fd01dd975cb2a6ef61c85fb2437f399b`; the original decoded log and provider summaries are committed with their digests. This attempt supplies no reviewed runtime manifest and gives no hosted advisory or required CI credit.
