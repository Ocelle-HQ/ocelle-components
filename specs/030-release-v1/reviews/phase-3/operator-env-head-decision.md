# Phase 3: operator decision on the HEAD run of the tdd-check in the landing container

Date: 2026-12-04. Asked by the orchestrator (multiple choice) after phase 1 review round 3 (R3-01),
answered by the operator: "Accept, CI is proof".

## Finding

`tdd-check.sh 3` at HEAD 39168069 (the PR #121 operator-round fixes) reports a `final tests on HEAD`
problem that is caused by the landing container, not by the code:

- `gates/test/integration/axe.test.ts` ("audits the repository's 876 story-themes …") reports a
  non-assertion error (its 600 s timeout) in the full selected run. Run alone at HEAD it passes in
  522–550 s. This container has 4 CPUs and the test shares them with the rest of the selection.
- `gates/test/integration/visual-capture.test.ts:53` ("writes nothing on an unchanged tree") fails with
  `baselines: could not run: no container engine (docker or podman) is available`. This container has
  no container engine; CI has one.

No phase of this round changes the axe gate, the baseline gate or their tests.

## Decision

Accepted for phases 1 to 4 of the PR #121 operator rounds. These two environment-only failures of the
HEAD run do not block a review round. The proof that the tests pass at HEAD is CI on the pushed head:
the required Unit tests, Accessibility and Visual regression checks. The review rounds judge everything
else in the tdd-check result as usual. The push follows once the phase reviews approve (operator
decision of this landing pass), and the landing pass reads those CI checks before hand-off; a red one
there reopens the phase. Any other `final tests on HEAD` problem still goes to the operator.
