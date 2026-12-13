# Plants of phase 1

- base: b8afb1dd604c7ae3d5db9d18e76ff8d0187738de
- command: pnpm run gate:plants -- --affected b8afb1dd604c7ae3d5db9d18e76ff8d0187738de --list
- exit: 0

The affected selector returned the whole registry. The [standing CI-first decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf) leaves that full run to the required hosted Plants check. The local list judged no plants.
The round 1, round 2 and round 2 replay follow-up fix runs returned the same selection and exit.


The main integration added nine plants and changed the first triggering path. The current [hosted judgment](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49002028189/job/150729735540) passed.

```text
$ node gates/bin/plants.ts -- --affected b8afb1dd604c7ae3d5db9d18e76ff8d0187738de --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since b8afb1dd604c7ae3d5db9d18e76ff8d0187738de: 335 of 335 plants selected, none judged (--list)
```
