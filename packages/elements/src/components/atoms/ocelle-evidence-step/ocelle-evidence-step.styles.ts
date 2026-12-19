// ocelle-evidence-step's own stylesheet, extracted verbatim from ocelle-evidence-step.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleEvidenceStepStyles = css`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="content"] {
      display: block;
    }

    :host([wrap="anywhere"]) [part="content"] {
      overflow-wrap: anywhere;
    }
  `;
