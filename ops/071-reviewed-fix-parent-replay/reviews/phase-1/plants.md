# Plants of phase 1

- base: 83cc294991d90013517966ae59a42c777e1c53dc
- command: pnpm run gate:plants -- --affected 83cc294991d90013517966ae59a42c777e1c53dc --list
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 83cc294991d90013517966ae59a42c777e1c53dc --list
note: affected: every plant, by gates/bin/story-evidence.ts (shared gate source)
plants: affected since 83cc294991d90013517966ae59a42c777e1c53dc: 331 of 331 plants selected, none judged (--list)
```

## T004 local verification

The selection above ran at `c8c241566334e2a7011aaf5f6e0f5355cddb6c0d`. Only phase receipts changed since the [cold replay](tdd-check.json) passed at `6f9f338643d56beadc8fe8a46bcba6432000ef0f`. All five lanes ran with `resumed: false`. Both historical assertions reproduced and the head passed all seven selected files.

The focused run passed 322 tests in four files. Code lint checked 821 files without findings and typecheck reported no errors. The local decoder selector `gates/lib/story-replay-resolution.ts:31-60` against `f13d1024bc9dd61992de98ef982a340116954dee` reported 96 mutants, zero survivors, 42 timeouts and 16 compile errors.

## Hosted verification on the earlier PR revision

[CI run 48973897785](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48973897785) tested merge `2dc2e0aa9fed654f9e57624daf293be61ea3767f` for head `3286f04cb9439415a8c962acbc5fd597806b0820` and main `f13d1024bc9dd61992de98ef982a340116954dee`. [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48973897785/job/150637864862), Unit tests, Visual regression and Mutation testing passed, including the [decoder shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48973897785/job/150630881416).

Both source files and all seven tests changed since the phase base match that PR head byte for byte. Integrating the restored linear tip with that main via `git merge-tree` also produced an identical `gates/` tree to the PR head. Fresh hosted checks are still required for landing.
