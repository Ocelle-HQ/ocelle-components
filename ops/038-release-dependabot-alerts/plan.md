# Implementation Plan: Pre-release Dependabot dispositions

## Technical Context

The pinned tools are Node 26.13.0 and pnpm 12.16.1. Input evidence is recorded in [triage 047](../../triage/047-release-dependabot-alerts.md). The root development toolchain currently resolves `qs@6.15.1` through Stryker's initializer dependency and `minimatch@10.2.6` through ESLint and Stryker.

## Constitution Check

Keep the existing package exports and release process. Use exact versions and a regenerated frozen lockfile. Preserve the release-age requirement, permissions for install scripts and every required gate. Commit the defensive resolution test and demonstrate its assertion failure before changing the workspace resolution. Use the existing lint and mutation fixtures to check compatibility.

## Change and test approach

1. Capture the base workspace's recursive lockfile-only dependency output for `pnpm why` and `pnpm list --prod`, using structured output. Identify every requesting parent and version. In an isolated scratch checkout, assess narrow exact overrides and run the compatibility checks before deciding whether to fix all `minimatch` requesters. No changes from the scratch checkout enter the branch.
2. Add the test in `gates/test/release-dependabot.test.ts` with the existing `gates` Vitest project. Use observable lockfile resolution data, without depending on network requests or synthesizing vulnerable input. Check that the `qs` development resolution is present and fixed across both advisories, and that neither package is in the production graph. When the preflight shows all `minimatch` requesters can upgrade safely, require the patched resolution too. Capture the affected-version assertion failures under `red.sh`.
3. Prefer exact parent-scoped entries in `pnpm-workspace.yaml` and regenerate `pnpm-lock.yaml` with pinned pnpm. Amend an exact root pin in `package.json` only if a narrow compatible parent update is necessary. Limit changes to known asking paths, retain the supply-chain policies, and check that unrelated resolutions have not drifted. Record any path that still uses an affected version and why a safe migration requires later work.
4. Keep release evidence in `ops/038-release-dependabot-alerts/disposition.md`. List the alert IDs, versions, requesting paths, shipping and reachability evidence, checks, and any documented acceptance. Identify the final release candidate checks that need repeating after integration with #11.

## Verification

- Run `pnpm install --frozen-lockfile`, `pnpm run gate:pins`, `pnpm run gate:lint`, `pnpm run gate:test-lint`, and typecheck. Exercise the phase regression test and existing mutation integration fixtures with `pnpm exec vitest run --project gates-integration gates/test/integration/mutation.test.ts`. Preserve the existing mutation selection, passing fixture and finding-bearing fixture outcomes. Compare the same checks on the baseline and candidate when evaluating a major override.
- Build with `pnpm --filter "./packages/*" -r build`. Pack each named package to a scratch directory with `pnpm --filter @ocelle/<name> pack --pack-destination <scratch>`. Check the package inventories against the base, inspect all packed manifests for runtime and bundled dependencies, and inspect the built elements bundle and its source map where available. Record the results alongside the recursive production-only lock graph.
- Run the phase's standard red/green replay and affected Plants step. Required checks run on the landing candidate. Recheck the merged release candidate's dependency graph and pack inventories before the tag.
