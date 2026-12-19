// ocelle-evidence-chain's own stylesheet, extracted verbatim from ocelle-evidence-chain.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleEvidenceChainStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      row-gap: var(--ocelle-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      position: relative;
      display: flex;
      align-items: flex-start;
      column-gap: var(--ocelle-space-2);
      box-sizing: border-box;
      min-inline-size: 0;
      max-inline-size: 100%;
      min-block-size: var(--ocelle-size-step);
      padding-inline-end: var(--ocelle-space-5);
    }

    li.chip {
      align-items: center;
    }

    .marker {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      inline-size: var(--ocelle-size-step);
      block-size: var(--ocelle-size-step);
      border: var(--ocelle-ring-step) solid var(--ocelle-color-ink-muted);
      border-radius: 50%;
      color: var(--ocelle-color-ink-muted);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-tight);
    }

    .connector {
      position: absolute;
      inset-block-start: calc(var(--ocelle-size-step) / 2 - var(--ocelle-border-width) / 2);
      inset-inline-end: var(--ocelle-space-1);
      inline-size: calc(var(--ocelle-space-5) - 2 * var(--ocelle-space-1));
      block-size: 0;
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule-strong);
    }

    li[data-line-end] > .connector {
      display: none;
    }

    ::slotted(*) {
      min-inline-size: 0;
      font-family: var(--ocelle-font-sans);
    }

    ::slotted(ocelle-evidence-step:not([variant="chip"])) {
      margin-block-start: calc((var(--ocelle-size-step) - 1lh) / 2);
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
    }

    ::slotted(ocelle-evidence-step[variant="chip"]) {
      box-sizing: border-box;
      padding-block: 0;
      padding-inline: var(--ocelle-space-2);
      border: var(--ocelle-ring-step) solid;
      border-radius: var(--ocelle-radius-2);
      font-size: var(--ocelle-font-size-xs);
      line-height: var(--ocelle-line-height-normal);
    }

    @media not (forced-colors: active) {
      ::slotted(ocelle-evidence-step) {
        color: var(--ocelle-color-ink);
      }

      ::slotted(ocelle-evidence-step[variant="chip"]) {
        border-color: var(--ocelle-color-ink-muted);
      }
    }

    @media (forced-colors: active) {
      .marker,
      .connector {
        border-color: CanvasText;
      }

      .marker,
      ::slotted(ocelle-evidence-step) {
        color: CanvasText;
      }

      ::slotted(ocelle-evidence-step[variant="chip"]) {
        border-color: CanvasText;
      }
    }
  `;
