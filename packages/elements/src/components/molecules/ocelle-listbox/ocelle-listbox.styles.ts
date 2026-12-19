// ocelle-listbox's own stylesheet, extracted verbatim from ocelle-listbox.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleListboxStyles = css`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
    }

    :host([hidden]) {
      display: none;
    }

    [part="list"] {
      flex: 1 1 auto;
      min-block-size: 0;
      overflow: auto;
      padding: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
      outline: none;
    }
  `;
