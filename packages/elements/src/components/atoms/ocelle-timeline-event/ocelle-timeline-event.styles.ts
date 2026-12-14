// ocelle-timeline-event's own stylesheet, extracted verbatim from ocelle-timeline-event.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleTimelineEventStyles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="time"] {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-normal);
    }

    slot[name="time"]::slotted(*) {
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-normal);
    }

    slot[name="time"]::slotted([hidden]),
    slot[name="time"]::slotted([aria-hidden="true"]) {
      display: none;
    }

    [part="content"] {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      font-weight: var(--ocelle-font-weight-regular);
      line-height: var(--ocelle-line-height-normal);
    }

    :host([wrap="anywhere"]) [part="content"] {
      overflow-wrap: anywhere;
    }

    @media not (forced-colors: active) {
      [part="time"],
      slot[name="time"]::slotted(*) {
        color: var(--ocelle-color-ink-muted);
      }

      [part="content"] {
        color: var(--ocelle-color-ink);
      }
    }

    @media (forced-colors: active) {
      [part="time"],
      [part="content"],
      slot[name="time"]::slotted(*) {
        color: CanvasText;
      }
    }
  `;
