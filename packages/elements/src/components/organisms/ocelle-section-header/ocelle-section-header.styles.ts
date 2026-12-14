// ocelle-section-header's own stylesheet, extracted verbatim from ocelle-section-header.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleSectionHeaderStyles = css`
    :host {
      display: block;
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

    ::slotted([slot="heading"]),
    ::slotted([slot="eyebrow"]),
    ::slotted([slot="description"]) {
      display: block;
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      font-family: var(--ocelle-font-display);
      font-size: var(--ocelle-font-size-lg);
      font-weight: var(--ocelle-font-weight-strong);
      line-height: var(--ocelle-line-height-tight);
    }

    .compact ::slotted([slot="heading"]) {
      font-size: var(--ocelle-font-size-subhead);
    }

    ::slotted([slot="eyebrow"]),
    :host([variant="eyebrow"]) ::slotted([slot="heading"]) {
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
      font-size: var(--ocelle-font-size-sm);
    }

    @media not (forced-colors: active) {
      ::slotted([slot="heading"]) {
        color: var(--ocelle-color-ink);
      }

      ::slotted([slot="eyebrow"]),
      :host([variant="eyebrow"]) ::slotted([slot="heading"]) {
        color: var(--ocelle-color-eyebrow);
      }

      ::slotted([slot="description"]) {
        color: var(--ocelle-color-ink-muted);
      }
    }
  `;
