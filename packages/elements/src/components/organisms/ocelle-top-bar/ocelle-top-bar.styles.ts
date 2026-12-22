// ocelle-top-bar's own stylesheet, extracted verbatim from ocelle-top-bar.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleTopBarStyles = css`
    :host {
      display: block;
    }

    :host([hidden]),
    [part="actions"][hidden],
    .brand-accessory[hidden] {
      display: none;
    }

    [part="bar"] {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "menu brand actions";
      align-items: center;
      box-sizing: border-box;
      min-block-size: var(--ocelle-shell-topbar-height);
      padding-inline: var(--ocelle-space-3);
      font-family: var(--ocelle-font-sans);
      line-height: var(--ocelle-line-height-normal);
    }

    [part="brand"] {
      grid-area: brand;
      display: flex;
      align-items: center;
      gap: var(--ocelle-space-2);
      min-inline-size: 0;
      font-size: var(--ocelle-font-size-md);
      font-weight: var(--ocelle-font-weight-strong);
    }

    .product {
      min-inline-size: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .brand-accessory {
      flex: none;
    }

    [part="actions"] {
      grid-area: actions;
      display: flex;
      flex-wrap: wrap;
      justify-content: end;
      align-items: center;
      gap: var(--ocelle-space-2);
      margin-inline-start: var(--ocelle-space-2);
    }

    [part="menu-button"] {
      grid-area: menu;
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      min-inline-size: var(--ocelle-target-min);
      min-block-size: var(--ocelle-target-min);
      margin-inline-end: var(--ocelle-space-2);
      padding: 0;
      border: var(--ocelle-border-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    [part="menu-button"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media not (forced-colors: active) {
      [part="bar"] {
        background: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
      }

      [part="menu-button"]:hover {
        background: var(--ocelle-color-chrome-hover);
      }
    }

    @media (forced-colors: active) {
      [part="menu-button"] {
        border-color: ButtonText;
        color: ButtonText;
      }

      [part="menu-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
