// ocelle-action-row's own stylesheet, extracted verbatim from ocelle-action-row.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleActionRowStyles = css`
      :host {
        display: grid;
        min-inline-size: min-content;
      }

      :host([hidden]) {
        display: none;
      }

      .layout {
        position: relative;
        z-index: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-1) var(--ocelle-space-2);
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-min);
        padding-block: var(--ocelle-space-2);
        padding-inline: calc(var(--ocelle-space-3) + var(--ocelle-border-width));
        font: inherit;
        font-size: var(--ocelle-font-size-md);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([presentation="flush"]) .layout {
        padding-block: var(--ocelle-space-1);
        padding-inline: var(--ocelle-space-3);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
      }

      .lead,
      .end {
        display: flex;
        align-items: flex-start;
        pointer-events: none;
      }

      .lead {
        flex: 1 1 auto;
        min-inline-size: min-content;
      }

      .end {
        flex: 0 0 auto;
      }

      .control {
        display: flex;
        flex: 0 1 auto;
        align-items: flex-start;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border-style: none;
        background: none;
        font: inherit;
        text-align: start;
        cursor: pointer;
        pointer-events: auto;
      }

      :host .control:focus-visible {
        outline-style: none;
      }

      .hit {
        position: absolute;
        inset: 0;
        z-index: 0;
        box-sizing: border-box;
        border-style: solid;
        border-width: var(--ocelle-border-width);
        border-radius: var(--ocelle-radius-row);
      }

      :host([presentation="flush"]) .hit:where(:not(.record .hit)) {
        border-style: none;
      }

      .control:focus-visible .hit {
        outline-style: solid;
        outline-width: var(--ocelle-focus-width);
        outline-color: var(--ocelle-color-focus);
        outline-offset: var(--ocelle-focus-offset-inset);
      }

      .title,
      .description {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .control > .icon-slot,
      .title,
      .description,
      .tags,
      .trailing {
        position: relative;
        z-index: 1;
      }

      .description,
      .tags,
      .trailing {
        pointer-events: none;
      }

      .description {
        margin-inline-start: var(--ocelle-space-2);
      }

      .tags {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-1);
      }

      .tags ::slotted(*) {
        max-inline-size: 100%;
        overflow-wrap: anywhere;
      }

      .end[hidden],
      .description[hidden],
      .tags[hidden] {
        display: none;
      }

      :host([layout="card"]) .layout {
        display: grid;
        grid-template-areas: "title trailing";
        grid-template-columns: [full-start] 1fr auto [full-end];
        align-content: start;
        align-items: start;
        gap: var(--ocelle-space-1) 0;
      }

      :host([layout="card"]) .lead,
      :host([layout="card"]) .end {
        display: contents;
      }

      :host([layout="card"]) .control {
        grid-area: title;
      }

      :host([layout="card"]) .trailing {
        grid-area: trailing;
      }

      :host([layout="card"]) .description,
      :host([layout="card"]) .tags {
        grid-column: full;
        margin-inline-start: 0;
      }

      .record {
        min-inline-size: var(--ocelle-target-min);
        padding-inline-start: calc(var(--ocelle-space-6) + var(--ocelle-space-1));
      }

      .record .lead {
        flex: 1 1 min-content;
        flex-wrap: wrap;
        gap: var(--ocelle-space-1) var(--ocelle-space-2);
        min-inline-size: 0;
        align-items: baseline;
      }

      .record .description {
        margin-inline-start: 0;
      }

      .record .end {
        flex: 0 1 auto;
        flex-wrap: wrap;
        gap: var(--ocelle-space-1);
        min-inline-size: 0;
        max-inline-size: 100%;
        margin-inline-start: auto;
        align-items: baseline;
        justify-content: end;
      }

      .record .end-text {
        position: relative;
        z-index: 1;
        min-inline-size: 0;
        overflow-wrap: anywhere;
        text-align: end;
      }

      .record .control:is([aria-current="page"], [aria-current="true"]) .title {
        font-weight: var(--ocelle-font-weight-strong);
      }

      .record .hit {
        border-style: none;
        border-block-end-style: solid;
        border-radius: 0;
      }

      .unread-mark {
        position: absolute;
        inset-block-start: var(--ocelle-space-4);
        inset-inline-start: var(--ocelle-space-4);
        inline-size: var(--ocelle-space-2);
        block-size: var(--ocelle-space-2);
        border-radius: var(--ocelle-radius-2);
        background-color: var(--ocelle-color-current);
      }

      .bar {
        position: absolute;
        inset-block: 0;
        inset-inline-start: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset) - var(--ocelle-border-width));
        inline-size: var(--ocelle-bar-width);
      }

      :host([presentation="flush"]) .bar {
        inset-inline-start: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset));
      }

      @media not (forced-colors: active) {
        :host .hit {
          background-color: var(--ocelle-color-sheet);
          border-color: var(--ocelle-color-control-border);
        }

        :host .control,
        :host .trailing {
          color: var(--ocelle-color-ink);
        }

        :host .description,
        :host .tags,
        :host .end-text {
          color: var(--ocelle-color-ink-soft);
        }

        :host(:where([ground="accent-low"], [ground="inset"], [ground="hover-bg"], [ground="state"])) .hit {
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:where([ground="chrome"])) .hit {
          background-color: transparent;
          border-color: var(--ocelle-color-chrome-muted);
        }

        :host(:where([ground="chrome"])) .control,
        :host(:where([ground="chrome"])) .trailing {
          color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([ground="chrome"])) .description,
        :host(:where([ground="chrome"])) .tags,
        :host(:where([ground="chrome"])) .end-text {
          color: var(--ocelle-color-chrome-muted);
        }

        :host(:where(:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-hover-bg);
          border-color: var(--ocelle-color-hover-border);
        }

        :host(:where([ground="chrome"]:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-chrome-hover);
          border-color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([presentation="flush"])) .hit {
          background-color: transparent;
        }

        :host(:where([presentation="flush"]:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-hover-bg);
        }

        :host(:where([presentation="flush"][ground="chrome"]:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host(:where([current="page"], [current="true"])) .control:where(:not(.record [href])) .hit {
          background-color: var(--ocelle-color-accent-low);
        }

        :host(:where([current="page"][ground="chrome"], [current="true"][ground="chrome"])) .control:where(:not(.record [href])) .hit {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host .bar {
          background-color: var(--ocelle-color-current);
        }

        :host(:where([unavailable])) .control,
        :host(:where([unavailable])) .description,
        :host(:where([unavailable])) .tags,
        :host(:where([unavailable])) .trailing,
        :host(:where([unavailable])) .end-text {
          color: var(--ocelle-color-disabled-ink);
        }

        :host(:where([unavailable])) .bar,
        :host(:where([unavailable])) .unread-mark {
          background-color: var(--ocelle-color-disabled-ink);
        }
      }

      @media (forced-colors: active) {
        .control,
        .description,
        .tags,
        .trailing {
          color: ButtonText;
        }

        .hit {
          background-color: Canvas;
          border-color: ButtonText;
        }

        .layout.link .control,
        .layout.link .description,
        .layout.link .tags,
        .layout.link .trailing,
        .layout.link .end-text {
          color: LinkText;
        }

        .layout.link .hit {
          border-color: LinkText;
        }

        :host(:where(:not([unavailable]))) .control:where(:hover, :active) .hit {
          border-color: Highlight;
        }

        .control:focus-visible .hit {
          outline-color: Highlight;
        }

        :host([presentation="flush"]:where(:not([unavailable]))) .control:where(:hover, :active) .hit:where(:not(.record .hit)) {
          outline-style: dashed;
          outline-width: var(--ocelle-focus-width);
          outline-color: Highlight;
          outline-offset: var(--ocelle-focus-offset-inset);
        }

        :host([presentation="flush"]) .control:focus-visible .hit {
          outline-style: solid;
        }

        .record .control[href]:where(:hover, :active) .hit::before {
          position: absolute;
          inset: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset));
          border-style: dashed;
          border-width: var(--ocelle-border-width);
          border-color: Highlight;
          forced-color-adjust: none;
          content: "";
          pointer-events: none;
        }

        .bar,
        .unread-mark {
          forced-color-adjust: none;
          background-color: Highlight;
        }

        :host([unavailable]) .control,
        :host([unavailable]) .description,
        :host([unavailable]) .tags,
        :host([unavailable]) .trailing,
        :host([unavailable]) .end-text {
          color: GrayText;
        }

        :host([unavailable]) .hit {
          border-color: GrayText;
        }

        :host([unavailable]) .bar,
        :host([unavailable]) .unread-mark {
          background-color: GrayText;
        }
      }
  `;
