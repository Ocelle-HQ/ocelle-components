# Phase 3 Mutation

- Phase base `1c57ea49e366c701ea7f1e72d8c44c4ce143b26d`
- Tested candidate `828af9d81e2294ca19ea854c79b21f6e4545c549`
- Host owner `storybook/test/unit/browser/anchored-popover.test.ts` in `storybook-browser`

The host preflight verified the ordinary mutation discovery and exact retained test owner. The unsharded changed-host run exercised the whole shared source file.

```text
pnpm run gate:mutation -- --base 1c57ea49e366c701ea7f1e72d8c44c4ce143b26d --files storybook/stories/anchored-popover.ts
mutation: 47 mutants on the changed lines of 1 file, none survived; 0 timeouts, 12 compile errors, 0 zero-mutant entries; 0 equivalent records
```

The ordinary Phase 3 host command exited 0. [Host preflight, exact scope and Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46474017506/job/142043198602)

The standard live PR gate passed all 16 ordinary shards on tested merge `ebf604fadc775ab83ea24b22faf3a8441e5eb88b`. [Ordinary Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142078801785)

| Shard | Result | Job seconds |
| --- | --- | ---: |
| `packages/elements/src/ocelle-anchored-popover.ts:391-419,storybook/stories/anchor...` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762705) | 3792 |
| `packages/elements/src/ocelle-anchored-popover.ts:61-90, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762824) | 3602 |
| `packages/elements/src/anchored-popover-placement.ts:31-50,packages/elements/src/i...` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762664) | 2026 |
| `packages/elements/src/ocelle-anchored-popover.ts:241-270, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762755) | 2018 |
| `packages/elements/src/ocelle-anchored-popover.ts:361-390, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762690) | 2010 |
| `packages/elements/src/ocelle-anchored-popover.ts:331-360, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762635) | 2005 |
| `packages/elements/src/ocelle-anchored-popover.ts:211-240, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762723) | 1990 |
| `packages/elements/src/ocelle-anchored-popover.ts:31-60, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762488) | 1982 |
| `packages/elements/src/ocelle-anchored-popover.ts:181-210, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762831) | 1970 |
| `packages/elements/src/ocelle-anchored-popover.ts:271-300, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762662) | 1960 |
| `packages/elements/src/anchored-popover-placement.ts:1-30, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762778) | 1934 |
| `packages/elements/src/ocelle-anchored-popover.ts:301-330, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762733) | 1916 |
| `packages/elements/src/ocelle-anchored-popover.ts:121-150, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762693) | 1888 |
| `packages/elements/src/ocelle-anchored-popover.ts:151-180, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762833) | 1874 |
| `packages/elements/src/ocelle-anchored-popover.ts:91-120, 30` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762553) | 1863 |
| `storybook/stories/anchored-popover.ts:31-55, 25` | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762694) | 115 |

- mutation: 73 mutants on the changed lines of 2 files, none survived; 0 timeouts, 32 compile errors, 0 zero-mutant entries; 0 equivalent records
