---
triage: 045
issues: [27]
decision: mission
target: "027-manifest-dist-paths"
in_scope: [27]
out_of_scope: [58, 1, 11]
semver: minor
spec_prompt: "Specify #27 and triage/045-manifest-dist-paths.md: make packages/elements/custom-elements.json name the shipped dist/*.js modules and add a custom-element-definition export per element, in the generator, the committed manifest, the manifest gate and its plants, test first."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:24:20Z
---

# Triage 045: custom-elements.json names source files the package does not ship

## Issues read

Issue #27 (open, no labels, milestone, comments, sub-issues or linked pull request; created 2026-11-12, by a member). It comes from the landing review of mission 005 (note L1-03, `specs/005-icons-brand-mark/reviews/landing/round-1.md`). It reports three faults in the published `custom-elements.json`:

- `modules[].path` and each export's `declaration.module` name `src/*.ts`, but the package ships only `dist/`, `custom-elements.json` and docs.
- Type re-exports name modules relative to the file (`./icons.ts`, `./workflow-canvas-types.ts`) rather than the package.
- There is no `custom-element-definition` export, because registration goes through the internal `define()`.

I checked the committed manifest. It has 52 modules and 64 exports, all `kind: "js"`. Several type-only re-exports name relative `.ts` modules: `IconName`, and the `WorkflowCanvas*` types. The tag names, members and attributes are correct, as the issue says. The generator is `packages/elements/scripts/manifest.ts`. Its `generate()` builds the analyzer modules with `src/<name>` paths, and `normalise()` does not rewrite paths.

Pull request #121 (mission 030, the v1.0.0 release, branch `claude/011-release-v1`, read only) is open. The operator put #27 into v1.0.0, and #121 holds its merge until #27 is on main. On that branch the manifest is read only for tag names. #121's gates do not read the `path` or `module` fields. I found no reference to #27 in the branch's spec files. But the release gate plants include committed copies of `custom-elements.json`, for example `gates/plants/manifest/fail-lost-attribute/tree/packages/elements/custom-elements.json`. #121 also adds `pack-contents` and the install check, which load the shipped `dist` files.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #27 | issue | in scope | The subject. |
| mission 005 (PR #26), `specs/005-icons-brand-mark/` | merged work | origin | L1-03 recorded the fault as a follow-up. The manifest, its gate (`manifest`) and its plants (`gates/plants/manifest/*`) were built there. |
| #58 | issue, open | out of scope | The same generator, but it concerns following base-class chains, not paths. It can ship independently, and the two touch different functions (`bases()` and `fold` against the path normalisation). The mission's author should know that both edit `scripts/manifest.ts`, so whichever lands second rebases. |
| PR #121 (mission 030) | open pull request | blocked by this | The operator holds its merge until #27 is on main. Mission 030 does not depend on the manifest paths. But the manifest plants it adds or extends are copies of the committed file, so they must be regenerated against main after this lands. See the risks. |
| #11 | issue, open | out of scope | The release issue that #121 delivers. #27 is a precondition, not part of it. |
| #1 | epic | out of scope | The gap table. Not changed by #27. |
| specs 010, 012, 014, 018, 019, 040 and others | merged features | affected data | Each added elements to the manifest and has its own entries. They are not reopened. The regeneration changes every module's path in one pass. |
| `packages/elements/test/node/manifest.test.ts` | tests | in scope | Holds the unit tests of `normalise` and `generate`. The new tests go here. |
| `gates/bin/manifest.ts` and `gates/plants/manifest/*` | gate and plants | in scope | The gate compares the committed manifest with the generated one, so it needs no new rule. But each plant tree holds its own copy, and the issue names "the manifest gate and its plants". |
| `specs/001-repository-foundation/contracts/ci-checks.md`, `gates/README.md` | contract and docs | in scope, if wording changes | Only if the gate's description changes. |

No duplicate, no closed issue that already did this, and no commit on main that does it (the generator on main has no path rewrite).

## Decision

`mission`. The manifest is published public surface, under constitution I, as the 005 review itself said. The change rewrites every module path and adds a new kind of export, `custom-element-definition`, to every element. That is a change of a public machine-readable surface that tools consume. Under the rules, a change to public surface makes it a mission and not a semver PATCH. It also carries design decisions: how to name the definition export when registration happens in `define()`; what to do with type-only re-exports; and how the manifest paths map to `dist` when `dist` is built by `tsc` and is not in the repository. When in doubt between `op` and `mission`, the rule is to choose `mission`.

`op` does not apply because of the new public surface and the open design questions. `fold` does not apply, since no feature or op in progress covers the manifest generator (#58 is only an open issue, and mission 030 does not touch the generator). `none` does not apply because the fault is real and the operator has scheduled it. `decision-needed` does not apply, because the one question that blocked scoping (type-only re-exports) has an operator decision, still to be confirmed (see the risks). The mission can start on it as an assumption.

## Scope

One mission, one user story: a tool that reads the manifest resolves every module to a file in the tarball and every tag to its class.

Covers:
- `packages/elements/scripts/manifest.ts`: map each module `path` to the shipped `dist/<name>.js`, and each export `declaration.module` likewise, including the relative re-exports (`./icons.ts`, `./workflow-canvas-types.ts`), which become package paths to `dist/*.js`. Add one `custom-element-definition` export per element (tag name and class, with the `dist` module), since the analyzer cannot see `define()`.
- The committed `packages/elements/custom-elements.json`, regenerated.
- The manifest gate (`gates/bin/manifest.ts`) and its plants, so a manifest with source paths, or without the definition exports, fails. Add plants for the new rules and update the copies of the committed manifest under `gates/plants/manifest/*/tree/`.
- Tests in `packages/elements/test/node/manifest.test.ts`, written first and seen failing, then the generator change. Check also that every path in the manifest exists in the built `dist` (a check against `pack` or the build output, so the path rule cannot drift from `files`).

Does not cover: #58 (base-class chains); the release (#11, #121); any change to element behaviour, the `exports` map of `package.json`, or the shipped files.

Operator decision to carry in, pending confirmation: type-only re-exports stay in the manifest's exports, with their paths fixed to the shipped `dist/*.js`. The spec should state it as a requirement and mark it as awaiting confirmation.

## Risks and open questions

1. Operator decision not yet confirmed. If it is not confirmed as given, the type-only exports change (they could be dropped, or kept as another kind). Treat the spec's requirement about them as the one item to re-check at the operator gate.
2. A type-only re-export pointing to `dist/icons.js` names a file that exists, but the file does not export `IconName` at runtime (types are erased). A tool that follows the export and looks for the name finds none. The spec should say so, and the test should assert only that the file exists. The same applies to `./workflow-canvas-types.ts`: confirm that `dist/workflow-canvas-types.js` is emitted.
3. The `custom-element-definition` export names the module that registers the tag on import. Check that each element's own module is the one that defines it (the source of `ocelle-icon.ts` says "Importing this module defines `ocelle-icon` and no other element"), and what to do with any element that another module also defines.
4. Semver: the package is at 0.0.0 and unpublished, so the change costs no compatibility. It adds export kinds and rewrites paths, so I classed it as `minor`. With the 1.0.0 release (#121) it ships inside the first public version, with no consumer to break. The mission's changelog entry should say that.
5. Interaction with #121. The mission 030 branch holds copies of the manifest in gate plants, and its `plant-repo.ts` configuration set holds one. After this lands, #121 has to merge main and regenerate or accept the changed plant trees. The mission author should list the files touched so the release branch's owner can rebase. Do not modify the #121 branch.
6. Generator mutation testing: `scripts/manifest.ts` is in the mutation scope, so the new code needs tests that kill its mutants (a recent CI problem on #121 shows how costly this is).

## What would change this decision

- The operator rejects or changes the type-only re-export decision in a way that leaves a question unanswered: `decision-needed`.
- The operator confirms that the new definition exports are not wanted, leaving only the path rewrite with no new export kind and no design question: it could drop to `op` (semver PATCH).
- A feature or op in progress that rewrites the generator, such as #58 being started first: `fold`, into that work.
