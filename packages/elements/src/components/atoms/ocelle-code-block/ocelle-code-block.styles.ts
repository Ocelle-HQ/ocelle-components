// ocelle-code-block's own stylesheet, extracted verbatim from ocelle-code-block.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleCodeBlockStyles = css`
      :host {
        display: block;
        max-inline-size: var(--ocelle-measure-reading);
      }

      :host([hidden]) {
        display: none;
      }

      .block {
        padding: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid transparent;
        border-radius: var(--ocelle-radius-2);
      }

      .block:focus-visible {
        outline-style: solid;
        outline-width: var(--ocelle-focus-width);
        outline-offset: var(--ocelle-focus-offset);
      }

      .code {
        margin: 0;
        min-block-size: 1lh;
        font-family: var(--ocelle-font-sans);
        font-variant-numeric: var(--ocelle-figures);
        font-size: var(--ocelle-font-size-md);
        line-height: var(--ocelle-line-height-relaxed);
        direction: ltr;
        unicode-bidi: isolate;
        text-align: left;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .region-track > .code {
        white-space: pre;
      }

      .digest > span:not(:last-child) {
        margin-inline-end: var(--ocelle-space-1);
      }

      .digest > .group {
        white-space: nowrap;
      }

      @media not (forced-colors: active) {
        .block {
          background-color: var(--ocelle-color-inset);
        }

        .block:focus-visible {
          outline-color: var(--ocelle-color-focus);
        }
      }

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
    `;
