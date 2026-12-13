---
op: 059
triage: triage/059-affected-plants-selection.md
issues: [66]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 059 — Narrow local affected Plants selection

## Intent

Make `gate:plants -- --affected <base>` useful for routine local changes to proven package fields, new elements subpath exports and the root Vitest configuration. Keep the existing judgment of each Plant and the complete required hosted check. [Issue #66](https://github.com/Ocelle-HQ/ocelle-components/issues/66) · [Approved triage](../../triage/059-affected-plants-selection.md)

## Acceptance

- A valid formatting-only or audited description-only manifest edit selects the independently expected set. The real CLI compares the resolved Git base with current working bytes, including when the index records a different edit. A missing, unreadable, unsupported or material change names the first applicable full-fallback path.
- The five literal additions in PR #82 select every audited consumer while unrelated Plant families stay out. Removing or changing an existing export, changing export order where it affects the proof, or adding a wildcard or condition keeps the full selection. Production source edits contribute their existing selection through the union.
- A root `vitest.config.ts` edit selects the Unit tests, Mutation, Typecheck and Code lint Plants. Independent root and package documentation and test edits retain their narrow behavior. An actual release consumer takes precedence when its family is registered and the path is relevant.
- A placed proof runs through ordinary Plants and its real Unit tests gate. It compares exact selection notes, rejects a planted omitted consumer and includes a clean control. `--list` judges zero Plants and still checks live input and structure. Required hosted Plants continues to judge its full inventory and reject use of `--affected` in the CI Plants jobs.

## Constitution principles touched

- Principle VI keeps local tooling scoped to the reported bottleneck. Principle VII leaves package interfaces and versions outside the op.
- Principle VIII requires test-only red evidence, real Plants enforcement, changed-line Mutation and independent review before landing.
