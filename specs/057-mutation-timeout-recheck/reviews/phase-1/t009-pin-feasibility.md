# T009 bounded native module-pin feasibility

At source `dcd800ec178e2ab929009ead2bd5f32c484e79c2` I ran two disposable, inert one-file fixtures through the real ordinary Mutation gate with the signed [R-01 reviewed instrumenter pin](../../research.md#r-01--exact-selection-and-supported-boundaries). A trial-only Node preload recognized the stock Stryker driver entry. It checked the resolved installed module's bytes before that script could run, then registered a synchronous load hook to verify the exact bytes returned to Node when the approved instrumenter was imported. Both arms used Node 26.13.0, Stryker 10.1.1 and the ordinary gate's retained coverage preload option.

| Trial | Outcome |
| --- | --- |
| Reviewed module pin | The resolved and loaded instrumenter bytes matched `de0bdd352bbba5cb4fa859e31aaa4c2f78ddaeb3bd8f4ba00aa1aa4428fd603f`. The real initial test and mutated test entered the inert fixture, the original report contained one killed mutant, and the gate exited 0. |
| Deliberately wrong expected pin | The same installed bytes failed the prior-to-driver check. The load hook did not admit the instrumenter, the fixture recorded zero test entries, the gate wrote no report, and the gate returned its ordinary missing-report exit 2 with no stdout. |

The actual installed instrumenter digest remained unchanged after both arms. The trial receipt SHA-256 is `719ab9a6ab6cce0ebbd9c03d7b71ddfc44c92bd9ba48a3268bafe0a2c012ad0f`. The positive report digest is `5d9f4ded4b636ff2f9cbb4b67d6684557a0607f236b87639d31802808aa56414`. The trial did not change production code or the required route.

## Remaining admission and protected observer proof

The preload and fixture marker share the execution identity. Those observations demonstrate the module-load seam and its early refusal. They do not authenticate a worker's absence or protect a receipt from candidate code. The current executor mounts cgroup v2 read-only and provides no writable delegated attempt group. A disposable user-and-mount namespace probe failed because the UID map was read-only. With these observed permissions I did not establish the proposed filesystem, observer storage or process containment boundary.

A qualifying red still needs the T005/T006 native witness through the approved advisory path. On a runner with independently verified delegation, run the signed same-span sibling stock control and retain its original report in supervisor-owned storage. Repeat with the separately authored wrong expected digest and require zero target worker launches from the protected attempt inventory along with the exact startup denial. The accepted arm also needs observed coverage preload activation, one exact checker/evaluation admission and zero sibling evaluations. No protected evaluation or forced browser/renderer closure is claimed. [T005, T006 and T009](../../tasks.md#phase-1-user-story-1--prove-exact-bounded-rechecks-before-changing-required-ci-p1)
