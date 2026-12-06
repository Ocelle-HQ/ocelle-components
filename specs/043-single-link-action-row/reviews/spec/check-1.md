---
check: 1
verdict: issues
---

# Spec check 1

Reviewed the specification and requirements checklist against approved triage 043, issues #90 and #69, the existing row contract in mission 012 and the constitution.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | blocking | spec.md lines 28–31 and FR-005, FR-007 | The current-state assertion permits bold metadata or trailing text because it only requires a bold title. Issue #90 limits bold emphasis to the title. The hover requirement permits any legible hover effect and does not require the shared tint. An implementation could pass these checks while missing both requested visual behaviors. | Require bold emphasis on the current title alone, preserve the distinct metadata and trailing text styles, and state the expected shared hover tint. Specify how hover and current indication coexist so both are observable. |
| SPEC-1-02 | blocking | spec.md lines 18 and 35–37, FR-002, FR-006 and SC-003 | The existing row contract makes an explicit host description override the description derived from slot content. “Host and row-supplied descriptions remain available separately” can require concurrent exposure. The unread text can also be dropped when a host override is present, or replace a description, and still satisfy different readings of the spec. | State the existing host name and description precedence, including fallback on removal, and require simultaneous perception of the existing effective description and unread status when both are supplied. Add an acceptance case that changes or removes unread text on a focused, explicitly described row. |
| SPEC-1-03 | blocking | spec.md lines 27 and 37–38, FR-002, FR-003 and SC-002 | “Exactly one native link” and activation everywhere are unconditional. Existing rows without a destination use button mode, and existing unavailable links retain a focusable link role with navigation suppressed. The edge cases preserve those behaviors without saying whether FR-003 applies to those inputs in the opt-in presentation. | Define the normal acceptance case as an available record with a valid host-supplied destination. State how the opt-in presentation relates to existing no-destination, unavailable and busy rows and preserve their established activation behavior. Include an observable boundary case. |
| SPEC-1-04 | note | spec.md lines 15–19 and 25–31 | Both stories have independent tests, but their scenarios are mostly outcome lists. A few have no triggering condition, such as what changes the host name and what width or content makes the trailing text wrap. | Write the scenarios in Given/When/Then form with concrete home and narrow cases and explicit triggers for content and state updates. |
| SPEC-1-05 | note | spec.md FR-008 and SC-005 | The Storybook criterion names light, dark, accessibility and CSP, while the approved triage and constitution Principle V expressly require pinned visual evidence for the new examples. | Identify which story states will receive light and dark pinned baselines and require them in the success criterion. |

No operator questions. The issues above concern testable boundaries already present in the approved scope and existing row contract.
