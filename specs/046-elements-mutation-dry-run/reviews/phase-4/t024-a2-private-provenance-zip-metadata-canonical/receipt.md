# Cold canonical replay for the private ZIP metadata candidate

The exact test-only candidate `e3fe4e94ff3a962d1afbc47938d696dbba534255` (tree `20c590e818ba27101c53ed79359f2f6c223c5c79`) extends PR #148 head `f05f073d89c92e193c8ce46d46da98ea54bc66fa`. Main `bba4a28db59585c8eebb9ee4ab8c306666359428`, synthetic merge `658197c3b31ae18c647f44474dd39a56eb0ee1d7` and focused-proof archive `7e215f7fd4db33e42587fa5d8a7eae906677d6db` matched before and after the replay. [Raw pin record](raw/live-pins-after)

Stock phase 4 passed in four fresh roles. The producer reached the 140 historical assertion identities and exited 1. The original base reported the expected missing module and exited 3. The scaffold reached the same 140 assertion identities and exited 1. The independent head exited 0. All four raw lane headers match the report's exact revision, overlay, input, selected files and evidence. The supplemental stock head run passed all 239 expected cases across five files, with no pending, skipped, todo, or unhandled errors. [Verified summary](raw/verified.json) · [Expected names](raw/expected-head.json)

The canonical JSON SHA-256 is `94b3cf31d8d3f58f862884f71bf2f358a4e86b623ae303832463cf8d1bfe6214`. R2 launcher SHA-256 is `c728062e168c8bf985aea8c2d0017ed0211679756d971eeaf5d03a49855fa46c`. The wrapper and supervisor exited zero. Warm metadata was unchanged, the exact five expected tracked outputs matched, and the isolated checkout was removed after verified child-process drain. [Raw checksums](raw/SHA256SUMS)

This is local evidence for the exact ZIP candidate. Hosted Mutation and required CI on a published exact candidate remain pending.
