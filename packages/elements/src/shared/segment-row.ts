// A segment's place in its row of a joined group (076 T011; reviews/conflict-decisions.md decision 3): the
// interface leaves ocelle-segment.ts so segmented-choice imports shared infrastructure instead of a component's
// private module (R6). Surface-neutral, as before.

/**
 * A segment's place in its row of a joined group: whether it starts the row and whether it ends it. Not surface.
 *
 * @internal
 */
export interface Row {
  readonly start: boolean;
  readonly end: boolean;
}