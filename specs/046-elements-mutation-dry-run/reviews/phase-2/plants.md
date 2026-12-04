# Phase 2 affected Plants

- base: 0a5f512035572e51ea41f25b8160fe6c4a40ae61
- command: `pnpm run gate:plants -- --affected 0a5f512035572e51ea41f25b8160fe6c4a40ae61 --list`
- exit: 0
- result: selection only on the folded phase base and integrated main. The advisory workflow change selects all 326 plants. The listing judged zero. Full hosted Plants remains required under the standing CI-first decision. [Operator decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md)

```text
$ node gates/bin/plants.ts -- --affected 0a5f512035572e51ea41f25b8160fe6c4a40ae61 --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since 0a5f512035572e51ea41f25b8160fe6c4a40ae61: 326 of 326 plants selected, none judged (--list)
```

For the hosted correction at `91b06296`, the affected list used the recorded Phase 2 base `0a5f512035572e51ea41f25b8160fe6c4a40ae61`. It selected 326 plants and judged none. The full hosted Plants judgment is pending.
