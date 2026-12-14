import { LitElement, html, nothing } from "lit";
import { ocelleNavItemStyles } from "./ocelle-nav-item.styles.ts";
import { classMap } from "lit/directives/class-map.js";
import { linkHref } from "../../../shared/control.ts";
import { define } from "../../../shared/define.ts";
import "../../organisms/ocelle-tooltip/index.ts";
import { shellPresentation } from "../../../shared/shell-presentation.ts";

/**
 * A vertical destination link. Compact mode keeps the accessible label and provides a visual label bubble.
 *
 * @tagname ocelle-nav-item
 * @slot icon - A decorative destination icon.
 * @csspart link - The native link, when a destination is supplied.
 * @csspart label - The visible label, hidden while the link is compact.
 * @csspart bubble - The compact label bubble.
 */
export class OcelleNavItem extends LitElement {
  static override properties = {
    href: {},
    label: {},
    current: {},
    compact: { type: Boolean },
  };

  static override styles = ocelleNavItemStyles;

  /** The native destination. An absent or unusable destination renders text. */
  declare href: string | undefined;

  /** The visible and accessible destination name. */
  declare label: string;

  /** `page` or `true` marks the link current. Other values omit the state. */
  declare current: string | undefined;

  /** Standalone preference for icon-only presentation. */
  declare compact: boolean;

  constructor() {
    super();
    this.label = "";
    this.compact = false;
  }

  protected override render(): unknown {
    const href = linkHref(this.href, this.baseURI);
    const presentation = shellPresentation.get(this);
    const compact = href !== undefined && (presentation?.compact ?? this.compact);
    const current = this.current === "page" || this.current === "true" ? this.current : nothing;
    const contents = html`
      <span class="icon" aria-hidden="true"><slot name="icon"></slot></span>
      <span part="label" ?hidden=${compact}>${this.label}</span>
    `;
    if (href === undefined) return html`<span class="destination">${contents}</span>`;
    return html`
      <ocelle-tooltip placement="bottom" exportparts="bubble" .text=${this.label} .disabled=${!compact}>
        <a class=${classMap({ destination: true, compact, "on-chrome": presentation?.chrome ?? false })} part="link" href=${href}
          aria-label=${this.label || nothing} aria-current=${current}>${contents}</a>
      </ocelle-tooltip>
    `;
  }
}

define("ocelle-nav-item", OcelleNavItem);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-nav-item": OcelleNavItem;
  }
}
