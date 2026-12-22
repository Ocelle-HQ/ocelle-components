// ocelle-progress's own stylesheet, extracted verbatim from ocelle-progress.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleProgressStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--ocelle-space-2);
    }

    .track {
      position: relative;
      overflow: clip;
      order: 1;
      flex: 1 1 100%;
      min-inline-size: var(--ocelle-measure-cell);
      block-size: var(--ocelle-space-2);
      border-radius: var(--ocelle-radius-1);
      background-color: var(--ocelle-color-inset);
      box-shadow: 0 0 0 var(--ocelle-border-width) var(--ocelle-color-control-border);
    }

    .fill {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      background-color: var(--ocelle-color-accent);
      box-shadow: inset 0 0 0 var(--ocelle-border-width) var(--ocelle-color-accent-strong);
    }

    .fill.indeterminate {
      inset-inline-start: 30%;
      inline-size: 40%;
      animation-name: ocelle-progress-sweep;
      animation-duration: calc(var(--ocelle-motion-base) * 7);
      animation-timing-function: var(--ocelle-easing-standard);
      animation-iteration-count: 3;
      animation-fill-mode: none;
    }

    :host(:dir(rtl)) .fill.indeterminate {
      animation-name: ocelle-progress-sweep-rtl;
    }

    @keyframes ocelle-progress-sweep {
      from {
        transform: translateX(-175%);
      }

      to {
        transform: translateX(175%);
      }
    }

    @keyframes ocelle-progress-sweep-rtl {
      from {
        transform: translateX(175%);
      }

      to {
        transform: translateX(-175%);
      }
    }

    :host([size="compact"]) .row {
      flex-wrap: nowrap;
      align-items: center;
    }

    :host([size="compact"]) .track {
      order: 0;
      flex: 1 1 0;
      block-size: var(--ocelle-space-1);
    }

    [part="label"],
    [part="value-text"] {
      font-size: var(--ocelle-font-size-sm);
      font-variant-numeric: var(--ocelle-figures);
    }

    [part="value-text"] {
      flex: none;
      margin-inline-start: auto;
    }

    @media (prefers-reduced-motion: reduce) {
      .fill.indeterminate {
        animation: none;
      }
    }

    @media not (forced-colors: active) {
      :host([ground="tinted"]) .track {
        box-shadow: 0 0 0 var(--ocelle-border-width) var(--ocelle-color-accent-strong);
      }

      [part="label"] {
        color: var(--ocelle-color-ink);
      }

      [part="value-text"] {
        color: var(--ocelle-color-ink-muted);
      }
    }

    @media (forced-colors: active) {
      .track {
        outline: var(--ocelle-border-width) solid CanvasText;
        background-color: Canvas;
      }

      .fill {
        forced-color-adjust: none;
        background-color: Highlight;
        box-shadow: none;
      }
    }
  `;
