# Feature Specification: Work item issue form

**Op**: `ops/072-work-item-form` | **Record**: `op.md` | **Status**: Approved triage, `triage/077-work-item-form.md`

## Intent

An issue often leaves out what triage needs to know, such as whether public surface changes. The author is asked for
these facts when the issue is opened, whichever way it is opened. The answers are claims by the author. Triage reads
and verifies them as it does any issue text, and it still decides.

## User Story 1 - State the facts when opening an issue (Priority: P1)

A person or an agent opens an issue and states the same eight facts, through the form or through the documented block.

**Independent Test**: read the form and the block from the repository and compare both with the approved questions.

**Acceptance Scenarios**:

1. **Given** the repository's issue forms, **when** someone chooses "Work item", **then** the form asks the eight
   questions below, in this order, and requires an answer to each.
2. **Given** an agent that opens an issue through an app or the API, **when** it reads `CONTRIBUTING.md`, **then** it
   finds a block to copy with the same headings and, for each closed question, the same answers.
3. **Given** the form and the block, **when** a heading or an answer is changed in only one of them, **then** the
   test suite fails and shows the difference.
4. **Given** an issue without these facts, or an author with a vulnerability to report, **when** they read the
   section, **then** it says that the issue is still triaged, and that the vulnerability goes through `SECURITY.md`.

## Questions

| Heading | Answers |
|---|---|
| What and why | free text |
| Expected result | free text |
| Public surface | No change / Adds or changes something consumers use / Not sure |
| Undecided choice | None that a consumer or operator would notice / Yes, a consumer or operator would notice / Not sure |
| Required checks | They accept and reject the same work as before / They will accept or reject different work / Not sure |
| Outcomes | One / Several that could be accepted separately / Not sure |
| Accessibility and security | No change, or restores behaviour already promised / New or different behaviour / Not sure |
| Production and shipped versions | Not touched / Touches production, or a version that is shipped or deployed / Not sure |

## Requirements

- **FR-001.** The form asks the questions above, with the help texts recorded in the triage record, and requires
  every answer. It sets no labels, assignees or title.
- **FR-002.** `CONTRIBUTING.md` has a section for opening an issue, with a block that holds all eight headings,
  including "What and why", and every allowed answer.
- **FR-003.** The section says who decides, that the block is not a condition for triage, and where vulnerabilities go.
- **FR-004.** A test compares the form and the block with the approved questions. It adds no dependency.

## Out of scope

Refusing or checking issues, turning off blank issues, any computed proposal or comparison with triage decisions,
labels, triage and its rules, the constitution, pull request #161, and existing issues.
