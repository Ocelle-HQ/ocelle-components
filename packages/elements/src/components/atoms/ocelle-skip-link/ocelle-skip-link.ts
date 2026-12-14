import { LitElement, html } from "lit";
import { ocelleSkipLinkStyles } from "./ocelle-skip-link.styles.ts";
import { define } from "../../../shared/define.ts";

/**
 * A keyboard shortcut to programmatically focus the start of the page content.
 *
 * @tagname ocelle-skip-link
 * @slot - The localized shortcut label.
 * @csspart control - The native keyboard control.
 */
export class OcelleSkipLink extends LitElement {
  static override properties = { target: { attribute: false }, targetSelector: { attribute: "target-selector" } };

  static override styles = ocelleSkipLinkStyles;

  /** Explicit target, which takes precedence even when it cannot receive focus. */
  declare target: HTMLElement | null;
  /** Selector evaluated in the control's containing root at activation. */
  declare targetSelector: string;

  constructor() {
    super();
    this.target = null;
    this.targetSelector = "";
  }

  protected override render(): unknown {
    return html`<button type="button" part="control" @click=${this.#transferFocus}><slot>Skip to main content</slot></button>`;
  }

  #transferFocus(): void {
    // Native focus leaves the active control alone when the destination cannot be focused.
    (this.target ?? this.#match())?.focus();
  }

  #match(): HTMLElement | null {
    // The containing root of an element is a document, fragment, or element, each supporting querySelector.
    const root = this.getRootNode() as ParentNode;
    try {
      const match = root.querySelector(this.targetSelector);
      return match instanceof HTMLElement ? match : null;
    } catch {
      return null;
    }
  }
}

define("ocelle-skip-link", OcelleSkipLink);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-skip-link": OcelleSkipLink;
  }
}
