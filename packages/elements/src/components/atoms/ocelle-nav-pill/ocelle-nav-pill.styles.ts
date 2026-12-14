// ocelle-nav-pill's own stylesheet, extracted verbatim from ocelle-nav-pill.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleNavPillStyles = css`
    :host {
      display: block;
      min-inline-size: 0;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-1);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      min-inline-size: 0;
      max-inline-size: 100%;
    }

    a {
      display: grid;
      align-content: center;
      box-sizing: border-box;
      min-block-size: var(--ocelle-target-min);
      padding-inline: var(--ocelle-space-3);
      padding-block: var(--ocelle-space-1);
      border-radius: var(--ocelle-radius-2);
      color: var(--ocelle-color-link);
      font-weight: var(--ocelle-font-weight-regular);
      overflow-wrap: anywhere;
      text-decoration: none;
    }

    a:hover {
      color: var(--ocelle-color-link-hover);
      background: var(--ocelle-color-hover-bg);
      text-decoration: underline;
    }

    [aria-current="page"] {
      color: var(--ocelle-color-ink);
      background: var(--ocelle-color-accent-low);
      font-weight: var(--ocelle-font-weight-strong);
      text-decoration: underline;
    }

    a:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      a,
      a:hover,
      [aria-current="page"] {
        color: LinkText;
      }

      a:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
