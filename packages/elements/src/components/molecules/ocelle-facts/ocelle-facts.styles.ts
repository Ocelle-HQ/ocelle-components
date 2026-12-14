// ocelle-facts's own stylesheet, extracted verbatim from ocelle-facts.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleFactsStyles = css`
    :host {
      display: block;
      position: relative;
    }

    :host([hidden]) {
      display: none;
    }

    dl {
      display: grid;
      grid-template-columns: fit-content(50%) minmax(0, 1fr);
      column-gap: var(--ocelle-space-4);
      row-gap: var(--ocelle-space-3);
      margin: 0;
      font-family: var(--ocelle-font-sans);
    }

    :host([density="compact"]) dl {
      row-gap: var(--ocelle-space-1);
    }

    dt {
      margin: 0;
      min-inline-size: 0;
      font-size: var(--ocelle-font-size-sm);
      font-weight: var(--ocelle-font-weight-medium);
    }

    dd {
      margin: 0;
      min-inline-size: 0;
      font-size: var(--ocelle-facts-value-size, var(--ocelle-font-size-fact));
      font-weight: var(--ocelle-font-weight-regular);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-facts-value-line-height, var(--ocelle-line-height-normal));
    }

    dl.stacked {
      grid-template-columns: minmax(0, 1fr);
      row-gap: var(--ocelle-space-1);
    }

    dl.stacked dd:not(:last-child) {
      margin-block-end: calc(var(--ocelle-space-3) - var(--ocelle-space-1));
    }

    :host([density="compact"]) dl.stacked dd:not(:last-child) {
      margin-block-end: 0;
    }

    :host([layout="grid"]) dl {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    }

    :host([layout="grid"]) dl.cols-2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }

    :host([layout="grid"]) dl.cols-1 {
      grid-template-columns: minmax(0, 1fr);
    }

    .item {
      min-inline-size: 0;
    }

    .item dt {
      margin-block-end: var(--ocelle-space-1);
    }

    .probes {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
      inline-size: 0;
      block-size: 0;
      overflow: visible;
      visibility: hidden;
    }

    .probe {
      position: absolute;
      block-size: 0;
      inline-size: var(--ocelle-facts-stack-below, calc(var(--ocelle-space-10) * 6));
    }

    .probe.default {
      inline-size: calc(var(--ocelle-space-10) * 6);
    }

    @media not (forced-colors: active) {
      dt {
        color: var(--ocelle-color-ink-muted);
      }

      dd {
        color: var(--ocelle-color-ink);
      }
    }

    @media (forced-colors: active) {
      dt,
      dd {
        color: CanvasText;
      }
    }
  `;
