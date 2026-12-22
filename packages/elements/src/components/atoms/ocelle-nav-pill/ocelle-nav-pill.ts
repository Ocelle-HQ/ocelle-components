import { LitElement, html, nothing } from "lit";
import { ocelleNavPillStyles } from "./ocelle-nav-pill.styles.ts";
import { linkHref } from "../../../shared/control.ts";
import { define } from "../../../shared/define.ts";
import { accessibleName } from "../../../shared/naming.ts";

export interface NavPillItem {
  readonly label: string;
  readonly href: string;
  readonly current?: boolean;
}

/**
 * A named, wrapping group of native destination links.
 *
 * @tagname ocelle-nav-pill
 * @csspart list - The ordered list of destination links.
 * @csspart link - A destination's native link.
 */
export class OcelleNavPill extends LitElement {
  static override properties = { label: {}, items: { attribute: false } };

  static override styles = ocelleNavPillStyles;

  /** Localized name for the navigation landmark. */
  declare label: string;
  /** Destinations in host-supplied order. The first valid current destination owns the current-page state. */
  declare items: readonly NavPillItem[];

  constructor() {
    super();
    this.label = "Navigation";
    this.items = [];
  }

  protected override render(): unknown {
    const destinations = this.items.flatMap((item) => {
      const href = linkHref(item.href, this.baseURI);
      return href === undefined ? [] : [{ ...item, href }];
    });
    if (destinations.length === 0) return nothing;
    const current = destinations.findIndex((item) => item.current === true);
    return html`<nav aria-label=${accessibleName(this.label, null) ?? "Navigation"}>
      <ol role="list" part="list">
        ${destinations.map(({ href, label }, index) => html`
          <li><a part="link" href=${href} aria-current=${index === current ? "page" : nothing}>${label}</a></li>
        `)}
      </ol>
    </nav>`;
  }
}

define("ocelle-nav-pill", OcelleNavPill);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-nav-pill": OcelleNavPill;
  }
}
