# Squad round 3: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-FRESH-3-001 | fixed | contracts/manifest-paths.md (Package specifiers), research.md (R-02 step 0, R-02a), data-model.md (Package specifier), plan.md (Phase 1 red `normalise` fixtures, Green): step 0 keys on the export's own `name !== "*"`; raw-shape fixtures for `export * as ns` (`outside2.ts`, rejected as outside) and `export * as icons` (`src/icons.ts`, maps to `dist/icons.js`) |
| PLAN-FRESH-3-002 | fixed | plan.md (Phase 1 Scaffold, Constitution check): the scaffold is its own `chore(045-manifest-dist-paths): phase 1 scaffold` commit recorded with `scaffold.sh 1` before a red commit that changes only test-pathspec paths |
| PLAN-FRESH-3-003 | decided: (a) | plan.md: Phase 2 (plants) dropped and folded into Phase 1 green (plants, `fullManifestOverlays` entries, 253 to 256 pin, gates/README row); Documentation renumbered Phase 2 |
