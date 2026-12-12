# Specification Quality Checklist: Respect custom host clipping

**Created**: 2026-12-04  
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] The spec describes user outcomes, leaving geometry design to planning.
- [x] The stories name Workflow Studio in the Ocelle web console and cover its navigation, host-owned Reveal and Follow, performance and strict-CSP needs.
- [x] All required sections are present.

## Requirement Completeness

- [x] Requirements are linked to observable focus, activation, request and accessibility assertions.
- [x] Edge cases cover interior clips, host-only availability changes at rest, capture-time changes, composed panes, delayed host acceptance and applied versus unapplied references.
- [x] Assumptions and public-surface limits are documented.

## Feature Readiness

- [x] Each story has an independent test.
- [x] Success criteria define accessibility-tree and sequential entry evidence, zero-request at-rest changes, viewport proposal counts by eligibility and timing evidence.
