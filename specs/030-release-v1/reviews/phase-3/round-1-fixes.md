# Phase 3 review round 1 fixes

Review: `round-1.md` (changes_requested: R1-01 to R1-03 blocking, R1-04 to R1-07 notes).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `52d8af4a` and the fix commit (see *Tests* below): `gates/test/release-workflow.test.ts` "release-workflow rule edges (030 phase 3 review round 1, R1-01)": 50 cases, each planting one defect or one difference a rule allows and asserting the exact finding lines, plus three tests of the sort, the summary and the parse-error cause; the fix commit adds two cases. | `gates/lib/release-workflow-rules.ts`: each surviving or uncovered mutant is now killed by a case, removed by an equivalent rewrite, or covered by a reasoned `Stryker disable` record (*Mutation* below). The gate's behaviour is unchanged. |
| R1-02 | fixed | `52d8af4a`: `gates/test/release-steps.test.ts` "release-steps edges (030 phase 3 review round 1, R1-02)", 9 cases. | `gates/lib/release-steps.ts`: two equivalent records and one equivalent rewrite, `detail()` split so that its record-free line holds only the killed mutants (*Mutation* below). |
| R1-03 | fixed | Not applicable: there is no behaviour to test in process. These are process-boundary lines, and the integration cases named in the records already run them. | `gates/bin/release-step.ts`: six process-boundary records in the file's existing style, on `usage` and on the five `case` labels. Each names the `gates/test/integration/release-step.test.ts` case that runs that subcommand: base, check-tag, digest, dry-run, publish, and the unknown-subcommand case for `usage`. |
| R1-04 | deferred: outside the contract | - | A rule that only `publish` may hold any `write` would be a new rule. `contracts/release-workflow.md` § release-workflow gate lists the 28 rules, and research.md R-13 defines what each means. Neither `workflow-permissions` (workflow level only) nor `publish-extra-write` (the publish job only) covers other jobs. A 29th rule would change the contract, the rule count the gate prints, and the one-fail-plant-per-rule set. So I left it as a note for the operator. |
| R1-05 | deferred: outside the contract | - | The same reason applies. No rule of R-13 covers `${{ ... }}` inside a `run:`. The contract's sentence "values ... reach `run:` scripts through `env:`" is a design statement, not a gate rule. This stays a note. The reviewer checked by hand that none of the four files has such an expression. |
| R1-06 | note, no change | - | - |
| R1-07 | note, no change | - | - |

## Tests

These findings say that tests are missing or weak. The code was right. So, per speckit-story-fix step 3, there is no
red run. The new tests pin behaviour the code already has, and they pass on it:

- `52d8af4a` is tests-only. Its 50 + 3 and 9 new tests pass on the reviewed code, `9781c30e`'s `gates/lib`. This shows that the
  rewrites of the fix commit change no behaviour these cases see.
- The fix commit adds two cases to `release-workflow.test.ts` for the last two survivors of mutation run 1:
  - "publish-extra-write: the publish job is granted write-all";
  - "dry-run-graph: only release.yml's upload step passes a tag input, which only the release-prepare step may drop".

  Both pass on the reviewed code too. Each one fails when its mutant is applied by hand.

The mutation runs below prove that the cases are not vacuous: every mutant they were written for is killed.

`release-workflow.test.ts` R1-01 cases, grouped by rule:

- **trigger:** `on: pull_request` as a bare name.
- **id-token-outside-publish:**
  - workflow-level `id-token` in ci.yml;
  - `id-token: none`;
  - a ci.yml job bound to `npm-publish`.
- **publish-not-in-environment:** another environment; the long `environment: { name }` form.
- **publish-extra-write:** no permissions; `write-all`; no `contents: read`.
- **dry-run-can-publish:** `permissions: write-all` on a dry-run job.
- **unpinned-action:** a named step's tag-pinned action; a ci.yml job calling a remote reusable workflow by tag.
- **persisted-credentials:** the quoted string `"false"`.
- **secret-read:**
  - `secrets . KEY` and `secrets [...]`;
  - a `secrets` key under `workflow_call`, and in a step's `with`.
- **token-env:** an `NPM_TOKEN` env key; `NODE_AUTH_TOKEN =` with a blank.
- **destructive-npm:** `npm  unpublish` with two blanks.
- **gates-inputs:** no gates job; gates needing an extra job, in both files.
- **prepare-needs-gates:** no prepare job in the dry run.
- **publish-order:** named steps of another job.
- **publish-builds:** named steps that use the release-prepare action, set up pnpm, and run `npm  ci`.
- **publish-node-pin:**
  - setup-node before the checkout, with the sparse paths reordered and with trailing blanks (passes);
  - named steps with `.nvmrc` and a full checkout;
  - `node-version` together with `node-version-file`;
  - a registry-url that only starts with npm's, and one that only ends with it;
  - neither a checkout nor a setup-node.
- **node-pin:**
  - the release-prepare action as the first node step;
  - setup only after the node step;
  - setup-node in a release.yml job other than publish;
  - a dry-run job named `publish`.
- **digest-after-pack:** two blanks in the pack, digest and dry-run commands; the pack as the last step.
- **dry-run-graph:**
  - release.yml without `release-base`;
  - the ignored differences: order of needs and of keys, `environment`, `concurrency`, an empty `needs` or `steps`
    list, a `needs` item that is not a name;
  - the gates job without `with`, and with an extra input;
  - prepare without `runs-on` and `outputs`, which also tests the order of the two findings;
  - `check-tag` with two blanks, and an extra input on both release-prepare steps.
- **dry-run-verdict:**
  - no verdict job;
  - `if: ${{ always() }}`, and `if: success()`;
  - a second step that does not compare;
  - a step with `uses:`;
  - no `success` in the script.
- **signoff-skip-scope:**
  - no signoff job;
  - no `if`;
  - a step with an `if` on its own line;
  - a HEAD other than the pull request's head.
- **release-input-caller:**
  - release.yml's gates job without `release`;
  - another release.yml job calling ci.yml without the input;
  - a caller using the bare `.github/workflows/ci.yml` path;
  - a call to another workflow that passes `release`.

The block also has three tests outside the rule cases:

- the sort by file, then line, where ci.yml's finding is found first but sorts after;
- the `2 findings in 2 files` summary;
- the exact parse-error cause, i.e. the parser's first error line.

`release-steps.test.ts` R1-02 cases:

- `detail()`:
  - stderr, else stdout;
  - stderr of blanks only;
  - a leading blank line;
  - no output, which gives the bare exit code;
  - more than 200 characters.
- the tag list trimmed;
- `check-tag` with no manifest;
- a tag mismatch together with a version mismatch: only `version-mismatch` is reported;
- `npm view` output trimmed, and cut at 200 characters in both error texts;
- `dry-run` and `publish` with a missing tarball;
- an expected digest with a character before or after the 64 hex, or missing;
- `npm --version` exiting 127 gives exit 2 and no other npm call;
- `atLeast`:
  - a leading blank;
  - a `v` or other prefix;
  - a two-digit patch on either side.

## Mutation

Line numbers are those of the reviewed tree (`6169a77b`), as in the review's appendix. No code was weakened. Each
rewrite below is equivalent: it removes a test or a path the gate never needed.

**Rewrites.** `line()` gives the line of the deepest key of a path that the file has. So a path ternary of the form
`x === undefined ? [..., parent] : [..., parent, key]` gives the same line on both sides. Each such ternary now names
the deeper path, and a comment on `line()` says so:

- `:219`, `:228`, `:306`, `:400`, `:416`, `:427`, `:428`, `:450`;
- `:340` and `:344`. A missing checkout or setup-node is index -1. There is no item -1, so the path gives the line of
  `steps`, as before. The checks `checkout === -1 ||` were redundant, because no sparse list then equals the two paths.

The ternary at `:474` is not equivalent. A gates job with `with:` but no `release` names the job, not `with`. It stays,
and "release.yml's gates job passes no release input" kills its mutant.

Other rewrites:

- `:203`: dropped `object(dryOn) !== undefined &&`, which was redundant; the keys of `{}` are never `["pull_request"]`.
- `:259`: dropped the `uses !== undefined` filter of job-level `uses`, which was redundant; the loop already skips a
  job with no `uses`.
- `:406`: the `run !== undefined` test went, because a missing run now reads as `""`.
- `:429`: `body` is `JSON.stringify(verdict.steps)` instead of joining each step's JSON with `\n`. The three
  `needs.<job>.result` substrings are found the same way, and no match can span two steps in either form.
- `:431`: dropped `verdict.steps.length === 0 ||`; with no step, `reads` is false, so the finding is made anyway.
- `:473`: `want === undefined ? value !== undefined : value !== want` is `value !== want`.
- `:489`: the comparator is split into two lines. Its `<` → `<=` mutant is equivalent: paths that differ are never
  equal. That line has a record; the case-order test kills the `→ true` mutant.
- `:492`: the file count reads `finding.location.path` directly. Every finding of this gate has a path.
- `:91` and `release-steps.ts:85`: `?? ""` after `split(...)[0]` became a `[string, ...string[]]` assertion, as in
  phase 2. A split always gives at least one item. `detail()` now chooses its source on its own line.
- `release-steps.ts:244-245`: the loop is now `for (const index of [0, 1, 2] as const)`, with `continue` on equal
  parts and `return have[index] > need[index]` on its own line. That removes the equivalent `index <= 3` mutant, and
  the record then covers only the `>=` mutant.
- `:109-111`, the `else` of `line()`: it is `} else return at;`, one statement with no block. A next-line record
  cannot reach the block of an `else` (Stryker reads a record only from the comments before the next line's node).
  Mutation run 1 reported that BlockStatement mutant as Survived despite a record, which shows the branch is
  equivalent: a scalar, or a list read by a name, finds nothing for any later key, and every path with a list index
  reaches its list through maps. The comment above it says this. It stays for clarity.

**Records.** Each has its reason in the source:

- `release-workflow-rules.ts`:
  - `line()`'s `item === undefined` (`:106`). A missing item leaves the line as it is and the node undefined, so every
    later key returns that line.
  - `actionSteps`' `[]` (`:140`). A placeholder step reads as an empty step, which no rule of the action matches.
  - The new helpers `runText` and `usesText` (`text(step.run) ?? ""`, `text(step.uses) ?? ""`). Every caller only tests
    the text for a command, an action prefix or a word. A placeholder text does not match those any more than `""`
    does. They replace the `?? ""` of `:252`, `:316`, `:325`, `:329`, `:338`, `:341`, `:350`, `:353`, `:360`, `:430`,
    `:454` and `:470`.
  - `:324` keeps its own `?? ""`, because `:327` reads `uses === ""` for the finding's path. A case with a named `run:`
    step kills that mutant.
  - The sparse-checkout text (`:339`) and the registry-url text (`:343`) are split onto their own lines, each with a
    record. A missing value fails the comparison whatever placeholder stands in for it.
  - The comparator's `<=` (`:489`).
- `release-steps.ts`:
  - `atLeast`'s `>=`;
  - the `?? ""` of a missing expected digest (`:265`), which fails the 64-hex test whatever stands in for it.

### Runs

Each run used the scoped form, detached (`setsid nohup`), on the working tree with the fixes:

1. `pnpm run gate:mutation -- --base 3b4a8528fad7385d6ca61644182fcd71bca0fc65 --files gates/lib/release-workflow-rules.ts,gates/lib/release-steps.ts,gates/bin/release-step.ts`:
   - exit 1, `3 findings in 3 changed files (1752 mutants on changed lines; 34 timeouts, 332 compile errors, 0 zero-mutant entries)`;
   - all three findings were in `release-workflow-rules.ts`:
     - `:114` BlockStatement, the `else` of `line()`: a record above `} else {` does not reach it, so it is rewritten
       as described above;
     - `:250` StringLiteral `"permissions"` → `""`. The publish job with `permissions: write-all` names the
       permissions line, not the job. That case is new.
     - `:429` ConditionalExpression `step.uses === prepareAction` → `true`. The upload step's `tag` input is dropped
       only for the release-prepare step. That case is new.
   - `release-steps.ts` and `bin/release-step.ts` had no finding;
   - the kernel killed a process for memory once during this run. That affects timeouts, not Survived or NoCoverage,
     and a timeout passes the gate.
2. `pnpm run gate:mutation -- --base 3b4a8528fad7385d6ca61644182fcd71bca0fc65 --files gates/lib/release-workflow-rules.ts`,
   after those three changes:
   - exit 0, `1230 mutants on the changed lines of 1 file, none survived; 4 timeouts, 221 compile errors, 0 zero-mutant entries; 7 equivalent records`;
   - the 4 timeouts are the four path constants (`:11-14`), and a timeout passes the gate;
   - `release-steps.ts` and `bin/release-step.ts` did not change after run 1, which had no finding in them.

CI's required Mutation testing check decides the full suite.

## Checks run

Run on the fix tree:

- `gate:typecheck`, `gate:lint`, `gate:test-lint` and `gate:sandbox-paths` exit 0.
- `gate:release-workflow` reports "8 files checked against 28 rules, no finding".
- vitest on the 15 files of `test-scope.txt` (`gates` and `gates-integration`): 629 tests pass. This includes
  `integration/release-step.test.ts` and `integration/release-workflow.test.ts`.

- No plant run: the gate's behaviour and the plants are unchanged. Every change to the gate source is an equivalent
  rewrite or a record, and every test of the reviewed tree still passes. So `plants.md` stays as it is.
- `ci.yml` is unchanged, so no re-pin is needed (#112).
- `red-phase.log` files stay uncommitted, as asked.
