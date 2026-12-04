# T004 provisional hosted evidence red

Signed test-only addendum `ebbe059fd1a85feba081b8528997c6f8d219a1b7` extends the existing [hosted evidence tests](../../../../gates/test/mutation-recheck-hosted.test.ts) on archive `93974465445ab8bf02290f057dca9c1d6e25432b` plus the T002 and T003 addenda. The signed scaffold `be0b635dfb22e1ef4c238c3b3f6e6316106624b5` and canonical phase red `76ed6e622da468449e24476f7729d011fe45b5c7` remain intact. The archive had 51 reached T004 assertions.

The pinned Node and Vitest `gates` project ran the six new cases plus the six retained ceiling controls with one worker. All 12 reached the assertions below and exited 1 against the existing hosted scaffold. No collection or setup error occurred. The run log SHA-256 is `9e322d2d272a88b53606c1b7f79b762956de06b9de90dc0f5848e439c3ffd57a`.

| Reached site | Checked outcome |
| --- | --- |
| 102:20 | The matching start record carries a cryptographically valid signature under a different inert fixture key. Refuse it under the configured verification key and retain the prior finding. |
| 113:20 (three retained cases), 122:20 (three retained cases) | Accept exactly 600,000 or 4,500,000 ms of authenticated ordinary, element or mixed service time with zero headroom. One service-clock tick over the ceiling supplies neither qualification nor headroom even if gate-local time fits. |
| 137:31 (two cases) | Retain one tick of headroom under authenticated authority for the same in-budget ordinary or mixed receipt that denied authority must reject while retaining prior findings. |
| 155:98 (two cases) | An independently completed row for a different caller or workflow does not authenticate the matching start and timing input. |
| 233:20 | Readable identical archive bytes supply no authority without the independently bound upload record. The test also requires no transfer or decoding, but the scaffold failed the prior result assertion first. |

All records, keys, payloads and providers in the tests are fixture-local. The exercised scaffold accepts service authority and the observer read and decode functions as inputs. It cannot establish that an actual GitHub job or upload step was independently read, that a short-lived handoff came from a trusted observer outside candidate execution, that the actual caller could access that read-only service, or that a native bounded transfer and protected staging occurred. Those are open native T012/T013 proofs. The unchanged transfer-size and decoded-limit cases remain in the signed canonical suite. No production, shared Mutation gate/report, workflow or canonical evidence file changed.
