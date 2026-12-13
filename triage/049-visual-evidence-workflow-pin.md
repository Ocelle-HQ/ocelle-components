---
triage: 049
issues: [112]
decision: op
target: "visual-evidence-workflow-pin"
in_scope: [112]
out_of_scope: [11, 40, 111]
semver: none
spec_prompt: "From #112 and triage/049-visual-evidence-workflow-pin.md, narrow the Visual evidence observer's audited CI workflow pin to the effective Visual job and the workflow settings that affect it. Prove through the offline observer integration that an unrelated job change leaves the observation working and that Visual or inherited contract drift still returns an ineligible receipt. Keep the existing setup and recorder pins, trusted Git and GitHub provenance, job inventory and fresh safeguards, and full required Visual CI. Coordinate the shared observer edit with release PR #121."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:42:31Z
---

# Triage 049 — Narrow the Visual evidence workflow pin

## Issues read

[#112](https://github.com/Ocelle-HQ/ocelle-components/issues/112) reports that unrelated edits to `.github/workflows/ci.yml` force a fresh blob pin and break the integration replay. The report comes from the v1.0.0 release work, which added three CI jobs. The issue has no labels, milestone, parent or sub-issues. GitHub shows a claim and no distinct implementation pull request for the scoped pin.

On `0275440b`, `visualRuntime` compares the tested merge's workflow blob with the fixed Git object `6eb0ec30c806e0c7d578c70cbc8beff48e8af534` and requires the verified common base to have the same object. It separately pins the shared setup and runtime recorder. The offline integration copies the live workflow into its Git fixture. Any byte change therefore rejects the fixture even when `jobs.visual` and the audited support files are identical. In release PR #121, the same source function lists three re-audits and uses `89ebcb029608f532710915e9607732329bc04132`. The release workflow diff leaves the `visual` job body identical.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #112 | Open issue | In scope | Fix workflow pin churn while retaining the audited evidence contract. |
| #11 and PR #121 | Release and open PR | Out of scope. Coordinate during landing. | The two branches touch the observer pin. Release workflow and job updates belong to the release. Preserve the release's changes during integration and verify the scoped audit on the merged tree. |
| #40 | Open issue and active mission | Out of scope | Required mutation CI may change other jobs. The observer audit should tolerate changes that do not affect Visual execution, while its separate job inventory still verifies the actual run. |
| #111 | Open issue | Out of scope | It concerns test-first evidence classification for shared fixtures. The Visual observer is a distinct proof path. |
| PRs #103, #106 and #107 | Landed changes | Inputs | The workflow pilot, historical checkout verification and exact Visual runtime attestations define the guards to preserve. |

## Decision

**Op, no release impact.** This is a bounded change to one advisory observer. Its required outcome is already defined by the old audit. An unrelated CI job edit can keep the workflow audit valid, and changes that affect the audited Visual execution must still fail closed. The change needs neither a public surface nor a new rule about whether reuse can replace required testing.

## Scope

- Authenticate the effective `jobs.visual` definition from each exact tested Git tree and the independently verified common base. Preserve a reviewed reference. Include workflow-level settings and job dependencies that can alter Visual execution. Unrecognized or missing relevant structure must keep the audit ineligible.
- In the offline observer replay, add a named red case for an unrelated job edit that still reaches the expected runtime safeguard. Exercise Visual definition and inherited settings drift, including drift shared by base and candidate so that equality alone cannot approve it.
- Keep exact GitHub repository, workflow, attempt, job, checkout and runtime evidence checks. Keep the setup and recorder blob checks. Preserve the observed workflow blob in the receipt if the implementation still has it available for traceability.
- Preserve the separate complete-job inventory and fresh safeguard checks. A workflow-pin test can isolate unrelated configuration changes without accepting unknown reported jobs or converting any required Visual run into reuse.

## Risks and open questions

- A fingerprint derived only from the Visual job can miss inherited workflow settings or referenced prerequisites. Treat these as part of the audited execution contract.
- Deriving the expected audit only from a changeable fixture or tested tree would hide unauthorized drift. Preserve independent audit evidence and verify it against both exact trees.
- The release adds reportable job names and modifies Sign-off for release calls. This op leaves the inventory policy intact. If release integration needs an inventory-policy update, handle that under its own evidence review.

## What would change this decision

A landed scoped audit with offline evidence for both unrelated changes and relevant drift would make #112 `none`. An active feature with the same pin and proof scope would make it a fold. A requirement to broaden which evidence can replace required CI would need separate triage.
