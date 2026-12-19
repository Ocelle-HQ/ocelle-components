# Visual + axe receipt (T024)

Date: 2026-12-14. Branch `076-ands-m01-component-architecture`, HEAD `67c5c377d` (fix: register `ocelle-icon` in the dialog and drawer entries). Baselines: `storybook/baselines/` (904 PNGs) — **not refreshed**: `git status --porcelain storybook/` is empty after both runs; the gate's `*.actual.png`/`*.diff.png` artifacts land in the gitignored `storybook/.visual/`.

## Commands, exits, summaries

| Gate | Command | Exit | Summary |
|---|---|---|---|
| typecheck | `pnpm run gate:typecheck` | 0 | `typecheck: no type error in the files of tsconfig.json` |
| manifest | `pnpm run gate:manifest` | 0 | `manifest: 53 elements checked, no finding` |
| visual (auto) | `pnpm run gate:visual` | 2 | `visual: could not run: the image cannot be obtained: See 'podman buildx --help'` — environment, see below |
| visual (podman), pre-fix | `env -u CI -u GITHUB_ACTIONS node gates/bin/visual.ts --engine podman` | 1 | `visual: 28 findings in 904 story-themes (podman only: no cross-engine comparison)` — regression, resolved by `67c5c377d` |
| visual (podman), post-fix | `env -u CI -u GITHUB_ACTIONS node gates/bin/visual.ts --engine podman` | 0 | `visual: 904 captures match their baselines (podman only: no cross-engine comparison)` |
| axe | `pnpm run gate:axe` | 0 | `axe: 904 story-theme runs, 0 serious or critical; 132 notes (0 incomplete, 132 excepted)` |

The `pnpm run gate:visual` auto run cannot pass on this host: `CI=true` makes `auto` resolve to both engines, and `/usr/bin/docker` is the podman-docker shim, whose `buildx imagetools inspect --raw` (the docker-family pin check) fails with `unknown flag: --raw`. The podman engine's pin check uses skopeo (present) and the registry is reachable, so the gate runs under `--engine podman` with `CI`/`GITHUB_ACTIONS` unset — one engine, no cross-engine comparison, as the summary states.

## Pre-fix findings (regression, fixed in `67c5c377d`)

The 28 pre-fix findings were all the overlay-based elements (`ocelle-dialog`, `ocelle-drawer`): 14 stories × light+dark. Pixel measurement of `elements-ocelle-dialog--default.light` (baseline vs `.actual`): same size 1280×800, **64 differing pixels** in an 11×12 box at (935,332)–(946,343) — the close button's × glyph: baseline paints the glyph, the capture paints plain panel background. Cause: the migrated `src/shared/overlay.ts` dropped the baseline's side-effect `import "./ocelle-icon.ts";` (076 T011 moved registration to the root barrel), so importing only `ocelle-dialog.js`/`ocelle-drawer.js` left `<ocelle-icon name="close">` undefined — an FR-013 side-effect-semantics change for those two entries. `67c5c377d` restores the registration from the dialog and drawer entries (top-bar pattern); the post-fix run above matches all 904 baselines with no new findings.