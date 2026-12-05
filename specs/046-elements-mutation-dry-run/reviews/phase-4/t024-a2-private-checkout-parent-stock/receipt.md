# Private exact checkout-parent witness stock result

The stock Gates project passed all 87 cases in `gates/test/mutation-first-use-provenance.test.ts` on private tests-only candidate `8a797c535352e23b4aff105c2ecc99073f925323`, tree `9f2b3e1717ef4299b9699b41aee92781c7442597`, directly on `622d8700aff2200c7f1e947cba92b83810de3259`. The candidate only changes this provenance test file. The native inventory SHA-256 is `0f7137eae80d70b808236adc96c66d62f5ef211a2a9ac4375a0e580b59df8ae0`. One exact file was selected and all assertions passed. No tests were skipped or reported errors. [Exact names](raw/titles.txt) and [raw checksums](raw/SHA256SUMS)

The result retains the same 84 case names from the earlier exact 622d8700 scoped report and adds three checkout-parent rejection variants. They cover an extra parent, a source base replacing the required PR base, and a source head replacing the required PR head. The existing wrong-order and other provenance cases remain covered. This was the normal local Vitest Gates route after the committed frozen offline setup, with no physical variant applied.

Setup, focused native test and supervisor all exited zero. Warm metadata and selected input blobs match before and after the test. The exact main, PR #148 head, and synthetic merge pins stayed equal at `bba4a28`, `622d8700`, and `d6321e953`. Both disk measures exceeded the short test floor, the supervisor recorded a drained process tree, and the private checkout and runtime were removed.

This scoped private stock result does not resolve the required hosted Mutation failure on 622d8700. The private candidate still needs its own independent review and any required integrated checks before landing.
