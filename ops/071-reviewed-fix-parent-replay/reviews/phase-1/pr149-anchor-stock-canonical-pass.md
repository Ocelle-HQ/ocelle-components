# PR #149 stock canonical replay passed

A fresh stock replay on exact head `014d500b81d4882197b0b88ae11515397af704d0` and tree `7adc08b4da7954effff55b554f0ced795edb949e` passed. The private checkout used the head. Live ref checks bound it to main `bba4a28db59585c8eebb9ee4ab8c306666359428` and PR merge `65a8fbfb9ad89f88c921184be460b99751c5e78b` (CI run `47489368977`, attempt 1). The supervised process exited 0 and the report had no problems.

| Lane | Tested revision | Classification | Evidence |
| --- | --- | --- | --- |
| Phase red | `4222073b95bc54cbb382c05586d8a14402767dee` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 red | `f8e9f7c64a76577640ffdb0a7ba6f1b79571e761` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Phase base | `83cc294991d90013517966ae59a42c777e1c53dc` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 base | `041ca882c4db23eb2a01c540f6db9b30bb390d3a` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Head | `014d500b81d4882197b0b88ae11515397af704d0` | 0 | All six selected files green |

All five report results record `resumed: false`. Each raw lane header matches its report result, including tested revision, overlay, selection, evidence and input digest. The head selected exactly the stock changed-test range. The Gates integration project ran `story-fix-parent-resolution.test.ts`, `story-redaction.test.ts` and `test-workflow-evidence.test.ts`. The Gates project ran `story-phase.test.ts`, `story-replay-resolution.test.ts` and `story-replay.test.ts`.

The replay used the independently reviewed launcher with SHA-256 `6b0401f334fbdf001fccd340d888cf0b48a138efba432da688e49272d4accc3b`. Its private checkout pointer selected OP071 through the stock prerequisites script, and the supervisor recorded the feature-routing and test-report overrides as unset. The earlier redaction failure did not recur. The earlier report had no nested exception detail, so the cause remains unconfirmed.

The fresh report and stdout match at SHA-256 `f062188c40a4b171397b100940260ff9cb16e948b9c0288d777de70f385adfb2`. The six inherited outputs match their exact committed blobs, including the inherited report at SHA-256 `d65784d4c42f233de8dbe359f04fb15c8b0639da1fcc3dc481621eeddc2cea9f`. The pnpm metadata digest matched before and after the replay. Exactly the six expected tracked report and log paths changed. All live pins matched afterward, the supervisor confirmed no remaining descendants, and the private checkout and runtime were removed. The [raw receipt](pr149-anchor-stock-canonical-pass/MANIFEST.sha256) binds these files. The five-file regression, required hosted CI and landing review have separate receipts.
