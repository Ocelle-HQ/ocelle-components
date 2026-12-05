# Focused stock legacy replay review follow-up

The stock `gate:unit-tests` command ran the same five cases from `gates/test/story-legacy-inputs.test.ts` at both commits. Both disposable checkouts completed frozen offline setup and were cleaned up. The recorded base remained `bba4a28db59585c8eebb9ee4ab8c306666359428`. The two invocations used the same Vitest project, one worker, the stock inventory reporter, and the same assertion observer. The exact launcher SHA-256 was `f4a4168ba5b618c5ec6fb26cc53ebcc45ad56b13a10a114493bd29cd5774005e`. The observer SHA-256 was `736c5bb485bc5ae689cacda7f7f1356e89f68a8146c777518786225f078bca0c`.

| Revision | Result |
| --- | --- |
| Test-only `a58734211e6a1a9d65a3606d5431dd633f83387f` | Exit 1. The existing dispatch control passed. The unsigned, wrong-signer, two-parent and duplicate-scope cases failed at line 167 because each incorrectly ran the red and base lanes before HEAD. |
| Source successor `ca327ee087ac4c506904eedf7066a4e5cc5db3f6` | Exit 0. All five passed, including the four rejection cases and the existing dispatch control. The assertion observer reported no failures. |

The retained reports bind each revision, tree and parent. The launcher admitted only the pnpm command echo and, for the expected red, its exit-1 lifecycle line. The earlier producer-dispatch red remains in its own receipt. Both source and test commits are recorded here by identity.

This is focused proof at the configured stock unit-test entry point. The fixture uses real Git history and substitutes worker results to test dispatch and admission. Canonical and browser-facing proof, ordinary and #111 compatibility checks, Plants, independent review, and required CI on the merge candidate remain open.
