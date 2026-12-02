# Phase 5: operator decision on the O5 tag-ruleset bypass list (R1-03)

Date: 2026-12-01

## Finding

Review round 1 (`reviews/phase-5/round-1.md`, R1-03, a note escalated to the
operator): spec O5, `data-model.md` and `RELEASING.md` say the `v*` tag
ruleset's bypass list names "only the operator's account". As far as the
reviewer knows, a GitHub ruleset bypass list on an organisation repository
takes roles, teams, GitHub Apps, deploy keys and Organization admin, but not an
individual user.

## Decision

The bypass list is the **Repository admin** role only. O5 gains a step: the
operator confirms they are the repository's only admin, and that the agents'
GitHub identity (and any app it acts through) holds no admin role. O8
re-confirms it.

`RELEASING.md` changes in phase 5's fix round. Spec O5 (and the related
FR-043 sentence) and `data-model.md` § tag ruleset get the same wording in
that fix, as an amendment recorded against this decision.
