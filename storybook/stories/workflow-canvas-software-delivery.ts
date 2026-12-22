import "../../packages/elements/src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
import type {
  WorkflowCanvasConnectionRequestDetail,
  WorkflowCanvasGraph,
  WorkflowCanvasLayoutEntry,
  WorkflowCanvasMode,
  WorkflowCanvasPositionRequestDetail,
  WorkflowCanvasViewportRequestDetail,
} from "../../packages/elements/src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";

const initialGraph: WorkflowCanvasGraph = {
  nodes: [
    {
      id: "feature-request", label: "Feature request", kind: "Trigger", accountableRole: "Requester",
      outcomes: [{ id: "submitted", label: "Submitted" }], compact: { icon: "inbox", iconTint: "success" },
    },
    {
      id: "plan-feature", label: "Plan feature", kind: "Integration", accountableRole: "Planner",
      outcomes: [{ id: "planned", label: "Plan ready" }], compact: { typeLabel: "Spec Kitty", icon: "folder", iconTint: "accent" },
    },
    {
      id: "ratify-plan", label: "Ratify plan", kind: "Governance", accountableRole: "Reviewer", waiting: true,
      outcomes: [{ id: "approved", label: "Approved" }, { id: "changes-requested", label: "Changes requested" }],
      compact: { icon: "file", iconTint: "warning" },
    },
    {
      id: "implement-changes", label: "Implement changes", kind: "Execution", accountableRole: "Implementer",
      outcomes: [{ id: "implemented", label: "Implemented" }], compact: { icon: "settings", iconTint: "info" },
    },
    {
      id: "revise-plan", label: "Revise plan", kind: "Planning", accountableRole: "Planner",
      outcomes: [{ id: "revised", label: "Revised" }], compact: { icon: "history", iconTint: "accent" },
    },
    {
      id: "complete", label: "Complete", kind: "State", accountableRole: "Release lead", outcomes: [],
      compact: { icon: "arrow-end", iconTint: "neutral" },
    },
  ],
  connections: [
    { sourceId: "feature-request", outcomeId: "submitted", destinationId: "plan-feature" },
    { sourceId: "plan-feature", outcomeId: "planned", destinationId: "ratify-plan" },
    { sourceId: "ratify-plan", outcomeId: "approved", destinationId: "implement-changes" },
    { sourceId: "ratify-plan", outcomeId: "changes-requested", destinationId: "revise-plan" },
    { sourceId: "implement-changes", outcomeId: "implemented", destinationId: "complete" },
    { sourceId: "revise-plan", outcomeId: "revised", destinationId: "complete" },
  ],
};

const initialLayout: readonly WorkflowCanvasLayoutEntry[] = [
  { nodeId: "feature-request", x: 290, y: 22 },
  { nodeId: "plan-feature", x: 290, y: 130 },
  { nodeId: "ratify-plan", x: 290, y: 238 },
  { nodeId: "implement-changes", x: 140, y: 364 },
  { nodeId: "revise-plan", x: 440, y: 364 },
  { nodeId: "complete", x: 290, y: 484 },
];

export function renderSoftwareDelivery(): HTMLElement {
  const frame = document.createElement("article");
  frame.dataset.story = "workflow-canvas-software-delivery";
  frame.setAttribute("aria-label", "Software delivery");

  const canvas = document.createElement("ocelle-workflow-canvas");
  canvas.graph = structuredClone(initialGraph);
  canvas.layout = structuredClone(initialLayout);
  canvas.selectedNodeId = "ratify-plan";

  const tools = document.createElement("div");
  tools.className = "software-delivery-controls";
  const modes = document.createElement("div");
  modes.setAttribute("role", "group");
  modes.setAttribute("aria-label", "Canvas mode");
  const modeButtons = new Map<WorkflowCanvasMode, HTMLButtonElement>();
  const modeLabels = { author: "Author", "read-only": "Inspect" } satisfies Record<WorkflowCanvasMode, string>;

  const setMode = (mode: WorkflowCanvasMode): void => {
    canvas.mode = mode;
    for (const [value, button] of modeButtons) button.setAttribute("aria-pressed", String(value === mode));
  };
  for (const mode of ["author", "read-only"] as const) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = modeLabels[mode];
    button.addEventListener("click", () => { setMode(mode); });
    modeButtons.set(mode, button);
    modes.append(button);
  }
  setMode("author");

  const edits = document.createElement("input");
  edits.type = "checkbox";
  edits.checked = true;
  const editsLabel = document.createElement("label");
  editsLabel.append(edits, "Apply edits");
  tools.append(modes, editsLabel);

  canvas.addEventListener("ocelle-workflow-node-select", (event) => {
    canvas.selectedNodeId = (event as CustomEvent<{ nodeId: string }>).detail.nodeId;
  });
  canvas.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
    canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
  });
  canvas.addEventListener("ocelle-workflow-canvas-position-request", (event) => {
    if (!edits.checked) return;
    const { nodeId, position } = (event as CustomEvent<WorkflowCanvasPositionRequestDetail>).detail;
    canvas.layout = canvas.layout.map((entry) => entry.nodeId === nodeId ? { nodeId, ...position } : entry);
  });
  canvas.addEventListener("ocelle-workflow-canvas-connection-request", (event) => {
    if (!edits.checked) return;
    const { operation, sourceId, outcomeId, destinationId } = (event as CustomEvent<WorkflowCanvasConnectionRequestDetail>).detail;
    const remaining = canvas.graph.connections.filter((edge) => edge.sourceId !== sourceId || edge.outcomeId !== outcomeId);
    const connections = operation === "disconnect" ? remaining : [...remaining, { sourceId, outcomeId, destinationId }];
    canvas.graph = { ...canvas.graph, connections };
  });

  frame.append(tools, canvas);
  return frame;
}
