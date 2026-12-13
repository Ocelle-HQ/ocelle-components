---
triage: 059
issues: [66]
decision: op
target: "narrow local affected Plants selection"
in_scope: [66]
out_of_scope: [28, 32, 34, 48, 68]
semver: none
spec_prompt: "Op for #66 (triage/059-affected-plants-selection.md): narrow local affected Plants selection for proven manifest fields, exact new elements export entries and the root Vitest configuration, preserve independent documentation and test paths and conservative full fallback, write tests and a plant through the normal entry point, and document the existing CLI."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T03:11:53Z
---

# Triage 059 — Narrow local affected Plants selection

## Issues read

#66 is open, assigned and claimed. It reports full local selection in missions 018, 019 and 020 and op 022. It asks for a narrower selection for common package manifests, README and changelogs, and the root Vitest configuration, with a placed defect if the selector changes. [Issue #66](https://github.com/Ocelle-HQ/ocelle-components/issues/66)

At `b8969c59`, the production `--affected HEAD --list` command selected 326 of 326 plants for isolated `package.json`, `packages/elements/package.json`, `vitest.config.ts` and the `pnpm-lock.yaml` fallback control. It selected zero for the clean tree and isolated `packages/elements/README.md` and `packages/elements/CHANGELOG.md`. Each command exited 0 and judged no plants. The probes used the pinned Node CLI and a disposable Git index to expose one changed path at a time. Root README and changelog were absent in this revision. The existing rule at `gates/lib/plant-runner.ts:359–371` already includes direct root and package Markdown, as well as existing test-only path classes. Mission 020 recorded zero plants for documentation alone. [Documentation-only phase](../specs/020-disclosure-code-block/reviews/phase-3/plants.md)

PR #82 merged Mission 019 at `183b20f9`. Its elements manifest adds five literal subpath exports and leaves their existing entries and package scripts intact. The PR updates the Plants shard-count assertion for an added Mutation plant. The selector itself is unchanged. Mission 019's phase records identify the package manifest as the full fallback and independently record scoped work. Its production export additions remain a concrete regression input for this op. [PR #82](https://github.com/Ocelle-HQ/ocelle-components/pull/82) · [Phase 2 Plants evidence](../specs/019-data-records/reviews/phase-2/plants.md)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [#41 and op 016](https://github.com/Ocelle-HQ/ocelle-components/issues/41) | Closed issue and op | Predecessor | Owns the local mode, current path mapping and full fallback. Its registry guard forbids using affected selection for required Plants. |
| [#82](https://github.com/Ocelle-HQ/ocelle-components/pull/82), missions 018–020 and [op 022](../ops/022-focus-trap-details-icon-name/reviews/phase-1/round-3.md) | Merged PR and prior work | Evidence | Missions hit the manifest or Vitest fallback. Op 022 also hit the unmapped analyzer config after merging main. The analyzer config keeps its current conservative fallback in this op. |
| [#48](https://github.com/Ocelle-HQ/ocelle-components/issues/48), [#34](https://github.com/Ocelle-HQ/ocelle-components/issues/34) | Issues | Out of scope | Required hosted Plants sharding, browser work partitioning, runner cleanup and disk budgets belong to their own mission. |
| [#32](https://github.com/Ocelle-HQ/ocelle-components/issues/32), [#28](https://github.com/Ocelle-HQ/ocelle-components/issues/28) | Issues | Out of scope | Their checked CI inventory and registry verdict are independent of selecting local plant cases. Preserve all live registry and structural checks under affected mode. |
| [#68](https://github.com/Ocelle-HQ/ocelle-components/issues/68) | Issue | Out of scope | Its engine and Podman behavior, sign-off defaults, harness timeout and red-evidence handling concern execution or verification after selection. |
| [#121](https://github.com/Ocelle-HQ/ocelle-components/pull/121) | Release PR | Integration boundary | Adds pack and release-readiness gate families, including consumers of package manifests and changelogs. Revalidate the map against that inventory if it reaches the candidate first. |

## Decision

Use an op. The work has one observable result at the existing local CLI, with a bounded selector comparison and planted proof. The package interfaces and what each gate and plant check remain the same. The full hosted work and checked registry have separate owners. PR #82 demonstrates the unresolved case, so closing #66 as completed would leave a reproduced fallback.

## Scope

- Preserve the existing path ordering and union and the distinction between advice and a complete verdict. Compare a supported manifest in the resolved base against its effective working-tree content. Match only validated shapes and explicitly audited fields. Whitespace-only JSON changes and a validated description-only change can avoid the broad fallback once consumers are proven independent. Changes to dependencies, scripts, resolution and package identity stay full unless the exact field-level exception has independent proof. Missing sides, malformed or unsupported values, unfamiliar fields, effective changes to unknown files, and manifest changes mixed with a full-fallback path select all. Preserve order where package resolution makes it significant, including export conditions. Keep unresolved Git inputs and existing exit 0, 1 and 2 meanings.
- Cover the frequent elements export case explicitly. Scope additive literal subpath entries like those in PR #82 whose existing keys, target values and conditions are unchanged. Review the Typecheck, Code lint, Unit tests, manifest and Storybook build and browser consumers and include every family whose roots can observe the change. Include pack verification when the release inventory is present. Keep changed or removed existing exports, wildcard or conditional changes and unproved shapes full. Retain existing rules for accompanying source and generated manifest edits and take the union.
- Scope `vitest.config.ts` to the ordinary Unit tests plants and the proven shared readers. The config is copied into plant roots and is itself covered by the root TypeScript and Code lint scopes (`gates/lib/plant-repo.ts:36–50`, `tsconfig.json:6`, `eslint.config.ts:9–14`). Review the mutation checker’s TypeScript input as well as its dedicated Vitest configs before excluding Mutation. Do not assume that copying a config makes it a runtime input to every plant.
- Keep root and package README and changelog changes and production-independent tests narrow where their current reader inventory allows it. Prove the existing zero-selection cases, plus a production edit mixed with docs or test changes. PR #121's proposed `gates/bin/release-readiness.ts:117–130` reads package changelogs and its new Pack contents scope checks package artifacts. Account for those consumers if registered on the candidate before claiming a documentation exemption. The exemption cannot suppress a live registry or CI-checks Markdown finding.
- Work test-first in the selector and CLI coverage. Add a planted case through the existing Plants proof path that detects an unsafe omitted consumer using the production selector, with a contrasting clean case or paired test. Cover exact selections, ordinary phase-base CLI behavior, staged, unstaged and untracked changes, material manifest additions and deletions, malformed data, and an unknown path that forces all. Demonstrate the placed defect before implementation, avoid recursively launching a full Plants run from the fixture, and prove the full required inventory and guard on affected CI still apply. Update the affected-mode section in `gates/README.md`.

## Risks and open questions

The selector presently receives filenames only (`gates/bin/plants.ts:655–671`). The new comparison needs base and effective current contents without treating a staged snapshot as the working tree or bypassing normal Git failure handling. Valid manifests are shared inputs (`gates/lib/plant-repo.ts:36–50,96–107`). The pins gate reads dependency fields, package names and versions and install metadata (`gates/bin/pins.ts:46–68,109–126`), so a list of only dependency and script keys would omit material changes. Use the exact PR #82 additions and controlled counterexamples to prove whichever narrower branch is implemented.

## What would change this decision

A proven need to redefine what a gate judges, introduce a new required check, or coordinate a hosted switch would make that work a separately reviewed scope. An ambiguous field or consumer leaves that case on the full local fallback while the proven narrower cases proceed.
