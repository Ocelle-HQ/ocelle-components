// ocelle-copy-field's own stylesheet, extracted verbatim from ocelle-copy-field.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleCopyFieldStyles = css`
      :host {
        display: block;
        font-family: var(--ocelle-font-sans);
        font-variant-numeric: var(--ocelle-figures);
        color: var(--ocelle-color-ink);
      }

      :host([hidden]) {
        display: none;
      }

      .field {
        display: flex;
        align-items: stretch;
        border: var(--ocelle-border-width) solid;
        border-radius: var(--ocelle-radius-2);
      }

      .field:has(> .reveal) {
        flex-wrap: wrap;
      }

      [part="value"] {
        flex: 1 1 auto;
        min-inline-size: 0;
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        border-start-start-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
        border-end-start-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .field:has(> .reveal) > [part="value"] {
        flex-basis: calc(2 * var(--ocelle-measure-cell));
      }

      .identifier {
        display: block;
        text-align: start;
      }

      .identifier > span {
        unicode-bidi: isolate;
      }

      .identifier > span:not(:last-child) {
        margin-inline-end: var(--ocelle-space-1);
      }

      .group {
        white-space: nowrap;
      }

      .full-identifier {
        position: absolute;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        opacity: 0;
        white-space: nowrap;
        user-select: none;
      }

      [part="copy-control"],
      .reveal {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        margin: 0;
        padding-block: 0;
        padding-inline: var(--ocelle-space-2);
        border: none;
        border-inline-start: var(--ocelle-border-width) solid;
        font: inherit;
        outline: none;
      }

      [part="copy-control"] {
        border-start-end-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
        border-end-end-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
      }

      .reveal {
        flex-shrink: 1;
        max-inline-size: 100%;
        margin-inline-start: auto;
        overflow-wrap: anywhere;
      }

      .field:has(> .reveal) > [part="copy-control"]:focus-visible,
      .reveal:focus-visible {
        position: relative;
        z-index: 1;
      }

      [part="copy-control"]:focus-visible,
      .reveal:focus-visible,
      .field:focus-visible {
        outline: var(--ocelle-focus-width) solid;
        outline-offset: var(--ocelle-focus-offset);
      }

      .status {
        display: block;
        text-align: end;
      }

      .status:not(:empty) {
        margin-block-start: var(--ocelle-space-1);
      }

      @media not (forced-colors: active) {
        .field {
          border-color: var(--ocelle-color-control-border);
        }

        [part="value"] {
          background: var(--ocelle-color-inset);
        }

        [part="copy-control"],
        .reveal {
          border-inline-start-color: var(--ocelle-color-accent-strong);
          background: var(--ocelle-color-sheet);
          color: var(--ocelle-color-ink);
        }

        [part="copy-control"]:disabled {
          color: var(--ocelle-color-disabled-ink);
        }

        [part="copy-control"]:focus-visible,
        .reveal:focus-visible,
        .field:focus-visible {
          outline-color: var(--ocelle-color-focus);
        }
      }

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
    `;
