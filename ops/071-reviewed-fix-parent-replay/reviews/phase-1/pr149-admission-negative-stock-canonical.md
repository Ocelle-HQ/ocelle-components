# Op071 stock canonical replay passed with real Git admission rejection cases

A fresh stock replay on private head `f028ea7b0f7a6a611c472484d88a615b4d9a7164`, tree `54c5976bce4bf42a224771181a6710f01fcf591b`, and parent `a6a67d1e08081027b2b40840204a8a69cf49163d` exited 0 with a passing report and no problems. The checkout tested the private head. Public pin checks separately retained main `bba4a28db59585c8eebb9ee4ab8c306666359428`, PR #149 head `d7247ff2b5a51897422a7829a145edcd9d105508` and merge `d347a8f97cd263bcd1fa899809fa9a7776fe38f4`. Its settled base role and historical producers were unchanged.

| Lane | Tested revision | Classification | Evidence |
| --- | --- | --- | --- |
| Phase red | `4222073b95bc54cbb382c05586d8a14402767dee` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 red | `f8e9f7c64a76577640ffdb0a7ba6f1b79571e761` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Phase base | `83cc294991d90013517966ae59a42c777e1c53dc` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 base | `041ca882c4db23eb2a01c540f6db9b30bb390d3a` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Head | `f028ea7b0f7a6a611c472484d88a615b4d9a7164` | 0 | All seven selected files green |

Each report result recorded `resumed: false`. Independent verification matched all five raw headers with the report, including each revision, overlay, input digest, seconds, selection and evidence. The head ran exactly the seven stock-selected files. Gates integration covered the fix-parent fixture, story redaction and workflow evidence. Gates covered the phase, real Git admission, resolution decoder and replay files. The preceding four-case one-file result and scoped lint are documented in the parent archive receipt.

The launcher SHA-256 was `7457c8b575a391d47dfb6e550973e0d2e5f842a007bdd45c8da34db461b87061`. The fresh report matched stdout at SHA-256 `548c970586c788e464b8535f157a8fc6037a8cc1bb1232b642be3c2e92bfe522`. The six inherited outputs match their exact committed blobs, including the inherited report at SHA-256 `d65784d4c42f233de8dbe359f04fb15c8b0639da1fcc3dc481621eeddc2cea9f`. The private pointer selected OP071 with seven feature and test-report controls unset. All selected input blobs matched the private candidate. The historical ledger and red logs were preserved. Warm pnpm metadata matched before and after the replay, exactly the six expected tracked report and log paths changed, and live pins matched afterward. The supervisor verified its process census, drained descendants and removed the private checkout and runtime.

The [raw receipt](pr149-admission-negative-stock-canonical/MANIFEST.sha256) binds the evidence to this private candidate. Repeated local gates cover their exact tested revisions. Required hosted CI, including Mutation and Plants, and landing review still require exact candidate evidence.
