// ocelle-nav-item's own stylesheet, extracted verbatim from ocelle-nav-item.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleNavItemStyles = css`
    :host {
      display: block;
      min-inline-size: 0;
    }

    :host([hidden]),
    [part="label"][hidden] {
      display: none;
    }

    .destination {
      display: flex;
      align-items: center;
      gap: var(--ocelle-space-2);
      box-sizing: border-box;
      min-block-size: var(--ocelle-size-rail-item);
      padding-block: var(--ocelle-space-1);
      padding-inline: var(--ocelle-space-2);
      border-inline-start: var(--ocelle-focus-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
      overflow-wrap: anywhere;
    }

    .compact {
      justify-content: center;
      inline-size: var(--ocelle-size-rail-item);
      max-inline-size: 100%;
      padding-inline: var(--ocelle-space-1);
    }

    .icon {
      display: inline-flex;
      flex: none;
    }

    slot[name="icon"]::slotted(*) {
      inline-size: var(--ocelle-icon-size);
      block-size: var(--ocelle-icon-size);
      color: inherit;
    }

    [part="link"] {
      text-decoration: none;
    }

    [part="link"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media not (forced-colors: active) {
      [part="link"] {
        color: var(--ocelle-color-link);
      }

      [part="link"]:hover {
        background: var(--ocelle-color-hover-bg);
      }

      [part="link"][aria-current] {
        border-inline-start-color: var(--ocelle-color-current);
        background: var(--ocelle-color-accent-low);
      }
    }

    @media not (forced-colors: active) {
      [part="link"].on-chrome {
        color: var(--ocelle-color-chrome-ink);
      }

      [part="link"].on-chrome:hover,
      [part="link"].on-chrome[aria-current] {
        background: var(--ocelle-color-chrome-hover);
      }
    }

    @media (forced-colors: active) {
      [part="link"][aria-current] {
        border-inline-start-color: Highlight;
        font-weight: var(--ocelle-font-weight-strong);
      }

      [part="link"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
