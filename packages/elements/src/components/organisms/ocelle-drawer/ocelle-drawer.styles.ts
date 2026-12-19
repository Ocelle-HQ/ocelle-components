// ocelle-drawer's own stylesheet, extracted verbatim from ocelle-drawer.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleDrawerStyles = css`
      [part="panel"] {
        inline-size: var(--ocelle-drawer-inline);
        block-size: auto;
        max-block-size: none;
        margin-block: 0;
        margin-inline: 0 auto;
        border-start-start-radius: 0;
        border-end-start-radius: 0;
        border-start-end-radius: var(--ocelle-radius-2);
        border-end-end-radius: var(--ocelle-radius-2);
      }

      :host([side="end"]) [part="panel"] {
        margin-inline: auto 0;
        border-start-start-radius: var(--ocelle-radius-2);
        border-end-start-radius: var(--ocelle-radius-2);
        border-start-end-radius: 0;
        border-end-end-radius: 0;
      }

      [part="body"] {
        flex: 1 1 auto;
      }

      :host([heading-hidden]) [part="heading"] {
        position: absolute;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        white-space: nowrap;
        opacity: 0;
      }

      @media not (forced-colors: active) {
        :host([ground="chrome"]) [part="panel"] {
          background: var(--ocelle-color-chrome);
          color: var(--ocelle-color-chrome-ink);
        }
      }
    `;
