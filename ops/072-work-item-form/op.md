---
op: 072
triage: triage/077-work-item-form.md
issues: []
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 072: Work item issue form

## Intent

New issues state the same eight facts before triage. Someone who opens an issue in GitHub's web interface gets a
form. Someone who opens it through an app or the API, where GitHub shows no form, copies a block with the same
headings and answers from `CONTRIBUTING.md`. A test keeps the two the same. Requested by the operator, without a GitHub
issue. [Approved triage](../../triage/077-work-item-form.md)

## Acceptance

Each check is a test in `gates/test/governance.test.ts` that fails before the change:

- **A1.** `.github/ISSUE_TEMPLATE/work-item.yml` is named "Work item", sets no labels and holds exactly the eight
  approved questions, in order, all required: two free-text questions and six with the approved answers.
- **A2.** The block under "Opening an issue" in `CONTRIBUTING.md` holds the same eight headings and the same answers,
  in the same order. Changing a heading or an answer in only one of the two files fails the test.
- **A3.** That section says that the answers are the author's and triage still decides, that an issue without the
  block is still triaged, and that a vulnerability is never reported in an issue but through `SECURITY.md`.

Checked in review, because these hold before the change too:

- Blank issues stay available: no `.github/ISSUE_TEMPLATE/config.yml` is added (operator, default of question 1).
- Pull request #161 and its skill are left alone (operator, default of question 2).
- Triage, its profile, scripts and rules, the constitution, labels, gates and dependencies are unchanged.

After the merge, the operator opens the new-issue page once: GitHub validates a form only on the default branch.

## Constitution principles touched

- **VIII.** The tests are committed first and fail because the form and the block are missing.
- **VII.** Not touched: a form and a documentation section are not public surface, so there is no version change.
- **Development workflow.** Unchanged. The operator still approves every triage record.
