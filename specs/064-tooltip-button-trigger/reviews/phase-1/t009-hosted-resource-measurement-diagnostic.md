# T009 hosted resource measurement diagnostic

GitHub Actions run 47500819452 attempt 1 used carrier `67449a790fadfe4e8f0f19033f051dd25d7edb66` on its separate resource diagnostic branch creation push. This carrier is a direct child of synthetic subject `09dd69701fceecfce656c2dfb39c93ad50b09748`, tree `7f328c90868237a11392a23257eb1ef4cfc43f38`, with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

| Carrier file | Git blob | SHA-256 |
| --- | --- | --- |
| `.github/workflows/tooltip-provisioning-evidence.yml` | `e459135960e7032e85185b8900b21a202af71524` | `286e98577f949218a15f4f5f3cccb1b3de9b3699dfe1d995afadf89fe023c92d` |
| `.github/probes/tooltip-provisioning-evidence.py` | `4ba8c62a64abe6811348f1e0d93b7dabe8700c3e` | `fd4f962efbdc5f1409d7c4022d99b7d7550a88eb8fd002305b53abba79d3c4e4` |

Official job 145614202818 passed the exact workflow and subject precheck and both pinned tool action steps. It logged `Tooltip provisioning evidence declined stage=resources check=memory-max-enoent-topology-unresolved.` at 08:47:07.3034314 UTC. The label is emitted only after the fixed `/sys/fs/cgroup/memory.max` read raises a missing-path error and the bounded topology classifier cannot identify its candidate root case. The code re-raises that error before any availability comparison or fresh stock setup. The label gives no memory limit, effective cgroup topology or evidence of resource exhaustion.

GitHub skipped upload and lists zero artifacts. The complete connector-decoded job log SHA-256 is `145f2805b4beed55582b47f9ab1bc45680dd5443e8fd52566baa5d4af8cec789`. The provider summaries and exact log are committed with their digests. The earlier attempts remain separately archived. This run supplies no runtime manifest, Mutation result or required CI result.
