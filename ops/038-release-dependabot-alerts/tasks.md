# Tasks — Pre-release Dependabot dispositions

## Phase 1: Verify and resolve the three pre-release alerts

- [ ] T001 [US1] Capture the base lockfile paths and preflight exact patched candidates in a scratch checkout. Use the existing lint and mutation checks to decide whether the `minimatch` override is compatible. Prerequisites: none. Writes: no repository files.
- [ ] T002 [US1] Add the defensive dependency-resolution regression test first. Prove an assertion-level failure on the affected base resolution with the phase red script. Prerequisite: T001. Writes: `gates/test/release-dependabot.test.ts`.
- [ ] T003 [US1] Apply the narrow exact patched resolutions that pass preflight, regenerate the lockfile and prove the test green. Preserve the development-only exposure of any documented remaining version. Prerequisite: T002. Writes: `pnpm-workspace.yaml`, `pnpm-lock.yaml`, and `package.json` only if a compatible root parent update is needed.
- [ ] T004 [US1] Verify frozen install, Pins, lint, test lint, typecheck, mutation fixtures, production dependency graph and all three pack archives. Record the alert-specific dispositions, tested dependency paths, exact verification results and post-integration release check. Prerequisite: T003. Writes: `ops/038-release-dependabot-alerts/disposition.md`.
- [ ] T005 [US1] Complete the phase evidence and run the required affected Plants command. Prerequisite: T004. Writes: `ops/038-release-dependabot-alerts/tasks.md` and the standard script records `ops/038-release-dependabot-alerts/reviews/phase-1/base.sha`, `ops/038-release-dependabot-alerts/reviews/phase-1/red-commits`, `ops/038-release-dependabot-alerts/reviews/phase-1/red-phase.log`, `ops/038-release-dependabot-alerts/reviews/phase-1/plants.md`.
