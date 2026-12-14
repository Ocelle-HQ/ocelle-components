// ocelle-disclosure's own stylesheet, extracted verbatim from ocelle-disclosure.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleDisclosureStyles = css`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none;
      }

      summary.control {
        list-style: none;
        box-sizing: border-box;
        padding-block: var(--ocelle-space-1);
        padding-inline: var(--ocelle-space-1);
        border-radius: var(--ocelle-radius-2);
        font-size: var(--ocelle-font-size-md);
        font-weight: var(--ocelle-font-weight-medium);
        line-height: var(--ocelle-line-height-normal);
        cursor: pointer;
      }

      summary::-webkit-details-marker {
        display: none;
      }

      .label {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .icon-slot .chevron {
        inline-size: var(--ocelle-icon-size);
        block-size: var(--ocelle-icon-size);
        flex: none;
        margin-inline-end: var(--ocelle-space-2);
      }

      .panel {
        padding-block-start: var(--ocelle-space-2);
        padding-inline-start: calc(var(--ocelle-icon-size) + var(--ocelle-space-2) + var(--ocelle-space-1));
      }

      @media not (forced-colors: active) {
        summary.control {
          color: var(--ocelle-color-ink);
        }

        summary.control:hover {
          background-color: var(--ocelle-color-hover-bg);
        }
      }

      @media (forced-colors: active) {
        summary.control {
          color: CanvasText;
          background-color: Canvas;
        }
      }
    `;
