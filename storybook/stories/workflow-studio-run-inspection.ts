import { deepActive } from "../../packages/elements/src/shared/focusable.ts";
import { below, publishedCollapse, threshold } from "../../packages/elements/src/shared/tiers.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasViewportRequestDetail } from "../../packages/elements/src/shared/workflow-canvas-types.ts";

const interviewId = "planning-interview";
const reviewId = "plan-revision-review";

function recordedStepStatus(id: string): string {
  return id === interviewId ? "Answer recorded" : "Reviewed";
}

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

function collapseWidth(layout: HTMLElementTagNameMap["ocelle-list-detail"]): number {
  const style = getComputedStyle(layout);
  return threshold({
    attribute: layout.collapseBelow,
    token: style.getPropertyValue("--ocelle-list-detail-collapse"),
    published: publishedCollapse,
    rootFontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    hostFontSize: Number.parseFloat(style.fontSize),
  });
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
    { nodeId: reviewId, x: 252, y: 16 },
  ];

  const status = document.createElement("p");
  status.toggleAttribute("data-run-status");
  const indicator = document.createElement("ocelle-status-indicator");
  const statusText = new Text();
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
  opener.addEventListener("ocelle-button-activate", () => { dialog.open = true; });

  const form = document.createElement("form");
  form.toggleAttribute("data-interview-form");
  const answer = document.createElement("ocelle-form-textarea");
  answer.toggleAttribute("data-interview-answer");
  answer.label = "Interview answer";
  answer.name = "answer";
  answer.required = true;
  answer.toggleAttribute("autofocus");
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
    canvas.graph = {
      nodes: graph.nodes.map((node) => ({ ...node, waiting: false, status: recordedStepStatus(node.id) })),
      connections: graph.connections,
    };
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
      statusText.textContent = recordedStepStatus(id);
      decision.textContent = "Approved for initial review";
    } else {
      if (interview) indicator.tone = "warning";
      else indicator.removeAttribute("tone");
      statusText.textContent = interview ? "Awaiting answer" : "Pending";
      decision.textContent = "Engineering review follows the planning interview";
    }
  }

  function selectStep(id: string): void {
    if (!stepActions.has(id)) return;
    selector.value = id;
    canvas.selectedNodeId = id;
    layout.detailOpen = true;
    for (const [stepId, action] of stepActions) action.setAttribute("aria-current", stepId === id ? "step" : "");
    showStepStatus(id);
  }

  selector.addEventListener("ocelle-form-select-change", () => { selectStep(selector.value); });
  canvas.addEventListener("ocelle-workflow-node-select", (event) => {
    selectStep((event as CustomEvent<{ nodeId: string }>).detail.nodeId);
  });
  canvas.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
    canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
  });
  async function restoreInterviewFocus(): Promise<void> {
    await layout.updateComplete;
    const active = deepActive();
    if (active !== null && active.getRootNode() !== layout.shadowRoot
      && !opener.matches(":focus-within") && !dialog.matches(":focus-within")) return;
    // Native focus can lag a close listener that disables the opener or makes it inert.
    if (opener.checkVisibility({ visibilityProperty: true }) && !opener.disabled && !opener.busy && opener.closest("[inert]") === null) {
      opener.focus();
      if (opener.matches(":focus-within")) return;
    }
    selector.focus();
  }
  dialog.addEventListener("ocelle-dialog-close", () => {
    // Let synchronous close listeners schedule their pane changes before reading updateComplete.
    queueMicrotask(() => { void restoreInterviewFocus(); });
  });

  detail.append(back, status, facts, opener, canvas, timeline);
  layout.append(steps, detail);
  root.append(title, selector, layout, dialog);
  selectStep(interviewId);
  let mounted = false;
  const resize = new ResizeObserver((measurements) => {
    if (!layout.isConnected) {
      if (mounted) resize.disconnect();
      return;
    }
    for (const measurement of measurements) {
      mounted = true;
      const inlineSize = measurement.borderBoxSize[0]?.inlineSize ?? layout.getBoundingClientRect().width;
      layout.narrow = compact || below(inlineSize, collapseWidth(layout));
      back.hidden = !layout.narrow;
    }
  });
  resize.observe(layout, { box: "border-box" });
  return {
    root,
    readSemanticSnapshot: () => JSON.stringify({ graph, run, events }),
    readSubmissions: (): readonly string[] => submissions.slice(),
  };
}
