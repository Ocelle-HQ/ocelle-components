// ocelle-app-shell's own stylesheet, extracted verbatim from ocelle-app-shell.ts (076 T015); the implementation imports it.
import { css } from "lit";

export const ocelleAppShellStyles = css`
    :host {
      display: block;
      box-sizing: border-box;
      contain: inline-size;
      min-inline-size: 0;
    }

    :host([hidden]),
    [part="navigation"][hidden] {
      display: none;
    }

    .frame {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr);
      grid-template-areas: "rail sidebar main";
    }

    .rail {
      grid-area: rail;
      inline-size: var(--ocelle-shell-rail-width);
    }

    .sidebar {
      grid-area: sidebar;
      inline-size: var(--ocelle-shell-sidebar-width);
    }

    .frame[data-compact-sidebar] .sidebar {
      inline-size: var(--ocelle-shell-rail-width);
    }

    .drawer-navigation [part="navigation"] {
      inline-size: auto;
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }

    [part="main"] {
      grid-area: main;
      box-sizing: border-box;
      min-inline-size: 0;
      padding: var(--ocelle-gutter);
      overflow-wrap: anywhere;
    }

    [part="main"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      [part="main"]:focus-visible {
        outline-color: Highlight;
      }
    }

    [part="main"].flush-block-end {
      padding-block-end: 0;
    }

    [part="main"].flush-inline-end {
      padding-inline-end: 0;
    }

    @media not (forced-colors: active) {
      .rail {
        color-scheme: dark;
        background: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
        --ocelle-color-link: var(--ocelle-color-chrome-ink);
        --ocelle-color-link-hover: var(--ocelle-color-chrome-ink);
      }

      .sidebar {
        background: var(--ocelle-color-rail);
      }
    }
  
`;
