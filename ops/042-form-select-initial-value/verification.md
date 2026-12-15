# Verification — Immediate form-select submission

- The test-only red commit recorded eight expected same-task FormData failures. Canonical replay and the post-fold replay passed after the fix.
- The source and built strict-CSP harnesses matched native select form data before first render and across reset. The integrated landing review passed all 29 focused cases.
- Typecheck, scoped lint and the manifest check passed. Local affected Plants completed 15 of 21 cases. Five full Visual cases and one repository Axe case remain in the required hosted Plants verification.
- The locally tested mutation witnesses rejected the surviving alternatives from the reduced scope or led to removal of a redundant guard. The required hosted Mutation check assesses the full supported test scope.
- [PR #125 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/125/checks) track the required integrated runs.
