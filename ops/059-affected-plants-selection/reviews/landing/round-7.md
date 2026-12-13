---
scope: landing
phase: landing
round: 7
reviewer: reviewer-renata
verdict: approved
base: 7913a21c3ac49da8c07e4d90bf52d9529ae5ff97
head: bf7442d35f515db3e275dde6c41898a730a54985
tree: 430e1409f9ec47c3872822fff7cebca33c92b72b
tdd_check: pass
---

# Limited landing review, round 7 (PR #135, op 059)

Rechecked the four Git and ordering findings from the prior required run, the T011 and T012 returns, and their exact integrated replay. The earlier landing reviews and Phase 1 approval cover the rest of the candidate. No blocking finding remains in this local correction scope. [Prior landing review](round-6.md) · [Phase 1 approval](../phase-1/round-6.md) · [Prior required run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735)

## Corrections

- **T011.** The new tests exercise the existing resolver with native Git. One retains genuinely valid commit output and forces only the first command's exit status to fail. It checks the exact refusal and that no further Git command runs. The other uses a real SHA-256 repository and checks its pinned commit, manifest blob and Git operands, with an independently observed descriptor capability. Both compatible false replacements reached the failed-status assertion. The exact 64-character regex replacement reached the new SHA-256 assertion. The correction changes only the affected-input test file and retains the original resolver and fallback behavior. [Native witnesses](../../../../gates/test/plants-affected-inputs.test.ts#L339) · [Exact replacement proof](../phase-1/round-6-hosted-proof.md)
- **T012.** The source change stays within the affected path ordering and its Buffer import. It filters empty Git fields and deduplicates before preparing keys. Unsigned big-endian byte comparison orders the original UTF-16 units, including prefixes and equal strings, and the following map returns the original paths. I matched the reviewed Git source blobs, all 85 ordinary test identities, the three selected native CLI controls and the scoped Code lint, Test lint and TypeScript results. The exact old and new expressions agreed on 25 input lists, and the comparator matched on 529 ordered pairs. All 16 exact replacement files match their recorded source spans. Nine reached direct TypeScript diagnostics and seven reached their named runtime assertions. The accepted manifest trim remains byte-identical to the previous hosted candidate, whose Code lint check passed. [Ordering](../../../../gates/bin/plants.ts#L716) · [Exact replacement proof](../phase-1/round-6-hosted-proof.md) · [Hosted Code lint](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922270715)

## Integrated replay

Signed merge `b641e8efa88e604b679523057b1c834f9154f0c5` names the exact main and retains its 48 pixel-text blobs outside the shared README and run index. The ordinary merge and the resolved tree differ only at the run index. The resolved index contains all 46 distinct entries from both parents exactly once. The required workflow, Mutation configuration and lockfile match main. Both history preflights merged ordinarily, and the official replay pin identifies the integrated main. [Replay pin](../phase-1/replay-upstream.sha) · [Integration proof](../phase-1/round-6-hosted-proof.md)

The committed canonical report matches raw SHA-256 `f0e6ec8ab50a76bcf69f29155349b2b332c320a1701b6de9cf23d344d5240ac7`. It tests executable `5940ef60c4188904e322123b50d469cbb37bc170`. The reviewed head adds four replay receipt files and the phase review. The fresh historical overlays reproduced all eight phase and three fix assertion identities from the prior approved replay. The fresh head exited zero on all seven selected files, with no reported problems or deferred suites. [Canonical replay](../phase-1/tdd-check.json) · [Head log](../phase-1/check-head.log)

## Hosted checks still due

The first manifest shard printed zero survivors and completed its Mutation step before its job reached the cap. The second was cancelled during Mutation and has no terminal verdict for that run. Earlier jobs on the same selectors recorded zero survivors with 457.786 s and 581.167 s spent in Mutation respectively. The latter job also concluded cancelled. These results establish the separate cap history and leave both required jobs due. T010 still needs the full required matrix and fresh SonarCloud on the exact published head. [First capped job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522493) · [Second capped job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47298013735/job/144922522521) · [Earlier first selector](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47295289091/job/144913508893) · [Earlier second selector](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47295289091/job/144913508928)
