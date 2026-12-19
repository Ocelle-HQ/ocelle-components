// ocelle-tab-panel's own stylesheet, extracted verbatim from ocelle-tab-panel.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleTabPanelStyles = css`
    :host {
      display: block;
      outline: none;
    }

    :host([hidden]) {
      display: none;
    }

    @media not (forced-colors: active) {
      :host(:focus-visible) {
        outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
        outline-offset: var(--ocelle-focus-offset);
      }
    }

    @media (forced-colors: active) {
      :host(:focus-visible) {
        outline: var(--ocelle-focus-width) solid Highlight;
        outline-offset: var(--ocelle-focus-offset);
      }
    }
  `;
