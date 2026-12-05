# Private Op069 native integration fixture

The two stock runs used exact private revision `466ff86305c052d1bd0cd0e496ce2924a05f32e2`, tree `36dd507ec1ead26f8f095e5c5edacdc808b97364`, parent `ca327ee087ac4c506904eedf7066a4e5cc5db3f6`. The only selected file was `gates/test/integration/story-legacy-replay.test.ts` in `gates-integration`. Both runs reported the same 11 rendered names, including Vitest's abbreviated title for the producer-blob rejection. [Rendered names](bba4-native-fixture-raw/expected-rendered-names.txt)

| Attempt | Exact observed result |
| --- | --- |
| Initial | Stock exit 1. Ten passed. Only the cached historical result test failed with `expected 'invalid' to be 'red'`. The line 495 in the gate finding is the test declaration. The available output does not attribute the failure to the first cold replay or the subsequent replay after changing the cache. [Raw output and digests](bba4-native-fixture-raw/initial/SHA256SUMS) |
| Diagnostic | Stock and wrapper exit 0. All eleven passed. The added Vitest lifecycle observer recorded an empty assertion list. No fixture or runner source changed between runs. The failure did not recur, and its cause remains undetermined. [Raw output and digests](bba4-native-fixture-raw/diagnostic/SHA256SUMS) |

The two runs checked the same Git input blobs and live ref pins, and used their own frozen offline setup, matching warm package metadata, Node 26.13.0, pnpm 12.16.1 and the same system Chromium executable. Both setups exited zero, both resource admissions held and both supervisors drained their private descendants. Private checkout cleanup completed in both attempts. The observer changes diagnostic capture only.

This is a private Op069 fixture result. T005 still requires the coordinated runner on landed Op071, ordinary/helper and #111 causal compatibility proof, fresh combined canonical and consumer evidence, affected Plants, independent reviews and exact required hosted checks. PR #139 retains its own review and merge requirements.
