---
triage: 077
issues: []
decision: op
target: "work-item-form"
in_scope: []
out_of_scope: [156, 157, 160]
semver: none
spec_prompt: "Op requested by the operator (triage/077-work-item-form.md): add a Work item issue form in .github/ISSUE_TEMPLATE/ and document in CONTRIBUTING.md a block with the same headings and answers for issues opened through an app or the API. Keep the two in step with a test. Leave blank issues, labels, triage, its rules, the operator's approval and every gate as they are."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-23T01:16:01Z
---

# Triage 077: Work item issue form

## Issues read

None: this is an operator request without a GitHub issue. The operator asks that new issues state the same facts
before triage, through an issue form and, because GitHub shows no form to agents that open issues through apps, through
a documented block with the same headings and answers. The facts are kept for a later, advisory comparison with triage
decisions. That comparison is not part of this repository. Triage, its profile and rules, and the operator's approval
stay as they are, and triage is shown no computed proposal.

The operator supplied a draft of the form and an example of the block. The form asks:

| Heading | Answers | Help text in the draft |
|---|---|---|
| What and why | free text | What is wrong or missing, and who notices. |
| Expected result | free text | What is true when this is done? Write it so that someone can test it. |
| Public surface | No change / Adds or changes something consumers use / Not sure | Consumers use it: an element, attribute, event, slot, part, token, export, chart value, module input or command. |
| Undecided choice | None that a consumer or operator would notice / Yes, a consumer or operator would notice / Not sure | Ignore choices only the implementer sees, such as how to structure the code. |
| Required checks | They accept and reject the same work as before / They will accept or reject different work / Not sure | Does this change what a required check lets through? Making a check faster without changing its verdicts is no change. |
| Outcomes | One / Several that could be accepted separately / Not sure | Could part of this be accepted while the rest is still open? |
| Accessibility and security | No change, or restores behaviour already promised / New or different behaviour / Not sure | none |
| Production and shipped versions | Not touched / Touches production, or a version that is shipped or deployed / Not sure | A development-only dependency is not a shipped version. |

## Related work found

Searched: the issue and pull request exports supplied for #156, #157, #160 and #161, the fetched branches, `triage/`,
`gates/`, `tooling/` and `.claude/`. The full GitHub issue list was not searched.

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| PR #161 (draft, read at `14bf265`) | Open pull request | Out of scope, overlaps in purpose | Its third increment adds the `/ocelle-issue-writing` skill, with its own issue structure (Context and objective, Required behavior, Scope and non-goals, Acceptance criteria and others). It asks for some of the same facts but uses none of the headings above. It changes neither `.github/` nor `CONTRIBUTING.md`, so the files do not collide if this op stays out of `tooling/speckit/README.md` and the skill. |
| #160 | Open issue | Out of scope | Fail-closed design evidence and execution review. Its text does not ask for issue intake. A proposed, unmerged triage record on `origin/t160` makes it a mission and does not list intake in its scope either. |
| #156 | Open issue | Out of scope | Plans a structured gap report that a host workflow may submit as an issue. That is a separate schema; this op does not define it. |
| #157 | Open epic | Out of scope | Parent of #156; no intake form in its text. |
| [Triage 002](002-design-tokens.md) | Record | Precedent | Says a missing issue template would be an `op` (docs or tooling, no public surface). |
| `gates/test/governance.test.ts` | Existing test | Must keep passing | Pins `CODEOWNERS` and required sentences of `CONTRIBUTING.md`. |

## Decision

**Op, no package semver change.** The rule: one bounded change with no open design question and no new public surface
(tooling, docs), small enough for one phase.

- **Not a mission.** The public surface in constitution VII is the elements manifest, the token names and the base-style
  hooks; an issue form is none of these. The form and the block are one outcome: the same facts, whichever way an issue
  is opened. The headings and answers are supplied. No accessibility or security behaviour, package or gate changes.
- **Not a fold.** #161 is an unapproved draft and its triage record is not approved, so there is no approved work in
  progress to fold into. Folding would also tie a small change to a large one.
- **Not `none`.** `.github/` holds no issue template on main, and `CONTRIBUTING.md` does not say what an issue states.
- **Not `decision-needed`.** The questions below have a default that changes nothing existing.

## Scope

In scope:

- `.github/ISSUE_TEMPLATE/work-item.yml` with the headings, answers and required fields above. Remove the draft
  marker comment.
- A short section in `CONTRIBUTING.md` for issues opened through an app or the API, with the block to copy and the
  allowed answers. The example block supplied has seven of the eight headings: it lacks **What and why**, which the
  form requires. Add it, so that both have the same headings.
- Say in that section that the answers are the author's and that triage still decides. Keep the vulnerability rule:
  such reports go through `SECURITY.md`, never through an issue.
- A test, written first, that fails when a heading or answer differs between the form and the documented block.
  `gates/test/governance.test.ts` is the natural neighbour. No YAML parser is a direct dependency; do not add one
  without the operator's approval.

Out of scope: `triage-tara`, the triage command and scripts, the constitution, any check that rejects an issue, any
comparison or computed proposal, labels, the skill in #161, and rewriting existing issues.

## Risks and open questions

What the change touches, checked on main at `ca11119`:

- **Gates and tests.** No gate or test found lists the files of `.github/`. They read `ci.yml` and `CODEOWNERS` by
  name. The Sandbox paths gate searches every tracked file, so the form and the block must contain no such path.
- **CI cost.** `ci.yml` has no path filter and no docs-only shortcut, so the pull request runs every check.
- **Local Plants.** `affectedPlants` in `gates/lib/plant-runner.ts` treats `CONTRIBUTING.md` and `gates/test/` as read
  by no plant, but a new path under `.github/` is "not mapped" and selects **every** plant in the local `--affected`
  run. That is slow, not wrong. Plan for it, and do not change the selector here: that is shared gate source.
- **Commit hook.** `guard-commit.sh` counts the form as code, so its commit needs the op linked to this record once
  approved.
- **Labels.** The draft sets none, so no label has to exist.

Risks:

- The form cannot make *every* new issue state the facts. GitHub applies required fields only in its web form; an
  issue opened through the API can omit them. The documented block is a convention, and triage must keep accepting
  issues without it.
- The questions resemble the triage rules, and triage reads the issue. The answers can therefore influence the
  decision, so a later comparison is not a blind one. Triage has to verify them as claims, as it does with any issue
  text.
- If #161 lands with its present skill, agents have two issue structures. Whichever lands second should reconcile
  them, by having the skill include this block. The skill also lets an author suggest a triage shape, which is
  worth checking against the wish that triage sees no computed proposal.
- GitHub validates a form only once it is on the default branch. Check the new-issue page after the merge.

Questions for the operator (neither blocks approval):

1. Should blank issues stay available? Default: yes, so no `config.yml` is added. Turning them off would steer people
   in the web interface to the form, but would not affect agents that use the API.
2. Should #161 adopt this block in its skill? Default: this op leaves #161 alone, and the point is raised when #161
   is triaged or landed.

## What would change this decision

- `mission`: the facts become input to a triage rule or a gate, issues without them are refused, or the questions
  themselves are reopened as a design.
- `decision-needed`: the operator wants triage or the constitution to change with it.
- `fold`: work on issue intake is approved elsewhere before this op starts.
