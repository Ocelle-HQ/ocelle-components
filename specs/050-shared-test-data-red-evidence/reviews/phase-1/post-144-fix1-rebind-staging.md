# Private Fix 1 rebind staging

The new signed integration `083a3ea266ac36084707c5001b5ca31aed57653d` binds actual main `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` as its second parent. Its source, effective nine test overlays, scoped test diff and four signed Fix 1 assertion identities match the reviewed static evidence. The new proof references original parent `e60ffdadf76a2ac672c9fac74bd10f884b8ae406`, original producer `5d0c3e599dab66feecdf6cf68c6c3e9f02c6378f`, raw conflicted tree `a98c95d98f8a518826db2c3e383c03d6e8b2a463`, proposed resolved tree `6a53eb35bcf37986cbc58d5e7d8e696db8c5f03f`, and prospective deterministic snapshot `266fc83f74cb4c82dde943bef1e2a4b54dd96a30`. These inputs follow the independent static rebind review. [Rebind evidence](post-144-fix1-rebind-plan.md)

| Private staged file | SHA-256 |
| --- | --- |
| `projection-stage/manifest.json` | `3a0938d856f10891c00c231f9b16f640a307f8ee039388e4ee2929a1ac40d06a` |
| `project.py` | `8c7473efc224efb52c2c7ad0484e5bdf7c1b58d737f287f89610cf6c75ee22ea` |
| `launch.sh` | `1b311ea4144c8849682916516334c0c81997860419c13783e89b803342c21590` |
| `proof.mjs` | `0fe5be58aef6ebe446f1d5733c9f648f50e133d6cc952eb3eb1acb55a441e8f9` |
| `static-preflight.json` | `f1b4fab3d72594730852b37a178b488852a68883ed17683d5dad105fc2953526` |

The manifest is separately staged with the four exact old byte files and new pair/tree pins. No one-use marker or projection receipt exists here. Static preflight passed. Inert checks refused the earlier upstream, a wrong approval digest, the earlier pair's manifest even with its correct digest, and a native admission request missing the new projection receipt. The earlier permit, bytes and launcher remain distinct and unchanged. After independent activation review, the staged projection launcher can produce one exact receipt, whose SHA-256 the native launcher requires in addition to the two executable digests. Native admission still checks fresh live main and #136 source before and after the single run, and all nine effective blobs before setup and worker dispatch. No projection was activated, no native run started, and no stock runner, historical ledger, required workflow, or #61 file was changed.
