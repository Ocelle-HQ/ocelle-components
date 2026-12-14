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
