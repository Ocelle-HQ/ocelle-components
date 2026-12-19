# T029 — Storybook sidebar grouping trade-off (operator decision presentation)

Per FR-010 / US4-2 and contract R-07, presented for the operator; baselines were never regenerated to conceal a difference.

## Situation

- Storybook 10.6.5 groups the sidebar by the story `title` hierarchy only. There is no
  title-preserving grouping API (no side panel category, no tag-based grouping that keeps
  the tree).
- Co-location moved each story file next to its element under
  `packages/elements/src/components/<layer>/<tag>/`, but story `title` values were left
  untouched (e.g. `Elements/ocelle-tooltip`), so the migrated build's story index is
  byte-identical to the pre-migration baseline: 452 stories, same ids, same counts, same
  variants (`reviews/story-index-comparison.md`).
- Consequently the sidebar navigation stays exactly as before: one flat `Elements/…`
  grouping by title path. The Atomic Design layer of a component is not visible in the
  sidebar.

## Options considered

1. **Keep navigation flat (chosen for this mission).** Zero public-surface change; story
   ids, visual baselines and the packed package stay identical (FR-010, SC-005). Cost:
   the sidebar does not expose the atoms/molecules/organisms/templates layering.
2. **Re-title stories per layer (e.g. `Atoms/…`).** Would expose layering in the sidebar
   but changes every story id: breaks the frozen story index, invalidates every visual
   baseline mapping and is a MAJOR public-surface change under Principle VII. Rejected.
3. **Upgrade Storybook for a grouping API.** Out of mission scope; the pinned toolchain
   is a contract surface (Principle II / pins gate). Rejected for 076.

## Decision requested

Accept flat navigation for mission 076 (layering documented in the inventory and in
`gates/README.md`'s architecture section instead of the sidebar), or schedule a follow-up
mission for a title-aware sidebar once a Storybook upgrade is approved.

## Decision (operator, 2026-12-19)

Option 1 accepted for mission 076 (flat navigation; layering documented in the inventory and `gates/README.md`),
**and** a follow-up mission is scheduled for a title-aware sidebar once a Storybook upgrade is approved. The
follow-up is tracked as its own issue; it stays open until the upgrade decision exists.