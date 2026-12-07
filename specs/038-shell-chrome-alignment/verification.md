# Shell chrome alignment verification

## Approved phase evidence

- Phase 1 removed the lower rule from the top bar and preserved the pane separator. The original, final-on-base and passing head evidence covers the menu and host actions, normal themes and forced colours. The capture manifest records the pinned browser output. [Phase 1 receipts](reviews/phase-1/t004-receipts.md) · [Capture](reviews/phase-1/capture.md) · [Independent review](reviews/phase-1/round-1.md)
- Phase 2 added `divider-at-end` for a populated vertical personal rail. Browser checks cover both destination groups, empty-group behavior, horizontal rendering, focus through orientation changes, and forced-colour divider pixels. The folded phase replay and stock Plants evidence are archived. [Independent review](reviews/phase-2/round-2.md) · [Plants](reviews/phase-2/plants.md) · [Folded replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47682520464)
- Phase 3 added the optional `brand-accessory` slot to the top bar and app shell. Its direct, projected, wide and 320 CSS px tests cover the full accessible product name, one visible badge, keyboard operation and unclipped focus. The built fixture exercises the menu and Settings under strict CSP. The signed mutation correction catches a populated badge beside an empty assignment. [Independent review](reviews/phase-3/round-1.md) · [Replay and gate evidence](reviews/phase-3/t015-evidence.md) · [Signed archive](https://github.com/Ocelle-HQ/ocelle-components/commit/0fd7160d65dd73e6f9a9f47421865da5467e35a8)

## Landing evidence to record

The landing review records the exact candidate and pinned main revision. It covers the three integrated phase replays, current Storybook and capture inventories, built CSP and Axe, generated manifest and all ten overlay outcomes, Mutation, affected Plants, and required CI on the exact GitHub merge revision. The closing issue is verified after GitHub records the merge.
