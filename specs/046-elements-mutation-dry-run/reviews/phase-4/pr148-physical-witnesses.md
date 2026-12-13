# PR #148 direct-log and timestamp physical controls

The tests-only candidate `de3e157c6952cdb3eb13abb5a5d3db9955bc9090`, tree `1d357d3b3d3189ea9c42c98931ab27c4ca6b7612`, adds three focused assertions for the original [PR #148 Mutation attempt](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47476084264/attempts/1). Each stock phase passed all three. Three physical arms independently applied one exact source replacement and restored stock after each.

- The provenance line 75 substitution `<=` to `<` failed only the equal-timestamp authentication test, with reason `run`.
- At Actions line 237, an empty decoder options object and a separate `fatal: false` substitution each failed only the malformed direct-log test. Both allowed the provider fixture to return success. The test with a valid encoded replacement character passed in all arms.

Independent review re-derived each edited source digest, matched the 133 skipped tests and all three named outcomes per lane, verified the sparse checkout omitted only the 3,679 `specs/` paths, and matched resource admission, exact remote refs, source restoration, child drainage and clean removal. The private terminal record SHA-256 is `d68504e4f8a8bbe7942fd14b9aae3d52fc2b7b8945fbfd93457e17fd19115e99`.

The earlier full-copy staging attempt stopped at its disk guard before launching the tests. Its original receipt remains intact. These are isolated physical witnesses. The Actions console operators have no native IDs or unique spans, and required stock Mutation still needs an exact complete candidate.
