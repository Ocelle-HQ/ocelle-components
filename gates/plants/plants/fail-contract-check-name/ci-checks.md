# Matching CI contract fixture

## Required checks

Gate IDs: 19
Required check names: 20

| Check | Job id | Job runs | Checkout and limits |
| --- | --- | --- | --- |
| Types checked | `typecheck` | `pnpm run gate:typecheck` | |
| Code lint | `lint` | `pnpm run gate:lint` | |
| Style lint | `style-lint` | `pnpm run gate:style-lint` | |
| Unit tests | `unit-tests` | `pnpm run gate:unit-tests` | |
| Test lint | `test-lint` | `pnpm run gate:test-lint` | |
| Mutation testing | `mutation` | `pnpm run gate:mutation -- --base <sha>` | |
| Content security | `csp` | `pnpm run gate:csp` | |
| Prefix | `prefix` | `pnpm run gate:prefix` | |
| Story config copies | `config-copies` | `pnpm run gate:config-copies` | |
| Install and pins | `pins` | `pnpm run gate:pins` | |
| Sign-off | `signoff` | `pnpm run gate:signoff -- --range <base>..<head>` | |
| Contrast | `contrast` | `pnpm run gate:contrast` | |
| Brand rules | `brand-rules` | `pnpm run gate:brand-rules` | |
| Custom-elements manifest | `manifest` | `pnpm run gate:manifest` | |
| Storybook build | `storybook-build` | `pnpm run gate:storybook-build` | |
| Visual regression | `visual` | `pnpm run gate:visual -- --engine both` | |
| Accessibility | `axe` | `pnpm run gate:axe` | |
| Sandbox paths | `sandbox-paths` | `pnpm run gate:sandbox-paths` | |
| Architecture | `architecture` | `pnpm run gate:architecture` | |
| Plants | `plants` | Plants verdict | |

## Helper jobs

| Job id | Runs | Checkout and limits |
| --- | --- | --- |
| `mutation-plan` | Supports its verdict | |
| `mutation-shard` | Supports its verdict | |
| `plants-plan` | Supports its verdict | |
| `plants-shard` | Supports its verdict | |
