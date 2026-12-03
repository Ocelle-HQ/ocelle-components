import "../../packages/elements/src/ocelle-workflow-canvas.ts";

export function renderSoftwareDelivery(): HTMLElement {
  const frame = document.createElement("article");
  frame.dataset.story = "workflow-canvas-software-delivery";
  frame.append(document.createElement("ocelle-workflow-canvas"));
  return frame;
}
