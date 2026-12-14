// ocelle-personal-rail's own stylesheet, extracted verbatim from ocelle-personal-rail.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocellePersonalRailStyles = css`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      inline-size: var(--ocelle-shell-rail-width);
      min-block-size: 100%;
      align-self: start;
      padding-block: var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-1);
    }

    :host([hidden]) {
      display: none;
    }

    .layout {
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
      gap: var(--ocelle-space-1);
    }

    .group {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--ocelle-space-1);
    }

    .bottom {
      margin-block-start: auto;
    }

    .divider {
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
    }

    :host([divider-at-end]:not([orientation="horizontal"])) .divider:not(.empty) {
      margin-block-start: auto;
    }

    :host([divider-at-end]:not([orientation="horizontal"])) .divider:not(.empty) + .bottom {
      margin-block-start: 0;
    }

    .empty {
      display: none;
    }

    :host([orientation="horizontal"]) {
      inline-size: 100%;
      min-block-size: auto;
      padding: var(--ocelle-space-2);
    }

    :host([orientation="horizontal"]) .layout {
      flex-direction: row;
    }

    :host([orientation="horizontal"]) .group {
      flex-direction: row;
      flex-wrap: wrap;
      align-self: flex-start;
    }

    :host([orientation="horizontal"]) .primary {
      flex: 1 1 0;
    }

    :host([orientation="horizontal"]) .bottom {
      justify-content: flex-end;
      max-inline-size: 50%;
      margin-block-start: 0;
      margin-inline-start: auto;
    }

    :host([orientation="horizontal"]) .divider {
      border-inline-start: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
    }

    @media not (forced-colors: active) {
      :host {
        background-color: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
      }
    }
  `;
