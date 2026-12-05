# T009 hosted provisioning diagnostic

GitHub Actions run 47500435807 attempt 1 used carrier `d06c87aff27a12352b84ff1890bd8b4dd36e6692` on the separate diagnostic branch creation push. This carrier is a direct child of synthetic subject `09dd69701fceecfce656c2dfb39c93ad50b09748`, tree `7f328c90868237a11392a23257eb1ef4cfc43f38`, with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

| Carrier file | Git blob | SHA-256 |
| --- | --- | --- |
| `.github/workflows/tooltip-provisioning-evidence.yml` | `b0d2f26dcb87766e024927ed9b16f9541132794f` | `ec30037ccebc657a225e76bd7aabd8e6e19e84ee7171e3bc61177e7cb621c418` |
| `.github/probes/tooltip-provisioning-evidence.py` | `526d038558570558759f2b0321249ddd0bdfdcd6` | `bfb581e20d2842c3d943cf316a3a43439355d3691a3081367e946096528cf6d3` |

Official job 145613007573 completed the exact workflow and subject precheck and both pinned tool action steps. The provider reported ubuntu-24.04 image version `20261129.29.1` and pnpm's updated command directory `/home/runner/setup-pnpm/node_modules/.bin/bin`. The measurement step failed and logged `Tooltip provisioning evidence declined stage=admission check=initial-resource-measurement.` at 08:42:28.5913102 UTC. That literal identifies the resource collection call before its disk and memory floor checks, runtime acquisition and online/offline stock setup. It does not identify a specific read or prove a resource shortfall.

The final upload was skipped. The official artifact list contains zero artifacts. The retained connector-decoded job log has SHA-256 `be48b7a839a453ba0ab75320b92c2a9d7a006fbf7fe07c3cd4dd938eb6c99710`. Provider summaries and the exact log are committed with their digests. The earlier generic decline in run 47500035055 remains separately archived and its internal cause is unknown. This diagnostic supplies no runtime manifest, Mutation result or required CI result.
