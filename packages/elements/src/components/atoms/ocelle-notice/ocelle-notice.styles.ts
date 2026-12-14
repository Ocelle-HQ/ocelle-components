// ocelle-notice's own stylesheet, extracted verbatim from ocelle-notice.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleNoticeStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .box {
      color: var(--ocelle-color-ink);
      border-radius: var(--ocelle-radius-row);
      padding-block: var(--ocelle-space-3);
      padding-inline: var(--ocelle-space-4);
      overflow-wrap: anywhere;
    }

    [part="heading"] {
      font-weight: var(--ocelle-font-weight-strong);
      font-size: var(--ocelle-font-size-subhead);
      line-height: var(--ocelle-line-height-tight);
      margin-block-end: var(--ocelle-space-2);
    }

    [part="heading"][hidden] {
      display: none;
    }

    .announcer {
      position: absolute;
      inline-size: var(--ocelle-border-width);
      block-size: var(--ocelle-border-width);
      margin: calc(-1 * var(--ocelle-border-width));
      padding: 0;
      border: 0;
      overflow: hidden;
      color: transparent;
      forced-color-adjust: none;
      white-space: nowrap;
    }

    @media not (forced-colors: active) {
      .size-compact {
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
      }

      .size-compact [part="heading"] {
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
        margin-block-end: var(--ocelle-space-1);
      }

      .tone-info {
        background-color: var(--ocelle-color-info-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-info);
      }

      .tone-success {
        background-color: var(--ocelle-color-success-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-success);
      }

      .tone-warning {
        background-color: var(--ocelle-color-warning-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-warning);
      }

      .tone-danger {
        background-color: var(--ocelle-color-danger-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-danger);
      }

      .tone-neutral {
        background-color: var(--ocelle-color-neutral-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-neutral);
      }
    }

    @media (forced-colors: active) {
      .box {
        border: var(--ocelle-border-width) solid CanvasText;
        border-inline-start-width: var(--ocelle-bar-width);
        background-color: Canvas;
        color: CanvasText;
      }
    }
  `;
