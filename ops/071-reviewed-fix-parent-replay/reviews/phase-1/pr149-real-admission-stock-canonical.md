# Op071 stock canonical replay passed with real Git admission coverage

A fresh stock replay on private head `d7247ff2b5a51897422a7829a145edcd9d105508`, tree `9d82c3734743bfd008067ef30055150f558249a5`, and parent `430c5b0b1dbc086fd4a735a7d18e565c3319fc9f` exited 0 with a passing report and no problems. The checkout tested the private head. Public pin checks separately retained main `bba4a28db59585c8eebb9ee4ab8c306666359428`, PR #149 head `014d500b81d4882197b0b88ae11515397af704d0` and merge `65a8fbfb9ad89f88c921184be460b99751c5e78b`.

| Lane | Tested revision | Classification | Evidence |
| --- | --- | --- | --- |
| Phase red | `4222073b95bc54cbb382c05586d8a14402767dee` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 red | `f8e9f7c64a76577640ffdb0a7ba6f1b79571e761` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Phase base | `83cc294991d90013517966ae59a42c777e1c53dc` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 base | `041ca882c4db23eb2a01c540f6db9b30bb390d3a` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Head | `d7247ff2b5a51897422a7829a145edcd9d105508` | 0 | All seven selected files green |

Each report result recorded `resumed: false`. Independent verification matched all five raw headers against the report, including each revision, overlay, input digest, seconds, selection and evidence. The head ran exactly the seven stock-selected files. The Gates integration project ran `story-fix-parent-resolution.test.ts`, `story-redaction.test.ts` and `test-workflow-evidence.test.ts`. The Gates project ran `story-phase.test.ts`, `story-replay-admission.test.ts`, `story-replay-resolution.test.ts` and `story-replay.test.ts`.

The launcher SHA-256 was `2e4b7fc0180f4fafb5c132035e734b927ec37349c6e10316dda00e32be51efc2`. The fresh report matched stdout at SHA-256 `af58fb2f220ed2433fb8d2092a4f08d616ffb63edbaa19a140ce7a1d5a0ff765`. The six inherited outputs match their exact committed blobs, including the inherited report at SHA-256 `d65784d4c42f233de8dbe359f04fb15c8b0639da1fcc3dc481621eeddc2cea9f`. The private pointer selected OP071 with seven feature and test-report controls unset. All selected input blobs matched the private candidate. The historical ledger and red logs were preserved. Warm pnpm metadata matched before and after the replay, exactly the six expected tracked report and log paths changed, and live pins matched afterward. The supervisor verified its process census, drained descendants and removed the private checkout and runtime.

The [raw receipt](pr149-real-admission-stock-canonical/MANIFEST.sha256) binds the evidence to this private candidate. Required hosted checks, Mutation, Plants and the landing review remain separate and must apply to the exact candidate considered for landing.
