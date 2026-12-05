# Private Fix 3 staging after #132

The new one-use manifest binds historical parent `9b0d24eaec5dfeb5b1243372b1813358e80c4027` and actual main `aa99e4b8b1266857a267cdef6d0448330a6eb6c4`. Its raw tree is `a65b13f6e6f917922b89eb0c4cb0a94a2bac4425`, its prospective resolved tree is `c0ff91991b1332f0b2f7a9e9c5c20e17b7771033` and its prospective replay snapshot is `10305de34189946752c4cf2fc0bddb2511a2396f`. The four resolution bytes and twelve ordered stage entries match the [static rebind](post-132-fix3-static-rebind.md). The signed-off executable integration input `7b5056ca0729300dd263092cb061fa9097ac25d9` has the exact previewed tree `6645f94730e61a4601632fc2209b3244e0708f4f`, with ordered parents `083a3ea266ac36084707c5001b5ca31aed57653d` and actual main. The live #136 source stays `6a47b304bb67e51dbebdc7e2847b7bbf1e2e4749`.

| Staged private file | SHA-256 |
| --- | --- |
| `projection-stage/manifest.json` | `f19c2d9d800264888f8d370f557691dee73014c9b0282c355be72d00fff316c7` |
| `project.py` | `655d61eb7f4998a89e196cb3f7786e8011984be5f724484bf910762136e4cb54` |
| `launch.sh` | `f31198a6d7261183ab7877241ae03d8e85ed13debe6a2440dc282eebe0ed5e29` |
| `proof.mjs` | `9f2673ed9a3d9749612060902992bd759864a0ea7d77ba3841174fd27333ebef` |
| `static-preflight.json` | `52bb4a6cf256e9a5a5924e93670583b603c7ff99672805b2b9651feb28adda26` |
| `rebased-static-selection.json` | `142e2b6fb6e9d7fe7be27b5ee88ca5808c84ba73591bdb6c95935241569ba5a5` |
| `inert-admission-checks.log` | `b7b9b5b7902d6c699acc085e1f30b5e68822460e57e86e2d098da6aaa65321c6` |
| `inert-resource-checks.log` | `b527989ff2d242ec04c0328faa2e00f6b57e0b514a00b20cfac9b4960504da20` |

Preflight gates the unchanged sole historical assertion on producer `bbe734c0f54e95b07aecd3960e3f4ce1e80164df` at line 105, occurrence one, and setup overlay `10b9398c4ab2b7a6ee977aaeb5e3494baeb782ce` at line 144. The nine effective overlay blobs match the prior selection. The projected phase-base tree `d61848fc85cd06cdf479fdd50701dc97fb713b36` adds the same #132 delta and leaves all nine projected base inputs unchanged. The projected lock and workspace blobs stay `7b883ac9dbdd3866f907a7102f401575bb1f1a69` and `93cd2244eca3e6ae132e347714e1fac4e7205989`. The historical lock still differs.

The previous Fix 3 scripts are reused with the new exact pins and a separate scratch and run namespace. Shell and Node syntax checks, 23 inert resource controls and four inert admission controls succeeded. The admission controls refused the previous pair, an invalid manifest digest, the previous exact manifest even with its own digest, and a missing projection receipt. The previous manifest and launcher rehash to their signed values. The new stage contains four blob files and its manifest. It has no projection receipt, consumed marker, native lock or attempt marker.

A separately reviewed activation can mint one new projection receipt. Native admission requires its exact digest, fresh main and PR source pins, a live resource slot and the same ordinary no-resume Fix 3 assertion. The historical #141 descendant and full phase remain outside this staging.
