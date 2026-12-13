---
triage: 047
issues: [113]
decision: op
target: "release-dependabot-alerts"
in_scope: [113]
out_of_scope: [11, 40]
semver: none
spec_prompt: "From #113 and triage/047-release-dependabot-alerts.md, record the exposure and disposition of each of the three pre-release Dependabot alerts. Prove with the production dependency graph and tarball contents that qs and minimatch do not ship. Use narrowly scoped exact patched resolutions where compatible, or document the evidence and conditions for accepting any remaining development-only alert. Verify the pinned install, affected lint and mutation flows, and release pack inventories without changing package APIs or gate policy."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:36:26Z
---

# Triage 047 — Three Dependabot alerts before v1.0.0

## Issues read

[#113](https://github.com/Ocelle-HQ/ocelle-components/issues/113) asks for a pre-tag disposition for three moderate alerts on `pnpm-lock.yaml`. The issue has no labels, milestone, parent or sub-issues. The operator supplied the alert details after the configured GitHub integration returned HTTP 403 for the alerts API. Baseline `0275440b` still resolves `qs@6.15.1` and `minimatch@10.2.6`.

| Alert | Baseline resolution and fix | Exposure assessment |
|---|---|---|
| Dependabot #1 | `qs@6.15.1` is affected. `6.15.2` fixes this alert alone. `6.16.1` also fixes alert #4. | The only path is the root development dependency Stryker through `typed-rest-client`. That client defaults to repeat-format query serialization. Stryker uses its client in the npm initializer. The normal repository mutation workflow does not use this initializer or supply comma-format query input. |
| Dependabot #4 | `qs@6.15.1` is affected. Fix at `6.16.1`. | The same dependency path and call-site constraints apply. There is no package consumer path to this serializer. |
| Dependabot #5 | `minimatch@10.2.6` is affected. Fix at `11.0.1`. | The root development paths are ESLint, ESLint config-array, TypeScript ESLint and Stryker. The inspected call sites use the default optimization level and take their patterns from CLI or repository tool configuration. No inspected call site enables the affected optimization level. Tooling inputs can change in a PR, so verify the relevant call paths on the integrated candidate before recording any remaining alert as accepted. |

With Node 26.13.0 and pnpm 12.16.1, the baseline passed the frozen install and package-only build. `pnpm list --lockfile-only --recursive --prod --depth Infinity` excludes both packages. `pnpm why --lockfile-only --recursive` identifies only root development paths for them. The built tarballs for `@ocelle/tokens`, `@ocelle/styles` and `@ocelle/elements` have no bundled dependencies, `node_modules` entries or runtime references to either package in their manifests. The packed elements browser bundle has no matching package or implementation identifiers. PR #121's v1.0.0 package manifests and pack inventory likewise introduce no affected production dependency or bundled dependency. Recheck the integrated release candidate before tagging.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #113 | Issue | In scope | Resolve or record each of the three alerts in the current repository dependencies. |
| #11 and PR #121 | Release and open PR | Out of scope. The tag should follow this op. | The release changes package metadata and pack verification. Keep this op independent of release configuration and publication. |
| #40 | Mutation CI work | Out of scope | It changes mutation execution. This op validates representative mutation behavior and preserves the existing gate contract. |
| PR #43 | Historical PR noted by Dependabot | Out of scope | The alert page names it as the source of the historical dependency introduction. |

## Decision

**Op, no release impact.** This is a bounded development dependency change plus the release disposition. A compatible change needs no package API or gate behavior decision. Registry metadata confirms the patched versions exist and exceed the seven-day release-age requirement. `typed-rest-client@2.3.1` pins `qs@6.15.1` exactly, and `@stryker-mutator/core@10.1.1` still requests `minimatch@~10.2.4`. Newer ESLint and TypeScript ESLint versions declare minimatch 11 support. Prefer the smallest scoped update or exact override that passes compatibility checks. If an override across the minimatch major boundary cannot preserve matching and mutation behavior, document the remaining development-only exposure and acceptance rationale rather than changing gate behavior.

## Scope

- Record an alert-by-alert dependency paths, fixes or accepted dispositions, and the evidence tying each disposition to its actual call sites.
- Confirm the vulnerability ranges are absent where a fix is claimed. Verify frozen install, Pins, lint and representative mutation selection and verdicts on the exact candidate. Check the production dependency graph and packed contents again on that candidate.
- Preserve the packages, release workflow, required CI checks, tool policy and repository settings.

## Risks and open questions

- A minimatch major update may change glob matching in developer tooling. Compare representative lint configuration and mutation selection with the baseline before accepting the change.
- Changing the resolved graph on a separate release branch can invalidate this evidence. Repeat the production graph and pack checks on the final release candidate.
- The GitHub alert API is unavailable to the integration. Record the canonical alert identifiers and the lockfile evidence. A maintainer can verify GitHub's updated alert state after landing.

## What would change this decision

Existing landed fixes and a recorded disposition for all three alerts would make this `none`. A dependency found on a production or bundled path would change the scope and make the release impact material. A safe fix requiring redesign of lint or mutation behavior would need separate triage.
