// ocelle-empty-state's own stylesheet, extracted verbatim from ocelle-empty-state.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleEmptyStateStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding-block: var(--ocelle-space-6);
    }

    :host([variant="panel"]) .stack {
      padding-block: var(--ocelle-space-10);
    }

    .stack > .absent {
      display: none;
    }

    .visual {
      display: flex;
      flex-direction: column;
      align-items: center;
      align-self: stretch;
      margin-block-end: var(--ocelle-space-3);
    }

    .eyebrow {
      margin-block-end: var(--ocelle-space-2);
    }

    .eyebrow.before-heading {
      margin-block-end: var(--ocelle-space-1);
    }

    .heading {
      margin-block-end: var(--ocelle-space-2);
    }

    .text {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-2);
      max-inline-size: var(--ocelle-measure-reading);
      font-size: var(--ocelle-font-size-md);
      margin-block-end: var(--ocelle-space-4);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--ocelle-space-2);
    }

    :host([variant="panel"]) .visual {
      margin-block-end: var(--ocelle-space-5);
    }

    :host([variant="panel"]) .eyebrow {
      margin-block-end: var(--ocelle-space-3);
    }

    :host([variant="panel"]) .eyebrow.before-heading {
      margin-block-end: var(--ocelle-space-2);
    }

    :host([variant="panel"]) .heading {
      margin-block-end: var(--ocelle-space-3);
    }

    :host([variant="panel"]) .text {
      margin-block-end: var(--ocelle-space-6);
    }

    .stack > .last,
    :host([variant="panel"]) .stack > .last {
      margin-block-end: 0;
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      font-size: var(--ocelle-font-size-lg);
      font-weight: var(--ocelle-font-weight-strong);
    }

    :host([variant="panel"]) ::slotted([slot="heading"]) {
      font-weight: var(--ocelle-font-weight-medium);
    }

    ::slotted([slot="eyebrow"]) {
      margin: 0;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      text-transform: uppercase;
    }

    ::slotted(:not([slot])) {
      margin-block: 0;
    }

    ::slotted(ocelle-progress) {
      inline-size: 100%;
      max-inline-size: var(--ocelle-measure-reading);
    }

    @media not (forced-colors: active) {
      ::slotted([slot="heading"]) {
        color: var(--ocelle-color-ink);
      }

      ::slotted([slot="eyebrow"]) {
        color: var(--ocelle-color-ink-muted);
      }

      .text {
        color: var(--ocelle-color-ink-muted);
      }
    }
  `;
