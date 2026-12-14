// ocelle-status-indicator's own stylesheet, extracted verbatim from ocelle-status-indicator.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleStatusIndicatorStyles = css`
    :host {
      display: inline-block;
      vertical-align: middle;
      flex: none;
    }

    :host([hidden]) {
      display: none;
    }

    .dot {
      display: block;
      position: relative;
      inline-size: var(--ocelle-size-indicator);
      block-size: var(--ocelle-size-indicator);
      border-radius: var(--ocelle-radius-pill);
      background-color: currentColor;
    }

    .ring {
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      border: var(--ocelle-border-width) solid currentColor;
      border-radius: var(--ocelle-radius-pill);
      opacity: 0;
      animation-name: ocelle-pulse;
      animation-duration: var(--ocelle-motion-pulse);
      animation-timing-function: var(--ocelle-easing-standard);
      animation-iteration-count: 3;
    }

    @keyframes ocelle-pulse {
      from {
        inset: 0;
        opacity: 1;
      }

      to {
        inset: calc(var(--ocelle-size-indicator) * -0.5);
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .ring {
        animation: none;
      }
    }

    @media not (forced-colors: active) {
      .status-info {
        color: var(--ocelle-color-info);
      }

      .status-success {
        color: var(--ocelle-color-success);
      }

      .status-warning {
        color: var(--ocelle-color-warning);
      }

      .status-danger {
        color: var(--ocelle-color-danger);
      }

      .status-neutral {
        color: var(--ocelle-color-neutral);
      }
    }

    @media (forced-colors: active) {
      .dot {
        forced-color-adjust: none;
        color: CanvasText;
      }
    }
  `;
