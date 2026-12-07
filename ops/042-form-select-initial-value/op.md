---
op: 042
triage: triage/051-form-select-initial-value.md
issues: [59]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: patch
status: started
---

# Op 042: Submit the form-select default before the first render

## Intent

Form data read during the task that inserts a named `ocelle-form-select` can omit the field. Supply the selected value from the options already present at connection so a form can submit immediately. The native select provides the comparison.

## Acceptance

- In the same task as insertion, a named select with an explicitly selected option in a group, or with a first enabled default after disabled entries, submits that option's value. Reading form data immediately after resetting the form gives the same default.
- An enabled selected option with an empty value submits an entry with `""`. No selected option, a disabled selected option, or an unsuccessful control omits the entry before rendering.
- The in-process and built strict-CSP tests record the form data while the custom select has no rendered inner control. Reset leaves no page error or change event. Existing tests continue to cover the rendered control.

## Constitution principles touched

Principle VII permits a patch for corrected behavior on the existing public surface. Principle VIII requires the same-task tests to fail on the form data assertions before implementation. Built-browser coverage preserves the strict-CSP contract in Principle IV.
