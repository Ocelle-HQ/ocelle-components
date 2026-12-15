# Plants of phase 2

- base: 63f6e1c80333be85bfba443d02bdaf6700cf9388
- command: `pnpm run gate:plants -- --affected 63f6e1c80333be85bfba443d02bdaf6700cf9388 --list`
- exit: 0

The integrated main changes select all 335 plants. The local list judges none. Hosted Plants remains required.

```text
$ node gates/bin/plants.ts -- --affected 63f6e1c80333be85bfba443d02bdaf6700cf9388 --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since 63f6e1c80333be85bfba443d02bdaf6700cf9388: 335 of 335 plants selected, none judged (--list)
```
