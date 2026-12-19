import { OcelleFacts } from "../../molecules/ocelle-facts/index.ts";
// `ocelle-button` (012 spec US1 to US3, FR-001 to FR-023; research.md R-01 to R-09, R-12; data-model.md
// § `ocelle-button`; plan decisions 9, 11, 18 to 20, 22 to 24 and 26): one native `<button type="button">`
// (button mode) or `<a>` (link mode, by src/shared/control.ts `linkHref`) with the part `control` in an open shadow root
// attached with `delegatesFocus`, laid out by mission 005's slot convention (an `icon` slot before the label). A
// disabled link has no `href`, `target`, `rel` or `download`, is `role="link" aria-disabled="true"` and is not
// focusable; `target="_blank"` without `rel` gives `rel="noopener"`. The host attributes of FR-009 are moved onto the
// inner control (src/shared/control.ts `MovedAttributes`): ID references by element reflection resolved in the host's tree,
// the name from `aria-labelledby`, then `aria-label`, then `label`, then the content, which is the label wrapper (the
// default slot's text) when an icon is slotted: the `icon` slot's wrapper is `aria-hidden` and a slotted icon adds
// nothing to the name (op 022); `aria-pressed` in button mode only;
// `aria-current="false"` applied as no current state; the moved states as custom states (`expanded`, `pressed`,
// `current`; `pressed` in button mode only, plan decision 32). In link mode a click with Ctrl, Meta, Shift or Alt held dispatches no `ocelle-button-activate`, and a
// cancelled activate event cancels the navigation. The host is
// `display: inline-grid` and the inner control its single stretched grid item, so a host stretched by a flex row or a
// grid has no area outside the control; the inner control is `inline-flex`, so a page rule that makes the host a block
// or a flex container leaves it its own size, and the host guard (src/shared/control.ts) stops any click outside it. Each
// click that passes the inner control while available dispatches `ocelle-button-activate` from the host, from a
// listener on the inner control, so before the click reaches any bubble-phase listener on the host or its ancestors;
// a cancelled activate event cancels the click (`preventDefault()`), which a button still delivers. The inner control
// is always `type="button"`, in a shadow root, so it never submits or resets a form.
//
// `busy` (US3) makes the button unavailable (src/shared/control.ts `controlState`; `disabled` wins): the inner control stays in
// the tab order and keeps focus, reports `aria-disabled="true"` and `aria-busy="true"`, and is not activated (no
// `ocelle-button-activate`, and the host guard stops the click); a busy link has no `href`, `target`, `rel` or
// `download` and is `role="link" tabindex="0"`, so it stays focusable. While busy the `icon` slot's wrapper is hidden
// and the spinner (src/shared/spinner.ts) shown in its place, so with an icon the box keeps its size; with no label the spinner
// takes no gap, as the icon does.
//
// Colours follow research.md R-08's tables (items 3, 4, 4a, 5, 8): the variant, the `ground` the host states and the
// state (hover, active, disabled), each rule inside `@media not (forced-colors: active)` and written as
// `:host(:where(...)) .control:where(...)`, so every colour rule has the same specificity and the later rule wins:
// variants, then grounds, then hover and active, then flush, then disabled. Sizes follow R-09: `default` at least
// `--ocelle-target-min` in both dimensions, `compact` at least `--ocelle-space-6` (24 px) with the compact text scale;
// `flush` drops the inline padding, the border and the fill and puts the content at the inline start. With no label (no
// non-whitespace text in the default slot's flattened assignment, read on `slotchange` and on text changes inside the
// element) the row takes the class `bare`, which drops the slotted icon's gap, so an icon-only button centres its icon
// (review round 1, R1-01).
// Importing this module defines `ocelle-button` and no other element.
import { LitElement, html, nothing } from "lit";
import { ocelleButtonStyles } from "./ocelle-button.styles.ts";
import { ButtonDescription, validSupplement } from "../../../shared/button-description.ts";
import { MovedAttributes, controlState, controlStyles, guardHost, linkHref, resolveIds } from "../../../shared/control.ts";
import type { ControlState } from "../../../shared/control.ts";
import { define } from "../../../shared/define.ts";
import { iconSlotStyles } from "../../../shared/icon-slot.ts";
import { spinner, spinnerStyles } from "../../../shared/spinner.ts";
import { publishTooltipButton } from "../../../shared/tooltip-button.ts";
import type { TooltipButton } from "../../../shared/tooltip-button.ts";

const graphemes = new Intl.Segmenter();

/** Preserve the caller's spelling, dropping only surrounding whitespace. */
function visibleInitials(raw: string | undefined): string | undefined {
  // Capture the complete non-whitespace run, allowing Unicode White_Space only around it.
  const text = raw?.match(/^\p{White_Space}*([^\p{White_Space}]+)\p{White_Space}*$/u)?.[1];
  if (text === undefined || /\p{Cc}/u.test(text)) return undefined;
  let count = 0;
  for (const { segment } of graphemes.segment(text)) {
    if (++count > 2 || /^[\u2800\p{Default_Ignorable_Code_Point}]+$/u.test(segment)) return undefined;
  }
  return text;
}

/** The host attributes `ocelle-button` moves onto its inner control (FR-009). */
const moved = ["aria-expanded", "aria-controls", "aria-current", "aria-haspopup", "aria-pressed", "aria-label", "aria-labelledby", "aria-describedby", "title"] as const;
/** The moved ID references and the inner control's reflection property for each (research.md R-04). */
const references = [
  ["aria-controls", "ariaControlsElements"],
  ["aria-labelledby", "ariaLabelledByElements"],
  ["aria-describedby", "ariaDescribedByElements"],
] as const;

/**
 * A native button in the Ocelle look, or a link that looks like one: three variants, two sizes, a flush look, the
 * ground it sits on, a label, a disabled and a busy state, an icon slot, link mode with `href`, and host ARIA moved onto
 * the inner control.
 *
 * @tagname ocelle-button
 * @attr {string} aria-expanded - Moved onto the inner control (the host keeps no copy): `"true"` reports expanded,
 * `"false"` collapsed, an empty value clears it; `removeAttribute` after the move changes nothing.
 * @attr {string} aria-controls - Moved onto the inner control: the ids, space-separated, of the elements it controls,
 * resolved in the host's own tree when set and when the element is connected; an empty value clears it.
 * @attr {string} aria-current - Moved onto the inner control with any value; `"false"` or an empty value clears it. It
 * draws no mark.
 * @attr {string} aria-haspopup - Moved onto the inner control: the kind of popup it opens; an empty value clears it.
 * @attr {string} aria-pressed - Moved onto the inner control in button mode only: `"true"` reports pressed, `"false"`
 * not pressed, an empty value clears it.
 * @attr {string} aria-label - Moved onto the inner control: its accessible name, over `label` and the content; an empty
 * or whitespace-only value clears it.
 * @attr {string} aria-labelledby - Moved onto the inner control: the ids, space-separated, of the elements that name
 * it, resolved in the host's own tree, over `aria-label`; an empty value clears it.
 * @attr {string} aria-describedby - Moved onto the inner control: the ids, space-separated, of the elements that
 * describe it, resolved in the host's own tree; an empty value clears it.
 * @attr {string} title - Moved onto the inner control: its native tooltip and description, or its name when nothing
 * else names it; an empty value clears it.
 * @attr {string} data-ocelle-moved-aria-expanded - Element-owned mirror of the moved `aria-expanded`, so copies of the
 * live DOM keep it; hosts do not write or remove it, and the element restores it when it is removed or changed.
 * @attr {string} data-ocelle-moved-aria-controls - Element-owned mirror of the moved `aria-controls`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-current - Element-owned mirror of the moved `aria-current`; hosts do not write
 * or remove it.
 * @attr {string} data-ocelle-moved-aria-haspopup - Element-owned mirror of the moved `aria-haspopup`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-pressed - Element-owned mirror of the moved `aria-pressed`; hosts do not write
 * or remove it.
 * @attr {string} data-ocelle-moved-aria-label - Element-owned mirror of the moved `aria-label`; hosts do not write or
 * remove it.
 * @attr {string} data-ocelle-moved-aria-labelledby - Element-owned mirror of the moved `aria-labelledby`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-describedby - Element-owned mirror of the moved `aria-describedby`; hosts do
 * not write or remove it.
 * @attr {string} data-ocelle-moved-title - Element-owned mirror of the moved `title`; hosts do not write or remove it.
 * @cssstate expanded - While the moved `aria-expanded` is `"true"`.
 * @cssstate pressed - While the moved `aria-pressed` is `"true"`, in button mode only: a link has no pressed state.
 * @cssstate current - While the moved `aria-current` is set to any value other than `"false"`.
 * @slot - The label.
 * @slot icon - One icon before the label (the slot convention): `--ocelle-icon-size` square, decorative; hidden while
 * busy, the spinner in its place.
 * @csspart control - The inner `<button>`, or the inner `<a>` in link mode.
 * @fires {CustomEvent<Record<string, never>>} ocelle-button-activate - Dispatched from the element on each activation
 * that delivers a `click` (a pointer click, Enter, Space in button mode, `click()`), before the `click` reaches any
 * bubble-phase listener on the element or its ancestors; bubbles, composed and cancelable, `detail` `{}`. Calling
 * `preventDefault()` on it cancels the click's default action (in link mode the navigation; in button mode the
 * `click` is still delivered). Not dispatched for a link-mode click with Ctrl, Meta, Shift or Alt held, nor for a
 * middle click. A disabled or busy button dispatches neither.
 */
export class OcelleButton extends LitElement {
  /** @internal The open shadow root delegates focus to the inner control (research.md R-01). */
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    flush: { type: Boolean, reflect: true },
    ground: { type: String, reflect: true },
    // Stryker disable next-line ObjectLiteral: equivalent, {} gives Lit's default options, which are type String's (attribute "label", the default converter, not reflected)
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
    initials: { type: String, reflect: true },
    busy: { type: Boolean, reflect: true },
    href: { type: String, reflect: true },
    target: { type: String, reflect: true },
    rel: { type: String, reflect: true },
    download: { type: String, reflect: true },
  };

  /** @internal The moved attributes and their mirrors join Lit's observed attributes (research.md R-03). */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...MovedAttributes.observed(moved)];
  }

  static override styles = [
    ocelleButtonStyles,
    controlStyles,
    iconSlotStyles,
    spinnerStyles,
  ];

  /**
   * The look: `primary` (filled), `secondary` (bordered on a surface) or `quiet` (bordered, no fill); absent or any
   * other value renders `secondary`. Reflected.
   *
   * @default undefined
   */
  declare variant: "primary" | "secondary" | "quiet" | undefined;

  /**
   * `default` (at least `--ocelle-target-min` in both dimensions) or `compact` (the compact text scale, at least 24 px
   * in both dimensions); absent or any other value renders `default`. Reflected.
   *
   * @default undefined
   */
  declare size: "default" | "compact" | undefined;

  /**
   * No inline padding, no border and no fill: a text-like control whose content starts at its inline start, with only
   * its hover surface and focus ring. Reflected.
   *
   * @default false
   */
  declare flush: boolean;

  /**
   * The ground the button sits on: `accent-low`, `inset`, `hover-bg` or `state` (a state ground) give a bordered
   * variant an `--ocelle-color-accent-strong` border; `chrome` gives the chrome look for the chrome grounds; absent or
   * any other value means the other main grounds. Reflected.
   *
   * @default undefined
   */
  declare ground: "accent-low" | "inset" | "hover-bg" | "state" | "chrome" | undefined;

  /**
   * The accessible name of the button, trimmed; empty or whitespace-only counts as none, and the name is then the
   * content. Not reflected.
   *
   * @default undefined
   */
  declare label: string | undefined;

  /**
   * Disabled: out of the tab order, reported disabled and not activated (no `click`, no `ocelle-button-activate`).
   * Reflected.
   *
   * @default false
   */
  declare disabled: boolean;

  /**
   * Decorative one- or two-grapheme initials for a named button without a slotted icon or label. Reflected.
   *
   * @default undefined
   */
  declare initials: string | undefined;

  /**
   * Busy: while a host waits for the result of an action the button is unavailable (in the tab order and focusable,
   * `aria-disabled`, not activated: no `click`, no `ocelle-button-activate`), reports `aria-busy`, and shows a spinner in
   * the icon's place (six turns in 4.8 s, then still; still under reduced motion); a busy link has no `href`.
   * `disabled` wins. Reflected.
   *
   * @default false
   */
  declare busy: boolean;

  /**
   * The link's URL: a non-empty `href` that parses as a URL and is not a `javascript:` URL puts the button in link mode
   * (an inner `<a>` with the `href` as written); any other value is button mode. Reflected.
   *
   * @default undefined
   */
  declare href: string | undefined;

  /**
   * The inner link's `target`, in link mode while available; with `_blank` and no `rel` the link gets `rel="noopener"`.
   * Reflected.
   *
   * @default undefined
   */
  declare target: string | undefined;

  /** The inner link's `rel`, in link mode while available. Reflected.
   *
   * @default undefined
   */
  declare rel: string | undefined;

  /** The inner link's `download`, in link mode while available. Reflected.
   *
   * @default undefined
   */
  declare download: string | undefined;

  /** The moved host attributes (src/shared/control.ts). */
  readonly #moved = new MovedAttributes(this, moved, (name) => {
    if (references.some(([reference]) => reference === name)) this.#resolve();
    this.requestUpdate();
  });

  /** The elements each moved ID reference names, resolved when it is set and when the element is connected. */
  readonly #resolved: Record<(typeof references)[number][0], Element[]> = { "aria-controls": [], "aria-labelledby": [], "aria-describedby": [] };

  #supplement: { readonly owner: Element; readonly node: Element } | undefined;
  #description: ButtonDescription | undefined;
  readonly #tooltipButton = this.#makeTooltipButton();

  /** The custom states (`expanded`, `pressed`, `current`). */
  readonly #internals = this.attachInternals();

  /** Whether the default slot holds a label: non-whitespace text in its flattened assignment. */
  #labelled = false;

  /** Whether the `icon` slot has assigned content: an element in its flattened assignment (op 022, #57). */
  #iconed = false;

  /**
   * Rereads the label when text inside the element changes, which fires no `slotchange`: a text node's data, or text
   * inserted into or removed from a slotted element (a child-list change inside it, review R2-01). It observes the
   * element for its lifetime: an observer holds its target only weakly, so it needs no disconnecting.
   */
  readonly #text = new MutationObserver(() => {
    this.#readLabel();
  });

  constructor() {
    super();
    this.flush = false;
    this.disabled = false;
    this.busy = false;
    guardHost(this, () => this.#control(), () => this.#state() === "available");
    this.#text.observe(this, { characterData: true, childList: true, subtree: true });
  }

  /**
   * Reads whether the default slot holds a label, as FR-031 defines an empty slot: non-whitespace text in its
   * flattened assignment. Without one the icon is the only content and takes no gap, so it is centred (review R1-01).
   */
  #readLabel(): void {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>(".label slot");
    this.#labelled = (slot?.assignedNodes({ flatten: true }) ?? []).map((node) => node.textContent).join("").trim() !== "";
    this.requestUpdate();
  }

  /**
   * Reads whether the `icon` slot has assigned content, on its `slotchange`: when the slot first gets its elements and
   * whenever an icon is slotted or removed later. `updated()` then sets or clears the label-wrapper relation
   * (`#labelledBy`, op 022, #57).
   */
  #readIcon(event: Event): void {
    this.#iconed = (event.target as HTMLSlotElement).assignedElements({ flatten: true }).length > 0;
    this.requestUpdate();
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    this.#moved.handle(name, value);
    super.attributeChangedCallback(name, old, value);
  }

  override connectedCallback(): void {
    this.#moved.connected();
    // The mirrors read back, and a later connection may put the element in another tree: the references are resolved
    // there (research.md R-04).
    this.#resolve();
    this.requestUpdate();
    super.connectedCallback();
  }

  /** Resolves the moved ID references in the host's own tree (research.md R-04). */
  #resolve(): void {
    for (const [name] of references) this.#resolved[name] = resolveIds(this, this.#moved.get(name));
  }

  /** Available, unavailable (busy) or disabled (src/shared/control.ts). */
  #state(): ControlState {
    return controlState(this.disabled, this.busy);
  }

  /** The inner `<button>` or `<a>`, once rendered. */
  #control(): TooltipButton["control"] {
    return this.renderRoot.querySelector<HTMLButtonElement | HTMLAnchorElement>(".control");
  }

  #makeTooltipButton(): TooltipButton {
    const control = () => this.isConnected ? this.#control() : null;
    return {
      get control() {
        return control();
      },
      describe: (owner, node) => {
        if (!validSupplement(this, this.#control(), owner, node)) return;
        if (this.#supplement?.owner === owner && this.#supplement.node === node) return;
        this.#supplement = { owner, node };
        this.requestUpdate();
      },
      undescribe: (owner, node) => {
        if (this.#supplement?.owner !== owner || this.#supplement.node !== node) return;
        this.#supplement = undefined;
        this.requestUpdate();
      },
    };
  }

  /**
   * Clicks the inner control, so the click passes through it and is guarded like any other: a disabled button ignores
   * it.
   */
  override click(): void {
    this.#control()?.click();
  }

  /** Dispatches `ocelle-button-activate` for a click on the available inner control; a cancelled one cancels the click. */
  #activate(event: MouseEvent): void {
    if (this.#state() !== "available") return;
    if (linkHref(this.href, document.baseURI) !== undefined && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    const proceed = this.dispatchEvent(new CustomEvent("ocelle-button-activate", { bubbles: true, composed: true, cancelable: true, detail: {} }));
    if (!proceed) event.preventDefault();
  }

  /**
   * The inner control's name, when it is not its content: the host's `aria-label`, then `label` (research.md R-05). With
   * none, the content names it, which is the label wrapper when an icon is slotted (`#labelledBy`, op 022).
   */
  #name(): string | undefined {
    if (this.#resolved["aria-labelledby"].length > 0) return undefined;
    const label = this.label?.trim() ?? "";
    return this.#moved.get("aria-label") ?? (label === "" ? undefined : label);
  }

  /** The moved `aria-current`, unless it is the off value `"false"`. */
  #current(): string | undefined {
    const current = this.#moved.get("aria-current");
    return current === "false" ? undefined : current;
  }

  protected override render(): unknown {
    const value = (name: string): string | typeof nothing => this.#moved.get(name) ?? nothing;
    const state = this.#state();
    const busy = state === "unavailable";
    const href = linkHref(this.href, document.baseURI);
    const initials = href === undefined && !this.#labelled && !this.#iconed ? visibleInitials(this.initials) : undefined;
    const mark = initials === undefined || busy ? nothing : html`<span class="initials-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5"></circle></svg><span class="initials-text">${initials}</span></span>`;
    const content = html`<span class=${this.#labelled ? "icon-row" : "icon-row bare"}><span class="icon-slot" aria-hidden="true" ?hidden=${busy}><slot name="icon" @slotchange=${this.#readIcon}></slot></span>${spinner(busy)}${mark}<span class="label"><slot @slotchange=${this.#readLabel}></slot></span></span>`;
    if (href !== undefined) {
      const available = state === "available";
      const rel = this.rel ?? (this.target === "_blank" ? "noopener" : undefined);
      return html`<a part="control" class="control" href=${available ? href : nothing} target=${available ? (this.target ?? nothing) : nothing} rel=${available ? (rel ?? nothing) : nothing} download=${available ? (this.download ?? nothing) : nothing} role=${available ? nothing : "link"} tabindex=${busy ? "0" : nothing} aria-disabled=${available ? nothing : "true"} aria-busy=${busy ? "true" : nothing} aria-label=${this.#name() ?? nothing} aria-expanded=${value("aria-expanded")} aria-current=${this.#current() ?? nothing} aria-haspopup=${value("aria-haspopup")} title=${value("title")} @click=${this.#activate}>${content}</a>`;
    }
    return html`<button part="control" class=${initials === undefined ? "control" : "control initials-trigger"} type="button" ?disabled=${this.disabled} aria-disabled=${busy ? "true" : nothing} aria-busy=${busy ? "true" : nothing} aria-label=${this.#name() ?? nothing} aria-expanded=${value("aria-expanded")} aria-current=${this.#current() ?? nothing} aria-haspopup=${value("aria-haspopup")} aria-pressed=${value("aria-pressed")} title=${value("title")} @click=${this.#activate}>${content}</button>`;
  }

  /**
   * The elements the inner control is labelled by: the resolved host `aria-labelledby` references; else, when the
   * `icon` slot has assigned content and `#name()` gives no name, the label wrapper of this render, so the name comes
   * from the default slot's text and a slotted icon adds nothing to it (op 022, #57: Chromium adds a slotted svg's
   * `<title>` to a name from the whole control's content even under the `aria-hidden` icon wrapper); else none, so the
   * `aria-label` of `#name()` names it, or, with no icon, the control's content as before.
   */
  #labelledBy(found: Element[]): Element[] | null {
    if (found.length > 0) return found;
    return this.#iconed && this.#name() === undefined ? [...this.renderRoot.querySelectorAll(".label")] : null;
  }

  #describedBy(inner: Element, authored: Element[]): Element[] {
    const supplement = this.#supplement;
    if (supplement === undefined || !validSupplement(this, inner, supplement.owner, supplement.node)) {
      this.#supplement = undefined;
      this.#description?.clear();
      return authored;
    }

    // A title that supplies the name cannot also supply the description.
    const named = this.#resolved["aria-labelledby"].length > 0 || this.#name() !== undefined || this.#labelled;
    this.#description ??= new ButtonDescription();
    return this.#description.compose(inner, authored, supplement.node, named ? this.#moved.get("title") : undefined);
  }

  /**
   * Relates the inner control to the resolved references (`aria-labelledby` by `#labelledBy`) and sets the custom
   * states from the moved values.
   */
  protected override updated(): void {
    const inner = this.#control();
    if (inner !== null) {
      for (const [name, property] of references) {
        const authored = this.#resolved[name];
        const found = name === "aria-describedby" ? this.#describedBy(inner, authored) : authored;
        inner[property] = name === "aria-labelledby" ? this.#labelledBy(found) : found.length === 0 ? null : found;
      }
    }
    const states: readonly (readonly [string, boolean])[] = [
      ["expanded", this.#moved.get("aria-expanded") === "true"],
      // A link has no pressed state (plan decision 32): `pressed` is set in button mode only.
      ["pressed", linkHref(this.href, document.baseURI) === undefined && this.#moved.get("aria-pressed") === "true"],
      ["current", this.#current() !== undefined],
    ];
    for (const [state, on] of states) {
      if (on) this.#internals.states.add(state);
      else this.#internals.states.delete(state);
    }
    publishTooltipButton(this, this.#tooltipButton);
  }
}

define("ocelle-button", OcelleButton);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-button": OcelleButton;
  }
}
