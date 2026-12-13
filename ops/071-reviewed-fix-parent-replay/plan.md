# Plan — Reviewed fix-parent replay

## Pins and ownership

The proposed first linear parent is actual main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Live #111 consumer `6a47b304bb67e51dbebdc7e2847b7bbf1e2e4749`, its private integration `09aa13c7ded447eb1af5079857f1898f8ff4c313`, #61 consumer `1387e580b987f4c4dbfa6b0099fabd6f21cf490e`, and op 069 `35289e3389099623d27069a7ef06ad5ae9c49d79` are coordination pins only. Recheck all live refs before any write window or execution. One owner will hold `gates/bin/story-evidence.ts`. Reserve that window with #111's T014 owner and #61's op 069 owner. Keep #61's shared cache, README and legacy scheduling writes outside this plan. At setup, the write window and second independent plan approval remained due.

### T001 resumption on 2026-12-12

Independent GPT reviewer `plan071` approved resuming the concrete plan at #149 head `3286f04cb9439415a8c962acbc5fd597806b0820`. The reviewer verified the signed phase base `83cc294991d90013517966ae59a42c777e1c53dc` and both fixture-only red commits. The dedicated scope remains `gates/test/integration/story-fix-parent-resolution.test.ts`. This decision applies only to the current resumption. The private reservation recorded in [T002](reviews/phase-1/t002-native-first-red.md) cannot establish earlier plan approval.

The orchestrator checked remote heads with `git ls-remote`. The owner pins above still match. Main advanced to `f13d1024bc9dd61992de98ef982a340116954dee` without overlapping the op's files. Under the operator's one-PR-at-a-time instruction, #149 holds the exclusive runner window. Pause #136 (#111 T014), #139 (#61) and Op 069 during this window.

- #136 shares `gates/bin/story-evidence.ts`, `gates/test/integration/test-workflow-evidence.test.ts`, `gates/test/story-phase.test.ts` and `gates/test/story-replay.test.ts`. Reconcile its changes against landed main when #136 resumes.
- #139 has no overlapping files. Op 069 shares the runner. Leave legacy scheduling, README and shared cache work with #61.

Recheck the pins and overlapping paths if any owner advances. Independent phase and landing approval remain separate.

## Native test-first witness

Own one new file, `gates/test/integration/story-fix-parent-resolution.test.ts`. Build a disposable real Git fixture through the ordinary native fixture pattern. Copy the actual tested checkout's runner, stock shell/config and required support files with their exact Git blob census. The fixture has a clean phase base, verified ordinary phase and fix producers, one generic text conflict against its real pinned fixture main, and independent committed HEAD cases. Derive the manifest from real Git structures inside the fixture. The only intentional failure in the first red is the named outer structured receipt expectation for the declared route. The no-manifest control reaches the current conflict refusal. Signed `red.sh 1 phase` must observe the exact assertion, not a setup, worker, ancestry or Git error.

The independently reviewed test matrix is one generic success and isolated negatives for working-only/changed declaration, wrong main or parent, extra/missing stage, wrong raw tree or status, unsupported mode, literal-path ambiguity, changed replacement bytes, wrong resolved/unrelated path bytes, redundant clean and unused entries, and all-lane cache reuse and publication. Keep the fixture's old source genuinely pre-fix. Retain its complete independent HEAD and first-red/overlay source locations.

## Small stock change

After the signed red, touch the focused runner and at most one narrow repository-private verifier module `gates/lib/story-fix-parent-resolution.ts`. Keep source phase orchestration, base merge, original producer execution, HEAD and cache defaults stable. Use one scoped phase file and exact regular committed replacement inputs. The stock path treats these as untrusted bytes from HEAD. It derives resolution eligibility from the verified fix proofs and live-current-main check, then recomputes the original conflict with full IDs. Reconstruct in a temporary Git index scoped to that operation. Verify every replacement mode, blob, byte digest, unchanged path and complete final tree before normal snapshot creation. Reject external merge policy, replacement refs, extraneous and missed pairs. Emit enough exact, bounded structured data for an independent reviewer to reconstruct the proof. The declaration is not the independent reviewer and carries no trusted approval field.

Suppress cache reads and writes for every producer, base, optional scaffold, fix and head lane of the admitted phase and bind that mode to the evidence input. A complete independently verified receipt must enumerate all cold lanes and include the actual HEAD, main, executable Git identity, full conflict transcript/stages, source pins, exact resolved tree and replay snapshot, effective paths/ranges, assertion text/occurrence and complete independent HEAD inventory. Keep the ordinary no-declaration behavior, including default cache semantics, unchanged. Use a completely clean cache context for this op's own normal canonical receipts and require `resumed: false`.

## Linear history and landing

Use stock phase setup only after approval and record the actual op 071 phase base commit in `reviews/phase-1/base.sha` before recording red. The base is the signed op setup head, anchored to current main, and is not the Mission 050 base. Fold only the op's merge-free, main-free commits from that exact phase base or an op 071 remap authenticated by its exact subject and feature history-map paths. Do not select a squash whose body quotes another fold. In particular `d67a71f5` is the unrelated #115 squash, not a remap for this op or Mission 050. Validate the map, preserved trees and signs in an isolated rehearsal and rerun stock canonical cold on the new exact head. Follow normal landing review and exact required CI. No source draft, fold or manifest is authorized by preparing this plan.

The prerequisite PR references #111 and leaves it open. Landing advances main and changes a shared runner stage. Then #111 merges that actual main, reconstructs all three previously pinned conflict pairs with new object identities, preserves the nine historical effective test files and 34 + 4 + 3 + 1 exact identities, and repeats its own canonical, hosted and Phase 2 work. Its own branch-history question remains separate.

## Constitution check

One internal repository change, no public API or workflow changes. Principle VIII applies to signed first red, genuine historical negatives and independent current green. Independent phase and landing judgments remain in the normal lifecycle.
