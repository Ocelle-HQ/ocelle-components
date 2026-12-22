// ocelle-brand-mark's own stylesheet, extracted verbatim from ocelle-brand-mark.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleBrandMarkStyles = css`
    :host {
      display: inline-block;
      block-size: var(--ocelle-icon-size);
      inline-size: max-content;
      aspect-ratio: 1;
      vertical-align: middle;
      flex: none;
    }

    :host([hidden]) {
      display: none;
    }

    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    @media not (forced-colors: active) {
      .ring {
        stroke: var(--ocelle-color-ink);
      }

      .spot {
        fill: var(--ocelle-color-accent);
      }

      :host([ground="chrome"]) .ring {
        stroke: var(--ocelle-color-chrome-ink);
      }

      :host([tone="mono"]) .ring {
        stroke: currentColor;
      }

      :host([tone="mono"]) .spot {
        fill: currentColor;
      }
    }

    @media (forced-colors: active) {
      .ring {
        stroke: currentColor;
      }

      .spot {
        fill: currentColor;
      }
    }
  `;
