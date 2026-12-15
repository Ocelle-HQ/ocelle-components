# T026 full required suite (phase 5, US3)

Command: `/tmp/t026-run.sh` - the fifteen gates of FR-017 sequentially on the landing candidate
`9d5a9290f`, clean environment
(`env -u GIT_EDITOR -u GIT_SEQUENCE_EDITOR -u GIT_TERMINAL_PROMPT`; the mutation gate's environment pitfall is
recorded in `mutation.md`). Receipts: `/tmp/t026-receipts.log`, one `== gate:<id>` line plus `exit=` per gate.

## The reds of the first full run, attributed

The first full run (`/tmp/t026-receipts.log` of 2026-12-15T03:29Z, candidate `ed5364ab9` + records) failed
`gate:unit-tests` on 16 of 16 041 tests and `gate:signoff` on one trailer. Attribution, each against
`origin/main` in a throwaway worktree:

- **Mission regressions (3, fixed in `9d5a9290f`):** the two entry tests (`entry-dialog`, `entry-drawer`) still
  asserted the pre-`67c5c377d` contract that the entries register no icon; `readStories` resolved
  `data-table.stories.ts` only under `storybook/stories/`, which the molecules wave co-located away. All three are
  green on `origin/main` and green on the branch after the fix.
- **No docker on this machine (10):** `pixel-text`, `plant-repo`, `plants` (x3), `visual-capture` (x3),
  `visual-findings`, `visual` - the gates-integration tests that require a container engine. Red on `origin/main`
  in the same worktree (9 of 98; `plant-repo`'s 5 s timing setter is load-sensitive).
- **This machine's text metrics (3):** `commands.test.ts` textBoxes and the two `list-detail` bodies of the R2-01
  scenario (`narrow.scrolls` 240 expected, 244 measured). Red on `origin/main` at `b843a430f` in the same worktree;
  the CI run of PR #145's head (`dcb16c88`) is green, so the expectation holds on the CI runner's fonts. Issue #97
  already records `list-detail.test.ts` as the fragile browser file.
- **Signoff (1):** my own lint commit carried `Signed-off-by: Jeroen Nouws <jeroen@moes-media.nl>` while its author
  is `MOES-Media <34285209+MOES-Media@users.noreply.github.com>`; corrected in the fold into `9d5a9290f`.

The rule for unrelated pre-existing failures is to record them, not to fix them inside this mission: no gate was
lowered, no exemption added. The receipt below carries the unit-tests exit code as observed on the final candidate.

## Receipt

(filled from `/tmp/t026-receipts.log` after the run; one line per gate: id, exit code, and the gate's own summary
line where it has one.)