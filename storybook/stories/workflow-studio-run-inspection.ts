import type { WorkflowCanvasGraph, WorkflowCanvasViewportRequestDetail } from "../../packages/elements/src/workflow-canvas-types.ts";

const interviewId = "planning-interview";
const reviewId = "plan-revision-review";

interface RunEvent {
  readonly time: string;
  readonly title: string;
  readonly actor: string;
  readonly role: string;
  readonly evidence: string;
}

function timelineEntry(event: RunEvent): HTMLElementTagNameMap["ocelle-timeline-event"] {
  const entry = document.createElement("ocelle-timeline-event");
  entry.time = event.time;
  const title = document.createElement("strong");
  title.textContent = event.title;
  const actor = document.createElement("p");
  actor.textContent = `${event.actor} · ${event.role}`;
  const evidence = document.createElement("p");
  evidence.textContent = event.evidence;
  entry.append(title, actor, evidence);
  return entry;
}

function collapseWidth(layout: HTMLElement): number {
  const token = getComputedStyle(layout).getPropertyValue("--ocelle-list-detail-collapse").trim();
  const length = Number.parseFloat(token);
  return token.endsWith("rem") ? length * Number.parseFloat(getComputedStyle(document.documentElement).fontSize) : length;
}

/** Mounts an independent fictional run with the real inspection controls. */
export function renderWorkflowStudioRunInspection({ compact = false } = {}) {
  const run = { id: "northbridge-planning-run", name: "Northbridge planning run", revision: "PLAN-007" };
  const graph: WorkflowCanvasGraph = {
    nodes: [
      {
        id: interviewId, label: "Planning interview", kind: "Interview", accountableRole: "Data owner",
        waiting: true, status: "Awaiting answer", outcomes: [{ id: "answer", label: "Answer recorded" }],
      },
      {
        id: reviewId, label: "Plan revision review", kind: "Review", accountableRole: "Engineering lead",
        status: "Pending", outcomes: [],
      },
    ],
    connections: [{ sourceId: interviewId, outcomeId: "answer", destinationId: reviewId }],
  };
  const submissions: string[] = [];
  const events: RunEvent[] = [];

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
  steps.toggleAttribute("data-run-steps");
  const stepActions = new Map<string, HTMLElementTagNameMap["ocelle-button"]>();
  for (const { id, label } of graph.nodes) {
    selector.append(new Option(label, id));
    const step = document.createElement("ocelle-button");
    step.dataset.selectStep = id;
    step.textContent = `Select ${label}`;
    step.addEventListener("ocelle-button-activate", () => { selectStep(id); });
    stepActions.set(id, step);
    steps.append(step);
  }

  const detail = document.createElement("section");
  detail.toggleAttribute("data-workflow-detail");
  detail.setAttribute("aria-label", "Run details");
  const back = document.createElement("ocelle-button");
  back.textContent = "Back to run steps";
  back.hidden = !compact;
  back.addEventListener("ocelle-button-activate", () => {
    layout.detailOpen = false;
    void layout.updateComplete.then(() => { stepActions.get(selector.value)?.focus(); });
  });

  const canvas = document.createElement("ocelle-workflow-canvas");
  canvas.toggleAttribute("data-workflow-canvas");
  canvas.setAttribute("aria-label", "Run workflow");
  canvas.mode = "read-only";
  canvas.graph = graph;
  canvas.layout = [
    { nodeId: interviewId, x: 16, y: 16 },
    { nodeId: reviewId, x: 16, y: 176 },
  ];

  const status = document.createElement("p");
  status.toggleAttribute("data-run-status");
  const indicator = document.createElement("ocelle-status-indicator");
  const statusText = document.createTextNode("");
  status.append(indicator, statusText);
  const facts = document.createElement("ocelle-facts");
  const revision = document.createElement("ocelle-fact");
  revision.label = "Plan revision";
  revision.textContent = run.revision;
  const decision = document.createElement("ocelle-fact");
  decision.label = "Decision";
  facts.append(revision, decision);

  const opener = document.createElement("ocelle-button");
  opener.toggleAttribute("data-open-interview");
  opener.textContent = "Open planning interview";
  const dialog = document.createElement("ocelle-dialog");
  dialog.toggleAttribute("data-interview-dialog");
  dialog.label = "Planning interview";

  const form = document.createElement("form");
  form.toggleAttribute("data-interview-form");
  const answer = document.createElement("ocelle-form-textarea");
  answer.toggleAttribute("data-interview-answer");
  answer.label = "Interview answer";
  answer.name = "answer";
  answer.required = true;
  opener.addEventListener("ocelle-button-activate", () => {
    dialog.open = true;
    void Promise.all([dialog.updateComplete, answer.updateComplete]).then(() => { answer.focus(); });
  });
  const save = document.createElement("button");
  save.type = "submit";
  save.toggleAttribute("data-save-answer");
  save.textContent = "Save answer";
  const confirmation = document.createElement("p");
  confirmation.setAttribute("role", "status");
  form.append(answer, save, confirmation);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = new FormData(form).get("answer");
    if (typeof value !== "string" || events.length > 0) return;
    submissions.push(value);
    if (submissions.length === 1) {
      answer.error = "Answer could not be saved. Try again.";
      return;
    }
    answer.error = "";
    answer.readOnly = true;
    save.disabled = true;
    confirmation.textContent = "Answer recorded.";
    events.push({ time: "09:10", title: "Answer recorded", actor: "Mira Example", role: "Data owner", evidence: value }, {
      time: "09:25", title: "Plan revision reviewed", actor: "Rowan Example", role: "Engineering lead",
      evidence: `${run.revision} · Approved for initial review`,
    });
    timeline.append(...events.map(timelineEntry));
    showStepStatus(selector.value);
  });
  dialog.append(form);

  const timeline = document.createElement("ocelle-event-timeline");
  timeline.toggleAttribute("data-run-timeline");
  timeline.label = "Run timeline";
  function showStepStatus(id: string): void {
    const interview = id === interviewId;
    const recorded = events.length > 0;
    if (recorded) {
      indicator.tone = "success";
      statusText.textContent = interview ? "Answer recorded" : "Reviewed";
      decision.textContent = "Approved for initial review";
    } else {
      indicator.tone = interview ? "warning" : "neutral";
      statusText.textContent = interview ? "Awaiting answer" : "Pending";
      decision.textContent = "Engineering review follows the planning interview";
    }
  }

  function selectStep(id: string): void {
    if (!stepActions.has(id)) return;
    selector.value = id;
    canvas.selectedNodeId = id;
    layout.detailOpen = true;
    for (const [stepId, action] of stepActions) action.setAttribute("aria-current", stepId === id ? "step" : "false");
    showStepStatus(id);
  }

  selector.addEventListener("ocelle-form-select-change", () => { selectStep(selector.value); });
  canvas.addEventListener("ocelle-workflow-node-select", (event) => {
    selectStep((event as CustomEvent<{ nodeId: string }>).detail.nodeId);
  });
  canvas.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
    canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
  });
  dialog.addEventListener("ocelle-dialog-close", () => {
    void layout.updateComplete.then(() => {
      const focused = document.activeElement;
      if (focused !== null && focused !== document.body && focused !== opener && !dialog.contains(focused)) return;
      const visible = opener.checkVisibility({ visibilityProperty: true }) && !opener.disabled && !opener.busy;
      (visible ? opener : selector).focus();
    });
  });

  detail.append(back, status, facts, opener, canvas, timeline);
  layout.append(steps, detail);
  root.append(title, selector, layout, dialog);
  selectStep(interviewId);
  let mounted = false;
  const resize = new ResizeObserver(([measurement]) => {
    if (!layout.isConnected) {
      if (mounted) resize.disconnect();
      return;
    }
    if (measurement === undefined) return;
    mounted = true;
    const inlineSize = measurement.borderBoxSize[0]?.inlineSize ?? layout.getBoundingClientRect().width;
    layout.narrow = compact || inlineSize < collapseWidth(layout);
    back.hidden = !layout.narrow;
  });
  resize.observe(layout, { box: "border-box" });
  return {
    root,
    readSemanticSnapshot: () => JSON.stringify({ graph, run, events }),
    readSubmissions: (): readonly string[] => submissions.slice(),
  };
}
