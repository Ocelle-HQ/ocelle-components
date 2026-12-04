---
triage: 063
issues: [58]
decision: op
target: "manifest-base-chain"
in_scope: [58]
out_of_scope: [9, 11, 16, 17, 27, 30]
semver: none
spec_prompt: "From issue #58 and triage/063-manifest-base-chain.md, make the manifest generator discover reachable internal superclass modules transitively and let the pinned analyzer expose their inherited members while retaining existing published element modules, metadata and gate behavior. Prove it with a real element and two internal base levels."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T04:17:23Z
---

# Triage 063: Discover the manifest's internal superclass chain

## Issues read

- #58 is open, assigned and claimed, with no labels, milestone, parent or sub-issues. It asks for transitively inherited attributes, properties and events in the custom-elements manifest. Mission 010 landing note L1-05 recorded the missing deeper base as a follow-up and O3-01 adopted the analyzer's own `inheritedFrom` and superclass output. The separately reported described-standard-attribute case already has coverage in `manifest.test.ts:206–215`. Searches by manifest, superclass and issue reference found no duplicate or active implementation of #58. [Issue #58](https://github.com/Ocelle-HQ/ocelle-components/issues/58) [Landing note L1-05](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/specs/010-feedback-forms/reviews/landing/round-1.md#L45)
- On `40fe524e78cf6c71e70d386fcf24e94f33a5517a`, `generate()` gives the analyzer `ocelle-*.ts` and the two named internal base files, then removes the internal modules from publication. The stock analyzer handles inheritance for the modules it receives. The raw CLI config carries the same named list. The current base classes `FormControl` and `OcelleOverlay` extend external Lit directly. With a byte-matched copy of the installed gate and generator, the normal manifest check on this tree reported 52 elements checked with no finding. [Generator](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/packages/elements/scripts/manifest.ts#L132-L143) [Raw CLI config](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/packages/elements/custom-elements-manifest.config.mjs#L8-L12)
- A small in-memory probe with the pinned analyzer 0.11.0 and Lit plugin passed `Probe → Middle → Grand → LitElement`. With the current input selection, the probe retained Middle's property and omitted Grand's property, attribute and event. Supplying Grand's nested source module restored all three with `inheritedFrom` naming the expected declaration and module. The gate currently uses this same generator for comparison and description checks, so a committed manifest that matches an incomplete generation can pass. [Manifest gate](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/gates/bin/manifest.ts#L131-L144)

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #58 | Open generator defect | In scope | Complete the internal module inputs used to record inherited metadata. |
| #9, PR #49 and mission 010 | Completed forms mission | Out of scope | Established the current `FormControl` and described attribute rules. L1-05(a) is the source of this follow-up. |
| #16, PR #47 and mission 008 | Completed overlays mission | Out of scope | Established that overlay members carry the analyzer's inherited provenance while the internal base module stays unpublished. |
| #17, PR #26 and mission 005 | Completed icons mission | Out of scope | Established the manifest writer and required manifest check. Their formatting and diagnostics are compatibility controls. |
| #27 and mission 045 | Active published manifest work | Out of scope | Owns shipped module paths, `inheritedFrom` and superclass path rewriting, and tag-definition exports. It explicitly defers #58. Both touch the generator, so coordinate the shared file and repeat the exact manifest comparison after integration. |
| #11 and PR #121 | Active release work | Out of scope | Owns package and tarball validation and release wiring. #58 uses the existing required manifest check. |
| #30 | Active run-summary work | Out of scope | Owns run-summary integration and does not change the manifest generator or checker. |
| #1 | Release epic | Context | Completeness matters for consumers of the published metadata. The scoped generator repair can land separately. |

## Decision

One test-first tooling op with no current semver change. The defect is in one generator's input selection. The current tree has no affected deeper members, and the output for its present elements should stay byte-identical at the integrated baseline. The existing analyzer, normalizer and required gate supply the normal entry points and compatibility behavior.

## Scope

- Discover the internal TypeScript input modules reachable from real published element superclass edges. Resolve each relative edge from its declaring module, keep traversal within the package source tree, and make repeated references finite and deterministic. Stop discovery at the published or external class boundary. Keep analyzer-supplied superclass and `inheritedFrom` data, and keep internal base modules and declarations out of the published module list. Keep the raw CLI input rule aligned if it advertises the same inputs.
- Use the existing temporary-root `generate()` tests for a real element extending an internal base that extends a grandbase in another, non-allowlisted source module. The red must reach generation and miss the grandbase's documented property, corresponding attribute and event while retaining immediate-base data. Green must give each item the correct base declaration and module provenance, deduplicate shared ancestors and leave both base declarations out of published modules. Replace the old helper control with a stronger pair that includes a reachable helper and excludes an unrelated file. Cover the external stop and keep the existing forms and overlay metadata controls.
- Verify that removing a known inherited entry from an independently specified expected manifest makes the normal gate report it as stale. Preserve ordering, shape, `IconName` expansion, private and protected member filtering, documented standard attributes and ordinary gate exit behavior. Keep path rewriting, tag definitions, package exports, publish contents and element runtime behavior outside this op.

## Risks and open questions

- Analyzer 0.11.0 follows a class-name map over the supplied declarations. Feeding all of `src/` indiscriminately can therefore introduce unrelated declarations or resolve an unrelated same-name class. Keep the scope tied to actual superclass references. Resolve any unsupported inheritance form found in the current source before widening it to mixins, general re-export chasing or an analyzer upgrade.
- The generator currently normalizes only after the analyzer links inheritance. Filtering base modules earlier would lose the very observations this task needs. Compare existing output exactly and keep the fixture independent of #27's path spelling by testing the provenance under the active path contract.

## What would change this decision

A merged repair with the two-level fixture, a passing normal gate and preserved metadata would resolve the issue. Evidence that correct discovery requires a new public export policy, changes to current elements, or broader analyzer replacement would require separate triage. The existing #27 work remains the owner of published paths and tag definitions.
