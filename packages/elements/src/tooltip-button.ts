// Internal handoff between the independently loadable button and tooltip entries.
export interface TooltipButton {
  readonly control: HTMLButtonElement | HTMLAnchorElement | null;
  describe(owner: Element, node: Element): void;
  undescribe(owner: Element, node: Element): void;
}

interface Readiness {
  readonly callbacks: Set<() => void>;
  capability?: TooltipButton;
  control?: TooltipButton["control"];
  root?: Node;
}

// The element can be unresolved and the defining entry can arrive from a separate bundle. Both copies use its state.
const key = Symbol.for("ocelle.tooltip.button");
type Carrier = Element & { [key]?: Readiness };

function readiness(target: Carrier): Readiness {
  const existing = target[key];
  if (existing !== undefined) return existing;
  const state: Readiness = { callbacks: new Set() };
  Object.defineProperty(target, key, { value: state });
  return state;
}

export function tooltipButton(target: Carrier): TooltipButton | undefined {
  return target[key]?.capability;
}

/** Observes later render changes. The caller also checks for a control already rendered on this exact host. */
export function watchTooltipButton(target: Element, changed: () => void): () => void {
  const { callbacks } = readiness(target);
  callbacks.add(changed);
  return () => { callbacks.delete(changed); };
}

export function publishTooltipButton(target: Element, capability: TooltipButton): void {
  const state = readiness(target);
  const control = capability.control;
  const root = target.getRootNode();
  if (state.capability === capability && state.control === control && state.root === root) return;
  state.capability = capability;
  state.control = control;
  state.root = root;
  for (const callback of [...state.callbacks]) callback();
}
