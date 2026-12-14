// ocelle-data-table's own stylesheet, extracted verbatim from ocelle-data-table.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleDataTableStyles = css`
      :host {
        display: block;
        min-inline-size: 0;
      }

      :host([hidden]) {
        display: none;
      }

      :host .region-track {
        inline-size: fit-content;
      }

      :host .box-size {
        block-size: 0;
      }

      :host([sticky-header]) {
        display: flex;
        flex-direction: column;
      }

      :host([sticky-header]) .region-frame {
        display: flex;
        flex-direction: column;
        min-block-size: 0;
      }

      :host([sticky-header]) .region-box {
        min-block-size: 0;
      }
  `;
