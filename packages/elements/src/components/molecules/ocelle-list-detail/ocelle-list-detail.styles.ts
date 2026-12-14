// ocelle-list-detail's own stylesheet, extracted verbatim from ocelle-list-detail.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleListDetailStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .grid {
      display: grid;
      grid-template-columns: 1fr;
      grid-template-areas: "sizer" "list" "detail" "inspector";
    }

    .probe {
      block-size: 0;
    }

    .edges {
      position: absolute;
      box-sizing: content-box;
      inline-size: 0;
      block-size: 0;
      padding-inline: inherit;
      border-inline-width: inherit;
      border-inline-style: inherit;
    }

    .sizer {
      display: block;
      grid-area: sizer;
      block-size: 0;
      max-inline-size: 100%;
    }

    .pane {
      box-sizing: border-box;
      min-inline-size: 0;
      contain: inline-size;
    }

    .list {
      grid-area: list;
    }

    .detail {
      grid-area: detail;
    }

    .inspector {
      grid-area: inspector;
      display: none;
    }

    .grid[data-inspector] .inspector {
      display: block;
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .grid[data-tier="one"]:not([data-open]) .detail,
    .grid[data-tier="one"]:not([data-open]) .inspector,
    .grid[data-tier="one"][data-open] .list {
      display: none;
    }

    .grid[data-tier="two"],
    .grid[data-tier="max"] {
      grid-template-columns: var(--ocelle-list-track-width) 1fr;
      grid-template-areas: "sizer sizer" "list detail" "list inspector";
    }

    .grid[data-tier="three"],
    .grid[data-tier="max"][data-inspector] {
      grid-template-columns: var(--ocelle-list-track-width) 1fr var(--ocelle-shell-inspector-width);
      grid-template-areas: "sizer sizer sizer" "list detail inspector";
    }

    .grid[data-tier="two"] .detail,
    .grid[data-tier="two"] .inspector,
    .grid[data-tier="three"] .detail,
    .grid[data-tier="three"] .inspector,
    .grid[data-tier="max"] .detail,
    .grid[data-tier="max"] .inspector {
      border-inline-start: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .grid[data-tier="three"] .inspector,
    .grid[data-tier="max"] .inspector {
      border-block-start: none;
    }

    .grid[data-tier="max"] {
      inline-size: max-content;
      min-inline-size: 0;
    }

    .grid[data-tier="min"] {
      display: block;
      inline-size: min-content;
      min-inline-size: 0;
    }

    .grid[data-tier="max"] .pane,
    .grid[data-tier="min"] .pane {
      contain: none;
    }

    .grid[data-tier="max"] .sizer,
    .grid[data-tier="min"] .sizer {
      display: none;
    }

    .pane:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: calc(var(--ocelle-focus-width) * -1);
    }

    @media (forced-colors: active) {
      .pane:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
