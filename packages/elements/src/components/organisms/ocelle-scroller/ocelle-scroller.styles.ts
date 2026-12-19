// ocelle-scroller's own stylesheet, extracted verbatim from ocelle-scroller.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleScrollerStyles = css`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none;
      }
    `;
