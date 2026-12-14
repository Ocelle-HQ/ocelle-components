// ocelle-context-sidebar's own stylesheet, extracted verbatim from ocelle-context-sidebar.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleContextSidebarStyles = css`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      min-block-size: 100%;
      align-self: start;
    }

    :host([hidden]) {
      display: none;
    }

    .layout {
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
    }

    .head,
    .footer {
      padding: var(--ocelle-space-4);
    }

    .footer {
      margin-block-start: auto;
    }

    .sections {
      padding-inline: var(--ocelle-space-4);
    }

    .head.divided {
      border-block-end: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .sections.after-head {
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .sections.before-footer {
      border-block-end: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .empty {
      display: none;
    }

    ::slotted(:is(:not([slot]), [slot=""]):not([hidden]):not(template, script)) {
      display: block !important;
      padding: var(--ocelle-space-4) !important;
      margin-block: 0;
      margin-inline: calc(-1 * var(--ocelle-space-4)) !important;
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule) !important;
    }

    ::slotted(:nth-child(1 of :is(:not([slot]), [slot=""]):not([hidden]):not(template, script))) {
      border-block-start: none !important;
    }

    ::slotted(:nth-child(1 of [slot="head"]:not([hidden]))),
    ::slotted(:nth-child(1 of [slot="footer"]:not([hidden]))) {
      margin-block-start: 0;
    }

    ::slotted(:nth-last-child(1 of [slot="head"]:not([hidden]))),
    ::slotted(:nth-last-child(1 of [slot="footer"]:not([hidden]))) {
      margin-block-end: 0;
    }

    .compact .head,
    .compact .footer {
      display: none;
    }

    .compact .sections {
      padding-inline: 0;
      border: 0;
    }

    .compact ::slotted(:is(:not([slot]), [slot=""]):not([hidden]):not(template, script)) {
      padding: var(--ocelle-space-1) !important;
      margin-inline: 0 !important;
      border: 0 !important;
    }

    .compact ::slotted(:is(:not([slot]), [slot=""]):not([hidden]):is(h1, h2, h3, h4, h5, h6, [role="heading"], ocelle-section-header)) {
      display: none !important;
    }

    @media not (forced-colors: active) {
      :host {
        background-color: var(--ocelle-color-rail);
      }
    }
  `;
