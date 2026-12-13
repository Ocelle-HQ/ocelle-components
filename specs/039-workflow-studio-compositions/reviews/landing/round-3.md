---
scope: landing
phase: landing
round: 3
verdict: approved
base: f44991a3c626614aa9ff20adc5128c7112a4e699
head: 02d007c04caf56cf8d5c5918f870a9112b866852
tree: 2f3f8bb2652f2c47a9f00f22e5cab1bca9050e46
tdd_check: pass
---

# Landing review, round 3 — PR #116, issue #76

**Approved.** The required PR Mutation job identified a coverage gap in the Authoring reopen guard. This follow-up reviews that surviving mutation and the test added to catch it. The implementation and earlier red assertions are unchanged. [Required Mutation job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46693173643/job/142806264443) · [Earlier review](round-2.md)

The new test drives trusted Escape on the real reviewer drawer with a mounted, hidden opener. In the public close listener, a queued microtask activates the existing Open reviewer inspector action. The test observes the request while the native modal is still closed, waits for the real drawer to reopen, and checks deep focus on the actual reviewer field. It records any native focus on the background Step selector throughout that interval. The test also checks that the current selection and semantic snapshot stay the same.

The isolated Chromium reproduction replaces `if (drawer.open) return;` at line 407 with the exact surviving `if (false) return;`. The new assertion reports one actual background Step focus event after the reopen request and before the native modal opens. Event delivery, final reviewer focus and the workflow state assertions complete first. All 55 focused Chromium tests pass with the original implementation. The test-only commit `02d007c04caf56cf8d5c5918f870a9112b866852` adds the witness without weakening existing checks, and scoped TypeScript and lint passed.

The integrated replay receipts and implementation verdict in round 2 stand. This local exact-mutant test proves detection of the former survivor. Required PR CI and the ordinary Mutation rerun on the new published candidate are pending at signing. Merge remains conditional on green required CI against current main. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/116/checks)
