// ocelle-form-textarea's own stylesheet, extracted verbatim from ocelle-form-textarea.ts (076 T012); the implementation imports it.
import { css } from "lit";

export const ocelleFormTextareaStyles = css`
      [part="control"] {
        resize: vertical;
        overflow-wrap: anywhere;
      }

      [part="control"]:read-only:not(:disabled) {
        border-style: dashed;
      }

      @media (forced-colors: active) {
        [part="control"]:disabled {
          border-color: GrayText;
        }
      }
    `;
