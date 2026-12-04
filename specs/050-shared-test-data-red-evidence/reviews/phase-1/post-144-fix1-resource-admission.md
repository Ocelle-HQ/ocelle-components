# Private Fix 1 successor resource admission

This is a proposed successor to the [signed staging receipt](post-144-fix1-rebind-staging.md), pending independent archive review. The private resource-adjusted launcher is staged separately. The executable proof head remains `083a3ea266ac36084707c5001b5ca31aed57653d`, upstream remains `172d233c8c2fdedb93b4b97921147bfe4fb68a0b`, and the published #136 source pin remains `6a47b304bb67e51dbebdc7e2847b7bbf1e2e4749`.

| Private file or existing input | SHA-256 |
| --- | --- |
| `pr111-fix1-172d-resources/launch.sh` | `7e429e26be55331300a824ef8601caebf1ecad141bac7faeeb7eb95368dbfc89` |
| `pr111-fix1-172d-resources/inert-resource-checks.sh` | `f3511a2cbc0b5c7fb71c84e685da0d99e18cb1db0d6ddf92152a69a3abddd60e` |
| `pr111-fix1-172d-resources/inert-resource-checks.log` | `b527989ff2d242ec04c0328faa2e00f6b57e0b514a00b20cfac9b4960504da20` |
| Original `launch.sh` | `1b311ea4144c8849682916516334c0c81997860419c13783e89b803342c21590` |
| Existing `proof.mjs` | `0fe5be58aef6ebe446f1d5733c9f648f50e133d6cc952eb3eb1acb55a441e8f9` |
| Existing `project.py` | `8c7473efc224efb52c2c7ad0484e5bdf7c1b58d737f287f89610cf6c75ee22ea` |
| Existing `projection-stage/manifest.json` | `3a0938d856f10891c00c231f9b16f640a307f8ee039388e4ee2929a1ac40d06a` |
| Existing `projection-stage/projection.json` | `362662fba710fe4bf423c1ab5619dc14cd2b688803dfc6f05385eefb1becc243` |

The launcher samples disk for scratch and temporary files, cgroup memory, host available memory and native process state before staging and immediately before the single-use marker and proof invocation. Both disk paths need 2.5 GiB free when #95 is active and 2 GiB otherwise. The memory check admits an estimated cgroup working set of at most 10.5 GiB after excluding `inactive_file`, requires 5.5 GiB between that estimate and the finite cgroup ceiling, and requires at least 6 GiB host available memory. Malformed or inconsistent measurements fail closed. For example, a cache-heavy 15.99 GB sample with 6.63 GB inactive file passed the inert memory decision, while the same sample was refused with an active #66 exclusion or insufficient disk.

The process check refuses active #29, #66 and #56 story checkers/workers, a starting #29 or #56 wrapper, and a pending or active #66 wrapper. It preserves the prior #61, op 029 and #139 exclusions. A #95-only replay uses the higher disk floor. The original shared single-use lock and marker continue to serialize old and successor launchers. Coordination still owns admission between separate mission queues. The successor preserves the existing source, Git config, exact proof/projection, path, live-ref and terminal result guards. The resource check adds no bypass around them.

Bash syntax validation and 23 inert checks passed. The test extracts only the two pure decision functions from the staged launcher. It uses injected measurements and process strings for positive cases, boundary refusals, malformed samples and observed competing command shapes. The native launcher itself was not invoked. No install or run occurred and the existing projection and single-use marker state were untouched. Independent archive review should verify the successor launcher digest and resource-policy scope before any activation.
