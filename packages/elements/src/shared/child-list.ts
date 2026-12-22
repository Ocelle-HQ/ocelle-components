// The shared shell of the two ordered child lists — `ocelle-event-timeline` and `ocelle-evidence-chain` (019
// FR-001, FR-016; reviews/phase-8/round-5: the lists' duplicated shell, extracted behaviour-identically). The lists
// differ in their item tag, their observer's options, their styles and their render; the shell is the manual slot
// assignment, the `label` property, the observed host `aria-label` and the update a change of it renders. Internal,
// not an entry point and not in the manifest.
import { LitElement } from "lit";

/** The shell of an ordered list of named children: manual slot assignment, a `label` property, an observed host `aria-label`, and the re-render a change of the name requests. */
export class ChildList extends LitElement {
  /** Manual slot assignment: the list assigns each child to its item's slot (internal). @ignore */
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, slotAssignment: "manual" };

  static override properties = {
    // Stryker disable next-line ObjectLiteral: equivalent, {} gives Lit's default options, which are type String's (attribute "label", the default converter, not reflected)
    label: { type: String },
  };

  /** `aria-label` is observed, not a property: a non-blank host `aria-label` names the list, so its change updates the element. */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "aria-label"];
  }

  /**
   * Names the list when the host has no non-blank `aria-label`; not shown. Trimmed; empty or white space counts as
   * absent.
   *
   * @default undefined
   */
  declare label: string | undefined;

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    // Stryker disable next-line ConditionalExpression: equivalent for the `true` variant, an update for another attribute, with no property changed, renders the same list
    if (name === "aria-label") this.requestUpdate();
  }
}
