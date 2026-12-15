# Plants of phase 1

- base: 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b
- command: `pnpm run gate:plants -- --affected 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b --list`
- exit: 0

The integrated main changes select all 335 plants. The local list judges none. Hosted Plants remains required.

```text
$ node gates/bin/plants.ts -- --affected 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b: 335 of 335 plants selected, none judged (--list)
```
