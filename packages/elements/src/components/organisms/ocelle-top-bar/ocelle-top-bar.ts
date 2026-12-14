import { LitElement, html, nothing } from "lit";
import { ocelleTopBarStyles } from "./ocelle-top-bar.styles.ts";
import { define } from "../../../shared/define.ts";
import { accessibleName } from "../../../shared/naming.ts";
import { SlotState } from "../../../shared/slot-state.ts";
import "../ocelle-brand-mark/index.ts";
import "../../atoms/ocelle-icon/index.ts";

/**
 * The application's brand, product name, host actions and optional navigation menu trigger.
 *
 * @tagname ocelle-top-bar
 * @slot brand-accessory - Optional content shown beside the product name.
 * @slot actions - Host-owned controls, shown after the product name.
 * @csspart bar - The chrome container.
 * @csspart brand - The decorative rosette and product name.
 * @csspart actions - The host actions region, hidden while empty.
 * @csspart menu-button - The native menu trigger.
 * @fires {CustomEvent<{ expanded: boolean }>} ocelle-top-bar-menu-request - Requests the next menu state. Bubbles
 * and is composed. The host applies the resulting state with `menuExpanded`.
 */
export class OcelleTopBar extends LitElement {
  static override properties = {
    productName: { type: String, attribute: "product-name" },
    showMenu: { type: Boolean, attribute: "show-menu" },
    menuLabel: { type: String, attribute: "menu-label" },
    menuExpanded: { type: Boolean, attribute: "menu-expanded" },
  };

  static override styles = ocelleTopBarStyles;

  /** The product name displayed beside the mark. */
  declare productName: string;

  /** Whether to expose the menu trigger. */
  declare showMenu: boolean;

  /** Localized accessible name for the menu trigger. */
  declare menuLabel: string;

  /** Whether the host has expanded navigation. */
  declare menuExpanded: boolean;

  readonly #slots = new SlotState(this);

  constructor() {
    super();
    this.productName = "";
    this.showMenu = false;
    this.menuLabel = "Open navigation";
    this.menuExpanded = false;
  }

  protected override render(): unknown {
    return html`
      <div part="bar">
        ${this.showMenu ? html`
          <button part="menu-button" type="button" aria-label=${accessibleName(this.menuLabel, null) ?? "Open navigation"}
            aria-expanded=${String(this.menuExpanded)} @click=${this.#requestMenu}>
            <ocelle-icon name="menu"></ocelle-icon>
          </button>
        ` : nothing}
        <div part="brand">
          <ocelle-brand-mark ground="chrome"></ocelle-brand-mark>
          <span class="product">${this.productName}</span>
          <span class="brand-accessory" ?hidden=${this.#slots.empty("brand-accessory")}><slot name="brand-accessory"></slot></span>
        </div>
        <div part="actions" ?hidden=${this.#slots.empty("actions")}><slot name="actions"></slot></div>
      </div>
    `;
  }

  #requestMenu(): void {
    this.dispatchEvent(new CustomEvent("ocelle-top-bar-menu-request", {
      detail: { expanded: !this.menuExpanded },
      bubbles: true,
      composed: true,
    }));
  }
}

define("ocelle-top-bar", OcelleTopBar);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-top-bar": OcelleTopBar;
  }
}
