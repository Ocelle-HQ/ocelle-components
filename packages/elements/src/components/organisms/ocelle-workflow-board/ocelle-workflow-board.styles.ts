// ocelle-workflow-board's own stylesheet, extracted verbatim from ocelle-workflow-board.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleWorkflowBoardStyles = css`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none;
      }

      .region-track {
        display: flex;
        gap: var(--ocelle-space-3);
        align-items: stretch;
        min-inline-size: 100%;
      }

      ::slotted(*) {
        box-sizing: border-box;
        flex: 1 1 var(--ocelle-lane-min-width);
        min-inline-size: var(--ocelle-lane-min-width);
        contain: inline-size;
      }
    `;
