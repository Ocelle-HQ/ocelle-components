# T009 full-census Axe replay and all-case observation

The stock pre-fold replay 47672901818 tested unfolded candidate `ee4c80797483eb35c887d6f991c483d5edb00726`. Both cold red lanes reproduced all 13 expected typed assertions. After 2300.028 seconds, the head reported its first non-assertion error in the Visual baseline test that checks an unchanged tree. Independent verification matched all 17 producer checksums and the complete typed head linkage of artifact 15999810491.

The separate all-case run 47673114304 exercised the same source and eight-file selection. All four Axe cases passed. The full 840- and 842-story-theme cases took 708.454 and 712.270 seconds. The observer counted 122 passing cases and two failures. The unchanged-baseline test in `visual-capture.test.ts` and the retained-diff test in `visual-findings.test.ts` both reported Vitest's 1200-second timeout at 1200.635 and 1200.491 seconds. Independent verification matched the checksums, result links and before and after ref pins of artifact 15999605406.

The all-case result documents the failures. Phase 2 publication requires a successful canonical replay. Raw provider logs and downloaded ZIPs are retained privately.

[Stock replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47672901818)

[All-case diagnostic](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47673114304)
