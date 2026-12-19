# T021 — Custom-elements manifest regeneration (FR-014, SC-004)

- Regeneration: `pnpm run manifest` in `packages/elements` (node scripts/manifest.ts) on HEAD `c3811e1de`.
- Result: `git diff -- packages/elements/custom-elements.json` empty — the committed manifest regenerates byte-identical.
- Versus the pre-migration manifest (`git show 587e2c3b9:packages/elements/custom-elements.json`, the reconciled mission base): `diff` empty — byte-identical, including module paths (manifest module paths are dist-based and the flat dist surface never moved; T007 kept the config in step through the waves).
- Every manifest module path resolves to a shipped file: `pnpm run gate:manifest` green (53 elements, no finding) at the same revision.