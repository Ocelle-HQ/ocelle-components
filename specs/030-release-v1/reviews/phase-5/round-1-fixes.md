# Phase 5 review round 1 fixes

Review: `round-1.md` (changes_requested: R1-01 and R1-02 blocking; R1-03 to R1-06 notes). R1-03 is settled by the
operator decision `operator-o5-bypass-decision.md` (20ed153f).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | None: governance text, not behaviour. No test reads the constitution (see `plants.md`). | `.specify/memory/constitution.md`: the Sync Impact Report comment (old lines 1-19) is removed; the file starts with `# Ocelle Components Constitution` again. The amended text and version 1.4.0 are unchanged. The report's content (version change, bump reason, modified section, templates, follow-ups) is in the fix commit's message, as in 9f951c7c and bdb9b704. |
| R1-02 | fixed | None: docs. No test asserts O3's dist-tag wording (`governance.test.ts` checks `0.0.0-bootstrap.0`, `--tag bootstrap`, `npm login`, `npm logout` and "within 2 days", all kept). | `RELEASING.md` O3 **Values** and **Confirm**: "(never `latest`)" and "no `latest`" are gone. O3 now says that npm also points `latest` at the placeholder until the workflow publishes `1.0.0`, and that the placeholder's README tells anyone who installs it in that window to install 1.0.0. The confirm checks `bootstrap: 0.0.0-bootstrap.0` and `latest: 0.0.0-bootstrap.0`. O8's confirm (`latest: 1.0.0`, no `bootstrap`) is unchanged. The spec and research say only "under the dist-tag `bootstrap`" (research R-01, D1) and never claim "never `latest`", so neither needed an amendment. |
| R1-03 | fixed (operator decision) | None: docs. The T059 test asserts the identity sentence "The GitHub identity agents use is not the operator's account, is not a required reviewer of the `npm-publish` environment and is not on the bypass list of the `v*` tag ruleset." and that O4 and O5 mention "the agents' GitHub identity"; both still hold, so no test changed. | `RELEASING.md`: the identity statement adds that the bypass list is the Repository admin role only, that the operator is the only admin and that the agents' identity (and any app it acts through) holds no admin role, and that O8 re-confirms it. O5 **Values**: bypass list is the Repository admin role only, citing the decision. O5 **Confirm**: the operator checks that they are the repository's only admin and that the agents' identity and any app it acts through hold no admin role. O8 step 3 re-confirms it. `spec.md`: the edge case "Someone other than the operator pushes a `v*` tag", FR-043 and the O5 row, each citing the decision. `data-model.md` § Release tag (the tag ruleset) and `research.md` R-15 "O5 settings" get the same wording, citing the decision. |
| R1-04 | fixed (note) | - | `tasks.md` T062 names FR-027 (the peer-range exception, plan decision D2, R-03). |
| R1-05 | fixed (note) | - | `RELEASING.md` O4 **Confirm**: the agents' login is "the account that opens their pull requests, the pull request's author", not the commit author. |
| R1-06 | note, no change | - | The review asks for none; the PR's required checks remain the proof. |

## No red step

Every finding is about documentation or governance text. No test asserts any text this round changed, so no test was
changed, no red commit was made and `red.sh 5 fix-1` was not run.

## Checks run on the fix

- `gate:sandbox-paths` (7251 files), `gate:typecheck`, `gate:lint` (782 files), `gate:test-lint` (588 files),
  `gate:config-copies`, `gate:pins` (5 manifests), `gate:prefix` (876 files), `gate:release-workflow` (8 files, 28
  rules): all exit 0.
- `gate:release-readiness`: `ready (17/17 rows, 0 secrets, version 1.0.0)`, exit 0.
- `pnpm exec vitest run packages/tokens/test/readme.test.ts packages/styles/test/readme.test.ts
  packages/elements/test/node/readme.test.ts gates/test/governance.test.ts`: 4 files, 1409 tests passed.
- `pnpm exec vitest run --project gates-integration gates/test/integration/release-readiness.test.ts`: 13 tests
  passed.
- `gate:plants -- --affected c4abe0f9…` and with `--list`: no plant selected, exit 0; `plants.md` updated.
- `gate:signoff` on the fix commit: see the report.
