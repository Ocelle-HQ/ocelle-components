# T004 inherited shell behavior and content security

The local checks ran on exact head `038e1c7de92566328969d9a4ebf94b1b73cf65a1`, tree `1e499a70b581a9a85c970d48e2100b8b314ca66e`, with Node 26.13.0, pnpm 12.16.1 and system Chromium 156.0.8078.79. Both native reports show success and all 15 expected cases passed. The project names in stdout match the native file and case inventories. [Raw output and digests](t004-menu-csp-raw/SHA256SUMS)

| Project | Test file | Result |
| --- | --- | --- |
| elements (chromium) | `packages/elements/test/top-bar.test.ts` | 8 passed, including menu click, Enter and Space, controlled expansion, fallback name, 320 px target size, and the three divider modes. |
| elements (chromium) | `packages/elements/test/app-shell-actions.test.ts` | 3 passed, including projection and one keyboard activation of the named icon action. |
| elements-browser | `packages/elements/test/browser/app-shell.test.ts` | 4 passed, including built drawer opening, Escape focus return, skip focus transfer, and separator checks in light, dark and forced colours. All four cases require the fixture's clean strict-policy observation. |

The stock package build and CSP scan both exited zero. The scanner reported 94 files checked and no finding. The fresh output inventory contains 87 files from Elements, two from Styles and five from Tokens, with one digest per unique selected path. [Built output inventory](t004-menu-csp-raw/dist.sha256) · [Stock scanner output](t004-menu-csp-raw/scanner.stdout)

All stage disk and memory admissions passed. The supervisor observed a minimum of 2,694,033,408 free bytes over 227 samples. Package cache metadata matched before and after the run. The supervisor drained its processes, cleanup exited zero and the private checkout and runtime directory were removed.

This supplies the local inherited browser and strict CSP receipts for T004. The exact local canonical replay and deletion-only Mutation result are recorded separately. Required hosted CI, including Plants, and Visual on both required engines remain pending.
