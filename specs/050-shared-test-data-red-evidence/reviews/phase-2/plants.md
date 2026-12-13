# Plants of phase 2

- base: 6f1dd91cf703d089f3188d32a0d40de9835be9b8
- command: pnpm run gate:plants -- --affected 79332c974383ea90fbbbec684709cd66e4b934d4 --list
- exit: 0

The affected selection covers the complete registry. The [standing decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf) assigns that judgment to the required hosted Plants run.

```text
$ node gates/bin/plants.ts -- --affected 79332c974383ea90fbbbec684709cd66e4b934d4 --list
note: affected: every plant, by gates/bin/story-evidence.ts (shared gate source)
plants: affected since 79332c974383ea90fbbbec684709cd66e4b934d4: 335 of 335 plants selected, none judged (--list)
```
