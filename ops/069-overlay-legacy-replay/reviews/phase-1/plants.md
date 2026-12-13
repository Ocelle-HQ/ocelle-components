# Affected Plants

- base: 644ba9ea7862d21700b192f2b531c1af77569d08
- command: pnpm run gate:plants -- --affected 644ba9ea7862d21700b192f2b531c1af77569d08 --list
- exit: 0

The [standing decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md) assigns the full judgment to required hosted Plants. The earlier list selected 326 plants before integration.

```text
$ node gates/bin/plants.ts -- --affected 644ba9ea7862d21700b192f2b531c1af77569d08 --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since 644ba9ea7862d21700b192f2b531c1af77569d08: 335 of 335 plants selected, none judged (--list)
```
