// ocelle-segment's own stylesheet, extracted verbatim from ocelle-segment.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleSegmentStyles = css`
      :host {
        display: flex;
        position: relative;
        flex: 0 1 auto;
        align-items: center;
        box-sizing: border-box;
        min-inline-size: 0;
        min-block-size: var(--ocelle-target-min);
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid;
        border-radius: var(--ocelle-radius-2);
        color: var(--ocelle-color-ink);
        overflow-wrap: anywhere;
        cursor: default;
        outline: none;
      }

      :host([hidden]) {
        display: none;
      }

      .icon-row {
        min-inline-size: 0;
      }

      .label {
        min-inline-size: 0;
      }

      slot:not([name])::slotted(*) {
        inline-size: auto !important;
        block-size: auto !important;
        flex: initial !important;
      }

      :host([aria-pressed="true"]:not(:state(joined))) {
        border-width: var(--ocelle-bar-width);
        padding-block: calc(var(--ocelle-space-2) - var(--ocelle-bar-width) + var(--ocelle-border-width));
        padding-inline: calc(var(--ocelle-space-3) - var(--ocelle-bar-width) + var(--ocelle-border-width));
      }

      :host(:state(joined)) {
        margin-block-start: calc(-1 * var(--ocelle-border-width));
        margin-inline-start: calc(-1 * var(--ocelle-border-width));
        border-radius: 0;
      }

      :host(:state(joined):state(row-start)) {
        border-start-start-radius: var(--ocelle-radius-2);
        border-end-start-radius: var(--ocelle-radius-2);
      }

      :host(:state(joined):state(row-end)) {
        border-start-end-radius: var(--ocelle-radius-2);
        border-end-end-radius: var(--ocelle-radius-2);
      }

      :host(:state(joined)[aria-pressed="true"])::before {
        content: "";
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0;
        border-block-end: var(--ocelle-bar-width) solid;
        pointer-events: none;
      }

      :host([aria-pressed="true"]),
      :host(:hover:not([aria-disabled="true"])) {
        z-index: 1;
      }

      :host(:focus-visible)::after {
        content: "";
        position: absolute;
        inset: calc(-1 * (var(--ocelle-focus-width) + var(--ocelle-focus-offset) + var(--ocelle-border-width)));
        border: var(--ocelle-focus-width) solid;
        pointer-events: none;
        z-index: 2;
      }

      :host([aria-pressed="true"]:not(:state(joined)):focus-visible)::after {
        inset: calc(-1 * (var(--ocelle-focus-width) + var(--ocelle-focus-offset) + var(--ocelle-bar-width)));
      }

      :host([aria-pressed="true"]:focus-visible),
      :host(:hover:not([aria-disabled="true"]):focus-visible) {
        z-index: 2;
      }

      @media not (forced-colors: active) {
        :host {
          border-color: var(--ocelle-color-control-border);
        }

        :host([aria-pressed="true"]) {
          background: var(--ocelle-color-accent-low);
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:hover:not([aria-disabled="true"])) {
          background: var(--ocelle-color-hover-bg);
          border-color: var(--ocelle-color-accent-strong);
        }

        :host([aria-disabled="true"]) {
          color: var(--ocelle-color-disabled-ink);
        }

        :host(:state(joined)[aria-pressed="true"])::before {
          border-block-end-color: var(--ocelle-color-accent-strong);
        }

        :host(:focus-visible)::after {
          border-color: var(--ocelle-color-focus);
        }
      }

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
    `;
