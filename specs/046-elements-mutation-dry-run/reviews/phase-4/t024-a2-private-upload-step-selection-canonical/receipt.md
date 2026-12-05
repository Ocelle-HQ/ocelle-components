# Cold canonical replay for the private upload-step selection candidate

The exact test-only candidate `5ee87efbea65be3ba54402288ea21b7e2ca964ba` (tree `b350abcc2afe34a1dce0ac4956415c6025f07998`) extends PR #148 head `d4d2b4287046559e420dfdecde300150094efd8d`. Main `bba4a28db59585c8eebb9ee4ab8c306666359428`, synthetic merge `5b47bcdf3f8d8ba9f696b7d41bb56ecdccf24e72` and focused-proof archive `b08222d41f6e170f64ce61c2522eb8557a55c5ee` matched before and after the replay. [Raw pin record](raw/live-pins-after)

Stock phase 4 passed in four fresh roles. The producer reached the 140 historical assertion identities and exited 1. The original base reported the expected missing module and exited 3. The scaffold reached the same 140 assertion identities and exited 1. The independent head exited 0. All four raw lane headers match the report's exact revision, overlay, input, selected files and evidence. The supplemental stock head run passed all 249 expected cases across five files, with no pending, skipped, todo, or unhandled errors. [Verified summary](raw/verified.json) · [Expected names](raw/expected-head.json)

The canonical JSON SHA-256 is `36707adaa0c6d18b32677251c1106404464bf9021e6177aa3803226b89705131`. The launcher SHA-256 is `2531d95377b9fa02faa3ce4772e43573f4a1447cd2a2590226898f931863da87`. The wrapper and supervisor exited zero. Warm metadata was unchanged, the exact five expected tracked outputs matched, and the isolated checkout was removed after verified child-process drain. [Raw checksums](raw/SHA256SUMS)

This is local evidence for the exact upload-step candidate. Hosted Mutation and required CI on a published exact candidate remain pending.
