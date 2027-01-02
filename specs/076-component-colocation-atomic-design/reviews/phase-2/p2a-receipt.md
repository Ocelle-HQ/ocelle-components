# P-2a probe receipt — phase 2 (W2 — Build mechanism)

Task T013; quickstart §1–§2; PLAN-FRESH-2-004 (RED = stop condition). Run on the unmigrated tree at the phase-2 red
commit `65246aefda88ad216b05bc126982186f1cafbc68` (base `2f147813926bc92cea58a7c1b6890206f75c3b43`), 2026-12-31.

## Commands (repo root)

1. `node packages/elements/scripts/flatten-for-build.ts` → exit 0, `flatten-for-build: staged 91 modules`
2. `node_modules/.bin/tsc -p packages/elements/tsconfig.build.json` → exit 0
3. `node packages/elements/scripts/flatten-for-build.ts --fixup-maps` → exit 0
4. `sha256sum -c specs/076-component-colocation-atomic-design/inventory/baseline/dist-hashes.sha256` → every entry OK
5. File-set equality: top-level `dist/*.js`, `dist/*.js.map`, `dist/*.d.ts` (273 entries) vs
   `inventory/baseline/dist-file-list.txt` with the `packages/elements/dist/` prefix stripped — `diff` empty
6. `rm -rf packages/elements/.staging`

## Result

- `dist/` is byte-identical to the T003 baseline: all 273 hashes match and the file set is identical.
- Map fixup verified: `dist/ocelle-icon.js.map` `sources` = `["../src/ocelle-icon.ts"]` (real source path — the
  inverse of ShippedMapping, the one documented deviation from the flat baseline maps).
- `.staging/` is gitignored (`.gitignore`) and was removed after the probe; nothing staging-related is committed.

**Verdict: P-2a GREEN.** Staging + build reproduces today's dist exactly on the unmigrated tree; the W2 stop
condition (PLAN-FRESH-2-004) is not met.