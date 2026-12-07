---
triage: 051
issues: [59]
decision: op
target: "form-select-initial-value"
in_scope: [59]
out_of_scope: [9, 74]
semver: patch
spec_prompt: "From issue #59 and triage/051-form-select-initial-value.md, make a connected ocelle-form-select with existing light-DOM options submit its default before the first render. Prove same-task FormData before and after reset against native select. Preserve existing post-render behavior, public API and form events."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:51:54Z
---

# Triage 051: Submit the form-select default before the first render

## Issues read

- #59 reports a missing form field when a connected `ocelle-form-select` is read by `FormData` during the insertion task. It asks for the native select's default to submit immediately and for same-task submit and reset tests against a native select. The issue is open and claimed. It has no parent, sub-issues, labels or milestone. [Issue #59](https://github.com/Ocelle-HQ/ocelle-components/issues/59)
- On the current base, `ocelle-form-select.ts` gates `setFormValue` on `hasUpdated` and supplies `null` before the first update. The base connection callback handles announcements. The select already has `listedOptions()` and `defaultIndex()` for reset before the first render. The existing browser scenario checks form data once the control has rendered. Mission 010 recorded the remaining gap explicitly. [Review R3-03](https://github.com/Ocelle-HQ/ocelle-components/blob/0275440b71e11ed0245c11ebb6404760f365aa60/specs/010-feedback-forms/reviews/phase-4/round-3.md#findings)
- Searches for the component, issue reference and reported behavior found the completed forms and textarea work and incidental release references. No implementation PR covers this correction.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #59 | Open defect | In scope | Submitting a named select before its first render can drop the default value. |
| #9, PR #49 and mission 010 | Completed forms mission | Out of scope | It already delivered the select and fixed the reset exception. Its native comparison and light-DOM option enumeration are the precedent for the follow-up. |
| #74, PR #79 and mission 026 | Completed textarea mission | Out of scope | It independently supports same-task submission for a textarea. Its triage and spec explicitly deferred the select correction to #59. |
| #1 | Release epic | Context | The feedback and forms row ties the existing component to the release. The patch can ship independently of the epic. |
| PR #121 | Open release work | Context | The release reference is incidental. No select source implementation was identified there. |

## Decision

**One PATCH op.** Restore the existing select's submission value at connection for one native-parity case. This needs one test-first phase, with no new public member, event, package change, or product decision. The completed forms and textarea missions leave no active feature to fold into.

## Scope

- Compare named native and custom selects with options present at connection. Read `FormData` and repeat after reset in the insertion task while the custom control has yet to render. Cover an explicitly selected option in a group, the first available default, an empty submitted value, and no eligible selection.
- Use the existing option order and default-selection rules. Preserve native omission for pre-render cases that are unsuccessful, preserve the absence of reset events and page errors, and preserve the existing rendered behavior and host API.
- Reuse the current in-process and strict-CSP browser scenario for the test-first proof where appropriate. Keep the change local to select submission and test coverage. General form-control reflection, changes to other controls, and post-render selection rules are outside scope.

## Risks and open questions

- An empty selected option and no selection both read as an empty value. Form data distinguishes them, so the proof must compare entry presence as well as value.
- The base constructor calls the override before first connection. The select also receives reset, restore and property writes before rendering. Keep the pre-render path independent of the shadow control and preserve the existing dirty/default choice behavior across the transition to the first render.
- Limit the promise to options already present at connection. A later option-tree mutation in the same task is a separate timing case unless the tests show it follows from the same existing form contract.

## What would change this decision

A merged fix with same-task form-data evidence would make this already resolved. A verified active PR changing the same connection and form-value path would make a fold preferable. Evidence that native parity requires a new shared form API or a change to multiple controls would require new triage.
