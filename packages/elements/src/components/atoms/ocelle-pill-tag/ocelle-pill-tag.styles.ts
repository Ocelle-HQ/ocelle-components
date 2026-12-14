// ocelle-pill-tag's own stylesheets, extracted verbatim from ocelle-pill-tag.ts (076 T012); the implementation imports them.
import { css } from "lit";

/**
 * The interactive host sheet (plan decision 11; data-model.md § interactive host sheet): adopted after the element's
 * styles while the pill is interactive, so it wins on equal specificity, and removed when the pill becomes static. The
 * host is the inline grid whose one stretched item is the inner control (012 FR-001), capped at its container less two
 * focus-ring extents and offset by one, so the ring stays inside a container that clips. An enabled pill keeps its text
 * on one line and truncates it with an ellipsis; a disabled one wraps it as a static pill does (FR-033).
 */

export const ocellePillTagInteractiveStyles = css`
  :host {
    display: inline-grid;
    max-inline-size: calc(100% - 2 * (var(--ocelle-focus-offset) + var(--ocelle-focus-width)));
    margin-inline: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width));
  }

  .label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  :host([disabled]) .label {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
`;

export const ocellePillTagStyles = css`
      :host {
        display: inline-block;
        max-inline-size: 100%;
      }

      :host([hidden]) {
        display: none;
      }

      .control {
        margin: 0;
        font: inherit;
        text-align: center;
        cursor: pointer;
      }

      :host([disabled]) .control {
        cursor: default;
      }

      .pill {
        --ocelle-icon-size: 1lh;
        display: block;
        padding-block: var(--ocelle-space-1);
        padding-inline: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid transparent;
        border-radius: var(--ocelle-radius-pill);
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-tight);
      }

      .pill:not(.control) {
        inline-size: fit-content;
        max-inline-size: 100%;
        box-sizing: border-box;
      }

      .pill.control {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-small);
        min-inline-size: var(--ocelle-target-small);
      }

      .density-compact {
        padding-inline: var(--ocelle-space-2);
        font-size: var(--ocelle-font-size-xs);
        line-height: var(--ocelle-line-height-snug);
      }

      .variant-badge {
        font-variant-numeric: var(--ocelle-figures);
      }

      .icon-row {
        max-inline-size: 100%;
      }

      .label {
        min-inline-size: 0;
        white-space: normal;
        overflow-wrap: break-word;
      }

      @media not (forced-colors: active) {
        .status-info {
          color: var(--ocelle-color-info);
        }

        .variant-pill.status-info {
          background-color: var(--ocelle-color-info-bg);
        }

        .variant-badge.status-info {
          border-color: var(--ocelle-color-info);
        }

        .status-success {
          color: var(--ocelle-color-success);
        }

        .variant-pill.status-success {
          background-color: var(--ocelle-color-success-bg);
        }

        .variant-badge.status-success {
          border-color: var(--ocelle-color-success);
        }

        .status-warning {
          color: var(--ocelle-color-warning);
        }

        .variant-pill.status-warning {
          background-color: var(--ocelle-color-warning-bg);
        }

        .variant-badge.status-warning {
          border-color: var(--ocelle-color-warning);
        }

        .status-danger {
          color: var(--ocelle-color-danger);
        }

        .variant-pill.status-danger {
          background-color: var(--ocelle-color-danger-bg);
        }

        .variant-badge.status-danger {
          border-color: var(--ocelle-color-danger);
        }

        .status-neutral {
          color: var(--ocelle-color-neutral);
        }

        .variant-pill.status-neutral {
          background-color: var(--ocelle-color-neutral-bg);
        }

        .variant-badge.status-neutral {
          border-color: var(--ocelle-color-neutral);
        }

        .variant-badge {
          background-color: transparent;
        }

        .control.variant-pill {
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:not([disabled])) .control.variant-pill:is(:hover, :active) {
          border-color: currentColor;
        }

        :host(:not([disabled])) .control.variant-badge.status-info:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-info {
          background-color: var(--ocelle-color-info-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-success:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-success {
          background-color: var(--ocelle-color-success-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-warning:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-warning {
          background-color: var(--ocelle-color-warning-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-danger:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-danger {
          background-color: var(--ocelle-color-danger-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-neutral:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-neutral {
          background-color: var(--ocelle-color-neutral-bg);
        }

        :host(:not([disabled])) .control:active,
        :host(:state(pressed):not([disabled])) .control {
          box-shadow: inset 0 0 0 var(--ocelle-bar-width) currentColor;
        }

        :host([disabled]) .control {
          background-color: var(--ocelle-color-disabled-bg);
          border-color: var(--ocelle-color-disabled-ink);
          color: var(--ocelle-color-disabled-ink);
        }
      }
    `;

export const ocellePillTagForcedColorsStyles = css`
      @media (forced-colors: active) {
        :host([disabled]) .control {
          color: GrayText;
          border-color: GrayText;
        }

        :host(:state(pressed):not([disabled])) .control {
          background-color: Highlight;
          color: HighlightText;
          border-color: Highlight;
        }
      }
    `;
