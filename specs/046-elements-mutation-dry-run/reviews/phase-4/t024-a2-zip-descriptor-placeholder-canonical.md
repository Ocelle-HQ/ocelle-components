# T024 descriptor-mode placeholder stock canonical replay

The reviewed launcher `8a8a9f5186bbde9ea08152753e3a715c19c1e5ecc70e58a3f72b8b347a222901` exited zero on private candidate `d4d2b4287046559e420dfdecde300150094efd8d` (tree `22db97707e8e0e45075ac92d591b27a5f71e0be4`).

The four replay lanes were cold. The historical producer reproduced all 140 signed assertion identities. The historical base reported the expected missing-module exit 3, the scaffold reproduced all 140 behavioral assertion identities and exited 1, and head passed. All four native log headers matched the report. The supplemental stock Gates and Gates integration inventories contain 246 passing cases across exactly five files, including all 107 provenance cases, with no pending tests, failures or runtime errors.

Independent verification matched the expected inventory and all raw hashes. Live refs, package metadata, generated output scope, descendant drain and private cleanup matched the receipt. [Archive checksums](t024-a2-zip-descriptor-placeholder-canonical-raw/archive-manifest.sha256) and [stock replay result](t024-a2-zip-descriptor-placeholder-canonical-raw/replay.stdout).

This is exact local replay and supplemental stock evidence. Required hosted CI and landing review remain separate.
