# T004 hosted build, CSP and browser evidence

The advisory Content security and browser job completed on the exact archived subject `038e1c7de92566328969d9a4ebf94b1b73cf65a1`, tree `1e499a70b581a9a85c970d48e2100b8b314ca66e`, against main `bba4a28db59585c8eebb9ee4ab8c306666359428`. GitHub recorded push run `47492975389`, attempt 1, for carrier `4c83aec60aaad9d3289b75b90fad9407b8baff62` and workflow blob `dd58eef4725a0738d42d89ac5cf37c48a6cf1a96`. The job's checkout log separately identifies the carrier and detached subject. The exact build, CSP scan, browser run, final live-ref check, evidence sealing and upload succeeded. [Official job and steps](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47492975389/job/145589681194)

Tokens, Styles and Elements completed the stock package build. The stock CSP gate checked 94 files with no findings. The browser receipt records 12 passes across the two named files. [Bounded excerpt of official job log](t004-hosted-csp-raw/official-log-excerpt.txt)

| Hosted project | Stock test file | Passed |
| --- | --- | ---: |
| `elements-browser` | `packages/elements/test/browser/app-shell.test.ts` | 4 |
| `elements (chromium)` | `packages/elements/test/top-bar.test.ts` | 8 |

The app-shell cases cover built strict-CSP resizing, real drawer dismissal and skip-focus transfer, and separator behavior in three display modes. The top-bar cases include native click, Enter and Space, controlled expansion, fallback naming and the 320 px target. The separate local 15-case receipt also includes three app-shell-actions cases and its own built output hashes. [Exact hosted case names](t004-hosted-csp-raw/browser-inventory.json) · [Local 15-case receipt](t004-current-menu-actions-csp.md)

The successful pinned upload action in step 11 recorded artifact `15921841065`, 2,192 bytes and SHA-256 `b480959c9618e7d35908335c6fda47aad6f87d81dec33a56a0ad72eb0827b51d`. The immutable artifact record supplied the same run, carrier, name, size and digest as the official uploader log. The downloaded ZIP matched byte for byte by digest, contained exactly the six expected entries, and all five producer checksums passed. The built-inputs record matches the subject's Git tree entries. The decoded original job log SHA-256 is `dbfefa4700278698731e059590de5b96dc65b649645cfb2562ffaed78a1d2f7a`. The browser inventory SHA-256 is `78f92bca0004e9b79a8b302fbe7281464e25361731d873ae429899b7e26ba18d`. [GitHub artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47492975389/artifacts/15921841065) · [Retained original ZIP](t004-hosted-csp-raw/official-receipt.zip) · [Verified member checksums](t004-hosted-csp-raw/SHA256SUMS)

This receipt covers the completed advisory build, CSP and browser job. Exact full Storybook Visual on Docker and Podman remains the outstanding T004 evidence. Independent phase review and required CI on the eventual landing candidate remain open.
