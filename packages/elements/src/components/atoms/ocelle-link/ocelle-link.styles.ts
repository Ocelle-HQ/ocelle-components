// ocelle-link's own stylesheet, extracted verbatim from ocelle-link.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleLinkStyles = css`
    :host {
      display: inline;
    }

    :host([hidden]) {
      display: none;
    }

    [part="anchor"] {
      text-decoration-line: underline;
      cursor: pointer;
      outline: none;
    }

    [part="anchor"]:focus-visible {
      outline: var(--ocelle-focus-width) solid;
      outline-offset: var(--ocelle-focus-offset);
    }

    @media not (forced-colors: active) {
      [part="anchor"] {
        color: var(--ocelle-color-link);
      }

      [part="anchor"]:hover {
        color: var(--ocelle-color-link-hover);
      }

      [part="anchor"]:focus-visible {
        outline-color: var(--ocelle-color-focus);
      }
    }

    @media (forced-colors: active) {
      [part="anchor"] {
        color: LinkText;
      }

      [part="anchor"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
