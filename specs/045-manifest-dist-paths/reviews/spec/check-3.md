---
check: 3
verdict: clean
---

# Spec check 3

This check follows check 2 and its fix note `check-2-fixes.md` (commit ea7aea1), and the operator record
`operator-decisions.md`. As in checks 1 and 2, the element-state edge cases (loading, empty, error, disabled, long text,
narrow width, forced colours, themes) do not apply. The feature changes a generated JSON file and a gate, not an
element. I checked the facts again against `gates/bin/manifest.ts`, `gates/plants/manifest/*/plant.json`,
`packages/elements/scripts/manifest.ts`, `packages/elements/package.json` (version `0.0.0`, `files` holds `dist`),
`packages/elements/README.md` (the **Manifest** paragraph at line 3214) and `packages/elements/CHANGELOG.md` (it has an
`Unreleased` section).

## Follow-up on check 2

| Check 2 ID | Status in this spec |
|------------|---------------------|
| SPEC-2-01 (blocking) | Resolved. FR-008a and US3 scenario 5 keep the `no-description` finding at `packages/elements/src/<name>.ts`, and the seven `fail-undescribed-*` plants keep their location. Today the gate builds that location from the generated module path (`descriptionFindings`), so the plan must change the gate. The spec now requires that. US3's "as it already catches stale members" stays accurate, because the gate reports a difference outside the members as one whole-file `stale` finding. |
| SPEC-2-02 (operator) | Resolved. `operator-decisions.md` records the operator's answer "Keep, kind js" with its date and source. Assumptions bullet 1, Edge Cases "Type-only re-exports" and the checklist note all say the same thing. |
| SPEC-2-03 | Resolved. FR-003 says "resolved source file under `packages/elements/src/`". It also says a generator failure during the gate run gives exit 2 with no finding, proven by a plant. This matches the gate's existing `fail` path when `generate` throws, and the `break-*` plants' `expect: "error"` form. |
| SPEC-2-04 | Resolved. FR-013 and SC-001 both define "ships" as the build output filtered by `package.json` `files`. |
| SPEC-2-05 | Resolved. The header names git branch `claude/027-manifest-dist-paths` and feature directory `specs/045-manifest-dist-paths` separately. |
| SPEC-2-06 | Resolved. Assumptions bullet 2 places the definition export in the module that declares the class. |

## Findings

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md FR-002, FR-003, Edge Cases "Subdirectories and parent-relative re-exports" | No reference in the real element source resolves to a subdirectory, outside `packages/elements/src/`, or to a missing source file. The generator reads only the top-level `src/ocelle-*.ts` and the two bases. So the repository test cannot show the `dist/<sub>/<name>.js` mapping or the generator error, and only fixtures can. This is the same situation that SPEC-1-05 resolved for US2 scenario 2. FR-003's gate plant covers the error path in the gate only. | Optional: say, as US2 scenario 2 does, that a generator unit test on fixtures shows the subdirectory mapping and both error cases. Otherwise the plan can cover it. |
