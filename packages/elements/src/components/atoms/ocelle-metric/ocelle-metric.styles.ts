// ocelle-metric's own stylesheet, extracted verbatim from ocelle-metric.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleMetricStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .metric {
      margin: 0;
      font-family: var(--ocelle-font-sans);
    }

    dt,
    dd {
      margin: 0;
      overflow-wrap: break-word;
    }

    dt {
      position: relative;
      font-size: var(--ocelle-font-size-eyebrow);
      font-weight: var(--ocelle-font-weight-eyebrow);
      letter-spacing: var(--ocelle-tracking-eyebrow);
    }

    .eyebrow {
      text-transform: uppercase;
    }

    .written {
      position: absolute;
      inline-size: 0;
      block-size: 0;
      overflow: hidden;
      white-space: nowrap;
    }

    dd {
      min-block-size: 1lh;
      font-variant-numeric: var(--ocelle-figures);
    }

    .layout-row .pair {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: var(--ocelle-space-2);
    }

    .layout-row .pair > * {
      min-inline-size: 0;
    }

    .layout-row dd::before {
      content: "";
      display: inline-block;
    }

    @media not (forced-colors: active) {
      .eyebrow {
        color: var(--ocelle-color-eyebrow);
      }

      dd {
        color: var(--ocelle-color-ink);
      }
    }
  `;
