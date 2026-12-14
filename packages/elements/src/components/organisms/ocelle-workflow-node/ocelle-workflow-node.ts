import { LitElement, html, nothing } from "lit";
import { ocelleWorkflowNodeStyles } from "./ocelle-workflow-node.styles.ts";
import { controlStyles, resolveIds } from "../../../shared/control.ts";
import { define } from "../../../shared/define.ts";
import { iconSvg } from "../../../shared/icon-svg.ts";
import { iconOf } from "../../../shared/icons.ts";

const hostContext = ["aria-label", "aria-labelledby", "aria-describedby", "aria-current"];

/**
 * A workflow step with one native selection action and descriptive kind, role and outcomes.
 *
 * @tagname ocelle-workflow-node
 * @attr {string} aria-label - Additional name context if no host naming references resolve.
 * @attr {string} aria-labelledby - Space-separated IDs in the host tree supplying additional name context.
 * @attr {string} aria-describedby - Space-separated IDs in the host tree supplying additional description.
 * @attr {string} aria-current - An optional current-step state on the action.
 * @slot status - Optional noninteractive status shown with the step details and included in the action's description.
 * @csspart control - The native selection button.
 * @fires {CustomEvent<{nodeId: string}>} ocelle-workflow-node-select - A noncancelable, bubbling and composed request from the node during native activation.
 */
export class OcelleWorkflowNode extends LitElement {
  static override properties = {
    nodeId: { type: String, attribute: "node-id" },
    // Stryker disable next-line ObjectLiteral: equivalent, {} observes "label" with the same string conversion, change detection and no reflection in Lit
    label: { type: String },
    // Stryker disable next-line ObjectLiteral: equivalent, {} observes "kind" with the same string conversion, change detection and no reflection in Lit
    kind: { type: String },
    accountableRole: { type: String, attribute: "accountable-role" },
    outcomes: { attribute: false },
    selected: { type: Boolean, reflect: true },
    waiting: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    selectionTabIndex: { attribute: false },
    presentation: { type: String, reflect: true },
    typeLabel: { type: String, attribute: "type-label" },
    icon: {},
    iconTint: { type: String, attribute: "icon-tint" },
  };

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...hostContext];
  }

  static override styles = [
    ocelleWorkflowNodeStyles,
    controlStyles,
  ];

  /** The host's stable step identifier. An empty identifier does not request selection. @default "" */
  declare nodeId: string;

  /** The step's visible title and first part of its accessible name. @default "" */
  declare label: string;

  /** The displayed workflow step kind. @default "" */
  declare kind: string;

  /** The displayed accountable role. @default "" */
  declare accountableRole: string;

  /** Descriptive outcome labels, in the order supplied by the host. @default [] */
  declare outcomes: readonly string[];

  /** Whether the host has selected this step. @default false */
  declare selected: boolean;

  /** Whether the step is waiting for a run to continue. @default false */
  declare waiting: boolean;

  /** Whether the host identifies a validation problem with the step. @default false */
  declare invalid: boolean;

  /** Set to -1 to exclude the native action from Tab navigation while keeping direct focus. @default 0 */
  declare selectionTabIndex: 0 | -1;

  /** Set to "compact" to paint and select the whole card. Reflected. @default null */
  declare presentation: string | null;

  /** The compact type or provider text. Blank or omitted text uses the step kind. @default null */
  declare typeLabel: string | null;

  /** The exact name of a decorative compact icon from the Ocelle registry. @default null */
  declare icon: string | null;

  /** The compact icon tint: neutral, accent, info, success or warning. Neutral is the fallback. @default null */
  declare iconTint: string | null;

  constructor() {
    super();
    this.nodeId = "";
    this.label = "";
    this.kind = "";
    this.accountableRole = "";
    this.outcomes = [];
    this.selected = false;
    this.waiting = false;
    this.invalid = false;
    this.selectionTabIndex = 0;
    this.presentation = null;
    this.typeLabel = null;
    this.icon = null;
    this.iconTint = null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
    if (hostContext.includes(name)) this.requestUpdate();
    else super.attributeChangedCallback(name, previous, value);
  }

  /** Forwards focus to the selection action after render. */
  override focus(options?: FocusOptions): void {
    this.shadowRoot?.querySelector("button")?.focus(options);
  }

  #requestSelection(): void {
    if (!this.nodeId) return;
    this.dispatchEvent(new CustomEvent("ocelle-workflow-node-select", {
      bubbles: true,
      composed: true,
      detail: { nodeId: this.nodeId },
    }));
  }

  protected override render(): unknown {
    const compact = this.presentation === "compact";
    const suppliedType = this.typeLabel?.trim() ?? "";
    const kind = (this.kind || "").trim();
    const displayedType = compact ? suppliedType || kind : "";
    const artwork = compact ? iconOf(this.icon) : undefined;
    return html`
      <div class="face">
        <button class="control" part="control" type="button" tabindex=${this.selectionTabIndex === -1 ? -1 : 0} aria-pressed=${String(this.selected)} aria-current=${this.getAttribute("aria-current") ?? nothing} @click=${this.#requestSelection}>
          ${artwork ? html`<span class="compact-icon" data-tint=${this.iconTint}>${iconSvg(artwork)}</span>` : nothing}
          <span id="title">${this.label}</span>
        </button>
        ${displayedType ? html`<span class="compact-type" aria-hidden="true">${displayedType}</span>` : nothing}
        ${compact ? html`
          <span class="compact-states" aria-hidden="true">${this.waiting
            ? html`<span class="compact-state compact-waiting">Waiting</span> ` : nothing}${this.invalid
            ? html`<span class="compact-state compact-invalid">Invalid</span>` : nothing}</span>
        ` : nothing}
      </div>
      <span id="name-context" hidden>${this.getAttribute("aria-label")?.trim()}</span>
      <div id="details" class="details" ?hidden=${compact}>
        <dl><dt>Kind</dt><dd>${this.kind}</dd><dt>Role</dt><dd>${this.accountableRole}</dd></dl>
        ${this.outcomes.length === 0 ? nothing : html`
          <div class="outcome-label">Outcomes</div>
          <ul>${this.outcomes.map((outcome) => html`<li>${outcome}</li>`)}</ul>
        `}
        ${this.selected ? html`<div class="state">Selected</div>` : nothing}
        ${this.waiting ? html`<div class="state">Waiting</div>` : nothing}
        ${this.invalid ? html`<div class="state">Invalid</div>` : nothing}
        ${compact ? nothing : html`<slot name="status"></slot>`}
      </div>
      ${compact ? html`
        <span id="compact-description" hidden>
          Kind ${kind} ${suppliedType === kind ? nothing : suppliedType}
          Role ${this.accountableRole}
          ${this.outcomes.length > 0 ? html`Outcomes ${this.outcomes.join(" ")}` : nothing}
          ${this.selected ? "Selected" : nothing} ${this.waiting ? "Waiting" : nothing} ${this.invalid ? "Invalid" : nothing}
        </span>
        <div id="compact-status" class="compact-status-source"><slot name="status"></slot></div>
      ` : nothing}
    `;
  }

  protected override updated(): void {
    const compact = this.presentation === "compact";
    const naming = resolveIds(this, this.getAttribute("aria-labelledby") ?? undefined);
    if (naming.length === 0) naming.push(...this.renderRoot.querySelectorAll("#name-context:not(:empty)"));
    for (const action of this.renderRoot.querySelectorAll("button")) {
      action.ariaLabelledByElements = [...this.renderRoot.querySelectorAll("#title"), ...naming];
      action.ariaDescribedByElements = [
        ...this.renderRoot.querySelectorAll(compact ? "#compact-description, #compact-status" : "#details"),
        ...resolveIds(this, this.getAttribute("aria-describedby") ?? undefined),
      ];
    }
  }
}

define("ocelle-workflow-node", OcelleWorkflowNode);

declare global {
  interface HTMLElementTagNameMap {
    "ocelle-workflow-node": OcelleWorkflowNode;
  }
}
