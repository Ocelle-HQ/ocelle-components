// ocelle-icon's own stylesheet, extracted verbatim from ocelle-icon.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleIconStyles = css`
    :host {
      display: inline-block;
      inline-size: var(--ocelle-icon-size);
      block-size: var(--ocelle-icon-size);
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

    :host(:dir(rtl)) .mirror {
      scale: -1 1;
    }
  `;
