# Plants of phase 4

- base: `34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346`
- command: `pnpm run gate:plants -- --affected 34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346 --list`
- exit: `0`

```text
$ node gates/bin/plants.ts -- --affected 34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346 --list
note: affected: every plant, by gates/bin/plants.ts (shared gate source)
plants: affected since 34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346: 335 of 335 plants selected, none judged (--list)
```

The shared gate on integrated main selected every plant. The full [required run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49095603421) passed Plants.
