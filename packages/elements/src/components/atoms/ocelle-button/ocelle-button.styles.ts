// ocelle-button's own stylesheet, extracted verbatim from ocelle-button.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleButtonStyles = css`
      :host {
        display: inline-grid;
      }

      :host([hidden]) {
        display: none;
      }

      .control {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-min);
        min-inline-size: var(--ocelle-target-min);
        margin: 0;
        padding-block: 0;
        padding-inline: var(--ocelle-space-4);
        border-style: solid;
        border-width: var(--ocelle-border-width);
        border-radius: var(--ocelle-radius-2);
        font: inherit;
        font-size: var(--ocelle-font-size-md);
        line-height: var(--ocelle-line-height-normal);
        text-align: center;
        cursor: pointer;
      }

      :host([disabled]) .control {
        cursor: default;
      }

      .label {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .icon-row.bare slot[name="icon"]::slotted(*) {
        margin-inline-end: 0 !important;
      }

      .icon-row.bare .spinner svg {
        margin-inline-end: 0;
      }

      :host([size="compact"]) .control {
        min-block-size: var(--ocelle-space-6);
        min-inline-size: var(--ocelle-space-6);
        padding-inline: var(--ocelle-space-2);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
      }

      :host([flush]) .control {
        justify-content: flex-start;
        padding-inline: 0;
        border-style: none;
      }

      :host .control.initials-trigger {
        justify-content: center;
        padding-inline: 0;
      }

      .initials-mark {
        display: grid;
        grid-template-areas: "mark";
        place-items: center;
        inline-size: var(--ocelle-size-avatar);
        block-size: var(--ocelle-size-avatar);
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        line-height: var(--ocelle-line-height-compact);
        color: var(--ocelle-color-on-accent);
      }

      :host([size="compact"]) .initials-mark {
        grid-template-columns: 100%;
        grid-template-rows: 100%;
        inline-size: calc(var(--ocelle-space-6) - 2 * var(--ocelle-border-width));
        block-size: calc(var(--ocelle-space-6) - 2 * var(--ocelle-border-width));
      }

      :host([size="compact"][flush]) .initials-mark {
        inline-size: var(--ocelle-space-6);
        block-size: var(--ocelle-space-6);
      }

      .initials-text {
        position: relative;
        background-clip: text;
        background-color: var(--ocelle-color-accent);
      }

      .initials-mark > * {
        grid-area: mark;
      }

      .initials-mark svg {
        inline-size: 100%;
        block-size: 100%;
        fill: var(--ocelle-color-accent);
      }

      @media not (forced-colors: active) {
        :host([disabled]) .initials-mark {
          color: var(--ocelle-color-disabled-ink);
        }

        :host([disabled]) .initials-text {
          background-color: var(--ocelle-color-disabled-bg);
        }

        :host([disabled]) .initials-mark svg {
          fill: var(--ocelle-color-disabled-bg);
        }

        :host .control {
          background-color: var(--ocelle-color-sheet);
          border-color: var(--ocelle-color-control-border);
          color: var(--ocelle-color-ink);
        }

        :host(:where([variant="quiet"])) .control {
          background-color: transparent;
        }

        :host(:where([variant="primary"])) .control {
          background-color: var(--ocelle-color-accent);
          border-color: var(--ocelle-color-accent-strong);
          color: var(--ocelle-color-on-accent);
        }

        :host(:where([ground="accent-low"], [ground="inset"], [ground="hover-bg"], [ground="state"])) .control {
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:where([ground="chrome"]:not([variant="primary"]))) .control {
          background-color: transparent;
          border-color: var(--ocelle-color-chrome-muted);
          color: var(--ocelle-color-chrome-ink);
        }

        :host .control:where(:hover) {
          background-color: var(--ocelle-color-hover-bg);
          border-color: var(--ocelle-color-hover-border);
        }

        :host .control:where(:active) {
          background-color: var(--ocelle-color-active-bg);
          border-color: var(--ocelle-color-hover-border);
        }

        :host(:where([variant="primary"])) .control:where(:hover) {
          background-color: var(--ocelle-color-accent-hover);
        }

        :host(:where([variant="primary"])) .control:where(:active) {
          background-color: var(--ocelle-color-accent);
        }

        :host(:where([ground="chrome"])) .control:where(:hover, :active) {
          border-color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([ground="chrome"]:not([variant="primary"]))) .control:where(:hover) {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host(:where([ground="chrome"]:not([variant="primary"]))) .control:where(:active) {
          background-color: var(--ocelle-color-chrome-active);
        }

        :host(:where([flush])) .control {
          background-color: transparent;
          color: var(--ocelle-color-ink);
        }

        :host(:where([flush][ground="chrome"])) .control {
          color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([flush])) .control:where(:hover) {
          background-color: var(--ocelle-color-hover-bg);
        }

        :host(:where([flush])) .control:where(:active) {
          background-color: var(--ocelle-color-active-bg);
        }

        :host(:where([flush][ground="chrome"])) .control:where(:hover) {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host(:where([flush][ground="chrome"])) .control:where(:active) {
          background-color: var(--ocelle-color-chrome-active);
        }

        :host(:where([disabled])) .control {
          background-color: var(--ocelle-color-disabled-bg);
          border-color: var(--ocelle-color-disabled-ink);
          color: var(--ocelle-color-disabled-ink);
        }

        :host(:where([disabled][variant="quiet"], [disabled][flush], [disabled][ground="chrome"]:not([variant="primary"]))) .control {
          background-color: transparent;
        }
      }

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
    `;
