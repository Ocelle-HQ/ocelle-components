# Feature Specification: Restore Storybook config diagnostics and update CI contracts

- **Feature Branch** `codex/31-storybook-gate-diagnostics`
- **Created** 2026-12-04
- **Input** [Issue #31](https://github.com/Ocelle-HQ/ocelle-components/issues/31) and [approved triage](../../triage/066-storybook-gate-diagnostics.md).

## User Story 1 - Diagnose and reproduce the CI gate locally (Priority P1)

As a contributor, I can identify why Storybook failed before it indexed any stories and look up the commands CI uses to build for Content security and judge the Plants inventory.

**Independent Test** Run the Storybook gate on the existing invalid-config and story-syntax fixtures, and compare the foundation contracts with the Content security workflow command and the real Plants CLI modes.

## Acceptance Scenarios

1. Given the existing invalid configuration and either ASCII or Unicode terminal output, when Storybook reports `MainFileEvaluationError`, the gate exits 2, writes nothing to stdout and emits one clean stderr line naming `storybook/.storybook/main.ts` and the underlying error `Expected identifier but found ";"`. The configuration message retains precedence over story findings.
2. Given a recognized configuration error with no useful original detail, when the gate reports the failure, it keeps the cleaned wrapper as its exit-2 explanation. A signal or existing preflight failure retains its established cause. A real syntax failure in a story file still exits 1 with the named finding and its summary on stdout.
3. Given the live Content security and Plants jobs, when a contributor reads the contracts, the build command selects the publishable package workspaces and the Plants reference gives the default run, the JSON shard plan, a shard's case execution and report, and the combined verdict's complete-report requirement.

## Requirements

- **FR-001** Report the first actionable detail from the recognized configuration error's original diagnostic, using one undecorated line. Exclude generic transform framing, stack frames and unrelated output as the detail. Keep the existing recognized fallback when no actionable detail is available.
- **FR-002** Keep the existing file, exit classification and streams for configuration evaluation, signal, preflight and story-file outcomes. Keep the gate's current runner, index handling and Plant fixture.
- **FR-003** Align the config-error Plant expectation and contracts with the actionable detail and the existing exit-2 decision. Describe the package-only CSP build and the full default, plan, shard and verdict Plants modes against the live integration revision. CI policy, published package behavior and affected-selection semantics are outside this op.
