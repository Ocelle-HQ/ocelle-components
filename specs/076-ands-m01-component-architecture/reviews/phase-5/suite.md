# T026 full required suite (phase 5, US3)

Command: `/tmp/t026-run.sh` - the fifteen gates of FR-017 sequentially on the landing candidate
`5c414c712d` + the phase-5 records, clean environment
(`env -u GIT_EDITOR -u GIT_SEQUENCE_EDITOR -u GIT_TERMINAL_PROMPT`; the mutation gate's environment pitfall is
recorded in `mutation.md`). Receipts: `/tmp/t026-receipts.log`, one `== gate:<id>` line plus `exit=` per gate.

## One pre-existing red, attributed and unrelated to the mission

`gate:unit-tests` fails on exactly one assertion: the shared scenario "US3 review R2-01: a host whose content box is
narrower than its own inline padding and borders …" in `packages/elements/test/scenarios/list-detail.ts`
(`narrow.scrolls`: expected 240, measured 244 on this machine). Evidence it is not the mission's:

- it reproduces on `origin/main` at `b843a430f` in a throwaway worktree (same single failure, same 4 px);
- the branch did not touch the component, its styles, the scenario or the Vitest config (the migration moved the
  test file's path only);
- the CI run of PR #145's head (`dcb16c88`, the tree that became `b843a430f`) is green, so the assertion passes on
  the CI runner; the 4 px is this machine's text metrics for the scenario's "List" pane under the single
  `1fr`/`minmax` track - a font-sensitive absolute-pixel expectation;
- issue #97 already records `list-detail.test.ts` as the fragile browser file of the elements shard.

The rule for unrelated pre-existing failures is to record them, not to fix them inside this mission: no gate was
lowered, no exemption added, and the mission's own gates (architecture, plants, mutation, manifest, visual, axe)
are unaffected. The suite receipt below carries the unit-tests exit code as observed.

## Receipt

(filled from `/tmp/t026-receipts.log` after the run; one line per gate: id, exit code, and the gate's own summary
line where it has one.)