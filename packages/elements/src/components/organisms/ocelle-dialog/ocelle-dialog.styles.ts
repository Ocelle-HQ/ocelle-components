// ocelle-dialog's own stylesheet, extracted verbatim from ocelle-dialog.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleDialogStyles = css`
      :host {
        --ocelle-dialog-inline-size: var(--ocelle-measure-reading);
      }

      [part="panel"] {
        inline-size: var(--ocelle-dialog-inline-size);
        border-radius: var(--ocelle-radius-2);
      }
    `;
