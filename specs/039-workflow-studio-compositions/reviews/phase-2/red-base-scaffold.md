# Phase 2 run-inspection red

The signed tests-only point `497be2ad33fb2637ea06bd368a4f74a0d9409d74` established six in-process Chromium failures after actual run actions, one strict-package browser failure after delivered gestures and native submission, and three missing Storybook ID assertions. All ten occurred at the same assertions on the exact neutral scaffold.

The first replay exposed Vitest's import-time wrapper, which hid the missing run-inspection host on the historical base. The final overlay `ea7707af4c5d94fc74b4821818335ac429caae79` reports the exact absent host during suite collection. The base now qualifies for the scaffold exception, all ten assertion identities are unchanged, and typecheck, code lint and test lint pass. The replay's failed HEAD verdict is expected at this tests-only point.

[Original ten assertions](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46547595860/job/142302336993) · [Final tests-only replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46548125925) · [Structured receipt](red-overlay.json)
