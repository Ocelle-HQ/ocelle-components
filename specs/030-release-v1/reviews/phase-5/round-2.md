---
phase: 5
round: 2
verdict: approved
base: c4abe0f92155da7a2d9e2a6baf45b88f14c87520
head: 5eba7008339110f6a6bc7d74409f08d299ac287f
tdd_check: pass
---

# Phase 5 review, round 2

Scope: `git diff c4abe0f9..5eba7008`. Since round 1 (head d7215c14), two commits landed:

- 20ed153f: the operator decision `operator-o5-bypass-decision.md` on R1-03.
- 5eba7008: the fix commit, recorded in `round-1-fixes.md`.

The fix changes documents only: the constitution (report removed), `RELEASING.md`, `spec.md`, `data-model.md`,
`research.md`, `tasks.md`, and the phase evidence (`plants.md`, `round-1-fixes.md`). No test, package source or gate
source changed.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | note | `specs/030-release-v1/tasks.md:256` (T064, "tag ruleset `v*` with the operator as sole bypass"), `specs/030-release-v1/tasks.md:284` (O5 row, "operator the sole bypass") | **Two stale lines.** The fix amended `tasks.md` T062 (R1-04) but left these two lines in the wording that the operator decision replaced. The spec, `data-model.md`, `research.md` and `RELEASING.md` now all say "the Repository admin role only, the operator the only admin". The task is done and ticked, and these lines describe the task, not the procedure, so the operator reads the right rule. | Optional: in a later commit, reword both lines to "bypass: the Repository admin role, the operator the only admin", citing the decision. |
| R2-02 | note | `RELEASING.md:147-151` (O5 **Confirm**), `RELEASING.md:210-211` (O8 step 3) | **Organisation owners are admins too.** This is from memory, without browsing. On an organisation-owned repository, every organisation owner has admin access to every repository. As far as the reviewer knows, the Repository admin bypass role then covers owners as well. The O5 check looks only at the repository's "Collaborators and teams" page. That page may not show that someone is an owner, so "the operator is the repository's only admin" could hold there and still be false. | At O5 and O8, the operator also checks the organisation's "People" page, filtered to the role "Owner". The operator must be the only owner, and the agents' identity must not be one. Record it in #11 with the O5 record. This can go into `RELEASING.md` in this mission or into #11 at O5. The operator decides; it does not block this phase. |
| R2-03 | note | `RELEASING.md:147-151`, `RELEASING.md:19-21` | **For an app, the real question is whether it can edit rulesets.** A GitHub App holds permissions, not a repository role. So "any app it acts through holds no admin role" is always true and checks nothing. The Values (`:138-140`) already keep apps off the bypass list, and that is the right rule. The remaining risk is different: an app with the repository permission "Administration" (read and write) could change the ruleset itself. | Optional: in the O5 confirm, have the operator check on the "GitHub Apps" page that no app the agents act through has the "Administration" permission with write access. |
| R2-04 | note | `specs/030-release-v1/research.md:557-561` | **The `research.md` R-15 "O5 settings" amendment is in scope.** The decision (20ed153f) names `RELEASING.md`, spec O5, FR-043 and `data-model.md`, but not `research.md`. Even so, FR-043 and T064 cite R-15 as the source of the O5 values. Left unamended, R-15 would still say "the operator's account only" and contradict the documents built from it. The amendment copies the decision's wording, cites the decision and adds no new rule. `round-1-fixes.md` (R1-03 row) and the fix commit message both declare it. | None. |

### The labels GitHub shows, judged from memory without browsing

- "Collaborators and teams" is the settings entry on an organisation-owned repository. A personal repository shows
  "Collaborators".
- "GitHub Apps" sits under "Integrations" in the repository settings sidebar.

The reviewer knows of no wrong label among them. As before, `RELEASING.md:41-42` tells the operator to note any
label that has changed in #11.

## Test quality

**Red evidence.** The phase red commit 4c64f9ef is unchanged. Round 1 judged it: 21 assertions failed, each for a
missing document, not a setup error. `red-commits` has no `fix-1` entry.

**The claim that no red step was needed holds.** The fix is documentation and governance text, not behaviour.
The test of T059 checks two things (`gates/test/governance.test.ts:153-159`):

- the exact identity sentence, "The GitHub identity agents use is not the operator's account, is not a required
  reviewer of the `npm-publish` environment and is not on the bypass list of the `v*` tag ruleset.";
- that the sections O4 and O5 each contain "the agents' GitHub identity".

The fix keeps the sentence word for word (`RELEASING.md:18-19`) and only adds sentences after it. O4 (`:125`) and
O5 (`:149`) still contain the phrase. The bootstrap test (`:161-167`) checks `0.0.0-bootstrap.0`, `--tag bootstrap`,
`npm login`, `npm logout` and "within 2 days", and all of them remain. No test asserted "never `latest`", the bypass
actor or the O4 login wording. So no assertion had to change, and none could have gone red on the old text.

**Weakened tests.** `git diff 4c64f9ef..5eba7008` changes no file under the `test_pathspec`.

**Mutation.** `pnpm run gate:mutation -- --base c4abe0f9…` reports "nothing to mutate: no package or gate source line
changed", exit 0.

## Checks run

All were run on this checkout at HEAD 5eba7008.

**TDD check.** The committed `tdd-check.json` has head c2513c26, which is older than HEAD. So
`.specify/extensions/story/scripts/tdd-check.sh 5` was re-run at 5eba7008. Result:

- status `pass`, problems `[]`;
- `final_tests_on_base_exit` 1, `head_exit` 0;
- no `deferred_ci`.

The run rewrote `tdd-check.json`, `check-head.log` and `check-final-tests-on-base.log`. Those files were then put
back to their committed content, because the caller allowed this round to commit only `round-2.md`. The result
above is the record of that run.

**Focused tests.** `pnpm exec vitest run packages/tokens/test/readme.test.ts packages/styles/test/readme.test.ts
packages/elements/test/node/readme.test.ts gates/test/governance.test.ts`: 4 files, 1409 tests passed.

**Integration tests.** `pnpm exec vitest run --project gates-integration gates/test/integration/release-readiness.test.ts
gates/test/integration/plant-repo.test.ts`: 2 files, 59 tests passed.

**Gates.** All exited 0:

- `gate:typecheck`
- `gate:lint` (782 files)
- `gate:test-lint` (588 files)
- `gate:config-copies`
- `gate:pins` (5 manifests)
- `gate:prefix` (876 files)
- `gate:release-workflow` (8 files, 28 rules)
- `gate:sandbox-paths` (7252 files)
- `gate:signoff -- --range c4abe0f9..HEAD` (6 commits)
- `gate:release-readiness`: `ready (17/17 rows, 0 secrets, version 1.0.0)`
- `gate:pack-contents`: 3 packages at 1.0.0, each tarball exactly as declared

**Plants.**

- `plants.md`'s base equals `base.sha`, and its recorded exit is 0.
- `pnpm run gate:plants -- --affected c4abe0f9… --list` prints "0 of 408 plants selected, none judged (--list)". That
  is the selection the record holds.

**Not run.** The `browser`, `build` and `storybook` projects, the rest of `gates-integration`, visual and axe. No CI
run is cited, because `gh api` is denied in this session. R1-06 still applies: the PR's required checks remain the
proof. The fix changes no file that those projects read.

## Earlier findings

### R1-01 (blocking): resolved

`.specify/memory/constitution.md:1` starts with `# Ocelle Components Constitution` again. The 1.4.0 text and the
version line `:223` (1.4.0, Last Amended 2026-12-01) did not change: `git diff c4abe0f9..HEAD` of the file shows
only the amendment.

The fix commit 5eba7008 carries the report in its message: the version change and bump reason, "Modified principles:
none", the added and removed sections, the modified section with its four bullets, the templates and the follow-ups.
That matches the earlier amendments:

- d08d4133, 9f951c7c, 4e5f408f, 65cb17f0 and bdb9b704 each commit a file that starts with the heading.
- 9f951c7c, 4e5f408f, 65cb17f0 and bdb9b704 each give the version change in the message. d08d4133 is the
  ratification.

The message is more detailed than the earlier ones, which is not a fault. One point remains for history only. The
report sits in the fix commit, not in c2513c26, the commit that amended the text. That commit's message still says
"Sync Impact Report at the top of the file". History is not rewritten, so this is expected and not a finding.

### R1-02 (blocking): resolved

- O3 **Values** (`RELEASING.md:76-79`) drop "(never `latest`)". They now say that npm points `latest` at the
  placeholder until the workflow publishes `1.0.0`, and that the placeholder's README says to install 1.0.0. That
  README is written in step 2, `:88-97`.
- O3 **Confirm** (`:106-108`) checks `bootstrap: 0.0.0-bootstrap.0` and `latest: 0.0.0-bootstrap.0`, and no other
  dist-tag.
- O8's confirm stays consistent with this. Step 1 removes `bootstrap` (`npm dist-tag rm … bootstrap`, `:200-203`),
  and the workflow's publish moves `latest` to 1.0.0.
- A `grep` finds no other "never `latest`" or "no `latest`" wording.

### R1-03 (note, escalated): settled by the operator decision and applied

The decision (20ed153f) makes the bypass list the Repository admin role only. The operator is the only admin, and
O5 and O8 confirm it. The fix applies it in these places:

- `RELEASING.md`: the identity statement (`:19-23`), O5 **Values** (`:138-140`), O5 **Confirm** (`:147-151`) and
  O8 step 3 (`:210-211`);
- `spec.md`: the edge case (`:270-273`), FR-043 (`:439-441`) and the O5 row (`:461`);
- `data-model.md` § Release tag (`:112-117`);
- `research.md` R-15 (`:557-561`, judged in R2-04).

Each place cites the decision. `tasks.md:256` and `:284` were left stale (R2-01, a note). R2-02 and R2-03 are notes
for the operator on how complete the admin check is.

### Round 1 notes

- R1-04: `tasks.md` T062 now names FR-027.
- R1-05: O4 takes the agents' login from the pull request's author (`RELEASING.md:126-127`).
- R1-06: unchanged. It was a note, and it stays one.
