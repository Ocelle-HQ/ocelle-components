# T004 local replay R4 terminal result

The local stock Phase 1 replay on exact head `038e1c7de92566328969d9a4ebf94b1b73cf65a1` reported failure. The historical phase base was `1451b45ba68a5780693d69935e8a87f9c7419fc6`, the replay upstream was `bba4a28db59585c8eebb9ee4ab8c306666359428`, and the projected base was `b62855e7cbab770cf24e548e36ebe353b288dfc1`. The process exit was zero. The report and stdout are byte-identical with SHA-256 `9c37d4396584b1b5563940ddbd15c7e37a3c8316bfdb3ba3e5f8a20501de7671`. [Raw report and lane hashes](t004-r4-raw/SHA256SUMS)

| Lane | Observed result |
| --- | --- |
| Original red at `66bcdcac20e1b3bce9e6a233f25bb1080b254616` | Exactly six expected assertions reproduced across the app-shell browser and top-bar Chromium test files, covering light, dark and forced colours. Independent review matched project, file, test title, source text, occurrence and source line to the signed original. |
| Projected base with exact head overlay | Invalid before setup or test dispatch. The external launcher post-checkout hook rejected the arguments emitted by stock Git restore of the three overlay paths. The selected inventory was empty and zero assertions ran. |
| Exact head | Both selected project and file rows passed. |

The initial outer, original red, projected base and head sparse checks exceeded the 2,500,000,000-byte floor. The smallest measured value was 2,505,588,736 bytes. The supervisor recorded no remaining descendants and the launcher completed private cleanup. The report has no deferred CI. The R4 result provides local red and head observations. A fresh complete Phase 1 result and required CI remain pending.

The R5 retry remains unexecuted at this receipt. It adds a dedicated restore-event receipt tied to the same projected-base checkout and verifies all three overlay files against exact head. Its verifier handles the stock omission of `focused.scaffold` while retaining the null scaffold-exit and empty-fixes checks.

| R5 bundle member | SHA-256 |
| --- | --- |
| Launcher | `1b9c8d060a59c669a9a33452c06bb7c19b54a0bdbfbef46257e364439cd72d95` |
| Supervisor | `81a97c706d6aeac1e8def080920a87defb2e42e2caef377770118e8e24c19aa1` |
| Verifier with schema correction | `5974ea2e2f865be7173aee821750bb0cf764dedbd33c17e19f3f520aaa32dabb` |
| Sparse audit and hook | `ec95fb12c900ff9b9687ac49ed6e1e7fa68e33465dee9e8a1108e982de2478f9` |
