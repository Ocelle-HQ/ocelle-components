// ocelle-skip-link's own stylesheet, extracted verbatim from ocelle-skip-link.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleSkipLinkStyles = css`
    :host {
      display: block;
      position: relative;
    }

    button {
      position: absolute;
      z-index: 1;
      inset-block-start: 0;
      inset-inline-start: 0;
      box-sizing: border-box;
      max-inline-size: 100%;
      min-block-size: var(--ocelle-target-min);
      padding-block: var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-3);
      border: var(--ocelle-border-width) solid currentColor;
      border-radius: var(--ocelle-radius-2);
      background: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
      font: inherit;
      overflow-wrap: anywhere;
    }

    button:not(:focus-visible) {
      inline-size: var(--ocelle-size-visually-hidden);
      block-size: var(--ocelle-size-visually-hidden);
      min-block-size: 0;
      padding: 0;
      border: 0;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
    }

    button:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      button:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
