// ocelle-workflow-lane's own stylesheet, extracted verbatim from ocelle-workflow-lane.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleWorkflowLaneStyles = css`
    :host {
      display: block;
      box-sizing: border-box;
      overflow-wrap: anywhere;
    }

    :host([hidden]) {
      display: none;
    }

    .header {
      margin-block-end: var(--ocelle-space-3);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
    }

    .title,
    .count {
      unicode-bidi: isolate;
    }

    .title {
      font-weight: var(--ocelle-font-weight-strong);
    }

    .count {
      font-variant-numeric: var(--ocelle-figures);
    }

    ::slotted(*) {
      max-inline-size: 100%;
    }

    @media not (forced-colors: active) {
      :host(:not([variant="flat"])) {
        padding: var(--ocelle-space-3);
        border-radius: var(--ocelle-radius-row);
        background-color: var(--ocelle-color-sheet);
      }

      .title {
        color: var(--ocelle-color-ink);
      }

      .count {
        color: var(--ocelle-color-ink-muted);
      }

      :host([variant="flat"]) .header {
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        font-variant-numeric: var(--ocelle-figures);
        letter-spacing: var(--ocelle-tracking-eyebrow);
        text-transform: uppercase;
        color: var(--ocelle-color-ink-soft);
      }

      :host([variant="flat"]) .title,
      :host([variant="flat"]) .count {
        color: inherit;
      }
    }

    @media (forced-colors: active) {
      :host(:not([variant="flat"])) {
        padding: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid CanvasText;
        border-radius: var(--ocelle-radius-row);
      }

      :host([variant="flat"]) .header {
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        font-variant-numeric: var(--ocelle-figures);
        letter-spacing: var(--ocelle-tracking-eyebrow);
        text-transform: uppercase;
      }
    }
  `;
