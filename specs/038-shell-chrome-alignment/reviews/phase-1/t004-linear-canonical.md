# T004 historical linear stock replay

Stock `tdd-check.sh 1` exited zero on private documentation-only head `afc87d201b0df64e73e1b30c8d37ef86b9faafe5`, tree `5fdcb24e4cd2bb08185ed17d401b3d04f6f44f99`, and sole parent `be87feddf8b96ba15319340ca7dce144cb9d6ad6`. The published Phase 1 branch remained at that parent. The replay used original phase base `1451b45ba68a5780693d69935e8a87f9c7419fc6` with no projected upstream.

The original signed red producer `66bcdcac20e1b3bce9e6a233f25bb1080b254616` and the final tests on the historical base each reproduced the same six signed assertions. The two selected head files passed. All three invocations were cold, and the raw headers matched the report. The base overlay used the exact browser test, CSS fixture and top-bar test. The scope audit verified all 3,043 sibling spec omissions, matching base worktree identity and the disk floor for each checkout.

Stdout and the final report match. The signed red digest, before-and-after live refs, package metadata, exact generated phase paths, detached process drain, and private cleanup were independently verified. [Archive checksums](t004-linear-canonical-raw/archive-manifest.sha256) and [canonical result](t004-linear-canonical-raw/canonical.stdout).

Independent implementation phase review and fold are pending. This receipt grants no required CI or landing credit.
