# Op071 stock canonical replay passed with explicit fixture cleanup assertions

A fresh stock replay on private head `32dca810ad4e5e8fa9a0b9ec1603644568447124`, tree `fde56db16a49b2706938bde6c9590e896e3f73eb`, and parent `f028ea7b0f7a6a611c472484d88a615b4d9a7164` exited 0 with a passing report and no problems. Public pin checks separately retained main `bba4a28db59585c8eebb9ee4ab8c306666359428`, PR #149 head `f028ea7b0f7a6a611c472484d88a615b4d9a7164` and merge `bf40df23617f499f9831eb51ebf23bae172f0951` during that invocation.

| Lane | Tested revision | Classification | Evidence |
| --- | --- | --- | --- |
| Phase red | `4222073b95bc54cbb382c05586d8a14402767dee` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 red | `f8e9f7c64a76577640ffdb0a7ba6f1b79571e761` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Phase base | `83cc294991d90013517966ae59a42c777e1c53dc` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 base | `041ca882c4db23eb2a01c540f6db9b30bb390d3a` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Head | `32dca810ad4e5e8fa9a0b9ec1603644568447124` | 0 | All seven selected files green |

All five report results record `resumed: false`. Independent verification matched every native header with its report entry, including tested revision, overlay, input digest, seconds, selection and evidence. The head ran exactly the seven stock-selected files. Gates integration covered the fix-parent fixture, story redaction and workflow evidence. Gates covered the phase, real Git admission, resolution decoder and replay files.

The first launcher stopped at a preflight check because two ancestry pins used the same variable. It did not start native replay. The corrected launcher, SHA-256 `f24d38d3be372544fde7b068771438f08ce13b57a54ab9e6bd593a8697ff8fcc`, checks each exact ancestry pin independently. Its fresh report and stdout match at SHA-256 `a5406b6c25494f71dde40a348a1ca92cfd19dc7b5c235ec6104ac07c7d01e6ce`. The six inherited outputs match their exact committed blobs, including the inherited report at SHA-256 `d65784d4c42f233de8dbe359f04fb15c8b0639da1fcc3dc481621eeddc2cea9f`. The historic red ledger and logs, selected input blobs, native cache status, and expected-only tracked writes were verified. The private pointer selected OP071 with seven feature and test-report controls unset. Warm pnpm metadata and live pins matched. Supervisor census, process drain, and removal of the private checkout and runtime were confirmed.

The [raw receipt](pr149-admission-test-lint-stock-canonical/MANIFEST.sha256) binds the evidence to this private candidate. The same candidate's preceding focused Gates run and scoped linters have their own receipt. A new hosted head still needs exact required CI, Mutation, Plants and landing review.
