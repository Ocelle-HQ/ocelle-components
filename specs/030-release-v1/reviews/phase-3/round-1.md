---
phase: 3
round: 1
verdict: changes_requested
base: 3b4a8528fad7385d6ca61644182fcd71bca0fc65
head: 6169a77b4062b13337c6ad2d17f8d36664384392
tdd_check: fail
---

# Phase 3 review, round 1

Change under review: `git diff 3b4a8528..6169a77b`, with no uncommitted change. The commits are scaffold `ff7d2fc5`,
red `22597239`, green `9781c30e`, plants and T048 `24401dd8`, operator decision `3e41b7b7` and tdd-check output
`6169a77b`. I judged the phase against the standing operator decisions (phase-3 `operator-red-decision.md` (#111),
phase-1 `operator-ci-pin-decision.md`, phase-0 `operator-plants-decision.md`) and against plan decisions D1,
FRESH-1-001 (a), FRESH-2-001/002/004 (a), FRESH-3-001 (a) and FRESH-3-002 (b). I do not reopen any of them.

The workflows, the composite action, `release-step` and the gate do what the contract asks. The security review
found nothing blocking. The phase is not accepted because a scoped mutation run of the new gate source leaves 258
mutants alive (152 Survived, 106 NoCoverage), and none is recorded as equivalent (Principle VIII). Many sit in the
security rules of the `release-workflow` gate.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `gates/lib/release-workflow-rules.ts` (220 mutants; lines in the appendix) | In new code, 132 mutants survive and 88 have no coverage. Several are security rules that no unit test can fail: workflow-level `id-token` in release.yml/ci.yml (`:214` ConditionalExpression to false survives); a dry-run job with `permissions: write-all` (`:248`); `unpinned-action` on a job-level `uses:` of a reusable workflow (`:259`, filter and arrow mutants survive); the publish job's missing or partial `permissions` (`:232`, `:238` NoCoverage); the sparse-checkout and setup-node conditions of `publish-node-pin` (`:340`, `:343`); the publish-only `setup-node` exception of `node-pin` (`:353`); a missing graph job (`:381`); a missing verdict job and an `if` that is present but wrong (`:423-428`); a verdict step with `uses:` (`:431`); a missing Sign-off job, a step `if` and a changed Sign-off range (`:447-452`); and the release-input-caller path/regex (`:470-474`). Some are line-path mutants, where `line()` falls back to the parent key's line and so gives the same finding line, and those may be equivalent. No record says so. | Write the tests first, in a red commit (Principle VIII, "fixes are test-first"), so that each of these mutants is killed. Each case plants the defect and asserts the exact finding line. For a mutant that is really equivalent (for example a path ternary whose two paths resolve to the same line), add a `// Stryker disable next-line <mutator>: <reason>` record on the line, and give the reason. Re-run `pnpm run gate:mutation -- --base 3b4a8528... --files gates/lib/release-workflow-rules.ts` to no finding. |
| R1-02 | blocking | `gates/lib/release-steps.ts:85-86, 100, 118, 128, 190, 193, 216, 235, 244-245, 264-265, 272` (27 mutants) | Survivors and NoCoverage in new code. Real gaps: a failing `npm --version` (`:272` ConditionalExpression to false survives, so exit 2 and exit 1 are not told apart); an expected digest with extra characters around 64 hex (`:265`, both anchors survive); a tag mismatch together with a version mismatch (`:128` to true survives); the `detail()` message formatting (`:85-86`); `trim()` of the tag list and of npm view output (`:100`, `:190`, `:193`); `versionParts` anchors and trim (`:235`). Likely equivalent but unrecorded: `:244` `index <= 3` and `:245` `>=` inside the `have !== need` guard. | Write the red tests first, then make the changes. Record each true equivalent with its reason. Re-run the scoped mutation to no finding. |
| R1-03 | blocking | `gates/bin/release-step.ts:16, 84, 87, 90, 93, 99` (11 NoCoverage) | The `usage` string and the `case "base":` ... `case "publish":` labels have no `Stryker disable` record. Every other line of the entry has a process-boundary record that names its integration test. These lines are reported as NoCoverage, and CI's Mutation testing check fails on them. | Add the same process-boundary records, each naming the `gates/test/integration/release-step.test.ts` case that covers it. Alternatively, cover them in process. |
| R1-04 | note | `gates/lib/release-workflow-rules.ts:212-253` | Beyond `id-token` and `write-all`, the gate checks no job-level permission of the non-publish jobs. A `prepare` or dry-run job with `contents: write` would pass. R-13 does not ask for this, and the current files grant none (every non-publish job inherits `contents: read`; `install-check` sets it). | Optional: a rule that only `publish` may hold any `write`. |
| R1-05 | note | `.github/workflows/release.yml`, `release-dry-run.yml`, `.github/actions/release-prepare/action.yml` | No rule forbids `${{ ... }}` inside a `run:` script. I checked by hand: no `run:` in the four files holds an expression. The tag name, the SHA, the digests and the paths all reach the scripts through `env:`, and `inputs.tag` reaches the action's script through `env: TAG`. | Optional: an injection rule in the gate. |
| R1-06 | note | `gates/lib/plant-runner.ts:433` | The new mapping is correct: a `ci.yml` change selects the release-workflow plants with the registry plants. `release.yml`, `release-dry-run.yml`, the release-prepare action and every other workflow, which the gate reads for `release-input-caller`, stay "not mapped" and select the full set. That is safe but costly. | Optional: map those paths to `release-workflow/*`. |
| R1-07 | note | `gates/lib/release-steps.ts:185` | Exit 0 with empty output counts as not published. This matches npm, which prints nothing for a missing version of an existing package. The wrong-way case is also safe: if the registry showed an existing version as empty, `npm publish` would fail, the step would re-check, retry within the 10-minute bound and then fail. Nothing destructive runs. | None. |

## Test quality

- **TDD check.** `tdd-check.json` reports `fail`. The only cause is that `red.sh` recorded no red commit, because of
  the shared-data cause #111 (`replaced-tests.md`). The operator accepted that red evidence in
  `operator-red-decision.md`, so I do not count it as a finding. It still keeps `tdd_check` at `fail`.
- **Red commit is tests-only.** `22597239` changes only `gates/test/**` (fixtures included) and
  `specs/030-release-v1/reviews/phase-3/`. `git diff 22597239..HEAD` with the test pathspecs is empty, so green
  edited no test.
- **Red cause.** I re-ran the five new or replaced suites at `22597239` in a temporary worktree (since removed):
  `release-steps`, `release-workflow`, `integration/release-step`, `integration/release-workflow` and `ci-workflow`.
  Of 122 tests, 108 failed, every one on an `AssertionError`. None failed on an import or setup error. The
  integration cases fail on the exit/output assertion (for example `expected { code: 2 } to deeply equal
  { code: 0 }`). The 14 that pass are the unchanged ci-workflow tests. This agrees with the recorded 127 + 128
  breakdown.
- **Scaffold.** `ff7d2fc5` adds signatures only: empty `releasePackages` and `workflowRules`, verdicts of
  "not implemented", and no test file.
- **Assertions.** The tests compare whole result objects or exact finding lines `<file>:<line>: release-workflow:
  <rule>: <message>`. `has a case for every rule` ties the cases to `workflowRules`. The integration tests use a fake
  `npm` on PATH, so no test reaches a registry. The import-graph test (`release-steps.test.ts:395`) keeps the publish
  job's sparse checkout working. I also ran `release-step.ts` from a copy holding only `.node-version` and `gates/`,
  and it starts. The one conditional expression inside an `expect` (`release-workflow.test.ts:717-720`) still fails
  when `exit !== 2`. Nothing is skipped or focused.
- **Replaced tests.** `replaced-tests.md` lists each replaced assertion with a reason. Each replacement is equal or
  stricter. The header count moved to the new release-workflow job test, which asserts twenty-two.
- **Acceptance coverage.** Every rule has a unit case (28) and a fail plant: the 30 fail plants name all 28 rules.
  `release-step` has cases for publish order, skip, partial, retry bound, publish-then-visible, digest mismatch,
  npm too old and never-destructive. The npm 11.5.1 check sits inside `release-step publish`, after the digest
  check and before any registry call (`release-steps.ts:271-274`). It is tested at `release-steps.test.ts:366`.
- **Mutation.** I ran `pnpm run gate:mutation -- --base 3b4a8528... --files` on `gates/lib/release-steps.ts`,
  `gates/lib/release-workflow-rules.ts`, `gates/bin/release-step.ts`, `gates/bin/release-workflow.ts`,
  `gates/lib/plant-runner.ts`, `gates/lib/registry.ts` and `gates/bin/evidence-reuse-shadow.ts`. It exited 1 with
  "258 findings in 7 changed files (1923 mutants on changed lines; 19 timeouts, 357 compile errors, 0 zero-mutant
  entries)". The equivalent-mutant records it lists are the 56 process-boundary records of the two entries. I read
  them, and each names an existing integration case. `plant-runner.ts`, `registry.ts` (one timeout, report only),
  `evidence-reuse-shadow.ts` and `bin/release-workflow.ts` have no surviving mutant. The survivors are R1-01 to
  R1-03, and the appendix lists them. The kernel killed a process for memory once during the run. That affects
  timeouts and errors, not Survived or NoCoverage, so I treat the result as valid.

## Security review (publish path)

- **No secret or token.** None of the four files contains `secrets.`, a `secrets:` passthrough, `NODE_AUTH_TOKEN`
  or `NPM_TOKEN`. Publishing uses OIDC trusted publishing, per D1.
- **id-token.** `id-token: write` appears only on `publish` (`release.yml:78-80`), which runs in `environment:
  npm-publish` (`:77`) with `contents: read` beside it. Workflow-level permissions are `contents: read` in both
  workflows. ci.yml stays read-only, and a called workflow cannot exceed its caller.
- **Triggers.** `release.yml` runs only on `push: tags: ["v*"]` (`:14-16`). The dry run runs only on `pull_request`.
- **The dry run cannot publish.** It has no `publish` or `install-check` job, no environment, no id-token and no
  token. Its only npm publish is `npm publish <tgz> --dry-run` inside `release-step dry-run`
  (`release-steps.ts:226`), and that runs only for versions the registry lacks.
- **Pinning.** Every remote action is pinned to a 40-hex SHA, the same pins ci.yml and the shared setup already use:
  checkout `3d3c42e5`, upload `cf430e03`, download `90008278`, setup-node `82076278`. Every checkout sets
  `persist-credentials: false`.
- **Injection.** No expression appears inside a `run:` (R1-05).
- **Concurrency.** `release`, `cancel-in-progress: false`. The dry run uses `release-dry-run-<PR number>`,
  `cancel-in-progress: true`.
- **Publish integrity.** The digests come from `needs.prepare.outputs` through `env:`. The artifact holds only
  `*.tgz`. The publish job builds and installs nothing.
- **Stricter rules.** These go beyond R-13 and are consistent with the contract: `rehearse-in-prepare` (both
  `--from-tarballs` and `--rehearse`), `dry-run-can-publish` (any `npm publish` in the dry run) and `secret-read`
  on a job-level `secrets:` (the contract's "no secret").
- **release-input-caller.** The gate entry reads every other `.github/workflows/*.y(a)ml`
  (`gates/bin/release-workflow.ts`, "8 files checked"). An unreadable or unparsable workflow exits 2, so the gate
  fails closed.

## ci.yml re-pin (operator-ci-pin-decision)

The ci.yml diff changes only what US3 needs:

- `workflow_call` with `base` (string, default "") and `release` (boolean, default false);
- `BASE: ${{ inputs.base || github.event.pull_request.base.sha }}` in `mutation-plan` and `mutation-shard`;
- `if: ${{ !inputs.release }}` on Sign-off, with its range unchanged;
- the `release-workflow` job;
- the header count of twenty-two.

`.github/actions/setup/action.yml` and `tooling/speckit/bin/record-visual-runtime.ts` are unchanged, and the visual
job has no hunk. The observer's pin moves from `c7cf3b06` to `89ebcb02`, which equals `git rev-parse
HEAD:.github/workflows/ci.yml`. The setup and recorder blobs are unchanged.

## Other checks of the implementer's choices

- **`yaml` 2.9.1.** It is an exact pin and a dev dependency with no dependencies of its own. The lockfile hunks are
  the new entry, plus peer-context suffixes on vite, vitest, storybook and postcss-lit, which take `yaml` as an
  optional peer. `gate:pins` passes.
- **First-release base.** `gates/release/first-release-base` holds `d45efd57...`, which matches
  `reviews/recheck.md:5`. It is a commit and an ancestor of HEAD.
- **Spec 001 amendments.** `specs/001-repository-foundation/contracts/ci-checks.md` is amended for the trigger,
  Sign-off, the mutation base and the new check (FR-044). The `gates/README.md` row and the required-check list now
  hold twenty-two.
- **Sandbox paths.** No added or modified file contains a sandbox path: I grepped the new files, and
  `gate:sandbox-paths` reports none in 7199 files.
- **Tasks.** T035 to T048 are ticked, and each one's work is present. Nothing outside the phase changed.

## Checks run

Run locally on `6169a77b`, under the CI-first rule (the local Node is 22.23.5; CI uses the pinned 26.13.0):

| Check | Result |
|---|---|
| `gate:typecheck`, `gate:lint`, `gate:style-lint`, `gate:test-lint`, `gate:csp`, `gate:prefix`, `gate:config-copies`, `gate:pins`, `gate:contrast`, `gate:brand-rules`, `gate:manifest`, `gate:sandbox-paths` | exit 0 each |
| `gate:release-workflow` | exit 0, "8 files checked against 28 rules, no finding" |
| `gate:release-readiness` | exit 0, "ready (17/17 rows, 0 secrets, version 1.0.0)" |
| `gate:signoff -- --range 3b4a8528..HEAD` | "6 commits checked, no finding" |
| vitest `gates` + `gates-integration` on the 15 files of `test-scope.txt` | 565 passed |
| `gate:plants -- --affected 3b4a8528... --list` | exit 0; `note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`; 408 of 408 selected |
| `gate:mutation -- --base 3b4a8528... --files` (the seven files above) | exit 1, 258 findings (R1-01 to R1-03) |

- **Plants.** `plants.md` has the base `3b4a8528...`, equal to `base.sha`. Its `note: affected:` line and its
  full-set selection match my `--list` run. It records exit 2 only because there is no container engine for the 46
  visual plants, which `operator-plants-decision.md` accepts. CI decides the plants.
- **Not run locally.** These were not run locally: the full unit suite, visual, axe, the full plant job, Storybook
  build, pack contents and the "Release dry run" workflow. Per the caller's instruction I did not consult GitHub,
  so I cite no CI run. `tdd-check.json` lists no `deferred_ci`.

## Earlier findings

None. This is the first round.

## Appendix: mutation findings of the scoped run

`<file>:<line>: <mutator>: <status>: <replacement>`, sorted by file and line:

```text
gates/bin/release-step.ts:16: StringLiteral: NoCoverage: replaced by ""
gates/bin/release-step.ts:84: ConditionalExpression: NoCoverage: replaced by case "base":
gates/bin/release-step.ts:84: StringLiteral: NoCoverage: replaced by ""
gates/bin/release-step.ts:87: ConditionalExpression: NoCoverage: replaced by case "check-tag":
gates/bin/release-step.ts:87: StringLiteral: NoCoverage: replaced by ""
gates/bin/release-step.ts:90: ConditionalExpression: NoCoverage: replaced by case "digest":
gates/bin/release-step.ts:90: StringLiteral: NoCoverage: replaced by ""
gates/bin/release-step.ts:93: ConditionalExpression: NoCoverage: replaced by case "dry-run":
gates/bin/release-step.ts:93: StringLiteral: NoCoverage: replaced by ""
gates/bin/release-step.ts:99: ConditionalExpression: NoCoverage: replaced by case "publish":
gates/bin/release-step.ts:99: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-steps.ts:76: ArrayDeclaration: Survived: replaced by ["Stryker was here"]
gates/lib/release-steps.ts:85: ConditionalExpression: Survived: replaced by false
gates/lib/release-steps.ts:85: MethodExpression: Survived: replaced by result.stderr
gates/lib/release-steps.ts:85: MethodExpression: Survived: replaced by result.stderr.trim() === "" ? result.stdout : result.stderr
gates/lib/release-steps.ts:85: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-steps.ts:85: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-steps.ts:86: ConditionalExpression: Survived: replaced by false
gates/lib/release-steps.ts:86: MethodExpression: Survived: replaced by text
gates/lib/release-steps.ts:86: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-steps.ts:86: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-steps.ts:100: MethodExpression: Survived: replaced by line
gates/lib/release-steps.ts:118: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-steps.ts:128: ConditionalExpression: Survived: replaced by true
gates/lib/release-steps.ts:190: MethodExpression: Survived: replaced by text
gates/lib/release-steps.ts:193: MethodExpression: Survived: replaced by text
gates/lib/release-steps.ts:216: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-steps.ts:235: MethodExpression: Survived: replaced by version
gates/lib/release-steps.ts:235: Regex: Survived: replaced by /(\d+)\.(\d+)\.(\d+)/
gates/lib/release-steps.ts:235: Regex: Survived: replaced by /^(\d+)\.(\d+)\.(\d)/
gates/lib/release-steps.ts:244: EqualityOperator: Survived: replaced by index <= 3
gates/lib/release-steps.ts:245: EqualityOperator: Survived: replaced by Number(have[index]) >= Number(need[index])
gates/lib/release-steps.ts:264: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-steps.ts:265: Regex: Survived: replaced by /[0-9a-f]{64}$/
gates/lib/release-steps.ts:265: Regex: Survived: replaced by /^[0-9a-f]{64}/
gates/lib/release-steps.ts:265: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-steps.ts:272: ConditionalExpression: Survived: replaced by false
gates/lib/release-steps.ts:272: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-workflow-rules.ts:82: ArrayDeclaration: Survived: replaced by ["Stryker was here"]
gates/lib/release-workflow-rules.ts:82: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:82: MethodExpression: Survived: replaced by value
gates/lib/release-workflow-rules.ts:91: LogicalOperator: Survived: replaced by error.message.split("\n")[0] && ""
gates/lib/release-workflow-rules.ts:91: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:91: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:106: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:109: BlockStatement: NoCoverage: replaced by {}
gates/lib/release-workflow-rules.ts:129: ArrayDeclaration: Survived: replaced by ["Stryker was here"]
gates/lib/release-workflow-rules.ts:140: ArrayDeclaration: NoCoverage: replaced by ["Stryker was here"]
gates/lib/release-workflow-rules.ts:178: MethodExpression: Survived: replaced by Object.keys(map)
gates/lib/release-workflow-rules.ts:203: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:203: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:203: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:214: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:214: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:214: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:214: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:214: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:214: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:214: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:217: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:217: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:217: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:218: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:219: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:228: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:228: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:228: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:228: EqualityOperator: Survived: replaced by publishJob.value.environment !== undefined
gates/lib/release-workflow-rules.ts:228: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:228: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:228: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:231: BlockStatement: NoCoverage: replaced by {}
gates/lib/release-workflow-rules.ts:232: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:232: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:232: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:232: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:232: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:232: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:237: ArrowFunction: Survived: replaced by () => undefined
gates/lib/release-workflow-rules.ts:237: BlockStatement: NoCoverage: replaced by {}
gates/lib/release-workflow-rules.ts:237: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:238: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:238: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:238: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:238: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:238: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:238: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-workflow-rules.ts:248: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:248: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:248: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:248: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:248: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:248: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-workflow-rules.ts:248: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:252: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:258: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:259: ArrowFunction: Survived: replaced by () => undefined
gates/lib/release-workflow-rules.ts:259: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:259: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:259: EqualityOperator: Survived: replaced by item.value.uses === undefined
gates/lib/release-workflow-rules.ts:259: MethodExpression: Survived: replaced by jobs(source)
gates/lib/release-workflow-rules.ts:267: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:267: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:275: Regex: Survived: replaced by /\bsecrets\S*(?:\.\s*([\w-]+)|\[)/g
gates/lib/release-workflow-rules.ts:276: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:278: Regex: Survived: replaced by /\b(?:NODE_AUTH_TOKEN|NPM_TOKEN)\S*=/
gates/lib/release-workflow-rules.ts:279: Regex: Survived: replaced by /\bnpm\s(?:unpublish|deprecate|dist-tags?)\b/
gates/lib/release-workflow-rules.ts:283: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:283: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:284: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:284: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:292: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:292: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:292: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:292: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:296: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:306: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:316: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:317: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:324: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:325: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:326: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:326: MethodExpression: Survived: replaced by uses.endsWith("pnpm/")
gates/lib/release-workflow-rules.ts:326: Regex: Survived: replaced by /\b(?:pnpm|npx|yarn|build|pack)\b|\bnpm\s(?:ci|install|i|run|run-script|rebuild|exec)\b/
gates/lib/release-workflow-rules.ts:327: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:327: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:327: EqualityOperator: Survived: replaced by uses !== ""
gates/lib/release-workflow-rules.ts:327: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:327: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:327: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:329: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:338: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:338: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:339: MethodExpression: Survived: replaced by (text(object(steps[checkout]?.with)?.["sparse-checkout"]) ?? "").split(/\r?\n/).map(line => line.trim()).filter(line => line !== "")
gates/lib/release-workflow-rules.ts:339: MethodExpression: Survived: replaced by line
gates/lib/release-workflow-rules.ts:339: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:340: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:340: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:340: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:340: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:340: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:340: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:340: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:340: UnaryOperator: Survived: replaced by +1
gates/lib/release-workflow-rules.ts:340: UnaryOperator: Survived: replaced by +1
gates/lib/release-workflow-rules.ts:341: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:343: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:343: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:343: LogicalOperator: Survived: replaced by nodeWith["node-version-file"] === ".node-version" || nodeWith["node-version"] === undefined
gates/lib/release-workflow-rules.ts:343: Regex: Survived: replaced by /^https:\/\/registry\.npmjs\.org\/?/
gates/lib/release-workflow-rules.ts:343: Regex: Survived: replaced by /https:\/\/registry\.npmjs\.org\/?$/
gates/lib/release-workflow-rules.ts:343: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:343: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:344: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:344: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:344: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:344: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:344: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:344: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:350: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:350: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:352: MethodExpression: Survived: replaced by item.steps
gates/lib/release-workflow-rules.ts:353: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:353: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:353: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:353: LogicalOperator: Survived: replaced by source === release && item.id === "publish" || before.some(step => (text(step.uses) ?? "").startsWith("actions/setup-node@"))
gates/lib/release-workflow-rules.ts:353: LogicalOperator: Survived: replaced by source === release || item.id === "publish"
gates/lib/release-workflow-rules.ts:353: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:353: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:360: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:361: Regex: Survived: replaced by /\bpnpm\spack\b/
gates/lib/release-workflow-rules.ts:363: ArithmeticOperator: Survived: replaced by pack - 1
gates/lib/release-workflow-rules.ts:363: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:363: Regex: Survived: replaced by /release-step\.ts\sdigest\b/
gates/lib/release-workflow-rules.ts:367: Regex: Survived: replaced by /release-step\.ts\sdry-run\b/
gates/lib/release-workflow-rules.ts:381: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:381: ConditionalExpression: NoCoverage: replaced by false
gates/lib/release-workflow-rules.ts:381: ConditionalExpression: NoCoverage: replaced by true
gates/lib/release-workflow-rules.ts:381: EqualityOperator: NoCoverage: replaced by ours !== undefined
gates/lib/release-workflow-rules.ts:381: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:381: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:381: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:381: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:381: StringLiteral: NoCoverage: replaced by ``
gates/lib/release-workflow-rules.ts:385: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:385: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:387: MethodExpression: Survived: replaced by names(value.needs)
gates/lib/release-workflow-rules.ts:389: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:390: ObjectLiteral: Survived: replaced by {}
gates/lib/release-workflow-rules.ts:399: MethodExpression: Survived: replaced by [...new Set([...Object.keys(a), ...Object.keys(b)])]
gates/lib/release-workflow-rules.ts:400: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:405: Regex: Survived: replaced by /(release-step\.ts\scheck-tag)\b/
gates/lib/release-workflow-rules.ts:406: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:407: LogicalOperator: Survived: replaced by object(step.with) && {}
gates/lib/release-workflow-rules.ts:407: ObjectLiteral: Survived: replaced by {}
gates/lib/release-workflow-rules.ts:409: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:416: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:423: BlockStatement: NoCoverage: replaced by {}
gates/lib/release-workflow-rules.ts:424: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:424: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:424: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:424: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:427: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:427: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:427: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:427: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:428: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:428: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:428: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:428: EqualityOperator: Survived: replaced by verdict.value.if !== undefined
gates/lib/release-workflow-rules.ts:428: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:428: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:428: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:428: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:429: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:430: MethodExpression: Survived: replaced by verdict.steps.every(step => (text(step.run) ?? "").includes("success"))
gates/lib/release-workflow-rules.ts:430: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:430: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:431: ArrowFunction: Survived: replaced by () => undefined
gates/lib/release-workflow-rules.ts:431: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:431: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:431: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:431: LogicalOperator: Survived: replaced by verdict.steps.length === 0 && verdict.steps.some(step => step.uses !== undefined)
gates/lib/release-workflow-rules.ts:431: MethodExpression: Survived: replaced by verdict.steps.every(step => step.uses !== undefined)
gates/lib/release-workflow-rules.ts:447: BlockStatement: NoCoverage: replaced by {}
gates/lib/release-workflow-rules.ts:448: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:448: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:448: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:448: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:450: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:450: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:450: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:450: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:452: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:452: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:452: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:452: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:452: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:452: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:452: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:452: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:454: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:454: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:470: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:470: Regex: Survived: replaced by /(?:\/)\.github\/workflows\/ci\.yml(?:@|$)/
gates/lib/release-workflow-rules.ts:470: StringLiteral: Survived: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:472: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:473: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:474: ArrayDeclaration: NoCoverage: replaced by []
gates/lib/release-workflow-rules.ts:474: ConditionalExpression: Survived: replaced by false
gates/lib/release-workflow-rules.ts:474: StringLiteral: NoCoverage: replaced by ""
gates/lib/release-workflow-rules.ts:489: ConditionalExpression: Survived: replaced by true
gates/lib/release-workflow-rules.ts:489: EqualityOperator: Survived: replaced by pa.path <= pb.path
gates/lib/release-workflow-rules.ts:492: ArrowFunction: Survived: replaced by () => undefined
gates/lib/release-workflow-rules.ts:492: StringLiteral: NoCoverage: replaced by "Stryker was here!"
gates/lib/release-workflow-rules.ts:493: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:493: StringLiteral: Survived: replaced by ""
gates/lib/release-workflow-rules.ts:493: StringLiteral: Survived: replaced by ``
```
