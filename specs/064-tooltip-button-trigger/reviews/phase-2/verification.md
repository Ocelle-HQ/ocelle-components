# Button interaction verification

[CI 49205012638](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49205012638) built merge `4228da1004f490142e8f383be9b1c0a5a6f4b703` from main `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and head `86a6f38e92c9644d1a67331a31b9e0fe9bb209fe`. Head and merge have the same tree. Both phase replays passed at the head. The phase 2 tests-only checkpoint exposed 11 failures in each browser harness, reproduced on the final overlay. They cover closed-root focus, native disablement at entry, during the delay and while visible, refusal with and without an existing owner and synchronous close before Escape. The other 11 cases per harness preserved existing behavior.

The [six verified Unit artifacts](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49205012638/job/151382532271) match their SHA-256 digests and the plan. verifyTestShards accepted 15,988 tests in 465 files. The table paths are relative to packages/elements/test.

| Project | File | Shard | Tests |
| --- | --- | --- | --- |
| elements (chromium) | tooltip.test.ts | 5 | 162 |
| elements-browser | browser/tooltip.test.ts | 2 | 148 |
| elements (chromium) | tooltip-no-popover.test.ts | 0 | 1 |
| elements (chromium) | tooltip-upgrade-button-first.test.ts | 1 | 1 |
| elements (chromium) | tooltip-upgrade.test.ts | 2 | 3 |
| elements (chromium) | entry-tooltip.test.ts | 3 | 1 |
| elements (chromium) | entry-button.test.ts | 5 | 1 |
| elements-touch (chromium) | tooltip.touch.test.ts | 1 | 2 |
| elements-browser | browser/tooltip.touch.test.ts | 5 | 2 |
| elements-node | node/readme.test.ts | 2 | 1,264 |

Both harnesses observed trusted pointer and Tab arrivals, actual focus and paint before departure or Escape, positive hover timing and disabled intervals, busy activation refusal and the enabled anchor’s author-only references and AX description. The built cases checked the actual CSP response and exact requests for the fixture, aggregate, tokens, delay stylesheet and font. No unexpected requests, failed requests, policy violations, console or page errors occurred. A separate trusted pointerover reached a detached tooltip with its native trigger still assigned. Removing the connection guard made the shown owner close prematurely. Restoring it kept that owner and Escape intact.

The earlier README checks failed on eight outdated fragments. The new exact assertions retain the native self-focus, touch and plain-text guarantees and verify the named example and inner-control limits. Six checks failed on the original README. Base and head preflights match byte for byte across ten snapshots. The two public descriptions changed without altering the boolean type, default, attribute mapping, reflection or shipped paths. The reordered snapshot stayed clean and the separate invalid JSON fixture stayed invalid.

[Mutation against the phase base](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49205012698/job/151371139339) on the exact head passed 4,356 initial tests and assessed 46 mutants, including 21 compile errors, with no survivors, timeouts or equivalent records. The required workflow separately runs against main. Its [first 450–479 attempt](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49205012638/job/151371329652) stopped after 328 seconds in initial tests without naming a failing assertion. The same range had passed with identical runtime and browser tests, all seven other shards passed and the separate phase run passed. Only this job and dependents were retried.

## Round 2 after R1-01

The original retry [passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49205012638/job/151386926469). The subsequent cancellation fix reproduced eight additional failures in both harnesses. It waits for an accepted opening before transferring ownership and releases Escape synchronously at close. The [phase run after that fix](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49213699595/job/151399097779) exposed a surviving deletion of the connection guard. Removing it physically produced Chromium’s InvalidStateError from showPopover on a disconnected element. The strengthened test records the uncaught error without preventing delivery.

[Run 49219088602](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49219088602) verified merge `a921cf815c0b159a2777f42caac337e7a9edf57c` from main `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and head `8c3e4fa2bc6170bbb833d1725bae10ce3559e6d9`, identical head and merge trees. All 19 required checks and [Sonar](https://github.com/Ocelle-HQ/ocelle-components/runs/151416872721) passed. Both phase replays passed, including the 22 and eight historical failures on their respective final overlays. The [Unit plan and six shard results](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49219088602/job/151427899573) passed digest checks and verifyTestShards with 15,996 tests in 465 files. Project and shard assignments above remain unchanged. Source tooltip now passes 166 tests and built tooltip 152. Both check cancellation with and without an owner, immediate toggle closure, closure during trusted Escape and successful fresh re-entry under the same CSP and request checks.

[Phase-base Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49219094392/job/151416318850) passed 4,360 initial tests and 59 mutants, with 23 compile errors and no survivors or timeouts. Its one equivalent record is the existing already-shown check on line 339. No new suppressions were added.

## Round 3 after R2-01

The earlier equivalence argument depended on hiding the owner before showing the new bubble. Since the order changed, forcing the guard false closes the same button’s keyboard-open bubble when hover reaches its deadline. Forcing it true blocks the first opening. Both physical variants failed the new Chromium test. Restoring the guard passed. The only production edit in this round removes the obsolete suppression.

[Phase-base Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49225182127/job/151435748640) checked out `e614c1594f1a8aea83aa6fa7e1abe96584040db9`, passed 4,361 initial tests and assessed 59 mutants including 24 compile errors. No survivors, timeouts, zero-mutant entries or equivalent records remained.

[CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49225175033) passed all 19 required checks and [Sonar](https://github.com/Ocelle-HQ/ocelle-components/runs/151436533647) passed. Merge `9d29f43ea30c07e4273939fa138837a029974bc6` joined main `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and the reviewed head with identical head and merge trees. Both phase replays passed. The [Unit plan and six results](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49225175033/job/151447182470) passed SHA-256 and verifyTestShards checks on that merge with 15,997 tests across 465 files, including 167 source and 152 built tooltip tests.
