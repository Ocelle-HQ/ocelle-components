// The tooltip writes plain text and may have to reattach the node. Check ownership after those DOM operations,
// before offering the description to the button. A connected span belongs to its parent's authored tree.
export function ownsDescription(owner: Element, root: Node, retained: HTMLSpanElement | undefined, span: HTMLSpanElement): boolean {
  return retained === span && span.parentElement === owner && span.isConnected && span.getRootNode() === root
    && span.slot === "description" && span.textContent !== "";
}
