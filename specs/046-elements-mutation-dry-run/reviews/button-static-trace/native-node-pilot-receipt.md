# Private stock Node pilot receipt

This local checkpoint follows the [native preload plan](native-preload-admission.md) at `bc0924554cc6a0e35518ceefa0ad46191323efb1` and the [process preflight](native-proc-preflight.md) at `3450f7adda1f373a3b1593598112618354e49033`. The independently reviewed R4 harness manifest was `ad68fcc2f64aaf1a1eaac1516e3118dec6abb1083a862b1a3f6ab18ac1e8f2be`. The one approved run used pinned Node 26.13.0, Stryker 10.1.1 and Vitest 5.0.5. The donor checkout stayed at `4b43c8458872da0466ebadd47484501dcd4c0091`. Its tracked status and pinned dependency preflight matched before and after the run. The two Node-only fixtures used separate namespaces, identical fixture files and the original stock Stryker CLI with `--dryRunOnly`.

R2 reached the stock test-runner worker in the control arm. At debug level the stock Vitest adapter attempted to serialize a circular resolved configuration before the test began. The control exited 1, and its stderr recorded a separate missing `ps` during cleanup. R3 used stock info logging, a real fixture-local `node_modules` directory and the pinned system `ps`. Its stock control passed one test and exited 0. The supervisor could not read the kernel's per-thread child list in this environment and rejected the sample. Both attempts stopped before the observed arm.

| Control-only attempt | Raw stdout SHA-256 | Raw stderr SHA-256 | Outcome SHA-256 |
| --- | --- | --- | --- |
| R2 `attempt-m0Ju5N` | `95888852f23b07db187b6e1efb2d2cad171cf153f9a9b03e5bb1a33472221f86` | `8bc69cb4dce3c6795718ba649aa656fd4f0da025b46169c5d5425707284d8e80` | `60f6579b77a3d3dafaca8268ad4707f711045a0abe27e0e0ddb9546522b9c050` |
| R3 `attempt-VcuuD2` | `1b74f65c33527ce865930a9b9f68057c6a696318f8b80cd814d7397f4b84ebe4` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | `7b0d4d71e62484a52d7cd1a1c5607092863be3bcaca747af549e9b65281e0704` |

R4 bounded and repeated the pinned `ps --ppid` census around raw kernel observations of executable, cwd, ordered NUL-delimited argv, PID, PPID, start tick and boot identity. Both arms sampled the real stock CLI before it set its process title and sampled the same root again while exactly one canonical generic worker was in the direct fixture sandbox. The control root and worker were 1168491 and 1168574. The observed root and worker were 1168611 and 1168653. Each census also saw a second stock child outside the fixture sandbox. The fixture readiness and the single observed-arm attachment agreed with the independently sampled worker and sandbox. The observer attached before init to the exact pinned Vitest adapter instance owned by the stock test-runner worker. The control produced no attachment receipt. Both stock results passed the same single test, exited 0, emitted no stderr and reported that no mutations had executed. This checkpoint used the independent census and exact worker attachment for corroboration. Stock debug role logging remains unavailable with this Vitest configuration.

| R4 `attempt-Opxl4W` member | SHA-256 |
| --- | --- |
| `admitted.json` | `b717faed6235d5755406d1f038abfe21a94d34e351ff1bdddef9b9ca774b6d7a` |
| `control/stdout.log` | `3a99b4d13e3739f29db667288385d0bb90cd1ebbce67080a02ccab5381528ba7` |
| `control/stderr.log` and `observed/stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `control/outcome.json` | `ef14887dd650c7875b4e8c7e9a9bb89f5ee10fde24fd74dee9dba44f5f3c673d` |
| `control/receipts/ready.json` | `d732d6f480fc92b00bc527ef7e666d1f3e1c922e7de00d35bbb7cfdec870d948` |
| `observed/stdout.log` | `d3dcd7facfc08a5aa22e282205b3ea31c4df86863340176a7d62debe1f044934` |
| `observed/outcome.json` | `3b9c3a65e43436aac3b9e9d306ac75309a923b04aa546c453024a95836e9f172` |
| `observed/receipts/ready.json` | `2d4fd8945e0b744c9c887ef9bf709e2ad2d88420be56ab6353b395cdc5abdc95` |
| `observed/receipts/attachment-1168653.json` | `f1354d4e5ea64475bfcd1dbe15e35b97ecfbf937969305a57310b0234f49568f` |

Raw evidence is retained in the corresponding attempt directories in local scratch. The [launcher design](launcher-design.md) still requires a separately reviewed matched Chromium reference and observed run for the full row 238 selector. That evidence must bind raw browser task delivery to the same admitted worker and clock, preserve the complete stock inventory, results and route inputs, and measure observer cost and setup-inclusive job intervals. This Node checkpoint establishes local stock factory attachment and dry-run parity for its fixture. Hosted artifact admission, Chromium delivery, row 238 parity and workload overhead remain pending.
