# Implementation Plan: Work item issue form

**Op**: `ops/072-work-item-form` | **Spec**: `spec.md` | **Record**: `op.md`

## Files to change

| Path | Change |
|---|---|
| `gates/test/governance.test.ts` | modify: three tests and the readers they need |
| `.github/ISSUE_TEMPLATE/work-item.yml` | add: the form |
| `CONTRIBUTING.md` | modify: a section "Opening an issue" |

No source, gate, plant, dependency or workflow file changes. `.github/ISSUE_TEMPLATE/config.yml` is not added.

## Approach

### The form

Top level: `name: Work item`, `description: Describe the work and the facts that decide how much process it needs.` and
`body:`, with no comment line and no other key. Each question is one `textarea` (the two free-text questions) or
`dropdown` (the other six) with `label`, `description` where the triage record gives a help text, `options` for a
dropdown, and `validations: { required: true }`. Headings, answers and help texts are those of the table in
`triage/077-work-item-form.md`. Labels and options are plain, unquoted scalars; descriptions with a colon are quoted.

### The section in `CONTRIBUTING.md`

`## Opening an issue`, placed before "How work is done: the Spec Kit flow", because an issue comes before triage. It says:

- In GitHub's web interface, use the "Work item" form.
- Through an app or the API, where GitHub shows no form, start the issue with the block below. Replace `(your text)`,
  and of each list of answers keep the one line that applies. The form's help text explains the questions
  (link to `.github/ISSUE_TEMPLATE/work-item.yml`).
- "The answers are the author's; triage still decides."
- "An issue without this block is still triaged."
- "Never report a vulnerability in an issue. See `SECURITY.md`."

The three quoted sentences are what A3 checks, so use them as written. The existing section "Reporting a
vulnerability" stays.

The block is one fenced `markdown` block. Each question is `### <heading>`, a blank line, and then `(your text)` or the
allowed answers, one per line without a list marker:

```markdown
### What and why

(your text)

### Public surface

No change
Adds or changes something consumers use
Not sure
```

(Two of the eight shown.) Deleting the lines that do not apply leaves the text that GitHub writes for the form.

## Test approach (red first)

The tests go in `gates/test/governance.test.ts`, in a new `describe("work item questions (op 072)")`. They use the file's
`raw` helper, which returns "" for a missing file, so a missing form or section fails an assertion and is not an
error. The file belongs to the Vitest project `gates`.

- One constant holds the approved questions: heading, and the answers or `["(your text)"]` for free text.
- The form reader handles only the line shapes of the form above and returns any other non-blank line as unread. No
  YAML parser is a direct dependency, and `gates/lib/workspace-yaml.ts` reads flat values only. A label or option that
  is quoted or contains `:` or `#` counts as unread, because YAML could read it as something else than its text.
- The block reader takes the `markdown` fence inside the "Opening an issue" section and returns each `###` heading
  with its non-blank lines.

| Test | Asserts | Fails today because |
|---|---|---|
| A1 | the form's top-level lines are exactly the three above, no line is unread, and every question has its expected type and is required | the form does not exist |
| A2 | `{ form, block }` equals the approved questions on both sides | both are empty |
| A3 | the section contains the three sentences | the section does not exist |

A2 compares both sides with the constant and not only with each other: two empty lists are equal, so a comparison
between them alone would pass today. Each test has its assertions outside any conditional, as the Test lint gate requires.

Commands, from the repository root with the pinned Node and pnpm versions after `pnpm run setup:online`:

- Focused: `pnpm exec vitest run --project gates gates/test/governance.test.ts`
- Red evidence: `.specify/extensions/story/scripts/red.sh 1 phase`
- Fast checks: `pnpm run gate:typecheck`, `pnpm run gate:lint`, `pnpm run gate:test-lint`,
  `pnpm run gate:sandbox-paths`, `pnpm test`
- Plants: `pnpm run gate:plants -- --affected <phase base>`

**Plants.** The new path under `.github/` is not mapped in `affectedPlants`, so the local run selects every plant,
including the container ones. That is slow, not wrong. Do not change the selector. If the machine cannot run the full
set, record the exact command, exit and output in `reviews/phase-1/plants.md` and ask the operator; the phase is not
done without an exit of 0. The required Plants check in CI runs the full set as usual.

**Mutation.** No mutated source changes. The drift check in T004 shows that A2 can fail on either side.

## Constitution Check

| Principle | Result |
|---|---|
| I to VI | Not touched: no element, token, style, story or consumer interface changes. |
| VII | No public surface changes; semver none. |
| VIII | A tests-only commit comes first and fails on assertions for the missing form and section. |
| Supply chain | No dependency is added. |
| Workflow | Triage and the operator's approval are unchanged. The answers are not input to any gate or rule. |

No exception is needed. The plan needs no new public surface and no design decision, so the work stays an op.
