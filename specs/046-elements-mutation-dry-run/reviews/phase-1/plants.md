# Plants of phase 1

- base: 98ed8a6abfd2d543958641118ea05e2fb027ec77
- command: `pnpm run gate:plants -- --affected 98ed8a6abfd2d543958641118ea05e2fb027ec77 --list`
- exit: 0
- result: selection only, repeated for phase 1 round 3. The workflow change selects every plant. Full hosted Plants is required under the standing CI-first decision in [op 022](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md). No plant was judged locally by this command.

```text
$ node gates/bin/plants.ts -- --affected 98ed8a6abfd2d543958641118ea05e2fb027ec77 --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since 98ed8a6abfd2d543958641118ea05e2fb027ec77: 326 of 326 plants selected, none judged (--list)
```
