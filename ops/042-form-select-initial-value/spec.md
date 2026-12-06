# Feature Specification: Submit the form-select default before the first render

**Feature Branch** `codex/59-form-select-initial-value`  
**Created** 2026-12-04  
**Status** Draft  
**Input** Issue #59 and triage 051.

## User Scenarios & Testing

### User Story 1 - Submit an immediately inserted select (Priority P1)

A host inserts a named form select with its options and reads the form data in the same task. The submitted entry follows the same selection and successful-control rules as a native select with equivalent options.

**Independent Test** Run the same insertion, immediate form-data reads and synchronous reset with native and custom selects. Assert the exact entries for both, and show that the custom control had yet to render when read.

**Acceptance Scenarios**

1. Given an enabled named control with a marked option in a group or a first enabled option after disabled entries, when the form's data is read in its insertion task and again after a same-task reset, then both reads include the native default.
2. Given an enabled selected option with an empty value, when the form data is read before the first render, then the named entry exists and contains the empty string.
3. Given a control with no selected option, a disabled selected option, a disabled control or a control without a name, when the form's data is read before the first render, then the corresponding field is absent, as in the native form.
4. Given a pre-render reset, when the form data is read and the element renders, then the visible value follows the existing default rules without a page error or a change event. Existing post-render selection and submission tests still pass.

**Edge Cases**

- Distinguish an empty successful selection from a missing entry.
- Use the existing option order, including disabled options and disabled groups.
- Keep initialization safe when the base constructor invokes form-value synchronization before connection. Preserve the existing treatment of a value chosen by script or restored state when the first render occurs.

## Requirements

- **FR-001** A connected select with options present at connection supplies the correct form value before waiting for a render.
- **FR-002** A same-task reset uses the same successful-control rules and restores the default without emitting a change event.
- **FR-003** Preserve the public API, event contract and rendered control behavior. General form-control property reflection and synchronous handling of later option-tree mutations are outside scope.

## Success Criteria

- **SC-001** The in-process and built strict-CSP tests match the native form entries while the custom select has yet to render.
- **SC-002** The selected-value cases fail on the unmodified base because the custom form data omits the entry. They pass on the patch and existing form-select tests remain green.
