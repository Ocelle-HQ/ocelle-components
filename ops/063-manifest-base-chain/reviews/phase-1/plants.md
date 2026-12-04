# Plants of phase 1

- base: 4582d16e11fff0e7b7395e341cd09c165d51f25c
- command: `pnpm run gate:plants -- --affected 4582d16e11fff0e7b7395e341cd09c165d51f25c --list`
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 4582d16e11fff0e7b7395e341cd09c165d51f25c --list
note: affected: every plant, by packages/elements/custom-elements-manifest.config.mjs (not mapped)
plants: affected since 4582d16e11fff0e7b7395e341cd09c165d51f25c: 326 of 326 plants selected, none judged (--list)
```

The [standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf) leaves the full selection to the required hosted Plants check.

For fix 1, a clean scratch repository used an archive of the signed tests checkpoint and the exact fixed generator blob `5bee5dac7c93818d9081dc7a88bbac78c5ec27cb`. The runner selected the 12 Manifest cases through blank lines added to their descriptors in scratch. The diff was empty when ignoring blank lines, and a listing verified the exact 12-case selection before judgment. The command `node gates/bin/plants.ts --root <scratch> --affected HEAD` exited 0.

```text
plants: affected since HEAD: 12 of 326 plants judged, every plant as expected; not the Plants check
```

For fix 2, the folded-base listing above was re-run and matched exactly. A disposable repository used the signed fix-2 test tree and the exact corrected writer blob `7bd48caaf64d3dc6d8c25843d78172442aa9ea46` plus its CLI configuration. Only the 12 Manifest descriptors received trailing blank lines for affected selection. The diff with blank lines ignored was empty. The list selected exactly those 12 cases before the normal Plants runner judged them.

```text
plants: affected since HEAD: 12 of 326 plants judged, every plant as expected; not the Plants check
```
