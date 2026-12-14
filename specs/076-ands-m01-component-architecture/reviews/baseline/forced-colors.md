# Forced-colours block sets (T001)

Capture: 2026-12-14, tree e4cbb83a1 (implementation baseline 587e2c3b9 + design amendments). Method: every `@media (forced-colors: active) { … }` block extracted verbatim per module.

Sets: element modules with at least one block: 33 (the `ocelle-*.ts` sections below); shared modules with blocks: control.ts, form-control.ts, overflow-region.ts, overlay.ts (4 sections below). Forced-colours scenario drivers: 14 test files (test/app-shell-reflow, test/browser/{action-row,anchored-popover}, test/commands, test/node/{brand,progress,records,selection}-pairs-check, test/node/{readme,selection-pairs}, test/scenarios/{brand-mark,card,list-detail,personal-rail}). The design names "~12 element modules no forced-colours scenario drives"; the exact subset is a design-phase judgement. This capture is a superset of T001's named set (all 33 element modules + all 4 shared), so T023's before/after per-module block-set comparison is unaffected by the subset definition.

# Forced-colours block sets (T001)

Capture: 2026-12-14, tree e4cbb83a1. Every `@media (forced-colors: active) { … }` block extracted verbatim per module.

Sets: 33 element modules with >=1 block (sections below); shared modules with blocks: control.ts, form-control.ts, overflow-region.ts, overlay.ts. Forced-colours scenario drivers: 14 test files (test/app-shell-reflow, test/browser/{action-row,anchored-popover}, test/commands, test/node/{brand,progress,records,selection}-pairs-check, test/node/{readme,selection-pairs}, test/scenarios/{brand-mark,card,list-detail,personal-rail}). The design names ~12 element modules no forced-colours scenario drives; the exact subset is a design-phase judgement — this capture is a superset of T001's named set (all 33 + all 4 shared), so T023's per-module before/after comparison is unaffected by the subset definition.

# Forced-colours block sets (T001)

Capture: 2026-12-14, tree `e4cbb83a1` (implementation baseline `587e2c3b9` + design amendments). Method: every `@media (forced-colors: active) { … }` block extracted verbatim per module.

Sets:
- Element modules with ≥1 block: 33 (the `ocelle-*.ts` sections below).
- Shared modules with blocks: `control.ts`, `form-control.ts`, `overflow-region.ts`, `overlay.ts` (4 sections below).
- Forced-colours scenario drivers: 14 test files — `test/app-shell-reflow.test.ts`, `test/browser/{action-row,anchored-popover}.test.ts`, `test/commands.test.ts`, `test/node/{brand,progress,records,selection}-pairs-check.ts`, `test/node/{readme,selection-pairs}.test.ts`, `test/scenarios/{brand-mark,card,list-detail,personal-rail}.ts`.
- The design names "~12 element modules no forced-colours scenario drives"; the exact subset is a design-phase judgement. This capture is a **superset** of T001's named set (all 33 element modules + all 4 shared), so T023's before/after per-module block-set comparison is unaffected by how the subset is defined.

Comparison anchor (T023): re-extract the same blocks after migration and compare per module, verbatim.

## packages/elements/src/ocelle-action-row.ts (1 blocks)
@media (forced-colors: active) {
        .control,
        .description,
        .tags,
        .trailing {
          color: ButtonText;
        }

        .hit {
          background-color: Canvas;
          border-color: ButtonText;
        }

        .layout.link .control,
        .layout.link .description,
        .layout.link .tags,
        .layout.link .trailing,
        .layout.link .end-text {
          color: LinkText;
        }

        .layout.link .hit {
          border-color: LinkText;
        }

        :host(:where(:not([unavailable]))) .control:where(:hover, :active) .hit {
          border-color: Highlight;
        }

        .control:focus-visible .hit {
          outline-color: Highlight;
        }

        :host([presentation="flush"]:where(:not([unavailable]))) .control:where(:hover, :active) .hit:where(:not(.record .hit)) {
          outline-style: dashed;
          outline-width: var(--ocelle-focus-width);
          outline-color: Highlight;
          outline-offset: var(--ocelle-focus-offset-inset);
        }

        :host([presentation="flush"]) .control:focus-visible .hit {
          outline-style: solid;
        }

        .record .control[href]:where(:hover, :active) .hit::before {
          position: absolute;
          inset: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset));
          border-style: dashed;
          border-width: var(--ocelle-border-width);
          border-color: Highlight;
          forced-color-adjust: none;
          content: "";
          pointer-events: none;
        }

        .bar,
        .unread-mark {
          forced-color-adjust: none;
          background-color: Highlight;
        }

        :host([unavailable]) .control,
        :host([unavailable]) .description,
        :host([unavailable]) .tags,
        :host([unavailable]) .trailing,
        :host([unavailable]) .end-text {
          color: GrayText;
        }

        :host([unavailable]) .hit {
          border-color: GrayText;
        }

        :host([unavailable]) .bar,
        :host([unavailable]) .unread-mark {
          background-color: GrayText;
        }
      }
## packages/elements/src/ocelle-anchored-popover.ts (1 blocks)
@media (forced-colors: active) {
      [part="trigger"],
      [part="trigger"]:enabled:hover,
      [part="trigger"]:enabled:active {
        border-color: ButtonText;
        background-color: ButtonFace;
        color: ButtonText;
      }

      [part="surface"] {
        border-color: CanvasText;
        background-color: Canvas;
        color: CanvasText;
      }

      [part="trigger"]:focus-visible,
      ::slotted(:focus-visible) {
        outline-color: CanvasText;
      }
    }
## packages/elements/src/ocelle-app-shell.ts (1 blocks)
@media (forced-colors: active) {
      [part="main"]:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-brand-mark.ts (1 blocks)
@media (forced-colors: active) {
      .ring {
        stroke: currentColor;
      }

      .spot {
        fill: currentColor;
      }
    }
## packages/elements/src/ocelle-breadcrumbs.ts (1 blocks)
@media (forced-colors: active) {
      a,
      a:hover {
        color: LinkText;
      }

      a:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-button.ts (1 blocks)
@media (forced-colors: active) {
        .initials-mark {
          forced-color-adjust: none;
          color: ButtonText;
        }

        .initials-text {
          background-color: ButtonFace;
        }

        .initials-mark svg {
          fill: ButtonFace;
          stroke: currentColor;
        }

        :host([disabled]) .initials-mark {
          color: GrayText;
        }

        :host([flush]) .control:where(:hover, :active) {
          outline-style: dashed;
          outline-width: var(--ocelle-focus-width);
          outline-color: Highlight;
          outline-offset: var(--ocelle-focus-offset);
        }

        :host([flush]) .control:focus-visible {
          outline-style: solid;
        }

        :host([flush][disabled]) .control {
          outline-style: none;
        }

        :host([disabled]) .control {
          color: GrayText;
          border-color: GrayText;
        }
      }
## packages/elements/src/ocelle-code-block.ts (1 blocks)
@media (forced-colors: active) {
        .code {
          color: CanvasText;
        }

        .block {
          border-color: CanvasText;
        }

        .block:focus-visible {
          outline-color: Highlight;
        }
      }
## packages/elements/src/ocelle-copy-field.ts (1 blocks)
@media (forced-colors: active) {
        .field {
          border-color: ButtonBorder;
        }

        [part="copy-control"],
        .reveal {
          border-inline-start-color: ButtonBorder;
          color: ButtonText;
        }

        [part="copy-control"]:focus-visible,
        .reveal:focus-visible,
        .field:focus-visible {
          outline-color: Highlight;
        }
      }
## packages/elements/src/ocelle-disclosure.ts (1 blocks)
@media (forced-colors: active) {
        summary.control {
          color: CanvasText;
          background-color: Canvas;
        }
      }
## packages/elements/src/ocelle-event-timeline.ts (1 blocks)
@media (forced-colors: active) {
      .marker,
      .connector {
        border-color: CanvasText;
      }
    }
## packages/elements/src/ocelle-evidence-chain.ts (1 blocks)
@media (forced-colors: active) {
      .marker,
      .connector {
        border-color: CanvasText;
      }

      .marker,
      ::slotted(ocelle-evidence-step) {
        color: CanvasText;
      }

      ::slotted(ocelle-evidence-step[variant="chip"]) {
        border-color: CanvasText;
      }
    }
## packages/elements/src/ocelle-facts.ts (1 blocks)
@media (forced-colors: active) {
      dt,
      dd {
        color: CanvasText;
      }
    }
## packages/elements/src/ocelle-form-textarea.ts (1 blocks)
@media (forced-colors: active) {
        [part="control"]:disabled {
          border-color: GrayText;
        }
      }
## packages/elements/src/ocelle-link.ts (1 blocks)
@media (forced-colors: active) {
      [part="anchor"] {
        color: LinkText;
      }

      [part="anchor"]:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-list-detail.ts (1 blocks)
@media (forced-colors: active) {
      .pane:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-nav-item.ts (1 blocks)
@media (forced-colors: active) {
      [part="link"][aria-current] {
        border-inline-start-color: Highlight;
        font-weight: var(--ocelle-font-weight-strong);
      }

      [part="link"]:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-nav-pill.ts (1 blocks)
@media (forced-colors: active) {
      a,
      a:hover,
      [aria-current="page"] {
        color: LinkText;
      }

      a:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-notice.ts (1 blocks)
@media (forced-colors: active) {
      .box {
        border: var(--ocelle-border-width) solid CanvasText;
        border-inline-start-width: var(--ocelle-bar-width);
        background-color: Canvas;
        color: CanvasText;
      }
    }
## packages/elements/src/ocelle-option.ts (1 blocks)
@media (forced-colors: active) {
        :host([aria-selected="true"])::before {
          forced-color-adjust: none;
          background: Highlight;
        }

        :host(:focus-visible)::after {
          forced-color-adjust: none;
          border-color: Highlight;
        }
      }
## packages/elements/src/ocelle-pill-tag.ts (1 blocks)
@media (forced-colors: active) {
        :host([disabled]) .control {
          color: GrayText;
          border-color: GrayText;
        }

        :host(:state(pressed):not([disabled])) .control {
          background-color: Highlight;
          color: HighlightText;
          border-color: Highlight;
        }
      }
## packages/elements/src/ocelle-progress.ts (1 blocks)
@media (forced-colors: active) {
      .track {
        outline: var(--ocelle-border-width) solid CanvasText;
        background-color: Canvas;
      }

      .fill {
        forced-color-adjust: none;
        background-color: Highlight;
        box-shadow: none;
      }
    }
## packages/elements/src/ocelle-segment.ts (1 blocks)
@media (forced-colors: active) {
        :host {
          border-color: ButtonBorder;
        }

        :host([aria-pressed="true"]:not(:state(joined))) {
          forced-color-adjust: none;
          border-color: Highlight;
          color: ButtonText;
          background: ButtonFace;
        }

        :host(:state(joined)[aria-pressed="true"])::before {
          forced-color-adjust: none;
          border-block-end-color: Highlight;
        }

        :host(:focus-visible)::after {
          forced-color-adjust: none;
          border-color: Highlight;
        }
      }
## packages/elements/src/ocelle-skip-link.ts (1 blocks)
@media (forced-colors: active) {
      button:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-status-indicator.ts (1 blocks)
@media (forced-colors: active) {
      .dot {
        forced-color-adjust: none;
        color: CanvasText;
      }
    }
## packages/elements/src/ocelle-step-indicator.ts (1 blocks)
@media (forced-colors: active) {
      .marker {
        color: CanvasText;
        border-color: CanvasText;
      }

      li[aria-current="step"] .marker {
        background: Canvas;
        color: CanvasText;
        border-color: CanvasText;
        outline-color: CanvasText;
      }
    }
## packages/elements/src/ocelle-tab-panel.ts (1 blocks)
@media (forced-colors: active) {
      :host(:focus-visible) {
        outline: var(--ocelle-focus-width) solid Highlight;
        outline-offset: var(--ocelle-focus-offset);
      }
    }
## packages/elements/src/ocelle-tab.ts (1 blocks)
@media (forced-colors: active) {
        :host([aria-selected="true"])::before {
          forced-color-adjust: none;
          border-block-end-color: Highlight;
        }

        :host(:focus-visible)::after {
          forced-color-adjust: none;
          border-color: Highlight;
        }
      }
## packages/elements/src/ocelle-timeline-event.ts (1 blocks)
@media (forced-colors: active) {
      [part="time"],
      [part="content"],
      slot[name="time"]::slotted(*) {
        color: CanvasText;
      }
    }
## packages/elements/src/ocelle-tooltip.ts (1 blocks)
@media (forced-colors: active) {
      .box {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }
    }
## packages/elements/src/ocelle-top-bar.ts (1 blocks)
@media (forced-colors: active) {
      [part="menu-button"] {
        border-color: ButtonText;
        color: ButtonText;
      }

      [part="menu-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/ocelle-workflow-canvas.ts (1 blocks)
@media (forced-colors: active) {
        .navigator, .map, .relationships, .empty, .canvas-footer, .zoom-dock {
          color: CanvasText;
          background-color: Canvas;
        }

        .control {
          border-color: ButtonText;
        }

        .zoom-dock button:disabled {
          color: GrayText;
        }

        .edge, .move-mark, .outcome-mark, .connection-preview {
          stroke: CanvasText;
        }

        .edge-arrow {
          fill: CanvasText;
        }

        .grid {
          display: none;
        }

        .command-panel {
          background-color: Canvas;
          border-color: ButtonText;
          fill: ButtonFace;
          stroke: ButtonText;
        }
      }
## packages/elements/src/ocelle-workflow-lane.ts (1 blocks)
@media (forced-colors: active) {
      :host(:not([variant="flat"])) {
        padding: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid CanvasText;
        border-radius: var(--ocelle-radius-row);
      }

      :host([variant="flat"]) .header {
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        font-variant-numeric: var(--ocelle-figures);
        letter-spacing: var(--ocelle-tracking-eyebrow);
        text-transform: uppercase;
      }
    }
## packages/elements/src/ocelle-workflow-node.ts (1 blocks)
@media (forced-colors: active) {
        :host {
          background-color: Canvas;
          color: CanvasText;
        }

        .control {
          background-color: ButtonFace;
        }

        :host([presentation="compact"]) .control {
          forced-color-adjust: none;
        }

        :host([presentation="compact"]) .control:hover:not([aria-pressed="true"]) {
          border-color: ButtonText;
        }

        :host([presentation="compact"]) .control[aria-pressed="true"] {
          border-color: Highlight;
        }

        :host([presentation="compact"]) .control:focus-visible {
          outline-color: CanvasText;
        }

        .compact-type {
          color: ButtonText;
        }

        .compact-icon, .compact-state {
          color: CanvasText;
          background-color: Canvas;
        }
      }
## packages/elements/src/control.ts (1 blocks)
@media (forced-colors: active) {
    .control {
      color: ButtonText;
      border-color: ButtonText;
    }

    a.control {
      color: LinkText;
      border-color: LinkText;
      background-color: Canvas;
    }

    .control:hover,
    .control:active {
      border-color: Highlight;
    }

    .control:focus-visible {
      outline-color: Highlight;
    }

    .control:disabled {
      color: GrayText;
      border-color: GrayText;
    }
  }
## packages/elements/src/form-control.ts (1 blocks)
@media (forced-colors: active) {
      [part="control"] {
        border-color: CanvasText;
      }

      [part="control"]:focus-visible {
        outline-color: Highlight;
      }

      [part="error"] {
        color: CanvasText;
      }
    }
## packages/elements/src/overlay.ts (1 blocks)
@media (forced-colors: active) {
      [part="panel"] {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      [part="panel"]::backdrop {
        background: Canvas;
      }

      [part="close-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
## packages/elements/src/overflow-region.ts (2 blocks)
@media (forced-colors: active) {
    .region-edge {
      block-size: 100%;
    }

    .region-box:focus-visible ~ .region-ring,
    .region-frame:focus-visible > .region-ring {
      outline-color: Highlight;
    }

    .region-box[data-fade="start"] ~ .region-edge.start,
    .region-box[data-fade="both"] ~ .region-edge.start {
      border-inline-start: var(--ocelle-border-width) solid CanvasText;
    }

    .region-box[data-fade="end"] ~ .region-edge.end,
    .region-box[data-fade="both"] ~ .region-edge.end {
      border-inline-end: var(--ocelle-border-width) solid CanvasText;
    }
  }
@media (forced-colors: active) {
    .region-edge.block-end {
      inset-inline: 0;
      inline-size: auto;
      block-size: var(--ocelle-scroller-fade-size);
    }

    .region-box[data-block-fade="end"] ~ .region-edge.block-end {
      border-block-end: var(--ocelle-border-width) solid CanvasText;
    }
  }
