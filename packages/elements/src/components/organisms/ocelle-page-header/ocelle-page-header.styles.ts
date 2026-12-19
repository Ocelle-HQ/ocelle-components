// ocelle-page-header's own stylesheet, extracted verbatim from ocelle-page-header.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocellePageHeaderStyles = css`
    :host {
      display: block;
      box-sizing: border-box;
      padding-block: var(--ocelle-space-4);
      padding-inline: var(--ocelle-space-6);
      border-block-end: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    :host([hidden]) {
      display: none;
    }

    .column {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-1);
      overflow-wrap: break-word;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      column-gap: var(--ocelle-space-4);
      row-gap: var(--ocelle-space-2);
    }

    .heading-column {
      display: flex;
      flex: 1 1 min-content;
      flex-direction: column;
      gap: var(--ocelle-space-1);
      min-inline-size: 0;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-2);
    }

    .heading-column.empty + .actions {
      margin-inline-start: auto;
    }

    .empty {
      display: none;
    }

    ::slotted([slot="eyebrow"]),
    ::slotted([slot="description"]) {
      display: block;
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      font-family: var(--ocelle-font-display);
      font-size: var(--ocelle-font-size-2xl);
      font-weight: var(--ocelle-font-weight-display);
      letter-spacing: var(--ocelle-tracking-display);
      line-height: var(--ocelle-line-height-tight);
    }

    :host([size="compact"]) ::slotted([slot="heading"]) {
      font-size: var(--ocelle-font-size-xl);
    }

    ::slotted([slot="eyebrow"]) {
      margin: 0;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-eyebrow);
      font-weight: var(--ocelle-font-weight-eyebrow);
      font-variant-numeric: var(--ocelle-figures);
      letter-spacing: var(--ocelle-tracking-eyebrow);
      line-height: var(--ocelle-line-height-normal);
      text-transform: uppercase;
    }

    ::slotted([slot="description"]) {
      margin-block: 0;
      font-size: var(--ocelle-font-size-md);
    }

    @media not (forced-colors: active) {
      ::slotted([slot="heading"]) {
        color: var(--ocelle-color-ink);
      }

      ::slotted([slot="eyebrow"]) {
        color: var(--ocelle-color-eyebrow);
      }

      ::slotted([slot="description"]) {
        color: var(--ocelle-color-ink-soft);
      }
    }
  `;
