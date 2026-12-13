# Catalog host verification

Each hosted job checked out `ccf239e5dfd54e2d27bb011dc3f5f47aac3be1a2` before Storybook registration. Typecheck, code lint and test lint passed. The host preflight found `storybook/test/unit/browser/workflow-studio.test.ts` once under `storybook-browser (chromium)` in both the normal and Mutation configurations. [Static checks and host preflight](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46649390243/job/142649164926)

All 48 in-process Chromium tests and all three packaged browser tests passed. The packaged catalog case exercised real comparison dismissal and verified the strict CSP result. [Browser checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46649390243/job/142649165543)

`pnpm run gate:mutation -- --base b11caa3e089edda94896b30014c112947297a57b --files storybook/stories/workflow-studio-catalog-upgrades.ts` passed. The ordinary gate checked 209 changed-line mutants with zero survivors, zero timeouts and zero equivalence records. It reported 50 compile errors under its existing disposition. [Ordinary Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46649390243/job/142649165637)
