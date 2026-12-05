# T024 A2 matching artifact annotations canonical receipt

Stock Phase 4 canonical replay passed cold on the private tests-only candidate `0591b9907fe95f6bbc775ced512cf463ec62bdc2` (tree `4ac89198fde645dfd61eea8c9f77d5107078f0f5`) whose direct parent is `a96d6b1a4c36e5b517727af88428768d1fbb6ab4`. Launcher SHA-256 `818acb5863abffe3262e6a7f86e328032d8a14586bee7a1d396c847084f0b36a`. Native replay report status was pass and the supervisor exit was zero. Raw replay SHA-256 `2c09566b8d20d337645dce243520e89f554a5b8440690e212dcc4e680bbdbd3b`.

| Cold lane | Revision | Native evidence |
| --- | --- | --- |
| Phase producer | `b606efb35bfa0cf9331a854c6ecfa561d90ada2a` | Exit 1 and 140 reached assertion identities |
| Phase base with candidate overlay | `34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346` | Exit 3 and expected missing-module evidence |
| Scaffold with candidate overlay | `adb92eaa5056d2ade70e91ccae4cdfb5b635427b` | Exit 1 and the same 140 assertion identities |
| Candidate head | `0591b9907fe95f6bbc775ced512cf463ec62bdc2` | Exit 0 and green selected scope |

No lane resumed and no fix lane was used. Historical producer and scaffold identities match the exact established records. The original exact-attempt job-log and artifact fallback assertion was reached once in each red lane at line 175, occurrence one, with source `expect(await test.collect()).toEqual({`. The base, scaffold and head selectors and generated headers were checked against raw evidence and parent history.

Fresh native whole-file supplemental reports passed all 262 tests, with exact title multisets and no failed, pending, todo, or unhandled results. Gates had 250 (acquire 5, Actions 72, attempt 60, provenance 113), and Gates integration had 12 (acquire entry). Setup exited zero and replay and both head native commands had empty stderr.

Tracked writes were exactly the five private stock Phase 4 report paths. Before/after warm cache exemplar and live refs matched each other. The archive pin was `4a26a06b1581c4e5ea7f6611d7ce021226d3bad6`; main was `bba4a28db59585c8eebb9ee4ab8c306666359428`; the public PR #148 head remained `a96d6b1a4c36e5b517727af88428768d1fbb6ab4` and its synthetic merge `d322858c24e484a1616761a8bc2321620d173ca9`. The supervisor verified its adopted detached-child probe and final drain. The private checkout was the sole registration, nested metadata was absent, and the private checkout and temporary directory were removed.

This is exact local canonical and supplemental native evidence only. No required hosted, Mutation, Plants, or individual mutant result is claimed.
