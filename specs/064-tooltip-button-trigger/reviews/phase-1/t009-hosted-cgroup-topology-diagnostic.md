# T009 hosted cgroup topology diagnostic

GitHub Actions run 47501207830 attempt 1 used carrier `63717598b3650d16fe7f1f3d0690384510a7bcc4` on its separate cgroup topology branch creation push. This carrier is a direct child of synthetic subject `09dd69701fceecfce656c2dfb39c93ad50b09748`, tree `7f328c90868237a11392a23257eb1ef4cfc43f38`, with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

| Carrier file | Git blob | SHA-256 |
| --- | --- | --- |
| `.github/workflows/tooltip-provisioning-evidence.yml` | `fbb588eaaf4d1127ef8637954c7a636c26ec6c7a` | `804b9116118a5cc26e32c13141259a7bde99158d9b527f6c11142d987512f00c` |
| `.github/probes/tooltip-provisioning-evidence.py` | `41f29e90fdf75d34e49af8116255ed815ac2ff6f` | `7c547779139eebe21b018a41a85a1c0761b275133d63bf225f8ebf13a1a2e0e1` |

Official job 145615412591 passed the workflow/subject precheck and both pinned tool action steps on Ubuntu 24.04 image version `20261129.29.1`. At 08:51:46.1746220 UTC it recorded `Tooltip cgroup topology hierarchy=v2 authority=v2-memory membership=child mount=subtree-mapped control=present.` The literal means the capped diagnostic found a uniquely mapped cgroup v2 child memory controller and an existing regular leaf control. It read no limit or usage values and established neither the full ancestor constraint nor available resource headroom. It then re-raised the original fixed-path missing error and retained the older topology-check label before any measured floor or fresh stock setup.

The job failed, upload was skipped and GitHub lists zero artifacts. The connector-decoded job log SHA-256 is `80d4d6c53e7f1eb2bf2f74300f83cf1836b46f18fa39d89a0a5eadd2efafe4f7`. The provider summaries and exact log are committed with their digests. This diagnostic supplies no runtime manifest, Mutation result or required CI result.
