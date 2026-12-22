// ocelle-tooltip's own stylesheet, extracted verbatim from ocelle-tooltip.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleTooltipStyles = css`
    :host {
      display: contents;
    }

    :host([hidden]) {
      display: none;
    }

    [part="bubble"] {
      display: none;
      position: fixed;
      inset: auto;
      box-sizing: border-box;
      inline-size: max-content;
      block-size: auto;
      max-inline-size: var(--ocelle-tooltip-max-inline);
      margin: 0;
      padding: 0;
      border: 0;
      overflow: visible;
      background: transparent;
      color: inherit;
      scroll-margin: var(--ocelle-gutter);
    }

    [part="bubble"]:popover-open {
      display: block;
    }

    [part="bubble"][data-side="top"] {
      padding-bottom: var(--ocelle-space-2);
    }

    [part="bubble"][data-side="bottom"] {
      padding-top: var(--ocelle-space-2);
    }

    [part="bubble"][data-side="left"] {
      padding-right: var(--ocelle-space-2);
    }

    [part="bubble"][data-side="right"] {
      padding-left: var(--ocelle-space-2);
    }

    .box {
      box-sizing: border-box;
      padding-block: var(--ocelle-space-1);
      padding-inline: var(--ocelle-space-2);
      border: var(--ocelle-border-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      background: var(--ocelle-color-chrome);
      color: var(--ocelle-color-chrome-ink);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      font-weight: normal;
      line-height: var(--ocelle-line-height-normal);
      text-align: start;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    @media (forced-colors: active) {
      .box {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }
    }
  `;
