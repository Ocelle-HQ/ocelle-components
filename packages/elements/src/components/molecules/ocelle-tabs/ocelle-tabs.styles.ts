// ocelle-tabs's own stylesheet, extracted verbatim from ocelle-tabs.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleTabsStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="tablist"] {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      padding: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
    }
  `;
