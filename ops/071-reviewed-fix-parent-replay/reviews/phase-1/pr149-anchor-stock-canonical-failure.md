# PR #149 stock canonical replay

The stock replay on exact head `014d500b81d4882197b0b88ae11515397af704d0` and tree `7adc08b4da7954effff55b554f0ced795edb949e` returned a fresh report with status **fail**. The launch used the checked-out head and verified the PR's separate synthetic merge `65a8fbfb9ad89f88c921184be460b99751c5e78b` against live main `bba4a28db59585c8eebb9ee4ab8c306666359428`. The process exit was 0, as the stock driver reports its verdict in JSON. The emitted JSON exactly matches the generated report. The live pins matched afterward and the private processes and checkout were drained and removed.

| Lane | Tested revision | Classification | Evidence |
| --- | --- | --- | --- |
| Phase red | `4222073b95bc54cbb382c05586d8a14402767dee` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 red | `f8e9f7c64a76577640ffdb0a7ba6f1b79571e761` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Phase base | `83cc294991d90013517966ae59a42c777e1c53dc` | 1 | Original fixture, assertion line 200, occurrence 1 |
| Fix-1 base | `041ca882c4db23eb2a01c540f6db9b30bb390d3a` | 1 | Original fixture, assertion line 354, occurrence 1 |
| Head | `014d500b81d4882197b0b88ae11515397af704d0` | 2 | Six selected files, no usable assertion evidence |

All five lane results recorded `resumed: false`. Head reported a non-assertion error in the `.specify/extensions/story` variant of `gates/test/integration/story-redaction.test.ts`, in the test named `red.sh writes red-phase.log with <pnpm store> and <repo>, and no line that matches the rule`. The collected head log does not identify a nested exception or establish its cause. The separate five-file stock regression remains independently documented and does not change this canonical verdict.

The [raw receipt](pr149-anchor-stock-canonical-failure/MANIFEST.sha256) binds the fresh stdout and stderr, phase report and logs, inherited outputs, historical red records, cache outputs, and selected inputs. The failed launcher SHA-256 was `0925a5c53068fa82d4b655f8f465c82a6c7d99512da38198814422d8f12052e0`.

Independent static review approved a separate launcher with SHA-256 `6b0401f334fbdf001fccd340d888cf0b48a138efba432da688e49272d4accc3b`. It selects the outer phase by its own ignored checkout pointer and clears inherited Spec Kit selectors so nested fixtures can use their own pointers. The source indicates a possible selector conflict. A separate raw directory showed that the supervised stock command had started when this receipt was prepared. This receipt awards no result to that invocation.
