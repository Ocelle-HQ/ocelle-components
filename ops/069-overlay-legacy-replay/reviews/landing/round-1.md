---
scope: landing
phase: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 8049ea1f4a58a059555a35b64620e20f61b4505e
head: 10822fbe1754f6e9fc2fa6981005ddf09c4b66ec
tree: ba915b59fe395681d471e4d38fa853412812f999
tdd_check: pass
---

# Landing review of PR #158

I approve the integrated tooling change. The consumer still needs its own replay and review on the landed tooling. Keep #61 open for #139.

## Findings

No blocking findings or open notes.

## Gate boundaries

* The [declaration reader](../../../../gates/lib/story-legacy-inputs.ts) limits both inputs to regular scenario modules in the witness package. Git receives literal paths and pinned object IDs. The support checks distinguish one retained file from the file introduced by the producer. Restoration verifies witness contents, support contents and modes in a detached checkout. The declaration cannot supply commands or arbitrary replacement text.
* The [phase runner](../../../../gates/bin/story-evidence.ts#L1449) refuses conflicting helper, causal, resolution, scaffold and exemption inputs. It requires a fresh ordinary red, two registered witnesses and two failures per witness. A reusable base needs the matching identity, ordered selection and all four assertion keys. The current check runs fresh. These changes leave the existing ordinary, helper and causal paths available and introduce no new required check, threshold or package surface.
* A green head contributes exit 0. Historical evidence must reach assertions with exit 1. Invalid selection, setup, worker and materialization failures yield invalid evidence with exit 2. A missing module cannot satisfy this route. A bad historical result still blocks the phase when the head passes. The structured phase verdict remains authoritative.

## Test quality and earlier findings

* I compared every [mapped tree](../history-map.txt), verified the three tests-only commits and inspected the later test edits. The [fresh canonical replay](../phase-1/tdd-check.json) at `bf840cd1` reproduced all 13, 3 and 17 signed assertion identities on both sides of each proof. All seven final files passed without reuse or deferral. The following commit records only those receipts. I found no weakened signed assertions.
* [Phase round 1](../phase-1/round-1.md) findings R1-01 and R1-02 are resolved. The native controls first expose the failing current observer or product, then try a setup repair. The runner now verifies the tracked index and bytes after setup and after the worker. The six-for-six replacement also fails because the two historical registrations determine the required sibling controls independently of the submitted list. Direct tests cover project substitutions, stale cache records and reversed discovery.
* The isolated consumer proof at `6d6049386ab140397e9930a2384d114ddb3b86cf` matched all four original assertion keys on producer `a90bd343` and integrated base `455f08ba`. Both witness and support blob pairs match the [plan](../../plan.md). All six current Dialog, Drawer and entry-toggle registrations passed fresh across the two projects.

## Checks run

* I ran the six direct suites serially. All 184 tests passed. The affected Plants list at phase base `644ba9ea` matched the [record](../phase-1/plants.md), selecting all 335 with exit 0.
* The gates and tooling match `6833ab0c`. I inspected the [hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49066281760) records for that revision, including 120 successful jobs, the optional skipped comparison and [successful Sonar analysis](https://github.com/Ocelle-HQ/ocelle-components/runs/150929601333). The 15 Mutation reports list 811 mutants, zero survivors, 65 individual timeouts, 276 compile errors, two zero-mutant entries and zero equivalent records. The [verification record](../phase-1/verification.md) distinguishes additional fault checks from those timeouts.
* T005 explicitly waits for both reviews. This verdict completes the landing review. Recheck all required hosted jobs and Sonar on the final head and tested merge after recording the remaining evidence.
