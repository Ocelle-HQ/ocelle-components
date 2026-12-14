// ocelle-event-timeline's own stylesheet, extracted verbatim from ocelle-event-timeline.ts (076 T013); the implementation imports it.
import { css } from "lit";

export const ocelleEventTimelineStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    ol {
      display: grid;
      row-gap: var(--ocelle-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      position: relative;
      display: grid;
      grid-template-columns: var(--ocelle-size-dot) minmax(0, 1fr);
      column-gap: var(--ocelle-space-3);
      align-items: start;
    }

    ::slotted(*) {
      min-inline-size: 0;
    }

    .marker-line {
      display: flex;
      align-items: center;
      block-size: 1lh;
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
    }

    li.has-time .marker-line {
      font-size: var(--ocelle-font-size-xs);
    }

    .marker {
      box-sizing: border-box;
      inline-size: var(--ocelle-size-dot);
      block-size: var(--ocelle-size-dot);
      border-block-start: var(--ocelle-size-dot) solid var(--ocelle-color-ink-muted);
      border-radius: 50%;
    }

    .connector {
      position: absolute;
      inset-block-start: calc((var(--ocelle-font-size-sm) * var(--ocelle-line-height-normal) + var(--ocelle-size-dot)) / 2 + var(--ocelle-space-1));
      inset-block-end: calc(var(--ocelle-space-1) - var(--ocelle-space-3) - (var(--ocelle-font-size-sm) * var(--ocelle-line-height-normal) - var(--ocelle-size-dot)) / 2);
      inset-inline-start: calc((var(--ocelle-size-dot) - var(--ocelle-border-width)) / 2);
      inline-size: 0;
      border-inline-start: var(--ocelle-border-width) solid var(--ocelle-color-rule-strong);
    }

    li.has-time .connector {
      inset-block-start: calc((var(--ocelle-font-size-xs) * var(--ocelle-line-height-normal) + var(--ocelle-size-dot)) / 2 + var(--ocelle-space-1));
    }

    li.next-has-time .connector {
      inset-block-end: calc(var(--ocelle-space-1) - var(--ocelle-space-3) - (var(--ocelle-font-size-xs) * var(--ocelle-line-height-normal) - var(--ocelle-size-dot)) / 2);
    }

    @media (forced-colors: active) {
      .marker,
      .connector {
        border-color: CanvasText;
      }
    }
  `;
