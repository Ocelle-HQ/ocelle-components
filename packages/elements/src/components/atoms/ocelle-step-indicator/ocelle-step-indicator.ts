import { LitElement, html, nothing } from "lit";
import { ocelleStepIndicatorStyles } from "./ocelle-step-indicator.styles.ts";
import { ifDefined } from "lit/directives/if-defined.js";
import { define } from "../../../shared/define.ts";

/** A host-supplied step in display order. */
export interface StepIndicatorStep {
  readonly label: string;
  readonly state: "upcoming" | "current" | "completed";
}

/**
 * An ordered, non-interactive list of workflow steps with current and completed states.
 *
 * @tagname ocelle-step-indicator
 */
export class OcelleStepIndicator extends LitElement {
  static override properties = {
    steps: { attribute: false },
  };

  static override styles = ocelleStepIndicatorStyles;

  /** Ordered progress records. Replace the array to update the displayed steps. */
  declare steps: readonly StepIndicatorStep[];

  constructor() {
    super();
    this.steps = [];
  }

  protected override render() {
    if (this.steps.length === 0) return nothing;

    const current = this.steps.findIndex(({ state }) => state === "current");
    return html`
      <ol role="list">
        ${this.steps.map(({ label, state }, index) => {
          const completed = state === "completed";
          return html`
            <li role="listitem" aria-current=${ifDefined(index === current ? "step" : undefined)}>
              <span class="marker" aria-hidden="true">${completed
                ? html`<svg class="check" viewBox="0 0 12 12" fill="none" focusable="false"><path d="M2 6l3 3 5-6"></path></svg>`
                : index + 1}</span>
              <span class="label">${label}</span>
              ${completed ? html`<span class="completion">Completed</span>` : nothing}
            </li>
          `;
        })}
      </ol>
    `;
  }
}

define("ocelle-step-indicator", OcelleStepIndicator);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-step-indicator": OcelleStepIndicator;
  }
}
