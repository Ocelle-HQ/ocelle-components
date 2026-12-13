# Feature Specification: Pre-release Dependabot dispositions

**Feature Branch**: `codex/113-dependabot-triage`
**Created**: 2026-12-04
**Status**: Draft
**Input**: Issue #113 and the approved [triage record](../../triage/047-release-dependabot-alerts.md).

## User Scenarios & Testing

### User Story 1 - Verify dependency exposure before tagging (Priority: P1)

A release maintainer can see what ships, which development dependency alerts have been fixed and why any remaining development-only alert was accepted.

**Independent Test** Compare the pinned dependency graph and outputs of the lint, mutation and package checks against the branch base. Read the resulting evidence for each alert.

**Acceptance Scenarios**

1. Given the affected `qs` resolution at the branch base, when a regression test inspects the workspace lockfile, then it detects the vulnerable version. The same test passes with the fixed resolution and proves it stays outside the production graph.
2. Given the affected `minimatch` resolution, when the candidate verifies each requesting path, then it either uses a patched version while preserving behavior or records why the remaining paths can be accepted and when to revisit them.
3. Given the candidate's frozen install, when the maintainer runs Pins, lint and the representative mutation tests, then supported inputs retain their expected outcomes. The positive and negative mutation fixtures still pass their respective exit-code and report assertions.
4. Given the candidate's package-only build and three pack archives, when the maintainer inspects the production graph, packed manifests, inventory and built elements bundle, then the affected packages are absent from shipping dependencies and payloads.

### Edge Cases

- A parent dependency restricts the fixed version. Try a narrow override or compatible exact parent update, with the same checks as a normal update.
- A major-version override changes matching or cannot satisfy the pinned tool environment. Keep the compatible development resolution for that path and document its limited exposure and acceptance.
- A release candidate integrates new dependency changes. Repeat the production graph and package checks before tagging.

## Requirements

- **FR-001** Record the exposure and disposition of Dependabot alerts #1, #4 and #5, linked by alert ID.
- **FR-002** Resolve both `qs` alerts through a compatible version fixed for both. Keep the override narrow and the resolution exact.
- **FR-003** Resolve the `minimatch` alert where compatibility is demonstrated. For any remaining affected development path, record the caller configuration, realistic input boundary, reason for acceptance and the condition for revisiting it.
- **FR-004** Verify both dependencies are absent from the shipped dependency graphs and built archives of the three named packages. Retain the package metadata, release workflow, required CI checks and existing supply-chain settings.
- **FR-005** Verify the standard lint and mutation behaviors with the pinned install, and record the commands and results on the tested candidate.

## Success Criteria

- **SC-001** All three alerts have individual dispositions tied to the exact candidate dependency paths.
- **SC-002** The red resolution test fails on the branch base's affected `qs` and passes with a resolution covering both alerts.
- **SC-003** Frozen install and applicable tooling checks pass, and the production and package evidence covers all three packages.
