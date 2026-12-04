# Mutation comparison and diagnostic contract

- Standard `gate:mutation -- --base <sha> --plan` and `--files` retain their existing formats. Ineligible jobs keep the same exact selection and full verdict.
- Existing check names and exit meanings remain in force. An advisory measurement cannot satisfy any required check.
- The advisory comparison verifies receipt provenance and exact selection before it compares the complete sorted identity/status multisets and exit outcomes. A matching seeded survivor must remain a blocking finding on both arms. No missing or malformed arm can produce a passing comparison.
- Emit timing for each successful initial test run when available. Emit a separate cause for a confirmed initial-test failure or deadline and a generic indeterminate diagnostic otherwise. Do not change the report-derived exit code.
