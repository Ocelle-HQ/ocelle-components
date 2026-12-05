# T003 private consumer historical canonical replay

The exact projected consumer `5a6632bc0a1018637c19961b21b0d45d7572a243`, tree `bd458ce1241770ff7eea32f8a5f21ab5f8b32d5c`, passed the stock Phase 1 canonical check. The native report and stdout match byte for byte with SHA-256 `2934d52a0f61a1eaa647906eadbdd41e2ee6ddb6bc8afa0224e9f17100e40b77`. [Native report](raw/runtime-phase/tdd-check.json) and [raw checksums](raw/archive-SHA256SUMS)

| Role | Exact scope and result |
| --- | --- |
| Historical producer `a90bd343` | Both overlay-entry witness files, four original red assertions |
| Replay base `1175979d` overlaid from the exact candidate | Same two witness files and four red assertions. No scaffold or fix role. |
| Candidate head | Green across all six selected registrations, the overlay-entry witness plus Dialog and Drawer in both projects |

All three roles were fresh. The red assertion identities match the signed historical producer by project, file, case name, assertion text, occurrence and source line. The Chromium in-process red line is 20 and the built strict-CSP line is 33. The base first restored the two current witness blobs and then the two original producer-support blobs in the same private checkout. The raw restore and legacy role receipts agree on the exact blobs and project selection. The independently green head carries no legacy role.

Stock offline bootstrap, canonical invocation and its wrapper exited zero. Warm metadata matched before and after the replay. The final tracked writes were the four phase outputs. Each sparse checkout omitted 3,528 sibling specs paths and the canonical lane recorded a minimum 3,007,422,464 bytes free on both mounts. The launcher checked main `bba4a28` and PR #139 head `1387e580` before and after; the independent live-ref snapshot confirms those pins. The process tree drained and the private checkout and runtime were removed.

This is T003 private diagnostic evidence for the projected consumer. Op 069 T005 integration, review and required CI on the exact landing candidate remain open. No result or code was transferred to PR #139.
