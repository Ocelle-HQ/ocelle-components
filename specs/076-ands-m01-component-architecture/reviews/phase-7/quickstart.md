# T035 quickstart validation (US5)

`quickstart.md` checked section by section against the repository and this mission's receipts; no gate was run for
this record beyond the suite receipts it cites.

| Section | Claim | Evidence |
| --- | --- | --- |
| Prerequisites | pinned Node/pnpm, `playwright install chromium`, a container engine for visual | `.node-version`, `pnpm-workspace.yaml`; the engine claim holds - this machine has neither docker nor podman, so the visual-only steps are CI steps here |
| 1 | `gate:architecture` exit 0, no exemptions; `gate:plants` judges the architecture plants | T017/T019 receipts; the suite run on the landing candidate keeps both green (`reviews/phase-5/suite.md`) |
| 2 | manifest gate green; packed `dist/` list and export map only intended moves; forced-colours block sets identical; static gates green | T021, T022, T023 receipts; suite run: `gate:manifest`, `gate:typecheck`, `gate:lint`, `gate:style-lint`, `gate:test-lint` all `exit=0` |
| 3 | unit inventory unchanged; csp/prefix/contrast/brand-rules green; story IDs and counts identical; visual passes against pre-migration baselines; axe | T024 receipts; suite run: the four static gates green, `gate:storybook-build` built 452 stories (T028 comparison); the 9 unit reds are the container-engine and local-rasterization attributions in `suite.md`, none a baseline refresh - `git status` never showed a touched baseline |
| 4 | mutation `--base 587e2c3b9`; rename-delta plant proves moved-file detection | T025 receipts (capped rerun); the rename-delta plant is judged in the suite plants run |
| 5 | pins, config-copies, sandbox-paths, signoff over `587e2c3b9..HEAD`; PR carries the evidence package and the operator merges | suite run: all four `exit=0`, signoff over 34 commits; `reviews/pr-body.md` is the package; the PR is not merged without operator approval |
| Negative | R7 on a removed public type export; R3 on an atom importing a molecule; `differs` on a refreshed baseline | the architecture fail plants and the visual `differs` plant cover all three; they are plants, so they are judged inside `gate:plants`, not run by hand |

Two corrections carried into the record, both already reflected in the tree:

- The visual and axe steps need a container engine; on a machine without one they are attribution-only (CI runs them
  under docker), which `suite.md` and the PR body state explicitly rather than pretending a local green.
- The mutation base is `587e2c3b9` post-#145; `f99bd33fc` stays triage-time evidence only (IR-005), as §4 says.