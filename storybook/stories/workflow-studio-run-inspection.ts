import type { WorkflowCanvasGraph } from "../../packages/elements/src/workflow-canvas-types.ts";

/** Mounts an independent fictional run with the real inspection controls. */
export function renderWorkflowStudioRunInspection({ compact = false } = {}) {
  const run = { id: "northbridge-planning-run", name: "Northbridge planning run", revision: "PLAN-007" };
  const graph: WorkflowCanvasGraph = {
    nodes: [
      {
        id: "planning-interview", label: "Planning interview", kind: "Interview", accountableRole: "Data owner",
        waiting: true, status: "Awaiting answer", outcomes: [{ id: "answer", label: "Answer recorded" }],
      },
      {
        id: "plan-revision-review", label: "Plan revision review", kind: "Review", accountableRole: "Engineering lead",
        status: "Pending", outcomes: [],
      },
    ],
    connections: [{ sourceId: "planning-interview", outcomeId: "answer", destinationId: "plan-revision-review" }],
  };
  const submissions: string[] = [];

  const root = document.createElement("article");
  root.dataset.story = "workflow-studio-run-inspection";
  root.toggleAttribute("data-compact", compact);
  root.setAttribute("aria-label", "Run inspection");
  const title = document.createElement("h2");
  title.textContent = run.name;

  const selector = document.createElement("ocelle-form-select");
  selector.toggleAttribute("data-step-selector");
  selector.label = "Select workflow step";

  const layout = document.createElement("ocelle-list-detail");
  layout.narrow = compact;
  layout.detailOpen = true;
  const steps = document.createElement("section");
  steps.slot = "list";
  steps.setAttribute("aria-label", "Run steps");
  for (const { id, label } of graph.nodes) {
    selector.append(new Option(label, id));
    const step = document.createElement("ocelle-button");
    step.dataset.selectStep = id;
    step.textContent = `Select ${label}`;
    steps.append(step);
  }

  const detail = document.createElement("section");
  detail.toggleAttribute("data-workflow-detail");
  detail.setAttribute("aria-label", "Run details");

  const canvas = document.createElement("ocelle-workflow-canvas");
  canvas.toggleAttribute("data-workflow-canvas");
  canvas.setAttribute("aria-label", "Run workflow");
  canvas.mode = "read-only";
  canvas.graph = graph;
  canvas.layout = [
    { nodeId: "planning-interview", x: 16, y: 16 },
    { nodeId: "plan-revision-review", x: 16, y: 176 },
  ];
  canvas.selectedNodeId = "planning-interview";

  const status = document.createElement("p");
  status.toggleAttribute("data-run-status");
  const indicator = document.createElement("ocelle-status-indicator");
  indicator.tone = "warning";
  status.append(indicator, "Awaiting answer");
  const facts = document.createElement("ocelle-facts");
  const revision = document.createElement("ocelle-fact");
  revision.label = "Plan revision";
  revision.textContent = run.revision;
  const decision = document.createElement("ocelle-fact");
  decision.label = "Decision";
  decision.textContent = "Engineering review follows the planning interview";
  facts.append(revision, decision);

  const opener = document.createElement("ocelle-button");
  opener.toggleAttribute("data-open-interview");
  opener.textContent = "Open planning interview";
  const dialog = document.createElement("ocelle-dialog");
  dialog.toggleAttribute("data-interview-dialog");
  dialog.label = "Planning interview";
  opener.addEventListener("ocelle-button-activate", () => { dialog.open = true; });

  const form = document.createElement("form");
  form.toggleAttribute("data-interview-form");
  const answer = document.createElement("ocelle-form-textarea");
  answer.toggleAttribute("data-interview-answer");
  answer.label = "Interview answer";
  answer.name = "answer";
  answer.required = true;
  const save = document.createElement("button");
  save.type = "submit";
  save.toggleAttribute("data-save-answer");
  save.textContent = "Save answer";
  form.append(answer, save);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = new FormData(form).get("answer");
    if (typeof value === "string") submissions.push(value);
  });
  dialog.append(form);

  const timeline = document.createElement("ocelle-event-timeline");
  timeline.toggleAttribute("data-run-timeline");
  timeline.label = "Run timeline";
  detail.append(status, facts, opener, canvas, timeline);
  layout.append(steps, detail);
  root.append(title, selector, layout, dialog);
  return {
    root,
    readSemanticSnapshot: () => JSON.stringify({ graph, run, events: [] }),
    readSubmissions: (): readonly string[] => submissions.slice(),
  };
}
