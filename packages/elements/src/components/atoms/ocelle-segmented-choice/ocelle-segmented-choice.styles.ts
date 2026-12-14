// ocelle-segmented-choice's own stylesheet, extracted verbatim from ocelle-segmented-choice.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleSegmentedChoiceStyles = css`
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      gap: var(--ocelle-space-2);
    }

    :host([hidden]) {
      display: none;
    }

    :host([joined]) {
      gap: 0;
      padding-block-start: var(--ocelle-border-width);
      padding-inline-start: var(--ocelle-border-width);
    }
  `;
