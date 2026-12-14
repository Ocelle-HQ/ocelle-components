// ocelle-breadcrumbs's own stylesheet, extracted verbatim from ocelle-breadcrumbs.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleBreadcrumbsStyles = css`
    :host {
      display: block;
      min-inline-size: 0;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-1) var(--ocelle-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: baseline;
      gap: var(--ocelle-space-2);
      min-inline-size: 0;
      max-inline-size: 100%;
      overflow-wrap: anywhere;
    }

    a {
      min-inline-size: 0;
      color: var(--ocelle-color-link);
    }

    a:hover {
      color: var(--ocelle-color-link-hover);
    }

    a:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    [part="current"] {
      color: var(--ocelle-color-ink);
      font-weight: var(--ocelle-font-weight-strong);
    }

    @media (forced-colors: active) {
      a,
      a:hover {
        color: LinkText;
      }

      a:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
