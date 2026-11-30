import type {
  WorkflowCanvasConnection,
  WorkflowCanvasConnectionRequestDetail,
  WorkflowCanvasMode,
  WorkflowCanvasNode,
  WorkflowCanvasPoint,
  WorkflowCanvasPositionRequestDetail,
  WorkflowCanvasViewportRequestDetail,
} from "../../packages/elements/src/ocelle-workflow-canvas.ts";

type Scenario = "palette" | "unassigned" | "wired" | "previous" | "clipped" | "sole-step";
type Button = HTMLElementTagNameMap["ocelle-button"];

interface AuthoringStep extends WorkflowCanvasNode {
  readonly reviewer: string;
}

interface AuthoringOptions {
  readonly scenario?: Scenario;
  readonly compact?: boolean;
  readonly inspectorOpen?: boolean;
  readonly mode?: WorkflowCanvasMode;
}

interface AuthoringFixture {
  readonly root: HTMLElement;
  readSemanticSnapshot(): string;
}

const reviewerName = "Avery Example";
const reviewId = "security-review-1";
const collectEvidence: AuthoringStep = {
  id: "collect-evidence",
  label: "Collect evidence",
  kind: "Intake",
  accountableRole: "Coordinator",
  reviewer: "",
  outcomes: [{ id: "collected", label: "Collected" }],
};
const securityReview: AuthoringStep = {
  id: reviewId,
  label: "Security review",
  kind: "Approval",
  accountableRole: "Security reviewer",
  reviewer: "",
  outcomes: [
    { id: "approved", label: "Approved" },
    { id: "rejected", label: "Rejected" },
  ],
};
const publishDecision: AuthoringStep = {
  id: "publish-decision",
  label: "Publish decision",
  kind: "Publication",
  accountableRole: "Release lead",
  reviewer: "",
  outcomes: [{ id: "published", label: "Published" }],
};
const requestChanges: AuthoringStep = {
  id: "request-changes",
  label: "Request changes",
  kind: "Revision",
  accountableRole: "Author",
  reviewer: "",
  outcomes: [],
};
const recordDecision: AuthoringStep = {
  id: "record-decision",
  label: "Record decision",
  kind: "Record",
  accountableRole: "Coordinator",
  reviewer: "",
  outcomes: [],
};

const reviewPosition: WorkflowCanvasPoint = { x: 16, y: 16 };
const positions: Readonly<Record<string, WorkflowCanvasPoint>> = {
  "collect-evidence": { x: 16, y: 300 },
  [reviewId]: reviewPosition,
  "publish-decision": { x: 252, y: 192 },
  "request-changes": { x: 252, y: 404 },
  // The publication edge can reach the record without running through another card.
  "record-decision": { x: 476, y: 16 },
};

const publishedEdge: WorkflowCanvasConnection = {
  sourceId: publishDecision.id,
  outcomeId: "published",
  destinationId: recordDecision.id,
};

function startingSteps(scenario: Scenario): readonly AuthoringStep[] {
  if (scenario === "palette") return [collectEvidence, publishDecision, requestChanges, recordDecision];
  const review = { ...securityReview, reviewer: scenario === "unassigned" ? "" : reviewerName };
  if (scenario === "sole-step") return [review];
  if (scenario === "previous") return [collectEvidence, requestChanges, recordDecision, publishDecision, review];
  return [collectEvidence, review, publishDecision, requestChanges, recordDecision];
}

function startingConnections(scenario: Scenario): readonly WorkflowCanvasConnection[] {
  if (scenario === "sole-step") return [];
  if (scenario === "palette" || scenario === "unassigned") return [publishedEdge];
  return [
    { sourceId: collectEvidence.id, outcomeId: "collected", destinationId: reviewId },
    { sourceId: reviewId, outcomeId: "approved", destinationId: publishDecision.id },
    { sourceId: reviewId, outcomeId: "rejected", destinationId: requestChanges.id },
    publishedEdge,
  ];
}

function action(label: string, activate: () => void): Button {
  const button = document.createElement("ocelle-button");
  button.textContent = label;
  button.addEventListener("ocelle-button-activate", activate);
  return button;
}

function focusedControl(root: HTMLElement): Element | null {
  const tree = root.getRootNode();
  return tree instanceof Document || tree instanceof ShadowRoot ? tree.activeElement : null;
}

function operable(control: Element): boolean {
  return control.isConnected && control.getClientRects().length > 0
    && getComputedStyle(control).visibility === "visible"
    && !control.matches(":disabled, [disabled], [unavailable], [aria-disabled=true]")
    && control.closest("[inert]") === null;
}

function collapseWidth(layout: HTMLElement): number {
  const token = getComputedStyle(layout).getPropertyValue("--ocelle-list-detail-collapse").trim();
  const length = Number.parseFloat(token);
  return token.endsWith("rem") ? length * Number.parseFloat(getComputedStyle(layout.ownerDocument.documentElement).fontSize) : length;
}

/** Renders an independent, fictional workflow fixture. */
export function renderWorkflowStudioAuthoring({
  scenario = "palette",
  compact = false,
  inspectorOpen = false,
  mode = "author",
}: AuthoringOptions = {}): AuthoringFixture {
  let steps = startingSteps(scenario);
  let connections = startingConnections(scenario);
  let selectedId = steps.some(({ id }) => id === reviewId) ? reviewId : null;
  let activeMode = mode;
  let drawerPresented = compact && inspectorOpen && selectedId === reviewId;
  let drawerOpener: Button | undefined;
  const root = document.createElement("article");
  root.dataset.story = "workflow-studio-authoring";
  root.toggleAttribute("data-compact", compact);
  root.setAttribute("aria-label", "Workflow authoring");

  const commands = document.createElement("div");
  commands.dataset.workflowActions = "";
  const add = action("Add step", () => { void showPalette(); });
  add.dataset.addStep = "";
  const inspect = action("Inspect workflow", switchMode);
  inspect.dataset.inspectWorkflow = "";
  const selector = document.createElement("ocelle-form-select");
  selector.dataset.stepSelector = "";
  selector.label = "Select workflow step";
  commands.append(add, inspect, selector);

  const layout = document.createElement("ocelle-list-detail");
  layout.narrow = compact;
  layout.detailOpen = true;
  const palette = document.createElement("section");
  palette.slot = "list";
  palette.dataset.workflowPalette = "";
  palette.setAttribute("aria-label", "Step palette");
  const entry = document.createElement("ocelle-action-row");
  entry.rowId = "security-review";
  entry.textContent = "Add Security review";
  entry.addEventListener("ocelle-action-row-activate", addReview);
  const back = action("Back to workflow", () => {
    layout.detailOpen = true;
    selector.focus();
  });
  back.hidden = !compact;
  palette.append(entry, back);

  const detail = document.createElement("section");
  detail.dataset.workflowDetail = "";
  detail.setAttribute("aria-label", "Workflow graph");
  const stepActions = document.createElement("div");
  stepActions.dataset.workflowActions = "";
  stepActions.setAttribute("role", "group");
  stepActions.setAttribute("aria-label", "Workflow step actions");
  const stepButtons = new Map<string, Button>();
  const finding = action("", () => { void revealReviewer(finding); });
  finding.dataset.finding = "";
  const openInspector = action("", () => { void revealReviewer(openInspector); });
  openInspector.dataset.openInspector = "";
  const remove = action("", () => { void removeSelectedStep(); });
  const status = document.createElement("p");
  status.dataset.reviewerStatus = "";
  const indicator = document.createElement("ocelle-status-indicator");
  const statusLabel = document.createTextNode("");
  status.append(indicator, statusLabel);

  const canvas = document.createElement("ocelle-workflow-canvas");
  canvas.dataset.workflowCanvas = "";
  canvas.layout = steps.flatMap(({ id }) => {
    const position = positions[id];
    if (position === undefined) return [];
    const x = scenario === "clipped" && id !== reviewId ? position.x + 1_000 : position.x;
    return [{ nodeId: id, x, y: position.y }];
  });
  const notice = document.createElement("ocelle-notice");
  notice.dataset.editNotice = "";
  notice.tone = "warning";
  notice.announce = true;
  notice.setAttribute("role", "status");
  notice.hidden = true;
  detail.append(stepActions, status, canvas, notice);
  layout.append(palette, detail);

  const fields = document.createElement("section");
  fields.dataset.inspectorFields = "";
  fields.setAttribute("aria-label", "Reviewer details");
  const field = document.createElement("ocelle-form-select");
  field.label = "Accountable reviewer";
  field.name = "reviewer";
  field.append(new Option("Unassigned", ""), new Option(reviewerName, reviewerName));
  fields.append(field);
  const drawer = document.createElement("ocelle-drawer");
  drawer.dataset.workflowDrawer = "";
  drawer.label = "Reviewer inspector";
  drawer.open = drawerPresented;
  root.append(commands, layout, drawer);

  function showGraph(): void {
    canvas.graph = {
      nodes: steps.map(({ id, label, kind, accountableRole, reviewer, outcomes }) => ({
        id, label, kind, accountableRole, outcomes, invalid: id === reviewId && reviewer === "",
      })),
      connections,
    };
  }

  function placeReviewer(): void {
    if (selectedId !== reviewId) {
      if (drawerPresented) drawer.open = false;
      else fields.remove();
      return;
    }
    if (layout.narrow) {
      fields.removeAttribute("slot");
      if (fields.parentElement !== drawer) drawer.append(fields);
    } else if (drawerPresented) {
      drawer.open = false;
    } else {
      fields.slot = "inspector";
      if (fields.parentElement !== layout) layout.append(fields);
    }
  }

  function updateSelection(): void {
    const selected = steps.find(({ id }) => id === selectedId);
    const review = selected?.id === reviewId ? selected : undefined;
    const unassigned = review?.reviewer === "";
    const authoring = activeMode === "author";
    canvas.selectedNodeId = selectedId;
    selector.value = selectedId ?? "";
    status.hidden = review === undefined;
    indicator.tone = unassigned ? "warning" : "success";
    statusLabel.data = unassigned ? "Reviewer unassigned" : "Reviewer assigned";

    showStepAction(finding, authoring && unassigned, "Missing reviewer for Security review");
    showStepAction(openInspector, review !== undefined, "Open reviewer inspector");
    if (authoring && selected !== undefined) {
      remove.dataset.removeStep = selected.id;
      showStepAction(remove, true, `Remove ${selected.label}`);
    } else remove.remove();

    field.disabled = !authoring;
    const reviewer = review?.reviewer ?? "";
    if (field.value !== reviewer) field.value = reviewer;
    placeReviewer();
  }

  function showStepAction(button: Button, shown: boolean, label: string): void {
    if (!shown) {
      button.remove();
      return;
    }
    if (button.parentElement !== stepActions) stepActions.append(button);
    if (button.textContent !== label) button.textContent = label;
  }

  function selectStep(id: string | null): void {
    if (id !== null && !steps.some((step) => step.id === id)) return;
    selectedId = id;
    layout.detailOpen = true;
    updateSelection();
  }

  function updateChooser(): void {
    selector.replaceChildren(new Option("Choose a step", ""), ...steps.map(({ label, id }) => new Option(label, id)));
    selector.disabled = steps.length === 0;
  }

  function insertStepAction(step: AuthoringStep, before: Button | undefined): void {
    const select = action(`Select ${step.label}`, () => { selectStep(step.id); });
    select.dataset.selectStep = step.id;
    stepActions.insertBefore(select, before ?? null);
    stepButtons.set(step.id, select);
  }

  function updateMode(): void {
    const authoring = activeMode === "author";
    canvas.mode = activeMode;
    inspect.textContent = authoring ? "Inspect workflow" : "Edit workflow";
    add.hidden = !authoring;
    entry.hidden = !authoring;
    notice.hidden = true;
    updateSelection();
  }

  function switchMode(): void {
    activeMode = activeMode === "author" ? "read-only" : "author";
    layout.detailOpen = true;
    updateMode();
  }

  async function showPalette(): Promise<void> {
    layout.detailOpen = false;
    await layout.updateComplete;
    if (operable(entry)) entry.focus();
  }

  function addReview(): void {
    if (activeMode !== "author" || steps.some(({ id }) => id === reviewId)) return;
    const index = steps.findIndex(({ id }) => id === publishDecision.id);
    const insertion = index < 0 ? steps.length : index;
    steps = [...steps.slice(0, insertion), securityReview, ...steps.slice(insertion)];
    canvas.layout = [...canvas.layout, { nodeId: reviewId, ...reviewPosition }];
    entry.unavailable = true;
    const before = stepButtons.get(publishDecision.id) ?? (remove.parentElement === stepActions ? remove : undefined);
    insertStepAction(securityReview, before);
    updateChooser();
    showGraph();
    selectStep(reviewId);
  }

  async function removeSelectedStep(): Promise<void> {
    if (activeMode !== "author" || selectedId === null) return;
    const removedId = selectedId;
    const index = steps.findIndex(({ id }) => id === removedId);
    const button = stepButtons.get(removedId);
    const active = focusedControl(root);
    const ownsFocus = active === remove || active === button || active === finding || active === openInspector || active === field;
    const visible = ({ id }: AuthoringStep): boolean => {
      const candidate = stepButtons.get(id);
      return candidate !== undefined && operable(candidate);
    };
    const survivor = steps.slice(index + 1).find(visible) ?? steps.slice(0, index).findLast(visible);
    steps = steps.filter(({ id }) => id !== removedId);
    connections = connections.filter(({ sourceId, destinationId }) => sourceId !== removedId && destinationId !== removedId);
    canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== removedId);
    button?.remove();
    stepButtons.delete(removedId);
    if (removedId === reviewId) entry.unavailable = false;
    selectedId = survivor?.id ?? steps[index]?.id ?? steps.at(-1)?.id ?? null;
    notice.hidden = true;
    updateChooser();
    showGraph();
    updateSelection();
    if (ownsFocus && !drawerPresented) {
      const target = survivor === undefined ? (steps.length === 0 ? add : selector) : stepButtons.get(survivor.id);
      await target?.updateComplete;
      target?.focus();
    }
  }

  async function revealReviewer(opener: Button): Promise<void> {
    if (selectedId !== reviewId) return;
    drawerOpener = opener;
    layout.detailOpen = true;
    placeReviewer();
    if (layout.narrow) {
      drawerPresented = true;
      drawer.open = true;
    }
    await Promise.all([layout.updateComplete, drawer.updateComplete, field.updateComplete]);
    if (canvas.selectedNodeId === reviewId && operable(field) && (!layout.narrow || drawer.open)) field.focus();
  }

  async function returnDrawerFocus(): Promise<void> {
    drawerPresented = false;
    const opener = drawerOpener;
    drawerOpener = undefined;
    placeReviewer();
    await layout.updateComplete;
    if (!root.isConnected || drawer.open) return;
    const active = focusedControl(root);
    if (active !== null && active !== layout && active !== root.ownerDocument.body
      && active !== root.ownerDocument.documentElement && !drawer.contains(active) && operable(active)) return;
    const target = opener !== undefined && operable(opener) ? opener : steps.length > 0 ? selector : add;
    target.focus();
  }

  selector.addEventListener("ocelle-form-select-change", () => { selectStep(selector.value === "" ? null : selector.value); });
  field.addEventListener("ocelle-form-select-change", () => {
    if (activeMode !== "author" || selectedId !== reviewId) return;
    steps = steps.map((step) => step.id === reviewId ? { ...step, reviewer: field.value } : step);
    showGraph();
    updateSelection();
  });
  canvas.addEventListener("ocelle-workflow-node-select", (event) => {
    selectStep((event as CustomEvent<{ nodeId: string }>).detail.nodeId);
  });
  canvas.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
    canvas.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
  });
  canvas.addEventListener("ocelle-workflow-canvas-position-request", (event) => {
    if (activeMode !== "author") return;
    const { nodeId, position } = (event as CustomEvent<WorkflowCanvasPositionRequestDetail>).detail;
    canvas.layout = canvas.layout.map((item) => item.nodeId === nodeId ? { nodeId, ...position } : item);
  });
  canvas.addEventListener("ocelle-workflow-canvas-connection-request", (event) => {
    if (activeMode !== "author") return;
    const { sourceId, outcomeId, destinationId, operation } = (event as CustomEvent<WorkflowCanvasConnectionRequestDetail>).detail;
    if (operation !== "disconnect" && destinationId === collectEvidence.id) {
      notice.textContent = "Collect evidence starts this workflow. Choose a later destination.";
      notice.hidden = false;
      return;
    }
    const chosen = (edge: WorkflowCanvasConnection): boolean => edge.sourceId === sourceId && edge.outcomeId === outcomeId;
    const accepted = { sourceId, outcomeId, destinationId };
    if (operation === "disconnect") connections = connections.filter((edge) => !chosen(edge));
    else if (connections.some(chosen)) connections = connections.map((edge) => chosen(edge) ? accepted : edge);
    else connections = [...connections, accepted];
    notice.hidden = true;
    showGraph();
  });
  drawer.addEventListener("ocelle-drawer-close", () => { void returnDrawerFocus(); });
  let mounted = false;
  const resize = new ResizeObserver(([measurement]) => {
    if (!layout.isConnected) {
      if (mounted) resize.disconnect();
      return;
    }
    if (measurement === undefined) return;
    mounted = true;
    const inlineSize = measurement.borderBoxSize[0]?.inlineSize ?? layout.getBoundingClientRect().width;
    const narrow = inlineSize < collapseWidth(layout);
    if (narrow === layout.narrow) return;
    const carryReviewerFocus = narrow && focusedControl(root) === field;
    layout.narrow = narrow;
    back.hidden = !narrow;
    placeReviewer();
    if (carryReviewerFocus) {
      drawerPresented = true;
      drawer.open = true;
    }
  });
  resize.observe(layout, { box: "border-box" });

  for (const step of steps) {
    if (scenario !== "clipped" || step.id === reviewId) insertStepAction(step, undefined);
  }
  entry.unavailable = selectedId === reviewId;
  updateChooser();
  showGraph();
  updateMode();
  return {
    root,
    readSemanticSnapshot: () => JSON.stringify({ steps, connections }),
  };
}
