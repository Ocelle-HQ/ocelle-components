# Shared data evidence contract

- Add one `shared-test-input <label> <repo-relative-fixture-path>` directive per data file in the phase's `test-scope.txt` and declare exact runnable test file scope separately where needed.
- The declaration selects only verified regular non-executable data that actually changed in the named tests-only red commit. An unsupported, empty, malformed, missing or inconsistent declaration rejects causal attribution.
- The synthetic control restores precisely the declared blob set. Compare the same completed case by project, path and test identity, with matched assertion source. Report failed and invalid proof independently from the head result.
- An old direct phase without declarations uses the existing command and record formats. After folding a causal phase, the normal replay rederives evidence from the remapped revisions.
