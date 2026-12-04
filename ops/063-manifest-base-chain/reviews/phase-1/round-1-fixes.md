# Phase 1 review round 1 fixes

| ID | Resolution | Red test | Where |
|---|---|---|---|
| R1-01 | fixed | Signed `e52fe53fd4ba9a8e20efa01d992e185ae11043f9` failed at exactly three assertions. The generator coupled the deeper type and origin with the nearer field's default and description. The ordinary CLI rejected the independently correct origin and accepted the wrong-origin twin. [Recorded red](red-fix-1.log) | The published generator captures direct field rows before the pinned analyzer links inheritance. It pairs the nearest internal field's metadata with its owning class and module when the linked row points to a verified deeper declaration on the same selected chain. [Generator](../../../../packages/elements/scripts/manifest.ts) |

The manifest-focused set passed 105 tests across the node generator, gate and integration projects before extracting the ancestry lookup and typing the two analyzer hooks. The exact final code passed all eight selected override, raw CLI and transitive controls. Typecheck and changed-file Code and Test ESLint passed on the final code.

The normal package writer reproduced the phase-base manifest byte-for-byte, with all 52 modules and tags and SHA-256 `db0e44fe240eb0d3deeb65c6f58a73d3907ee53577ec2512dba5ed6dce8e4c3d`. The manifest gate checked 52 elements with no finding. Manifest preflight matched all eight recorded overlays with no missing snapshot or mismatched finding. The focused Manifest run judged 12 expected outcomes, and the full affected listing judged zero. The raw CLI retains the shared input selection, and #27 retains the shipped-path and tag-definition contract. [Plants](plants.md)

Canonical combined phase and fix replay is assigned to the orchestrator on this signed candidate. Full required Plants and Mutation remain for hosted CI.
