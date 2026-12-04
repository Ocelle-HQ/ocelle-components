# T003 provisional clock and admission red

The signed test-only addendum `bd5c95c67e4dcac567c9c82bb610899cd3132e87` extends the existing [deadline test fixture](../../../../gates/test/mutation-recheck-deadline.test.ts) on archive `93974465445ab8bf02290f057dca9c1d6e25432b` plus the T002 addendum. The signed phase scaffold `be0b635dfb22e1ef4c238c3b3f6e6316106624b5` and signed canonical red `76ed6e622da468449e24476f7729d011fe45b5c7` remain intact. The archive had 15 reached T003 assertions.

The pinned Node and Vitest `gates` project ran the six new cases with one worker. All six reached the assertions below and exited 1 against the existing deadline scaffold. There were no collection or setup failures. The focused run skipped the 15 retained cases through its explicit filter. Log SHA-256 `0d82da891016c07ece55d36d41d59a1ccda506fc139e597644a84e7becf9aef6`.

| Reached site | Checked outcome |
| --- | --- |
| 198:145 | An independently observed timer equal to the original is insufficient despite a longer request and a positive send-to-child margin. Require one observed installation, no send, and timer clear plus request settlement. |
| 214:87 | Repeated live callbacks cannot renew the timer or send the target twice. Require one exact installation and one send. |
| 298:123 (two cases) | Keep the admitted child allowance larger than the original. At the protected downstream entry, a conservative residual equal to the original is unverified, and one tick more is allowed. Compare the exact installation and send. |
| 362:167 (two cases) | At the invocation cutoff verified process closure still fits the reserve. One tick later it supplies no qualification. Further preparation is fenced in both exhausted runs. |

These observations use the existing deterministic clock and hooks to specify coordinator behavior. The native process, actual protected worker clock and Chromium closure controls remain open. No production module, required workflow, shared Mutation gate/report, or canonical evidence file changed.
