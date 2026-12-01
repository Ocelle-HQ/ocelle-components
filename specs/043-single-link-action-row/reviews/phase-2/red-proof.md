# Phase 2 tests-first evidence

The tests-only candidate `c2d8ea7dfcac06968fc3fc70c30aa29d3848c032` and the final tests replayed against phase base `68a89d7550243abaae079166cbbf7bebb87e53f7` both reached the matching expected failures. The tests recorded seven ordinary elements assertions, eleven strict packaged browser assertions and four exact missing Storybook ID assertions. The static workflow checks passed on the same candidate. [Hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46542558719)

The exact candidate `3ad54b1b80aeccd5e6b1a8732a0213e1620bd3a4` replayed all 22 expected failures against the original red and before-change base. The same three suites passed with the record layout and the corrected built fixtures. [Assertion-level green replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46546944550) · [Structured receipt](behavior-replay.json)
