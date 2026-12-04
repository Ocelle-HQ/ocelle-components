# Plants of phase 2

- base: 7ed141cbb6eae050684f428b2c236028a7543a0e
- command: `pnpm run gate:plants -- --affected 7ed141cbb6eae050684f428b2c236028a7543a0e --list`
- exit: 0
- result: selection only, repeated for the phase 2 round 1 fix. Shared mutation gate source selects every plant. Full hosted Plants remains required under the standing CI-first decision in [op 022](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md). No plant was judged locally by this command.

```text
$ node gates/bin/plants.ts -- --affected 7ed141cbb6eae050684f428b2c236028a7543a0e --list
note: affected: every plant, by gates/lib/mutation/report.ts (shared gate source)
plants: affected since 7ed141cbb6eae050684f428b2c236028a7543a0e: 326 of 326 plants selected, none judged (--list)
```
