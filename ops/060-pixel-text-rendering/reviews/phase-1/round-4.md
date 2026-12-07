---
phase: 1
round: 4
verdict: approved
base: 9ce84b48acf6a51aec53f4437cb64c7e022961e0
head: 23ca3d36b87b166712aae9e5943e643dafc08cae
tdd_check: pass
---

# Phase 1 review, round 4

## Findings

No blocking findings. I verified the three `typescript:S4036` annotations on the prior SonarCloud check. The approved Linux observer now calls `/usr/bin/git` for the same checkout revision query and `/usr/bin/fc-match` for the same font query. The focused runner invokes the checkout's resolved Vitest entry with the observer's Node executable. These calls select the intended binaries independently of inherited `PATH`. The GitHub shard and revision join, exact font measurement and fail-closed missing-CLI remedy remain in place. [SonarCloud check](https://github.com/Ocelle-HQ/ocelle-components/runs/144864778657) · [Launcher](../../../../tooling/speckit/bin/pixel-text.ts#L141) · [Font query](../../../../packages/elements/test/pixel-text-node.ts#L123)

## Test quality

The signed tests-only checkpoint adds a probe through public `observe` that records real child-process requests. Its red reaches the Git launch assertion and receives `git` at the exact site that expects `/usr/bin/git`. On the corrected candidate the test also verifies the full Vitest invocation, projects, selection, reporters, cwd and inherited receipt and fontconfig values, and checks cleanup. The grayscale rejection keeps its original assertion and observes both launcher forms so a preflight bypass would leave a detectable child request. [Probe](../../../../gates/test/integration/pixel-text.test.ts#L123) · [Recorded fix red](red-fix-1.log)

I matched the four historical assertions to the final-test overlays on the phase base and scaffold, and the new assertion to the exact pre-fix parent. The replay passed all 15 registered head files with no problems or deferred tests at `1f1a57fca1784fa3f2defd46e13eff7c0d01abf4`. The replay uses main `65bf0c8745488d16d20ea98db3139517128da598`. The reviewed head adds the replay receipts and closes T007. [Canonical replay](tdd-check.json) · [Pre-fix overlay](check-final-tests-on-fix-1-base.log)

## Checks run

I verified the retained evidence without a new native run. The recorded direct `run --reference` on the same executable head used the byte-identical hosted RGB reference and passed 14 tests in 11 files. It exercised both real launch routes, five source and strict-CSP fixture pairs, both glyph observations and the independent RGB Link guard. The stored log matches SHA-256 `30df729f42401af59907a195ebb7c27cc2581c6fcc71b219b76b5b79fa5cdce6`. The scoped proof also records clean lint and typecheck and the missing-Vitest exit 2 before child launch. [Correction proof](round-4-fixes.md) · [Hosted reference](hosted-pixel-text.json)

## Earlier findings

The ordinary Unit shard command, observer opt-in, both browser harnesses, CSP controls, renderer and font pins, and Visual baselines retain their reviewed paths and inputs. This approval covers the local phase evidence. Exact new hosted SonarCloud and required CI are still due. [Prior phase review](round-3.md) · [PR #130 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/130/checks)
