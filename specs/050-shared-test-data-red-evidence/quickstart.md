# Verify shared-data red evidence

1. Install with pinned Node/pnpm and run the focused classifier and story evidence integration tests.
2. In an isolated fixture checkout, update shared registry data in a tests-only red commit. Declare the actual paths and select the tests that consume them. Run `.specify/extensions/story/scripts/red.sh 1 phase`. Confirm that the assertions are attributed to changed data and complete successfully in the control.
3. Repeat with a coincident failure that persists when only the data is restored. The phase must reject that replay instead of recording a red checkpoint.
4. Apply the intended green implementation and run `.specify/extensions/story/scripts/tdd-check.sh 1`. Verify that the exact expected tests fail on the base and pass at the head.
5. Apply the repository's normal phase fold and rerun `tdd-check.sh`. Missing or changed evidence cannot substitute for the recorded test case.
