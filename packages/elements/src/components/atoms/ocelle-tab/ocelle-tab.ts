// `ocelle-tab` (014 FR-009, FR-019, FR-020, FR-025, Edge Cases; research.md R-01, R-03, R-06, R-10, R-15;
// data-model.md § Child entry): one tab of an `ocelle-tabs`, in the page's own tree beside its siblings and its panel.
// Inside a tabs its role is `tab` (internals, kept under the internals symbol axe reads); outside one it has none and
// renders its content as plain content. `aria-selected`, `aria-disabled`, `aria-controls`, `tabindex` and, when it has
// none, an `id` are written on the host by the tabs; the paint keys on `aria-selected`, so the paint and the exposed
// state cannot disagree. `value` is reflected as written; with no value or a blank one the tab's value is its index
// among its parent's tabs (FR-009), which is not written to the attribute. Styles: the minimum block size is the target
// size; the label wraps inside the tab, which grows; the selected bar is a `::before` on the block-end edge, drawn as
// that pseudo-element's block-end border in `--ocelle-color-accent-strong`, `Highlight` in forced colours (a border,
// not a background: axe-core 4.14.0 counts an absolutely positioned pseudo-element with a background as covering the
// label, and a short label's text then gets a serious `color-contrast` incomplete, reviews/phase-3/notes.md); the focus ring is a raised `::after` (z-index 2, the
// host not raised), so a hovered neighbour's fill never covers it; the `icon` slot follows the slot convention. No
// transition or animation. Importing this module defines `ocelle-tab` and no other element.
import { LitElement, html } from "lit";
import { ocelleTabStyles } from "./ocelle-tab.styles.ts";
import { define } from "../../../shared/define.ts";
import { iconSlotStyles } from "../../../shared/icon-slot.ts";
import { SelectionIconName } from "../../../shared/selection-icon-name.ts";
import { attachInternalsTo } from "../../../shared/internals.ts";
import { childValue } from "../../../shared/selection.ts";

/**
 * A tab of an `ocelle-tabs`: its content is its label, with an optional leading icon; it pairs with the panel at the
 * same place among the tabs' panels.
 *
 * @tagname ocelle-tab
 * @slot - The tab's label.
 * @slot icon - A leading icon, by the slot convention; it adds nothing to the tab's name.
 */
export class OcelleTab extends LitElement {
  static override properties = {
    disabled: { type: Boolean, reflect: true },
    // `value` is the accessor below, which writes the attribute itself (as on `ocelle-option`): `useDefault` keeps Lit
    // from reflecting the index default at the first update (FR-009). `reflect` and `noAccessor` describe the accessor
    // for the manifest.
    // Stryker disable next-line BooleanLiteral,ObjectLiteral: equivalent, the accessor's setter writes the attribute and the attribute's changes are not passed to Lit; without `reflect` Lit writes no initial value either
    value: { type: String, reflect: true, noAccessor: true, useDefault: true },
  };

  static override styles = [
    iconSlotStyles,
    ocelleTabStyles,
  ];

  /**
   * Whether the tab is disabled: it cannot be selected, the keys skip it, and it stays focusable, so a focused tab that
   * becomes disabled keeps focus until the selection moves. Reflected.
   *
   * @default false
   */
  declare disabled: boolean;

  readonly #internals = attachInternalsTo(this);
  readonly #iconName = new SelectionIconName();

  constructor() {
    super();
    this.disabled = false;
  }

  /**
   * The tab's value, reported by the tabs' `value` and events: the `value` attribute as written (not trimmed), or, when
   * it is missing or blank, the tab's index among its parent's tabs, as a string, which is not written to the
   * attribute. Reflected.
   *
   * @default the tab's index, as a string
   */
  get value(): string {
    const siblings = [...(this.parentElement?.children ?? [])].filter((child) => child.localName === this.localName);
    return childValue(this.getAttribute("value"), siblings.indexOf(this));
  }

  set value(value: string) {
    this.setAttribute("value", value);
  }

  /** The `value` attribute is the tab's input, read by `value` and by the tabs' observer; it renders nothing. */
  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (name !== "value") super.attributeChangedCallback(name, old, value);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#internals.role = this.parentElement?.localName === "ocelle-tabs" ? "tab" : null;
  }

  protected override render(): unknown {
    return html`<span class="icon-row"><span class="icon-slot" aria-hidden="true"><slot name="icon" @slotchange=${this.#iconName.slotChanged}></slot></span><span class="label"><slot></slot></span></span>`;
  }
}

define("ocelle-tab", OcelleTab);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-tab": OcelleTab;
  }
}
