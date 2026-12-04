# Feature Specification: Discover the manifest's internal superclass chain

- **Feature Branch** `codex/58-manifest-base-chain`
- **Created** 2026-12-04
- **Input** [Issue #58](https://github.com/Ocelle-HQ/ocelle-components/issues/58) and [approved triage](../../triage/063-manifest-base-chain.md)

## User Story 1 - See inherited metadata on published elements (Priority P1)

A consumer of the elements manifest can see documented properties, attributes and events inherited from more than one internal base level, with the correct declaration origin. The maintainer uses the existing writer and stale-manifest check to verify completeness.

**Independent Test** Provide a temporary package with a published element and two internal bases in distinct modules. Give the deeper base a documented property, attribute and event with independent expected entries. Generate through the normal implementation and run the real gate with its complete and deliberately incomplete manifest.

## Acceptance Scenarios

1. Given a published element that extends an internal base and that base extends a deeper internal class, when the generator runs, then both levels contribute their documented metadata and each item identifies the actual source declaration. The published element retains its immediate superclass and the manifest does not publish the internal modules or base declarations.
2. Given a shared reachable base, an unrelated TypeScript module and an external superclass boundary, when the source selection is passed to the analyzer, then each reachable internal module is considered once, the unrelated module contributes nothing and no external module is followed. The raw CLI uses the same source rule.
3. Given complete expected metadata for the fixture, when the normal gate reads it, then the gate exits 0. Removing exactly one known inherited row makes it exit 1 with the member-specific stale finding. Removing all three deeper entries gives the precise three findings on a legacy-shaped manifest that originally passed. The current normal writer still matches the existing committed manifest and the established gate controls retain their results.

## Requirements

- **FR-001** Start from the existing published element source set. Discover only reachable superclass inputs inside the package source tree and resolve a relative edge from the module that declares it. Terminate at the published or external boundary, and bound repeated discovery and invalid cycles.
- **FR-002** Use the pinned analyzer for inherited metadata. Preserve actual declaring class and module provenance, ordering, output shape and the distinction between internal inputs and published modules.
- **FR-003** Preserve current manifest normalization and gate behavior, including existing forms and overlay metadata, described standard attributes, access filtering and icon names. Keep path rewriting, tag definitions, exports, packaging and release behavior outside this issue.
