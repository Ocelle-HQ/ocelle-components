# T028 — Storybook story index comparison (FR-010, US4-1)

- Command: `pnpm run gate:storybook-build` on HEAD `9f11c1693` (exit 0, "storybook-build: built 452 stories").
- Comparison: `storybook/dist/index.json` entries (`id`, `title`, `name`, `type`) sorted by id against `reviews/baseline/story-index.json` sorted by id: 452 entries on both sides, `diff` empty — identical.
- Story ids derive from untouched titles, so the co-location move (stories next to their elements under `src/components/<layer>/<tag>/`) left the id set, counts and variants unchanged.