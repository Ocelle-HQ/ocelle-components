---
phase: 3
round: 4
reviewer: reviewer-renata
scope: supplemental-comparator
verdict: approved
base: b0a483b7e1d6b60bb9ffad4aad9aa644b07bc516
upstream: 89d8a68f1b65cf6f854c0aa493ab87db6bac94c9
head: 55a22945da398bc8d1c8c01180a76e98e81960f6
tree: 3eec9bc984016ca8eec25fd6500bc311233eeeff
tdd_check: pass
---

# Phase 3 supplemental comparator review

I approve the bounded comparator supplement on the exact candidate and upstream above. The former default string sorts and the explicit comparator both order exact UTF-16 code units. The new implementation uses a copied sort through `toSorted`, preserves equality and multiplicity, and keeps JSON identity strings and CLI results intact. The direct exact-result witness checks supplementary versus private-use BMP ordering in both directions and equality of an identical value. Its test-only return `e3218486d` reached the missing comparator property in the ordinary test file. The signed follow-up `55a22945d` exposes the comparator through the internal ledger module without changing its body, ordinary callers, or CLI process handling. I contributed earlier window and CLI controls outside this comparator tranche. [Exact comparator tests](../../../../gates/test/mutation-first-use-ledger-evidence-coverage.test.ts) · [Ledger implementation](../../../../gates/bin/mutation-first-use-ledger.ts)

The authenticated prior stock job `145306137754` on `ad91698c2117bf5a61daa64e4f55948db7b83e3b` reported six surviving comparator variants at line 167 under selector `151–180`. The nine exact physical controls numbered 240–248 each reached and failed the new named three-result assertion. For six of them, including the sampled order-preserving mutations that still passed ordinary multiset outputs, the new direct assertion supplies the distinguishing observation. The unchanged unmutated assertion yielded `[-1, 1, 0]`. Four restored ordinary test files passed 155 tests. I checked the actual physical and ordinary reports, the reached red at SHA-256 `bb24a1a5fae3357c38ee979f78030a0ede80780b3f8fc551e615b22264ff6f3b`, the restored ordinary report at `fcba14fa84b03cb67625924d07d31e02d0fe150e65a9ae539e3404e463eadba5`, the recorded full repository Typecheck, and fresh scoped Code lint and Test lint on the exact blobs. [Previous hosted Mutation job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47408631080/job/145306137754)

The raw canonical replay SHA-256 `5b526d0c6eca8231fb63ebae171c251ccf2193ae7df9198ab901cb4a8f6e388b` passed for exact `55a22945d` against upstream `89d8a68f1`. The independent comparison with the stored prior canonical evidence matched all 12 phase and ten fix-one assertion records, including project, path, case, exact assertion location and occurrence. Base reported the expected missing scaffold module. The scaffold and fix-one lanes reproduced red and all five selected head files passed. No lane resumed. [Prior canonical record](tdd-check.json) · [Declared scope](test-scope.txt)

No package export, package configuration, lockfile, required workflow, or stock Mutation configuration changed. This supplemental review records comparator and replay evidence. GitHub required CI was still running on `55a22945d` when checked. Landing approval and complete required status remain open. [Exact required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47411745241)
