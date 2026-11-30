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
  return control.checkVisibility({ visibilityProperty: true })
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
  canvas.mode = mode;
  canvas.selectedNodeId = hasReview() ? reviewId : null;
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
  // The native drawer keeps its contents during the close animation.
  let drawerPresented = false;
  if (compact && inspectorOpen && canvas.selectedNodeId === reviewId) openDrawer();
  root.append(commands, layout, drawer);

  function showGraph(): void {
    canvas.graph = {
      nodes: steps.map(({ reviewer, ...node }) => ({
        ...node, invalid: node.id === reviewId && reviewer === "",
      })),
      connections,
    };
  }

  function openDrawer(): void {
    drawerPresented = true;
    drawer.open = true;
  }

  function placeReviewer(): void {
    const hasReviewer = canvas.selectedNodeId === reviewId;
    if (drawerPresented && !(hasReviewer && layout.narrow)) {
      drawer.open = false;
      return;
    }
    if (!hasReviewer) {
      fields.remove();
      return;
    }
    const inspector = layout.narrow ? drawer : layout;
    if (layout.narrow) fields.removeAttribute("slot");
    else fields.slot = "inspector";
    if (fields.parentElement !== inspector) inspector.append(fields);
  }

  function updateSelection(): void {
    const selected = steps.find(({ id }) => id === canvas.selectedNodeId);
    const review = selected?.id === reviewId ? selected : undefined;
    const unassigned = review?.reviewer === "";
    const authoring = canvas.mode === "author";
    selector.value = canvas.selectedNodeId ?? "";
    status.hidden = review === undefined;
    indicator.tone = unassigned ? "warning" : "success";
    statusLabel.data = unassigned ? "Reviewer unassigned" : "Reviewer assigned";

    showStepAction(finding, authoring && unassigned, "Missing reviewer for Security review");
    showStepAction(openInspector, review !== undefined, "Open reviewer inspector");
    if (authoring && selected !== undefined) {
      remove.dataset.removeStep = selected.id;
      showStepAction(remove, true, `Remove ${selected.label}`);
    } else remove.remove();

    // Set the attribute before rendering so the form-associated disabled callback sees the new mode.
    field.toggleAttribute("disabled", !authoring);
    field.value = review?.reviewer ?? "";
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

  function selectStep(id: string): void {
    if (id !== "" && !steps.some((step) => step.id === id)) return;
    canvas.selectedNodeId = id || null;
    layout.detailOpen = true;
    updateSelection();
  }

  function hasReview(): boolean {
    return steps.some(({ id }) => id === reviewId);
  }

  function updateChooser(): void {
    selector.replaceChildren(new Option("Choose a step", ""), ...steps.map(({ label, id }) => new Option(label, id)));
    selector.disabled = steps.length === 0;
    entry.unavailable = hasReview();
  }

  function insertStepAction(step: AuthoringStep, before: Button | undefined): void {
    const select = action(`Select ${step.label}`, () => { selectStep(step.id); });
    select.dataset.selectStep = step.id;
    stepActions.insertBefore(select, before ?? null);
    stepButtons.set(step.id, select);
  }

  function updateMode(): void {
    const authoring = canvas.mode === "author";
    inspect.textContent = authoring ? "Inspect workflow" : "Edit workflow";
    add.hidden = !authoring;
    entry.hidden = !authoring;
    notice.hidden = true;
    updateSelection();
  }

  function switchMode(): void {
    canvas.mode = canvas.mode === "author" ? "read-only" : "author";
    layout.detailOpen = true;
    updateMode();
  }

  async function showPalette(): Promise<void> {
    layout.detailOpen = false;
    await layout.updateComplete;
    if (operable(entry)) entry.focus();
  }

  function addReview(): void {
    if (canvas.mode !== "author" || hasReview()) return;
    const index = steps.findIndex(({ id }) => id === publishDecision.id);
    const insertion = index < 0 ? steps.length : index;
    steps = steps.toSpliced(insertion, 0, securityReview);
    canvas.layout = [...canvas.layout, { nodeId: reviewId, ...reviewPosition }];
    const before = stepButtons.get(publishDecision.id) ?? (remove.parentElement === stepActions ? remove : undefined);
    insertStepAction(securityReview, before);
    updateChooser();
    showGraph();
    selectStep(reviewId);
  }

  async function removeSelectedStep(): Promise<void> {
    const removedId = canvas.selectedNodeId;
    if (canvas.mode !== "author" || removedId === null) return;
    const index = steps.findIndex(({ id }) => id === removedId);
    const button = stepButtons.get(removedId);
    const active = focusedControl(root);
    const ownsFocus = [remove, button, finding, openInspector, field].some((control) => control === active);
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
    canvas.selectedNodeId = survivor?.id ?? steps[index]?.id ?? steps.at(-1)?.id ?? null;
    notice.hidden = true;
    updateChooser();
    showGraph();
    updateSelection();
    if (ownsFocus && !drawerPresented) {
      const target = (survivor === undefined ? undefined : stepButtons.get(survivor.id)) ?? fallbackControl();
      await target.updateComplete;
      target.focus();
    }
  }

  function fallbackControl(): Button | HTMLElementTagNameMap["ocelle-form-select"] {
    return steps.length > 0 ? selector : add;
  }

  async function revealReviewer(opener: Button): Promise<void> {
    if (!opener.isConnected) return;
    drawerOpener = opener;
    layout.detailOpen = true;
    placeReviewer();
    if (layout.narrow) openDrawer();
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
    const paneFallbacks: readonly Element[] = [layout, root.ownerDocument.body, root.ownerDocument.documentElement];
    if (active !== null && !paneFallbacks.includes(active) && !drawer.contains(active) && operable(active)) return;
    const target = opener !== undefined && operable(opener) ? opener : fallbackControl();
    target.focus();
  }

  selector.addEventListener("ocelle-form-select-change", () => { selectStep(selector.value); });
  field.addEventListener("ocelle-form-select-change", () => {
    if (canvas.mode !== "author" || canvas.selectedNodeId !== reviewId) return;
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
    if (canvas.mode !== "author") return;
    const { nodeId, position } = (event as CustomEvent<WorkflowCanvasPositionRequestDetail>).detail;
    canvas.layout = canvas.layout.map((item) => item.nodeId === nodeId ? { nodeId, ...position } : item);
  });
  canvas.addEventListener("ocelle-workflow-canvas-connection-request", (event) => {
    if (canvas.mode !== "author") return;
    const { sourceId, outcomeId, destinationId, operation } = (event as CustomEvent<WorkflowCanvasConnectionRequestDetail>).detail;
    if (operation !== "disconnect" && destinationId === collectEvidence.id) {
      notice.textContent = "Collect evidence starts this workflow. Choose a later destination.";
      notice.hidden = false;
      return;
    }
    const current = connections.findIndex((edge) => edge.sourceId === sourceId && edge.outcomeId === outcomeId);
    const hasConnection = current >= 0;
    const insertion = hasConnection ? current : connections.length;
    const replacement = operation === "disconnect" ? [] : [{ sourceId, outcomeId, destinationId }];
    connections = connections.toSpliced(insertion, Number(hasConnection), ...replacement);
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
    if (carryReviewerFocus) openDrawer();
  });
  resize.observe(layout, { box: "border-box" });

  for (const step of steps) {
    if (scenario !== "clipped" || step.id === reviewId) insertStepAction(step, undefined);
  }
  updateChooser();
  showGraph();
  updateMode();
  return {
    root,
    readSemanticSnapshot: () => JSON.stringify({ steps, connections }),
  };
}
