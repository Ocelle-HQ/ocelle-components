---
phase: 5
round: 1
verdict: changes_requested
base: c4abe0f92155da7a2d9e2a6baf45b88f14c87520
head: d7215c14
tdd_check: pass
---

# Phase 5 review, round 1

Scope: `git diff c4abe0f9..d7215c14` (red 4c64f9ef, green c2513c26, tdd-check output d7215c14). `RELEASING.md` is
new. Also changed: `CONTRIBUTING.md`, the `## Install` sections of the three package READMEs, the constitution
(1.3.1 to 1.4.0), spec 001 (`spec.md` FR-020, FR-025 and FR-027, `contracts/plants.md`, `contracts/gate-cli.md`),
the tests of T058 and T059, and `tasks.md`. No package or gate source changed.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `.specify/memory/constitution.md:1-19` | **The Sync Impact Report is committed into the constitution.** `/speckit-constitution` step 4 (`.claude/skills/speckit-constitution/SKILL.md:114-116`) says the report "is temporary scratch material for human review of the amendment, not governance content; it is expected to be removed before the amended constitution file is committed". Every earlier amendment in this repository follows that: 1.0.0 (d08d4133), 1.1.0 (9f951c7c), 1.2.0 (4e5f408f), 1.3.0 (65cb17f0) and 1.3.1 (bdb9b704) all commit a file that starts with `# Ocelle Components Constitution`. Their version change and reason are in the commit message. T061's "Update the Sync Impact Report as the command does" therefore means producing it for review and then removing it. FR-040 requires the amendment to go through the command. | Remove the HTML comment (lines 1-19) from `.specify/memory/constitution.md`. Carry its content (version change, bump reason, modified section, templates unaffected) in the fix commit message, as bdb9b704 and 9f951c7c do. The amended text itself is correct (see below) and does not change. |
| R1-02 | blocking | `RELEASING.md:74`, `RELEASING.md:102-104` | **O3 claims the placeholder is "never `latest`", and its confirm requires "no `latest`". npm does not work that way on a first publish.** The registry always gives a package a `latest` dist-tag. When the first version of a new package is published with `--tag bootstrap`, `latest` points at that version too, and `npm dist-tag rm <pkg> latest` is refused. So after step 2, `npm view @ocelle/tokens dist-tags` shows `latest: 0.0.0-bootstrap.0` beside `bootstrap: 0.0.0-bootstrap.0`. An operator following the script correctly fails its own O3 confirm. The research (R-01, D1) says only "under the dist-tag `bootstrap`". The "never `latest`" and "no `latest`" wording is new in this file. `latest` moves to `1.0.0` when the workflow publishes (it passes no `--tag`), so O8's confirm (`RELEASING.md:205`, `latest: 1.0.0` and no `bootstrap`) is right. This comes from the reviewer's knowledge of npm's behaviour, not from a run here (no registry access was used). | In O3's **Values** and **Confirm**, drop "(never `latest`)" and "no `latest`". State that npm also points `latest` at the placeholder until `1.0.0` is published, and that the placeholder's README tells anyone who installs it in that window to install 1.0.0. The O3 confirm then checks `bootstrap: 0.0.0-bootstrap.0` (with `latest` on the same version). |
| R1-03 | note | `RELEASING.md:133-134`; `specs/030-release-v1/spec.md:457`; `research.md` R-15 "O5 settings" | **Escalate to the operator: a repository ruleset's bypass list may not accept an individual user account.** As far as the reviewer knows, GitHub's bypass list takes repository roles (Repository admin, Maintain, Write, custom roles), organisation admins, teams, GitHub Apps, deploy keys and Dependabot, but not a single user. `RELEASING.md` says "the operator's account only (no app, team, role or agent identity ...)". That excludes every actor kind GitHub offers, so the operator may be unable to configure O5 as written. The wording follows the spec's O5 row and R-15, so the implementer did not introduce it, and changing it is an operator decision, not a phase-5 fix. This finding is from memory, without browsing. | At O5, or earlier by operator decision, check the bypass list's actor kinds. If users cannot be added, choose the actor: for example, the Repository admin role, with the operator as the only admin and the agents' identity below admin; or a team whose only member is the operator. Then reword O5, the identity statement (`RELEASING.md:18-21`) and the spec's O5 row to match. The identity barrier stays: the agents' identity must not hold the chosen actor. |
| R1-04 | note | `specs/001-repository-foundation/spec.md` FR-027 amendment (green diff, the `+` lines after "loosened") | **Implementer's point 2: the FR-027 amendment is needed and in scope.** Phase 1 already changed `gates/lib/pins-rules.ts:41-46` to accept `workspace:^<own version>` in `peerDependencies` only (plan decision D2, R-03). The amended constitution (`constitution.md` Stack bullet) now names that exception. Without the amendment, spec 001 FR-027 ("every dependency pinned exactly") would contradict both the gate it specifies and the constitution. The amendment matches the code: peers only, caret on the sibling's own version, anything else still fails. It is in op 023's amendment style. FR-044 sets a minimum ("MUST gain"), not an exhaustive list. FR-032 is untouched. T062 does not name FR-027. | None for the code. Optionally, add FR-027 (D2) to T062's text in `tasks.md` in the fix commit, so the task list says what was done. |
| R1-05 | note | `RELEASING.md:121-122` | O4 identifies the agents' login as "the author of their commits and pull requests". A commit author is a name and email, not a GitHub login. Here the agents' commits are authored `Claude <noreply@anthropic.com>`, which GitHub may not map to any account. The pull request author is the login that matters. | Optional: say "the account that opens their pull requests (the pull request's author)". |
| R1-06 | note | the full `pnpm test` | Not every project ran. Node projects ran in the implementer's run and here (the focused files). The `browser`, `build` and `storybook` projects did not run. Of `gates-integration`, only `release-readiness.test.ts` and `plant-repo.test.ts` ran here. No CI run is cited: no `deferred_ci` is recorded, and `gh api` is not used in this review. Nothing in the phase's diff is read by those projects. No source or story changed, and a `git grep` of `storybook/` and the browser tests finds no read of the changed READMEs, `RELEASING.md`, `CONTRIBUTING.md` or the constitution. So this is not blocking, but the PR's required checks remain the proof. | None in this phase; the required `Unit tests`, `Visual regression` and `Accessibility` checks on the PR still apply. |

### Implementer's point 3: GitHub and npm labels

Apart from R1-02 (a behaviour, not a label) and R1-03, the reviewer knows of no label in `RELEASING.md` that is
wrong, judged from memory without browsing:

- **npm:**
  - "Add Organization".
  - Trusted publisher "GitHub Actions" with "Organization or user", "Repository", "Workflow filename" and
    "Environment name".
  - Publishing access "Require two-factor authentication and disallow tokens" (npm suffixes "(recommended)").
  - The "Access Tokens" page.
- **GitHub, settings:**
  - "Advanced Security" (formerly "Code security") with "Private vulnerability reporting", and the Security tab's
    "Report a vulnerability".
  - Environment settings: "Required reviewers", "Prevent self-review", "Allow administrators to bypass configured
    protection rules", "Deployment branches and tags" with "Selected branches and tags".
  - Rulesets: "New tag ruleset", enforcement "Active", "Restrict creations", "Restrict updates", "Restrict
    deletions", "Block force pushes", and "Require status checks to pass".
- **GitHub, Actions:** "Review deployments", "Approve and deploy", "Re-run failed jobs" and "Re-run all jobs".

The file already tells the operator to note a changed label in #11 (`RELEASING.md:39-40`).

### RELEASING.md against FR-043, R-15, R-16 and data-model.md § Operator step

**Order and operator steps:**

- The sections follow FR-043's order: readiness, O1 to O8, dry run, pre-tag pull request, tag and approval, install
  check, failure procedure.
- O1 to O8 are `### O<n>.` headings in order (`RELEASING.md:42-206`). Each carries **Operator only.**, **Where:**,
  **When:** and **Confirm:**, and O3 to O6 also carry **Values:**.
- O1 is recorded as done ("Done: the operator claimed the npm org `ocelle` before triage", `:50`).

**D1, no stored token (`:9-12`, `:65-104`):**

- An interactive `npm login`, placeholder `0.0.0-bootstrap.0` under `--tag bootstrap`, a trusted publisher per
  package, "disallow tokens", `npm logout`, and the tag within 2 days.
- No `NPM_TOKEN` or `NODE_AUTH_TOKEN` appears in any new file.

**Agents' identity and the O5 deny rules:**

- The identity statement (`:18-21`) is the FR-043 sentence, and O4 and O5 record the confirmation (`:120-123`,
  `:141-143`).
- The O5 deny rules (`:135-137`) are exactly R-16's list, given as an operator task.

**Pre-tag pull request (`:214-225`):** it names the release date, an empty "Unreleased",
`gates/release/first-release-base`, and a green **Release dry run** (not red, not skipped) before merge.

**Failure procedure (`:246-278`):**

- "Re-run failed jobs" first. "Re-run all jobs" only when the artifact has expired, with the reason recorded.
- Case 1: re-tag through the bypass, recorded in #11.
- Case 2: lockstep `x.y.z+1`, with the bump list. It includes `storybook/package.json`'s two `workspace:<x.y.z+1>`
  pins (`:268`), which resolves phase 1 round 1 note R1-01.
- Case 3: a wrong tarball means `1.0.1`.

A `git grep` for the literal version outside specs and tests finds no further file that a bump must change.

### Constitution 1.3.1 to 1.4.0 against FR-040, FR-041 and R-14

The amended text (`constitution.md:166-185`, version line `:242`) states:

- Publishing to the public npm registry from 1.0.0 with provenance, by the release workflow's OIDC identity.
- That the repository has been public since 2026-11, before 1.0.0.
- That no long-lived publish credential is stored in the repository or in CI secrets.
- That a one-time bootstrap credential is held by the operator only, never reaches CI and is revoked (the operator
  logs out) after use.
- The peer-range exception (`@ocelle/tokens` at `^<version>`) as the one exception to exact pins.
- That `SECURITY.md` exists (present tense), and that it was in place before the repository went public (FR-041).

The version is 1.4.0 (MINOR), and "Last Amended" is 2026-12-01. The text meets FR-040, FR-041 and R-14. Only the
committed report (R1-01) is wrong.

### Spec 001 amendments against FR-044

- **FR-020:** gains `pack-contents`, `release-readiness` and `release-workflow`, giving 21 gate ids and 22 check
  names. `gates/gates.json` has 21 entries.
- **FR-025:** gains the plant forms for the three gates.
- **`contracts/plants.md`:** gains `pack-tree`, the configuration-set additions, and the rows for the three gates.
- **`contracts/gate-cli.md`:** gains the three gates, their plant forms, and the script-gate split.
- **FR-032:** untouched (`git diff c4abe0f9..HEAD -- specs/001-repository-foundation/spec.md` removes no line).
- **`contracts/ci-checks.md`:** already holds the three checks and the `ci.yml` changes from earlier phases
  (`:3`, `:20`, `:27`, `:35-37`, `:46-47`).

### READMEs against FR-042

Each `## Install` section has:

- the registry install command;
- the `^1.0.0` peer sentence;
- working anchor links to the existing sections on the serving order;
- `npm audit signatures`;
- the absolute `RELEASING.md` link.

No README holds `workspace:`.

### FR-045

`pnpm run gate:sandbox-paths` passes. The changed files hold no credential and no stored-token wording. The only
matches are the test's own name list, `gates/test/governance.test.ts:165`, and earlier example paths in the elements
README that this phase did not touch.

## Test quality

**Red evidence.** `red-commits` records `phase 4c64f9ef`. `red-phase.log` and `tdd-check.json` show 21 assertions
failing on the red commit, each for the right reason: the docs were missing, not a setup error. Examples:

- `expected [ ... ] to include 'RELEASING.md'`
- `expected '# Contributing ...' to contain '](RELEASING.md)'`
- `{ command: false, ... }` for the missing install sections.

The final tests also fail on the base (`final_tests_on_base_exit: 1`) and pass on the head (`head_exit: 0`,
focused head green). `problems: []`. There is no scaffold.

**Weakened tests.** `git diff 4c64f9ef..HEAD` touches no test file, only phase evidence.

**Assertion quality.**

- Every new test asserts observable document content with one exact `toEqual` or `toContain` on a structured result.
  There are no conditional assertions, no `skip` or `only`, no snapshots and no mocks.
- The anchor tests check both the link and the existence of the target heading.
- The peer range is derived from `packages/tokens/package.json`, so a version bump changes no test.
- Story 5 scenarios 2 and 3 are covered. The constitution and spec 001 are read by no test, as `plants.md` records,
  and are judged above.

**Mutation.** `pnpm run gate:mutation -- --base c4abe0f9…` reports "nothing to mutate: no package or gate source line
changed", exit 0.

## Checks run

All run on this checkout at HEAD d7215c14:

- **Focused tests:** `pnpm exec vitest run packages/tokens/test/readme.test.ts packages/styles/test/readme.test.ts
  packages/elements/test/node/readme.test.ts gates/test/governance.test.ts`: 4 files, 1409 tests passed.
- **Integration tests:** `pnpm exec vitest run --project gates-integration
  gates/test/integration/release-readiness.test.ts gates/test/integration/plant-repo.test.ts`: 2 files, 59 tests
  passed.
- **Gates that pass:**
  - `gate:typecheck`
  - `gate:lint` (782 files)
  - `gate:test-lint` (588 files)
  - `gate:config-copies`
  - `gate:pins` (5 manifests)
  - `gate:prefix` (876 files)
  - `gate:release-workflow` (8 files, 28 rules)
  - `gate:sandbox-paths` (7249 files)
  - `gate:signoff -- --range c4abe0f9..HEAD` (3 commits)
- **Release gates:**
  - `gate:release-readiness`: `ready (17/17 rows, 0 secrets, version 1.0.0)`, exit 0.
  - `gate:pack-contents`: 3 packages at 1.0.0, each tarball exactly as declared, exit 0. The READMEs are in the
    tarballs.
- **Plants:**
  - `plants.md`'s base equals `base.sha` (c4abe0f9…), and its recorded exit is 0.
  - `pnpm run gate:plants -- --affected c4abe0f9 --list` prints "0 of 408 plants selected, none judged (--list)",
    exit 0. That is the same selection as the record.
- **TDD check:** `tdd-check.json` status `pass`, with its head c2513c26. d7215c14 adds only the four evidence files of
  `reviews/phase-5/`, so the checked content is HEAD's.
- **Not run:** the `browser`, `build` and `storybook` projects, the rest of `gates-integration`, visual and axe. No CI
  run is cited (R1-06).

## Earlier findings

None: this is round 1 of phase 5.
