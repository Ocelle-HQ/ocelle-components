# T008 hosted Visual attempt

GitHub Actions recorded success in the Visual generation step of job 145641546856. That step ran the stock Visual update with both engines and gated completion on exactly two new PNG paths, no changes to committed files, the expected PNG dimensions and the pinned image identity for both engines. The separate index and final-live-ref step failed with shell exit 1, so GitHub skipped the artifact upload. The generated images and native raw output cannot be verified or promoted from this attempt. [Official job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47509573659/job/145641546856)

The original carrier pinned the evidence archive ref to ba0a883e544b0128c652afae53a15e21dbe3e6da. It advanced to c646797aff2c247fc735f63c924136f6d2d36735 while the positive jobs were running. That advance makes the late exact ref comparison fail if reached. GitHub's decoded log does not identify which silent assertion in the combined final step exited first.

The push carrier is 10a965cfdf07fec07f03d1743b2185f39d5b509c, workflow blob c167dd62f1e2c835f71496b9f4857dd888cd91db, run 47509573659, attempt 1, for detached subject a7b3b757e825742dfc8e8e1aca6fbeeb4c56e2b2. The decoded official log SHA-256 is fb2e2ce8e0a187ba9cbe629e5ffb0dfe4d310b1b09c1af678a80064c8217368b.
