---
type: Run Summary
title: 030-release-v1
description: Review rounds, findings and TDD checks per phase of 030-release-v1, generated from its review files
tags: [run, 030-release-v1]
generated: { by: process:story-summary, at: 2026-12-01T18:31:47Z }
sources:
  - id: p0-r1
    resource: ../../../specs/030-release-v1/reviews/phase-0/round-1.md
  - id: p0-r2
    resource: ../../../specs/030-release-v1/reviews/phase-0/round-2.md
  - id: p1-r1
    resource: ../../../specs/030-release-v1/reviews/phase-1/round-1.md
  - id: p2-r1
    resource: ../../../specs/030-release-v1/reviews/phase-2/round-1.md
  - id: p2-r2
    resource: ../../../specs/030-release-v1/reviews/phase-2/round-2.md
  - id: p3-r1
    resource: ../../../specs/030-release-v1/reviews/phase-3/round-1.md
  - id: p3-r2
    resource: ../../../specs/030-release-v1/reviews/phase-3/round-2.md
  - id: p3-r3
    resource: ../../../specs/030-release-v1/reviews/phase-3/round-3.md
  - id: p4-r1
    resource: ../../../specs/030-release-v1/reviews/phase-4/round-1.md
  - id: p4-r2
    resource: ../../../specs/030-release-v1/reviews/phase-4/round-2.md
  - id: p4-r3
    resource: ../../../specs/030-release-v1/reviews/phase-4/round-3.md
  - id: p5-r1
    resource: ../../../specs/030-release-v1/reviews/phase-5/round-1.md
  - id: p5-r2
    resource: ../../../specs/030-release-v1/reviews/phase-5/round-2.md
  - id: p6-r1
    resource: ../../../specs/030-release-v1/reviews/phase-6/round-1.md
---

# Totals

| Phases | Review rounds | Blocking findings | Phases past round 3 | Accepted by operator | TDD check failing now | Disputed findings |
|---|---|---|---|---|---|---|
| 7 | 14 | 14 | 0 | 0 | 0 | 0 |

# Phases

| Phase | Title | Tasks done | Rounds | Blocking per round | Verdict | TDD check | Red commits | Disputed | Accepted |
|---|---|---|---|---|---|---|---|---|---|
| 0 | Setup - merge main and recheck | 3/3 | 2 | 1, 0 | approved | exempt | 0 | 0 | no |
| 1 | User Story 1 - Each package tarball is exactly what a consumer should get, and a gate proves it (Priority: P1) 🎯 MVP | 17/17 | 1 | 0 | approved | green | 0 | 0 | no |
| 2 | User Story 2 - The operator can see, before tagging, that the release is ready (Priority: P1) | 14/14 | 2 | 2, 0 | approved | green | 0 | 0 | no |
| 3 | User Story 3 - A release happens only through a reviewed, provenance-attested publish (Priority: P2) | 14/14 | 3 | 3, 1, 0 | approved | green | 0 | 0 | no |
| 4 | User Story 4 - A consumer installs the released packages with no token and can verify where they came from (Priority: P2) | 8/9 | 3 | 2, 2, 0 | approved | invalid | 1 | 0 | no |
| 5 | User Story 5 - The rules and the docs say how releases work now (Priority: P3) | 9/9 | 2 | 2, 0 | approved | green | 1 | 0 | no |
| 6 | Polish & Cross-Cutting Concerns | 1/3 | 1 | 1 | changes_requested | exempt | 0 | 0 | no |

Review files: `specs/030-release-v1/reviews/`.
