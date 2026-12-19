import { LitElement, html, nothing } from "lit";
import { ocelleBreadcrumbsStyles } from "./ocelle-breadcrumbs.styles.ts";
import { linkHref } from "../../../shared/control.ts";
import { define } from "../../../shared/define.ts";
import { accessibleName } from "../../../shared/naming.ts";

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;
}

/**
 * A named breadcrumb trail with a text current page.
 *
 * @tagname ocelle-breadcrumbs
 * @csspart list - The ordered breadcrumb list.
 * @csspart item - A breadcrumb list item.
 * @csspart link - An ancestor's native link.
 * @csspart current - The current page's text.
 */
export class OcelleBreadcrumbs extends LitElement {
  static override properties = { label: {}, items: { attribute: false } };

  static override styles = ocelleBreadcrumbsStyles;

  /** Localized name for the breadcrumb landmark. */
  declare label: string;
  /** Ancestors in order followed by the current page. */
  declare items: readonly BreadcrumbItem[];

  constructor() {
    super();
    this.label = "Breadcrumb";
    this.items = [];
  }

  protected override render(): unknown {
    if (this.items.length === 0) return nothing;
    return html`<nav aria-label=${accessibleName(this.label, null) ?? "Breadcrumb"}>
      <ol role="list" part="list">
        ${this.items.map((item, index) => html`
          <li part="item">
            ${index === 0 ? nothing : html`<span aria-hidden="true">/</span>`}
            ${this.#crumb(item, index === this.items.length - 1)}
          </li>
        `)}
      </ol>
    </nav>`;
  }

  #crumb(item: BreadcrumbItem, current: boolean): unknown {
    if (current) return html`<span part="current" aria-current="page">${item.label}</span>`;
    const href = linkHref(item.href, this.baseURI);
    return href === undefined
      ? html`<span data-ancestor>${item.label}</span>`
      : html`<a part="link" href=${href}>${item.label}</a>`;
  }
}

define("ocelle-breadcrumbs", OcelleBreadcrumbs);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-breadcrumbs": OcelleBreadcrumbs;
  }
}
