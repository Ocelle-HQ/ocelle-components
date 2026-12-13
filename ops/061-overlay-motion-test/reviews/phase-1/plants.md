# Plants of phase 1

- base: `1175979de0017f1adb99f4dcf78560187d310079`
- command: `pnpm run gate:plants -- --affected 1175979de0017f1adb99f4dcf78560187d310079 --list`
- exit: `0`

```text
$ node gates/bin/plants.ts -- --affected 1175979de0017f1adb99f4dcf78560187d310079 --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since 1175979de0017f1adb99f4dcf78560187d310079: 335 of 335 plants selected, none judged (--list)
```

## Comparison with integrated main

Exit 0. Hosted Plants remains required.

```text
$ node gates/bin/plants.ts -- --affected 02d2f662e907326bd79819ed232357584848d454 --list
plants: affected since 02d2f662e907326bd79819ed232357584848d454: 0 of 335 plants selected, none judged (--list)
```
