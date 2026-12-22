// ocelle-form-select's own stylesheet, extracted verbatim from ocelle-form-select.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleFormSelectStyles = css`
      .field {
        position: relative;
        color: var(--ocelle-color-ink);
      }

      [part="control"] {
        appearance: none;
        padding-inline-end: calc(var(--ocelle-space-3) + var(--ocelle-icon-size) + var(--ocelle-space-2));
      }

      svg {
        position: absolute;
        inset-block: 0;
        inset-inline-end: var(--ocelle-space-3);
        inline-size: var(--ocelle-icon-size);
        block-size: var(--ocelle-icon-size);
        margin-block: auto;
        pointer-events: none;
      }
    `;
