---
phase: 1
round: 7
verdict: approved
base: bd232e11b4f73d5c445b0e19b2f5dc7f83116c09
head: f2a7328
tdd_check: pass
---

# Phase 1 review, round 7

Scope: operator round 6's finding O6-01 and its fix, commit f2a7328 (T023), only.

`tdd_check: pass` is the pre-merge record kept under operator round 4. As instructed, I did not run `tdd-check.sh`, mutation or plants.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R7-01 | note | gates/bin/manifest.ts:108 | The R-08 equivalent-mutant record states the right reason: "the messages of one element are unique (each holds the kind and a member name, and members are keyed by name)". The orchestrator asked that it cite where the code enforces this, and it does not. It also leaves out the second half of the argument: no kind contains a dot. The code does enforce uniqueness (see Test quality), so the record is not wrong, only under-evidenced. | Extend the comment to cite the evidence: `membersOf` builds a `Map` keyed by `String(member.name)` (gates/bin/manifest.ts:65-67), and the six `kinds` are distinct literals with no dot (gates/bin/manifest.ts:28-35), so each message decodes to exactly one (kind, member) pair. Do this in the next change that touches the file. A comment-only edit needs no red evidence. |
| R7-02 | note | specs/045-manifest-dist-paths/tasks.md (T023) | T023 is ticked, but its text still prescribes the three-way comparator `(a, b) => (a < b ? -1 : a > b ? 1 : 0)`. The code uses the two-way form. The deviation is explained in round-6-fixes.md, but not in the task. | Add one line to T023 naming the two-way form and pointing to round-6-fixes.md. |

No blocking finding.

## Test quality

**The deviation from the prescribed comparator stands.** For distinct strings, `(a, b) => (a < b ? -1 : 1)` is a consistent comparator: `sign(cmp(a, b)) = -sign(cmp(b, a))`, and it is transitive. It orders by UTF-16 code unit, as the default `sort()` does. It is inconsistent only when `a === b`, because `cmp(a, a) = 1`. ECMAScript would then make the whole order implementation-defined. So the form is acceptable only if the code guarantees that two messages of one element are never equal. I checked that against the code, independently of the orchestrator's reading:

- **Member names are unique within one kind.** `membersOf` (gates/bin/manifest.ts:65-67) returns `new Map(members.map((member) => [String(member.name), member]))`. A repeated name collapses to one Map entry, and the loop at :103-104 iterates that Map. The code enforces this; it does not just assume it.
- **The kinds are distinct and contain no dot.** `kinds` (gates/bin/manifest.ts:28-35) are `property`, `attribute`, `event`, `slot`, `css-part` and `css-property`.
- **Each message decodes to one (kind, member) pair.** Within one element, every message is `${element.name}.${kind}.${member} has no description` with the same `element.name` prefix. After that prefix, the kind runs to the first dot, because no kind contains one, and the member is the rest. Two different (kind, member) pairs therefore give two different strings, even when a member name contains dots. Uniqueness holds whatever the member names are.

The sort is per element (`messages` is created inside the element loop at :101), so messages of different elements are never compared.

**The equivalent record.** The `EqualityOperator` mutant `a < b` → `a <= b` differs only when `a === b`, which this argument rules out. The record is valid; R7-01 asks only that it cite this evidence.

**Why the two-way form is the better choice.** The three-way form would leave survivors whose equivalence rests on V8's sort internals, not on the code. The two-way form's single equivalent rests on a property the code enforces. It meets the operator's intent of an explicit code-unit compare that keeps today's order exactly, and it removes S2871.

**The tests can fail, and pin the order.**

- `orders the no-description findings of one element by code unit, upper case before lower case, not by locale` expects `…property.Zed` before `…property.alpha`.
  - A `localeCompare` comparator reverses them. The orchestrator reproduced that failure by hand: `expected [ { …(4) }, { …(4) } ] to deeply equal …`.
  - With the original `messages.sort()`, the test passes, so the fix is behaviour-neutral.
- The `it.each` test sorts four names (`Beta`, `Zed`, `alpha`, `mid`) from ascending, descending and scrambled input. The descending and scrambled cases also catch a comparator that does not sort or that sorts in reverse.

**Does this evidence stand in for a red commit? Yes.** f2a7328 changes no behaviour. The output order is the same as with `sort()`, and the old code passes the new tests, so there is no defect for a red commit to show. The evidence shows the test fails on the wrong comparator the operator named and passes on the right one. The implementer's mutation run (exit 0; `11 mutants on the changed lines of 1 file, none survived; 0 timeouts, 3 compile errors, 0 zero-mutant entries; 1 equivalent record`) shows the new line is covered. That is the same standard I accepted for O4-01 in round 5.

**Nothing else changed.** f2a7328 only adds two tests to gates/test/manifest.test.ts. No earlier test was changed or loosened. `staleFindings`' `messages.sort()` at :95 is main's code, which this PR does not change. It is outside O6-01 and was rightly left alone.

## Checks run

At f2a7328, with Node v26.13.0 first on PATH:

- `vitest run --project gates gates/test/manifest.test.ts`: 36 passed.
- `gate:lint`: 799 files, no finding.
- `gate:typecheck`: no type error.
- `gate:manifest`: 52 elements, no finding.

The worktree was clean apart from this file. As instructed, I did not run `tdd-check.sh`, `gate:mutation` or `gate:plants`.

Whether SonarCloud's "D Reliability Rating" clears is for the landing pass to confirm on CI, since the issue list cannot be reached from this container.

## Earlier findings

- **O6-01 (blocking, operator round 6): resolved.** The `no-description` sort at gates/bin/manifest.ts:109 has an explicit code-unit compare. The two-way form is sound, because the code enforces that the messages are unique (gates/bin/manifest.ts:28-35, :65-67). Tests pin the order where code-unit and locale order differ. I accept the hand-applied evidence in place of a red commit. R7-01 and R7-02 are notes.
