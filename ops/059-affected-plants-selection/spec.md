# Spec — Narrow local affected Plants selection

## User story — Run the Plants a phase can affect

As a contributor running `gate:plants -- --affected <base>`, I want routine edits to select a bounded set of affected Plants so I can get feedback locally while the required hosted check still covers the entire inventory.

### Acceptance scenarios

1. Given a proven package manifest containing the same ordered values at the base and in the working tree, or a validated change only to its description, when I list affected Plants, then that path contributes only its documented consumers. A different staged snapshot does not override the effective current bytes.
2. Given a change consisting only of supported new literal elements exports, when I list affected Plants, then the reported IDs and their selecting paths cover each audited family. A concurrent element or generated manifest edit adds its established selection. A dependency, script, identity, resolution or unsupported change requires the full selection, with the triggering path reported.
3. Given a change only to the tracked root `vitest.config.ts`, when I list affected Plants, then I see the exact Unit tests, Mutation, Typecheck and Code lint families in normal inventory order. Given genuinely independent README, CHANGELOG or test paths, the corresponding selection stays narrow. A package path with a registered release consumer selects its audited family or falls back if the applicable consumer cannot be resolved.
4. Given a dangling link, missing comparison input, invalid JSON, unfamiliar manifest field, unsupported export, added or deleted manifest, or an unknown path, when I list affected Plants, then I get the full selection. An unresolved base or a failed Git path scan still exits 2 with the established diagnostic.
5. Given otherwise valid inputs, when I run affected mode with or without `--list`, then the same rules identify the same cases in inventory order and give each case its first selecting path. List mode runs no case. Execution judges exactly the selected cases with the existing exit and diagnostic semantics. Live registry, workflow and structural findings still count, even on a zero selection.

## Requirements

- **OR-001.** Bind changed paths and manifest input to one resolved base commit and effective current checkout. Include applicable staged, unstaged and untracked changes, preserving the existing ignored-file and rename handling. Read only the supported manifests needed for classification.
- **OR-002.** Admit only supported shapes and field changes whose affected consumers can be proved. Preserve ordered export resolution, meaningful values and deterministic union. Retain a full selection on any ambiguous path or comparison.
- **OR-003.** Keep the independent documentation and test path behavior and the existing non-selection registry and structural checks. Account for the release changes when registered on the exact candidate.
- **OR-004.** Prove the behavior with test-only red evidence, pure selector cases, real CLI cases and a placed Plant on the normal path. Document the existing local CLI. Keep full hosted Plants, sharding, engine and budget behavior, the checked CI contract and public package behavior within their existing scopes.
