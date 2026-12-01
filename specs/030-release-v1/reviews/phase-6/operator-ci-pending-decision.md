# Phase 6: operator decisions on the round 1 review

Date: 2026-12-01

Review round 1 (`reviews/phase-6/round-1.md`, f9fdf6e8) is changes_requested.

## R1-01: CI parts of T067 and T068 (and T057's dry-run step)

The open items need the pull request's CI run:
- the three required checks;
- Plants;
- "Release dry run";
- the gate-step and build durations.

No pull request exists, the agents do not open one, and this session cannot read CI. Every local part passes, and the
review asks for no local change.

Decision: hand the mission over with phase 6 at changes_requested, pending CI only. Once the pull request exists, its
CI run is read against `verification.md`'s pending items 1 to 5 and T057's dry-run step. T057, T067 and T068 are then
ticked and a round 2 review is run. That happens in a later session or the landing pass. The "ALL PHASES DONE" report
lists these as known gaps.

## R1-02 and R1-04

Fix now in a small fix round:
- R1-02: `spec.md`, `data-model.md` and `research.md` switch from "holds no admin role" for apps to RELEASING.md's
  "Administration" write-permission wording.
- R1-04: the commit count in `verification.md` says "non-merge".
