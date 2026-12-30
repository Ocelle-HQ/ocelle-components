# Gate contract: `architecture`

Follows the repository gate registry pattern (`gates/gates.json` entry, `gates/bin/<id>.ts` runner,
`gates/lib/<id>/` logic, `gates/plants/<id>/` plants, `ci.yml` job, `gate:` script in the root manifest).

## Registry entry shape

```json
{
  "id": "architecture",
  "check": "Architecture boundaries",
  "command": "pnpm run gate:architecture",
  "plantCommand": "node gates/bin/architecture.ts --root {root}",
  "plantForm": "repo-tree",
  "scope": "packages/elements/src component directories, barrels, shared modules and the dependency graph (rules A1–A8 of contracts/architecture.md)"
}
```

## Runner contract

- `node gates/bin/architecture.ts --root <dir>`: scans `<root>/packages/elements/src` with the TypeScript
  compiler API; builds the dependency graph (imports, re-exports, side-effect imports, `define()` registration
  through `src/define.ts`); applies rules A1–A8.
- Exit 0: zero findings. Exit 1: findings, each `{ rule, cause, file, line?, detail }` emitted through
  `gates/lib/findings.ts` (the established finding shape), remedy text pointing at the rule and the contract.
- Exit 2: could not run (missing tree, unreadable module) with `could not run: <cause>` — never a pass.
- No new dependency: `typescript` is a root devDependency; the runner uses `node:fs`, `node:path` and the
  compiler API only.

## Plants (gates/plants/architecture/)

One plant directory per rejection rule (8) + one valid control + one error plant, each with `plant.json` (the
registry's descriptor shape) and a `tree/` fixture:

1. `fail-misplaced-file` (A1) 2. `fail-private-import` (A2) 3. `fail-upward-dependency` (A3)
4. `fail-undocumented-same-layer` (A4) 5. `fail-dependency-cycle` (A5) 6. `fail-shared-imports-component` (A6)
7. `fail-barrel-exports-internal` (A7) 8. `fail-registration-drift` (A8) 9. `pass-valid-tree` (control)
10. `error-missing-tree` (error control): an unreadable/missing source tree → expects exit 2 with cause
`could not run` (the runner contract's error path, never a pass; squad round-1 TESTABILITY-1-004).

The plants job (`gate:plants`) proves each of the 10 plants fires/passes for its intended outcome (8 rule
violations, the valid control, the error control); a plant that passes when it must fail, or fails for the
wrong reason, blocks the gate (FR-015).

## CI and check integration

- `ci.yml` gains an `architecture` job mirroring the registry entry (the registry's own plants check the
  job/check pairing: `fail-gate-without-job`, `fail-gate-without-entry` style fixtures keep this honest).
- The root `package.json` gains `"gate:architecture": "node gates/bin/architecture.ts --root ."`.
- The gate is a required check like the other 19 (its plants and unit tests run in the existing plants/unit
  jobs; no threshold, run policy or coverage policy changes).

## Relationship to existing gates

- `manifest` keeps the manifest contract (P3); `architecture` proves structure (A1–A8). Neither subsumes the
  other.
- `prefix`/`style-lint`/`test-lint` keep their scopes; co-located files match their existing globs (R-3).
- `mutation` keeps diff selection; moved files are selected as changed paths (P12).