---
check: 2
verdict: issues
---

# Spec check 2

This check follows check 1 and its fix note `check-1-fixes.md` (commit ea01685). The element-state edge cases (loading,
empty, error, disabled, long text, narrow width, forced colours, themes) do not apply, as in check 1. The feature changes
a generated JSON file and a gate, not an element. I checked the facts again against
`packages/elements/custom-elements.json` (52 modules; 64 `kind: "js"` exports, of which 52 are `src/` and 12 are `./`
declarations; 75 `inheritedFrom` `src/`; 5 superclass `/src/`; 47 superclass `lit`), `packages/elements/package.json`
(all 52 element modules have an entry point `./<n>.js` → `./dist/<n>.js`; `files` holds `dist`), `tsconfig.json`
(`rootDir` `src`, `outDir` `dist`; `declaration: true` in the base), `gates/bin/manifest.ts`, `gates/README.md` and
`gates/plants/`.

## Follow-up on check 1

| Check 1 ID | Status in this spec |
|------------|---------------------|
| SPEC-1-01 (blocking) | Resolved. FR-002 lists the three input forms and how each resolves. The subdirectory rule is in FR-002 and Edge Cases. FR-003 defines the failure on the source file. The wording left over is in SPEC-2-03. |
| SPEC-1-02 (blocking) | Resolved with option (a): FR-013, US1 scenario 1a and the independent test. A small wording mismatch is left (SPEC-2-04). |
| SPEC-1-03 (operator) | Not resolved. See SPEC-2-02. |
| SPEC-1-04 to SPEC-1-09, SPEC-1-11 | Resolved as the fix note says. |
| SPEC-1-10 | Applied, but check 1 was wrong. See SPEC-2-05. |

## Findings

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md FR-001, FR-009, US3 scenario 4 and its "as it already catches stale members"; `gates/bin/manifest.ts` `descriptionFindings`; `gates/plants/manifest/fail-undescribed-*/plant.json` | The `manifest` gate puts each `no-description` finding at `packages/elements/${element.path}`, using the module path from the *generated* manifest. Today that gives `packages/elements/src/ocelle-plant.ts`, and the seven `fail-undescribed-*` plants expect exactly that location. Their `plant.json` reads `"location": "packages/elements/src/ocelle-plant.ts"`. Once FR-001 rewrites the path to `dist/<n>.js`, the unchanged gate would report `packages/elements/dist/ocelle-plant.js`. That file is not in the repository, and seven plants would no longer match their expected findings. FR-009 requires those plants to keep their outcomes, and `gates/README.md` says the finding is "at the element's module". But the spec never says where the finding must point, and US3 suggests the gate needs no change. A plan could meet FR-001 and then "fix" the plants by changing their expected location to a `dist/` path. That builds the wrong thing: the finding would point at a build artefact and not at the source the maintainer must edit. | Add a requirement, and a US3 scenario, saying that the gate's `no-description` finding stays at the element's source module `packages/elements/src/<n>.ts`, whatever the manifest's module path is. State that the seven `fail-undescribed-*` plants keep their expected location unchanged. Remove or reword "as it already catches stale members" if the gate does change. |
| SPEC-2-02 | operator | spec.md Assumptions bullet 1, Edge Cases "Type-only re-exports" (line 94), FR-005; check-1-fixes.md SPEC-1-03; triage Scope and Risk 1 | Check 1 asked the operator a question (SPEC-1-03). The fix note marks it "answered (operator)", but what it records is a "final orchestrator ruling". Assumptions also calls it an "orchestrator ruling within the standing decisions … final for this feature". The feature directory has no record of the operator's answer, no commit carries one, and no standing decision found in the repository covers it. Edge Cases line 94 calls the ruling "operator-confirmed", which contradicts Assumptions. The triage said this is the one item to re-check at the operator gate. Under the flow's rule 5 (gates are the operator's), the orchestrator cannot answer it alone. | Ask the operator the question below. Record the answer with its source and date, for example as an operator-decisions record in `reviews/spec/`. Then make Assumptions, Edge Cases line 94 and the checklist note say the same thing. |
| SPEC-2-03 | note | spec.md FR-003 | FR-003 names the resolved file as `packages/elements/src/<name>.ts`. FR-002 and Edge Cases allow a subdirectory (`src/<sub>/<name>.ts` → `dist/<sub>/<name>.js`). Read literally, FR-003 covers only top-level files. FR-003 also does not say what the `manifest` gate reports when the generator it calls in process fails this way: exit 2, or a finding. | Write "the resolved source file under `packages/elements/src/`". Say whether a generator error during the gate run is the gate's exit 2, and whether a plant proves it. |
| SPEC-2-04 | note | spec.md SC-001 vs FR-013, US1 scenario 1a | SC-001 measures files "present in the packed package", but FR-013 and scenario 1a test "the build output that the package ships". These can differ: a file in `dist/` that `files` or a pack ignore rule leaves out. `packages/elements/test/build/pack.test.ts` already exists as a pack-level test. | Use one term in SC-001 and FR-013. Either say that "ships" means the build output filtered by `package.json` `files`, or test against the pack listing. |
| SPEC-2-05 | note | spec.md header line 3; check-1 SPEC-1-10 | Check 1 said the work runs on branch `045-manifest-dist-paths`. That was wrong. The checked-out git branch is `claude/027-manifest-dist-paths`, which only `check-prerequisites.sh` reports as `045-manifest-dist-paths` (from `.specify/feature.json`). The fix note records the same fact. The header now names a git branch that does not exist. | Name the git branch `claude/027-manifest-dist-paths` and the feature directory `specs/045-manifest-dist-paths` separately. Or leave the header as it is, since this has no effect on planning. |
| SPEC-2-06 | note | spec.md US2; triage Risk 3 | Triage Risk 3 asked the spec to confirm that each element's own module is the one that defines its tag, and to say what happens to an element that another module also defines. Today all 52 element modules each make one `define(` call, and no tag is defined twice. The spec does not say which module the definition export follows when they differ: the module that declares the class, or the one that calls `define`. | Add one sentence: the definition export sits in the module that declares the class, which today is also the module that defines the tag. |

## Operator question

> Type-only re-exports (`ocelle-icon`'s `IconName` and `ocelle-workflow-canvas`'s eleven `WorkflowCanvas*` types):
> should they stay in the manifest's exports as `kind: "js"`, with their module rewritten to `dist/icons.js` and
> `dist/workflow-canvas-types.js`? A tool that loads those JavaScript files at runtime finds no such name, because the
> types are erased. The alternatives are to drop them from the exports or to keep them under another kind. The spec
> currently records "keep, with paths fixed" as a final orchestrator ruling. The feature has no record of your own
> answer, which check 1 asked for.
