# Verification

- The independent landing review passed 40 focused Chromium cases on the merge preview, including the built strict-CSP cases and unchanged Action Row controls. Four additional transfer cases checked the handoff between the two slot owners. The Manifest check covered 52 elements. [Landing review](reviews/landing/round-1.md)
- The folded red replay produced all 24 intended assertion failures and passed on the corrected source. The targeted cleanup mutation failed all eight release assertions. The full local Mutation baseline was stopped under the standing CI-first decision. [Phase replay](reviews/phase-1/tdd-check.json) · [Cleanup mutation](reviews/phase-1/round-1-mutant.log)
- The local affected Plants run judged 16 of its 21 selected cases. The five Visual cases and the complete Plants verdict are covered by the required hosted run. [Plants evidence](reviews/phase-1/plants.md)
- [PR #126](https://github.com/Ocelle-HQ/ocelle-components/pull/126) tracks the final hosted checks. Merge requires the registered checks, including full Plants, to pass on the exact candidate.
