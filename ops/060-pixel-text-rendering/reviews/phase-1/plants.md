# Plants of phase 1

- Base `9ce84b48acf6a51aec53f4437cb64c7e022961e0`
- `node gates/bin/plants.ts --affected 9ce84b48acf6a51aec53f4437cb64c7e022961e0 --list` exited 0. `vitest.config.ts` selects the full inventory on this base. It judged no Plants under the standing CI-first policy. [CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)
- `pnpm run gate:mutation -- --base 9ce84b48acf6a51aec53f4437cb64c7e022961e0 --plan` exited 0 with zero changed-source shards. The required hosted Mutation path and normal launch settings remain in effect.

```text
note: affected: every plant, by vitest.config.ts (not mapped)
plants: affected since 9ce84b48acf6a51aec53f4437cb64c7e022961e0: 326 of 326 plants selected, none judged (--list)
```
