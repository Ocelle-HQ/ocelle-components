// ocelle-anchored-popover's own stylesheet, extracted verbatim from ocelle-anchored-popover.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleAnchoredPopoverStyles = css`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="trigger"] {
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      min-inline-size: var(--ocelle-target-min);
      min-block-size: var(--ocelle-target-min);
      padding: var(--ocelle-space-1);
      border: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
      border-radius: var(--ocelle-radius-2);
      background-color: var(--ocelle-color-chrome);
      color: var(--ocelle-color-chrome-ink);
      font: inherit;
    }

    [part="trigger"]:enabled:hover {
      background-color: var(--ocelle-color-chrome-hover);
    }

    [part="trigger"]:enabled:active {
      border-color: var(--ocelle-color-chrome-ink);
      background-color: var(--ocelle-color-chrome-active);
    }

    [part="trigger"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    [part="surface"] {
      display: none;
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      margin: 0;
      width: max-content;
      max-inline-size: calc(100% - 2 * var(--ocelle-gutter));
      max-block-size: calc(100% - 2 * var(--ocelle-gutter));
      scroll-margin-top: var(--ocelle-gutter);
      scroll-margin-right: var(--ocelle-space-2);
      padding: var(--ocelle-space-2);
      border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
      border-radius: var(--ocelle-radius-2);
      overflow: auto;
      overscroll-behavior: contain;
      scrollbar-gutter: stable;
      background-color: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
    }

    [part="surface"]:popover-open {
      display: block;
    }

    ::slotted(:focus-visible) {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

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
  `;
