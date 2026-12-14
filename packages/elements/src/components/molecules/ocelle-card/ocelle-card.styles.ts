// ocelle-card's own stylesheet, extracted verbatim from ocelle-card.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleCardStyles = css`
    :host {
      display: block;
      box-sizing: border-box;
      padding: var(--ocelle-space-7);
      border: var(--ocelle-border-width) solid var(--ocelle-color-rule);
      border-radius: var(--ocelle-radius-row);
    }

    :host([hidden]) {
      display: none;
    }

    :host([density="compact"]) {
      padding: var(--ocelle-space-5);
    }

    .layout {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-2);
    }

    :host([density="compact"]) .layout {
      gap: var(--ocelle-space-4);
    }

    .empty {
      display: none;
    }

    ::slotted(:nth-child(1 of :not([slot]):not([hidden]))) {
      margin-block-start: 0;
    }

    ::slotted(:nth-last-child(1 of :not([slot]):not([hidden]))) {
      margin-block-end: 0;
    }

    @media not (forced-colors: active) {
      :host {
        background-color: var(--ocelle-color-sheet);
      }

      :host([inset]) {
        background-color: var(--ocelle-color-inset);
      }
    }
  `;
