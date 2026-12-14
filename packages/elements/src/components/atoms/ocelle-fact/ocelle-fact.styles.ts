// ocelle-fact's own stylesheet, extracted verbatim from ocelle-fact.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleFactStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    :host([wrap="anywhere"]) slot {
      overflow-wrap: anywhere;
    }

    [part="label"] {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      font-weight: var(--ocelle-font-weight-medium);
    }

    .value {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-facts-value-size, var(--ocelle-font-size-fact));
      font-weight: var(--ocelle-font-weight-regular);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-facts-value-line-height, var(--ocelle-line-height-normal));
    }

    @media not (forced-colors: active) {
      [part="label"] {
        color: var(--ocelle-color-ink-muted);
      }

      .value {
        color: var(--ocelle-color-ink);
      }
    }
  `;
