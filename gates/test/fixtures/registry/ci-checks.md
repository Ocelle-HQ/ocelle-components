# Registry fixture CI contract

## Required checks

Gate IDs: 19
Required check names: 20

| Check | Job id | Job runs | Checkout and limits |
| :--- | :---: | ---: | --- |
| Typecheck | `typecheck` | Describe the command | |
| Code lint | `lint` | Describe the command | |
| Style lint | `style-lint` | Describe the command | |
| Unit tests | `unit-tests` | Describe the command | |
| Test lint | `test-lint` | Describe the command | |
| Mutation testing | `mutation` | Describe the command | |
| Content security | `csp` | Describe the command | |
| Prefix | `prefix` | Describe the command | |
| Story config copies | `config-copies` | Describe the command | |
| Install and pins | `pins` | Describe the command | |
| Sign-off | `signoff` | `inputs.base \|\| github.event.pull_request.base.sha` | |
| Contrast | `contrast` | Describe the command | |
| Brand rules | `brand-rules` | Describe the command | |
| Custom-elements manifest | `manifest` | Describe the command | |
| Storybook build | `storybook-build` | Describe the command | |
| Visual regression | `visual` | Describe the command | |
| Accessibility | `axe` | Describe the command | |
| Sandbox paths | `sandbox-paths` | Describe the command | |
| Architecture | `architecture` | Describe the command | |
| Plants | `plants` | Describe the command | |

## Helper jobs

These jobs support the required checks.

| Job id | Runs | Checkout and limits |
| --- | --- | --- |
| `mutation-plan` | Describe the command | |
| `mutation-shard` | Describe the command | |
| `plants-plan` | Describe the command | |
| `plants-shard` | Describe the command | |

## Historical notes

Gate IDs: 11
Required check names: 12
