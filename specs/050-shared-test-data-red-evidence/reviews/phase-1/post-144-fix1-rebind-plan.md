# Private Fix 1 rebind after #144

Actual main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` is the direct descendant of `0988cf03f0e9a2967c7e7bc9982fa30510989749` through PR #144. The earlier exact permit and native launcher bind the old main. Leave those artifacts sealed and unused for execution. This checkpoint does not approve their reuse or a replacement. [Landed #144](https://github.com/Ocelle-HQ/ocelle-components/commit/172d233c8c2fdedb93b4b97921147bfe4fb68a0b) · [Earlier admission](post-141-fix1-native-admission.md)

| Read-only calculation | Object on new main |
| --- | --- |
| Clean historical phase-base merge tree | `442d8c800284ce6b7b5dbd0b9bda16f5e1da3bdf` |
| Prospective deterministic phase-base snapshot | `2d743dfa92ac1676d65c11bf96ffb8db272e90ab` |
| Fix 1 raw conflicted parent merge tree | `a98c95d98f8a518826db2c3e383c03d6e8b2a463` |
| Dry complete tree with the prior exact four reviewed bytes | `6a53eb35bcf37986cbc58d5e7d8e696db8c5f03f` |
| Prospective deterministic Fix 1 snapshot | `266fc83f74cb4c82dde943bef1e2a4b54dd96a30` |
| Clean merge tree of private review tip `1b740ada141c0338d9e1787a1fae9102cca41485` into new main | `af7f6001151abb698fe07dafd5efbae506892604` |

The dry census matched all twelve ordered regular stage entries in the same four conflict files. Each raw conflicted blob differs only in the upstream marker label. All four earlier resolution files still match their reviewed Git blob and SHA-256 digests. Across the clean base, raw tree outside those markers, hypothetical resolved tree, and private review-tip projection, the complete old-to-new diff equals the ordinary landed #144 delta byte for byte. All nine effective test overlay blobs, relevant runner/helper imports, and the static phase-base-to-tip test path/range diff are unchanged. The earlier Fix 1 producer and expected effective assertion locations are unchanged. This check used a temporary Git object database and index. No new snapshot or candidate object was retained in the repository. Private read-only output SHA-256 `3b99b585a2f608e3c0a2618f0c951b223bb91e63bc41cf9d1476867ea2f8d2e7`.

An independently authorized follow-up must bind the clean actual-main integration commit and new original/upstream pair, repeat the stage and outside-path checks, and approve a fresh one-use manifest with the new raw and resolved tree identities. Only then derive the new per-lane executable hashes and verify fresh live main and #136 pins at launch and terminal acceptance. Keep the four observed identities, original producer, nine overlay checks, single private lane, and no-cache behavior. The prior manifest digest and permit cannot establish authority for the new pair even though its four resolved bytes are unchanged. No executable, manifest, durable stage, required workflow, or #61 file was changed, and no native run started.
