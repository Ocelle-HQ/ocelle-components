// ocelle-workflow-canvas's own stylesheet, extracted verbatim from ocelle-workflow-canvas.ts (076 T014); the implementation imports it.
import { css } from "lit";

export const ocelleWorkflowCanvasStyles = css`
      :host {
        display: block;
        min-inline-size: 0;
        block-size: calc(8 * var(--ocelle-target-min));
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([hidden]) {
        display: none;
      }

      .canvas {
        display: flex;
        flex-direction: column;
        inline-size: 100%;
        block-size: 100%;
      }

      .navigator {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-2);
        padding: var(--ocelle-space-2);
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .navigator > .clip-probe, .zoom-dock > .clip-probe, .connection-editor .clip-probe, .relationship > .clip-probe {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
      }

      .canvas-footer {
        display: flex;
        flex: 0 1 auto;
        flex-direction: row-reverse;
        justify-content: flex-end;
        align-items: flex-end;
        min-block-size: calc(var(--ocelle-target-min) + 2 * var(--ocelle-space-1));
        background-color: var(--ocelle-color-sheet);
      }

      .zoom-dock {
        position: relative;
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        box-sizing: border-box;
        min-inline-size: 0;
        max-inline-size: 100%;
        gap: var(--ocelle-space-1);
        padding: var(--ocelle-space-1) var(--ocelle-space-2);
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .zoom-dock button:enabled {
        cursor: pointer;
      }

      .zoom-step span {
        position: absolute;
        visibility: hidden;
      }

      .zoom-step[value="out"]::before {
        content: "−";
      }

      .zoom-step[value="in"]::before {
        content: "+";
      }

      .zoom-dock button:disabled {
        color: var(--ocelle-color-ink-muted);
      }

      label {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-2);
        min-inline-size: 0;
      }

      .control {
        box-sizing: border-box;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        max-inline-size: 100%;
        padding: var(--ocelle-space-2);
        border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
        border-radius: var(--ocelle-radius-2);
        color: inherit;
        background-color: inherit;
        font: inherit;
      }

      .commands {
        order: 1;
        margin-inline-start: auto;
      }

      summary,
      .command-panel button {
        cursor: pointer;
      }

      .command-panel {
        --canvas-panel-block-limit: initial;
        --canvas-editor-block-limit: initial;
        position: absolute;
        z-index: 1;
        inset-block-start: 100%;
        inset-inline-end: 0;
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
        inline-size: calc(8 * var(--ocelle-target-min));
        max-inline-size: 100%;
        max-block-size: var(--canvas-panel-block-limit, var(--canvas-editor-block-limit, none));
        overflow: auto;
        padding: var(--ocelle-space-2);
        border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
        background-color: var(--ocelle-color-sheet);
      }

      .commands:not([open]) > .command-panel {
        display: none;
      }

      .move-position {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
      }

      .move-position input {
        inline-size: calc(2 * var(--ocelle-target-min));
      }

      .map {
        display: block;
        inline-size: 100%;
        flex: 1;
        min-block-size: 0;
        overflow: hidden;
        background-color: var(--ocelle-color-sheet);
        touch-action: none;
      }

      .paint-units {
        width: var(--ocelle-space-6);
        height: var(--ocelle-space-2);
      }

      .grid, .edge-arrow {
        pointer-events: none;
      }

      .grid-dot {
        fill: var(--ocelle-color-rule);
        r: var(--ocelle-border-width);
      }

      .relationships, .empty {
        box-sizing: border-box;
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: var(--ocelle-space-2);
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .relationships {
        display: flex;
        flex-wrap: wrap;
        align-self: stretch;
        gap: var(--ocelle-space-2);
        padding-block: var(--ocelle-space-1);
        max-block-size: calc(4 * var(--ocelle-target-min));
        overflow: auto;
        list-style: none;
        /* Keep nearby SVG cards out of the list text's compositing context. */
        isolation: isolate;
      }

      .relationship {
        position: relative;
        display: flex;
        flex: 1 1 calc(5 * var(--ocelle-target-min));
        align-items: center;
        justify-content: space-between;
        gap: var(--ocelle-space-2);
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .relationship > .control {
        flex: none;
        max-inline-size: none;
        padding-inline: var(--ocelle-space-1);
        white-space: nowrap;
      }

      .edge {
        fill: none;
        stroke: var(--ocelle-color-ink-muted);
        stroke-width: var(--ocelle-border-width);
        pointer-events: none;
      }

      .edge-arrow {
        fill: var(--ocelle-color-ink-muted);
      }

      .move-handle, .outcome-handle {
        width: var(--ocelle-target-min);
        height: var(--ocelle-target-min);
        visibility: hidden;
        pointer-events: none;
        fill: transparent;
        stroke: transparent;
        stroke-width: var(--ocelle-border-width);
        forced-color-adjust: none;
        cursor: grab;
      }

      .move-handle[data-ready], .outcome-handle[data-ready] {
        visibility: visible;
        pointer-events: all;
      }

      .move-handle:active, .outcome-handle:active {
        cursor: grabbing;
      }

      .move-mark, .outcome-mark, .connection-preview {
        fill: none;
        stroke: var(--ocelle-color-control-border);
        stroke-width: var(--ocelle-border-width);
        pointer-events: none;
      }

      .move-mark, .outcome-mark {
        stroke: var(--ocelle-color-ink-muted);
      }

      .move-handle:not([data-ready]) + .move-mark,
      .outcome-handle:not([data-ready]) + .outcome-mark {
        visibility: hidden;
      }

      .connection-editor, .connection-basis, .connection-choices {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
        box-sizing: border-box;
        min-inline-size: 0;
        inline-size: 100%;
      }

      .connection-basis > .connection-choices {
        inline-size: auto;
      }

      .command-panel:has(.connection-editor) {
        --canvas-editor-block-limit: calc(8 * var(--ocelle-target-min));
      }

      .connection-current {
        margin: 0;
        inline-size: 100%;
      }

      .connection-editor .control {
        position: relative;
        overflow-wrap: anywhere;
      }

      foreignObject {
        overflow: visible;
      }

      .focus-bounds {
        /* Hidden markers still report geometric intersections. */
        visibility: hidden;
        fill: none;
        pointer-events: none;
      }

      foreignObject[hidden] {
        display: none;
      }

      .face {
        inline-size: calc(4 * var(--ocelle-target-min));
        /* Keep the map grid out of the card text's compositing context. */
        isolation: isolate;
      }

      @media (forced-colors: active) {
        .navigator, .map, .relationships, .empty, .canvas-footer, .zoom-dock {
          color: CanvasText;
          background-color: Canvas;
        }

        .control {
          border-color: ButtonText;
        }

        .zoom-dock button:disabled {
          color: GrayText;
        }

        .edge, .move-mark, .outcome-mark, .connection-preview {
          stroke: CanvasText;
        }

        .edge-arrow {
          fill: CanvasText;
        }

        .grid {
          display: none;
        }

        .command-panel {
          background-color: Canvas;
          border-color: ButtonText;
          fill: ButtonFace;
          stroke: ButtonText;
        }
      }
    `;
