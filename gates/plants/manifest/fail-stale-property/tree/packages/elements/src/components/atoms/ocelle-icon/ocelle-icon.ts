// `ocelle-icon` (005 FR-011 to FR-016, FR-034; research.md R-04, R-13; data-model.md § `ocelle-icon`): one icon of the
// set drawn inline in its shadow root, sized by the `--ocelle-icon-size` token, painted in `currentColor`, hidden from
// the accessibility tree unless a `label` or a host `aria-label` names it. An unknown, empty or missing name draws
// nothing and keeps the box. The four inline-direction icons carry the class `mirror` and are mirrored under
// right-to-left text (R-08). The drawing itself is src/shared/icon-svg.ts's (specs/010-feedback-forms research.md R-07),
// shared with `ocelle-form-select`'s indicator. Importing this module defines `ocelle-icon` and no other element.
import { LitElement, nothing } from "lit";
import { ocelleIconStyles } from "./ocelle-icon.styles.ts";
import { define } from "../../../shared/define.ts";
import { iconSvg } from "../../../shared/icon-svg.ts";
import { iconOf } from "../../../shared/icons.ts";
import type { IconName } from "../../../shared/icons.ts";
import { accessibleName, expose } from "../../../shared/naming.ts";

export type { IconName } from "../../../shared/icons.ts";

/**
 * An icon of the set, inline SVG in `currentColor` at the `--ocelle-icon-size` token, decorative unless labelled.
 *
 * @tagname ocelle-icon
 */
export class OcelleIcon extends LitElement {
  static override properties = {
    tone: { type: String },
    name: { type: String, reflect: true },
    // Stryker disable next-line ObjectLiteral: equivalent, {} gives Lit's default options, which are type String's (attribute "label", the default converter, not reflected)
    label: { type: String },
  };

  /** `aria-label` is observed, not a property: a host `aria-label` names the icon (FR-034), so its change updates the element. */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles = ocelleIconStyles;

  /**
   * The icon's name, one of the set; any other value draws nothing and keeps the box. Reflected.
   *
   * @default undefined
   */
  declare name: IconName | undefined;

  /**
   * The accessible name of a standalone meaningful icon, trimmed; empty or whitespace-only counts as none, and
   * without one the icon is hidden from the accessibility tree. Not reflected.
   *
   * @default undefined
   */
  declare label: string | undefined;

  /**
   * A tone, added in source without regenerating the manifest.
   *
   * @default undefined
   */
  declare tone: string | undefined;

  readonly #internals = this.attachInternals();

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    this.requestUpdate();
  }

  protected override updated(): void {
    expose(this.#internals, accessibleName(this.label, this.getAttribute("aria-label")), iconOf(this.name) !== undefined);
  }

  protected override render(): unknown {
    const icon = iconOf(this.name);
    if (icon === undefined) return nothing;
    return iconSvg(icon);
  }
}

define("ocelle-icon", OcelleIcon);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-icon": OcelleIcon;
  }
}
