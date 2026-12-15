# Settings dialog phase 1 verification

- Base `a3c0b349bda7d3a3a0c88fb155e4041074cbafac` integrates the folded tasks with main.
- The temporary strict-CSP harness built the external module and stylesheet at scaffold `8823b5d010b44bc4e4ad30e083fadfa188fadc54`. The named opener showed the Settings modal and the policy log stayed clean.
- Red `9255a46ae63c468d8f50a72cb50d8f7070eb23c9` reached the missing current destination and missing Appearance link after mounting. See [the recorded failures](red-phase.log). The phase replay checks these assertions against the scaffold.
- Green `f137bc85d821537a232008c9f7a73ff6df9ea012` passed both tests with `pnpm exec vitest run settings-dialog.test.ts`. The built aggregate and external assets passed the strict CSP check. At 1200 × 480, Page Down advanced the detail pane and End exposed the last paragraph. Tabbing to Group 17 scrolled navigation independently, with the same panel, header and Close bounds throughout.
- After extracting the strict CSP mount at `2e6a56fd4af64c16f3dff9637f33e64ba3cb4412`, both focused browser suites passed again, as did Typecheck, test lint (673 files) and focused ESLint. The external stylesheet separately passed Stylelint. The extracted mount is used by the built browser suite, outside the in-process Mutation project.

## Host preflight

```text
node tooling/speckit/bin/component-preflight.ts host --source storybook/stories/settings-dialog.ts --test storybook/test/unit/browser/settings-dialog.test.ts --project storybook-browser
{"source":"storybook/stories/settings-dialog.ts","test":"storybook/test/unit/browser/settings-dialog.test.ts","project":"storybook-browser","normalVitestConfig":"vitest.config.ts","strykerConfig":"stryker.config.json","mutationVitestConfig":"vitest.mutation.config.ts","normalProjects":["storybook-browser (chromium)"],"mutationProjects":["storybook-browser (chromium)"],"mutationEvidence":"required"}
```

## Scoped Mutation

Started on `c07e69cb7fd68465c123557b9dd5645f133aadda` for `storybook/stories/settings-dialog.ts` lines 1–85 against the phase base. The only change through `f137bc85d` was the external CSS grid sizing rule. The TypeScript module and its in-process consumer were identical. The scoped command exited 0 with 40 killed and 12 compile errors. No mutant survived or timed out.

```text
pnpm run gate:mutation -- --base a3c0b349bda7d3a3a0c88fb155e4041074cbafac --files storybook/stories/settings-dialog.ts
$ node gates/bin/mutation.ts -- --base a3c0b349bda7d3a3a0c88fb155e4041074cbafac --files storybook/stories/settings-dialog.ts
mutation: initial test run (stryker.config.json): passed; 7066 tests; 268386 ms
storybook/stories/settings-dialog.ts:15: mutation: compile-error: BlockStatement: replaced by {}
storybook/stories/settings-dialog.ts:22: mutation: compile-error: BlockStatement: replaced by {}
storybook/stories/settings-dialog.ts:36: mutation: compile-error: BlockStatement: replaced by {}
storybook/stories/settings-dialog.ts:39: mutation: compile-error: StringLiteral: replaced by ""
storybook/stories/settings-dialog.ts:49: mutation: compile-error: ConditionalExpression: replaced by true
storybook/stories/settings-dialog.ts:49: mutation: compile-error: ConditionalExpression: replaced by false
storybook/stories/settings-dialog.ts:57: mutation: compile-error: BlockStatement: replaced by {}
storybook/stories/settings-dialog.ts:58: mutation: compile-error: StringLiteral: replaced by ""
storybook/stories/settings-dialog.ts:70: mutation: compile-error: ArrayDeclaration: replaced by ["Stryker was here"]
storybook/stories/settings-dialog.ts:71: mutation: compile-error: ArrowFunction: replaced by () => undefined
storybook/stories/settings-dialog.ts:78: mutation: compile-error: ArrowFunction: replaced by () => undefined
storybook/stories/settings-dialog.ts:80: mutation: compile-error: CallExpression: replaced by ;
mutation: 52 mutants on the changed lines of 1 file, none survived; 0 timeouts, 12 compile errors, 0 zero-mutant entries; 0 equivalent records
```

Repeating the same command against the same phase base at `f618a1de1a0f56161703bcabf33cdd04750755df` after switching to a lazy module glob gave the same 52 outcomes, including the same 12 compile errors by line and replacement. The 7,066-test baseline passed in 276,610 ms. The command exited 0.

## Final replay

On the base, the initial static import could not resolve the absent module. The first dynamic import version failed on the presence check instead of the original navigation assertion. At `0eeb785e5877f8e3ea492b1fde990d3e04b06560`, both suites observe the actual fixture even before the host assets exist. With assets present, both still mount and assert the open modal before checking navigation. Both original failures were reproduced against the base and scaffold and both suites passed on the head. See [the replay record](tdd-check.json). The focused browser run, host preflight, Typecheck, test lint and ESLint all passed. Only test files changed after the second scoped Mutation run. The reviewer checks Mutation against the review candidate.
