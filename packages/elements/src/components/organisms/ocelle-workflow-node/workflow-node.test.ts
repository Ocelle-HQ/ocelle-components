import { afterEach, beforeEach, describe, expect as vitestExpect, it } from "vitest";
import type { Assertion } from "vitest";
import { commands } from "vitest/browser";
import "../../../index.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";
import {
  mountWorkflowNodes,
  originalWorkflowStep,
  readWorkflowActivity,
  readWorkflowFocus,
  readWorkflowNodes,
  readWorkflowRequests,
  replacePressedWorkflowNode,
  selectionActivity,
  updateWorkflowNode,
  workflowAria,
  workflowContrast,
  workflowFocusExpected,
  workflowFocusLifecycle,
  workflowNodePresentation,
  workflowPaint,
  workflowSelectionState,
  workflowTabOrder,
} from "../../../../test/scenarios/workflow-node.ts";
import {
  changeWorkflowContext,
  combinedWorkflowDescription,
  cycleWorkflowNodes,
  longWorkflowStep,
  makeLongWorkflowStep,
  updateWorkflowStates,
  workflowDescription,
  workflowStateCues,
  workflowTabParticipation,
} from "../../../../test/scenarios/workflow-node-navigation.ts";
import { changeRecordedStatus, editedStatus, recordedStatus, recordedStep, replacementStatus } from "../../../../test/scenarios/workflow-node-inspection.ts";

const driver = inProcessDriver();
const inner = { inner: "button" };
// Vitest's asymmetric matcher is untyped. Narrow that method without changing the recorded assertion.
const expect: { (value: unknown, message?: string): Assertion; any(type: NumberConstructor): unknown } = vitestExpect;

afterEach(async () => {
  document.body.replaceChildren();
  await commands.emulateForcedColors("none");
});

describe("ocelle-workflow-node selection in process", () => {
  it("renders one native action with the supplied title, kind, role and ordered outcomes for each step", async () => {
    await mountWorkflowNodes();
    expect(readWorkflowNodes()).toEqual(workflowNodePresentation);
  });

  it("reads and clears label and kind markup and keeps property updates local", async () => {
    const node = document.createElement("ocelle-workflow-node");
    expect([node.label, node.kind, node.hasAttribute("label"), node.hasAttribute("kind")]).toEqual(["", "", false, false]);

    node.setAttribute("label", "Security review");
    node.setAttribute("kind", "Approval");
    document.body.append(node);
    await node.updateComplete;
    const rendered = () => [node.shadowRoot?.querySelector("button")?.textContent.trim(), node.shadowRoot?.querySelector("dd")?.textContent.trim()];
    expect(rendered()).toEqual(["Security review", "Approval"]);

    node.label = "Plan rollout";
    node.kind = "Planning";
    await node.updateComplete;
    expect(rendered()).toEqual(["Plan rollout", "Planning"]);
    expect([node.getAttribute("label"), node.getAttribute("kind")]).toEqual(["Security review", "Approval"]);

    node.removeAttribute("label");
    node.removeAttribute("kind");
    await node.updateComplete;
    expect(rendered()).toEqual(["", ""]);
  });

  it("keeps outcome labels property-only before render and after markup edits", async () => {
    const node = document.createElement("ocelle-workflow-node");
    const outcomes = Object.freeze(["Approved", "Escalate"]);
    expect(node.outcomes).toEqual([]);

    node.setAttribute("outcomes", '["Ignored initial markup"]');
    expect(node.outcomes).toEqual([]);
    node.outcomes = outcomes;
    node.setAttribute("outcomes", '["Ignored replacement markup"]');
    expect(node.outcomes).toBe(outcomes);
    node.removeAttribute("outcomes");
    expect(node.outcomes).toBe(outcomes);

    node.setAttribute("outcomes", '["Ignored rendered markup"]');
    expect(node.outcomes).toBe(outcomes);
    document.body.append(node);
    await node.updateComplete;
    const rendered = [...(node.shadowRoot?.querySelectorAll("li") ?? [])].map((item) => item.textContent);
    expect(rendered).toEqual(outcomes);
    expect(node.getAttribute("outcomes")).toBe('["Ignored rendered markup"]');
  });

  it.each([
    { mode: "plain", name: "Security review", contexts: [], description: "Kind Approval Role Reviewer Outcomes Approved Rejected", descriptionContexts: [], current: null },
    { mode: "literal", name: "Security review Release approvals", contexts: ["Release approvals"], description: "Kind Approval Role Reviewer Outcomes Approved Rejected Review the security findings Policy applies", descriptionContexts: ["Review the security findings", "Policy applies"], current: "step" },
    { mode: "references", name: "Security review Release workspace Stage two", contexts: ["Release workspace", "Stage two"], description: "Kind Approval Role Reviewer Outcomes Approved Rejected Review the security findings Policy applies", descriptionContexts: ["Review the security findings", "Policy applies"], current: "step" },
  ] as const)("exposes the full visible title and initial $mode ARIA context on the native action", async ({ mode, name, contexts, description, descriptionContexts, current }) => {
    await mountWorkflowNodes(mode);
    expect(workflowAria()).toEqual({ current, pressed: "false", nameContext: contexts, descriptionContext: descriptionContexts });
    expect(await commands.axState("review", "button")).toMatchObject({ role: "button", name, description, pressed: "false" });
  });

  it("requests the host's stable ID once per native activation and preserves selection, event order and source data", async () => {
    await mountWorkflowNodes();
    const original = { pressed: "false", selected: false, reflected: false, sameOutcomes: true, data: originalWorkflowStep };
    expect(workflowSelectionState()).toEqual(original);
    await commands.pointer("click", "review", inner);
    const request = selectionActivity("review", "review-12");
    expect(readWorkflowActivity()).toEqual(request);
    await commands.press("Enter");
    expect(readWorkflowActivity()).toEqual([...request, ...request]);
    await commands.press("Space");
    expect(readWorkflowActivity()).toEqual([...request, ...request, ...request]);
    expect(workflowSelectionState()).toEqual(original);

    await updateWorkflowNode("rename");
    await updateWorkflowNode("select");
    expect(readWorkflowActivity()).toEqual([...request, ...request, ...request]);
    const renamed = await commands.axState("review", "button");
    expect(renamed).toMatchObject({ name: "Final security review", pressed: "true" });
    expect(renamed.description).toContain("Selected");
    expect(workflowSelectionState()).toEqual({ ...original, pressed: "true", selected: true, reflected: true });
    await commands.pointer("click", "review", inner);
    expect(readWorkflowActivity()).toEqual([...request, ...request, ...request, ...request]);
    expect(workflowSelectionState()).toEqual({ ...original, pressed: "true", selected: true, reflected: true });

    await updateWorkflowNode("deselect");
    await updateWorkflowNode("blank");
    await commands.pointer("click", "review", inner);
    expect(readWorkflowActivity()).toEqual([...request, ...request, ...request, ...request, request[1]]);
    expect(await commands.axState("review", "button")).toMatchObject({ pressed: "false", description: "Kind Approval Role Reviewer Outcomes Approved Rejected" });
    expect(workflowSelectionState()).toEqual(original);
  });

  it("leaves focus in place before render and makes each rendered action one forward and reverse Tab stop", async () => {
    await mountWorkflowNodes();
    expect(await workflowFocusLifecycle()).toEqual(workflowFocusExpected);
    document.getElementById("before")?.focus();
    const order: string[] = [];
    for (const key of ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
      await commands.press(key === "Shift+Tab" ? "Tab" : key, key === "Shift+Tab" ? ["Shift"] : []);
      order.push(readWorkflowFocus());
    }
    expect(order).toEqual(workflowTabOrder);
    expect(readWorkflowActivity()).toEqual([]);
  });

  it("discards a pointer gesture across keyed mounts and accepts a fresh activation by the replacement ID", async () => {
    await mountWorkflowNodes();
    expect(readWorkflowNodes()).toEqual(workflowNodePresentation);
    await commands.pointer("down", "review", inner);
    await replacePressedWorkflowNode();
    await commands.pointer("up", "replacement", inner);
    expect(readWorkflowRequests()).toEqual([]);
    const interrupted = readWorkflowActivity();
    await commands.pointer("click", "replacement", inner);
    expect(readWorkflowActivity()).toEqual([...interrupted, ...selectionActivity("replacement", "replacement-42")]);
  });

  it.each(["light", "dark", "forced"] as const)("keeps the actual native target large and the %s boundary, text and focus visible", async (mode) => {
    await driver.mount("");
    await mountWorkflowNodes();
    document.documentElement.dataset.theme = mode === "dark" ? "dark" : "light";
    await commands.emulateForcedColors(mode === "forced" ? "active" : "none");
    document.getElementById("before")?.focus();
    await commands.press("Tab");
    const paint = workflowPaint();
    expect(paint).toMatchObject({ min: expect.any(Number), outline: "solid" });
    expect(paint.min).toBeGreaterThan(0);
    expect(Math.min(...paint.size)).toBeGreaterThanOrEqual(paint.min);
    expect(paint.outlineWidth).toBeGreaterThan(0);
    const [text, borderOutside, borderInside, focus, metadata] = workflowContrast(paint.colors);
    expect({ text: (text ?? 0) >= 4.5, borderOutside: (borderOutside ?? 0) >= 3, borderInside: (borderInside ?? 0) >= 3, focus: (focus ?? 0) >= 3, metadata: (metadata ?? 0) >= 4.5 }).toEqual({ text: true, borderOutside: true, borderInside: true, focus: true, metadata: true });
  });
});

describe("ocelle-workflow-node navigation and accessible context in process", () => {
  beforeEach(() => {
    const sheets = [...document.adoptedStyleSheets];
    const theme = document.documentElement.dataset.theme;
    return () => {
      document.adoptedStyleSheets = sheets;
      if (theme === undefined) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = theme;
    };
  });

  it("keeps one native action available while the host excludes and restores it in both Tab directions", async () => {
    await mountWorkflowNodes();
    const order = (steps: number) => cycleWorkflowNodes(
      () => { document.getElementById("before")?.focus(); },
      (reverse) => commands.press("Tab", reverse ? ["Shift"] : []),
      readWorkflowFocus,
      steps,
    );
    const original = document.getElementById("review")?.shadowRoot?.querySelector("button");
    expect(await order(3)).toEqual(workflowTabOrder);
    expect(await workflowTabParticipation("markup")).toEqual({ field: 0, action: 0, host: -1, focused: null });
    expect(await workflowTabParticipation("exclude")).toEqual({ field: -1, action: -1, host: -1, focused: null });
    expect(await order(2)).toEqual(["planning >> button", "after", "planning >> button", "before"]);
    expect(await workflowTabParticipation("focus")).toEqual({ field: -1, action: -1, host: -1, focused: "button" });
    expect(readWorkflowActivity()).toEqual([]);

    const activity = selectionActivity("review", "review-12");
    await commands.press("Enter");
    expect(readWorkflowActivity()).toEqual(activity);
    await commands.press("Space");
    expect(readWorkflowActivity()).toEqual([...activity, ...activity]);
    expect(await workflowTabParticipation("restore")).toEqual({ field: 0, action: 0, host: -1, focused: "button" });
    expect(document.getElementById("review")?.shadowRoot?.querySelector("button")).toBe(original);
    expect(await order(3)).toEqual(workflowTabOrder);
    expect(readWorkflowActivity()).toEqual([...activity, ...activity]);
  });

  it.each(["light", "dark", "forced"] as const)("exposes the combined states and full narrow labels with %s focus and contrast", async (mode) => {
    await driver.mount("");
    await mountWorkflowNodes();
    document.documentElement.dataset.theme = mode === "dark" ? "dark" : "light";
    await commands.emulateForcedColors(mode === "forced" ? "active" : "none");
    expect(await updateWorkflowStates("defaults")).toEqual({ waiting: false, invalid: false, attributes: [false, false] });
    await makeLongWorkflowStep(longWorkflowStep);
    expect(await updateWorkflowStates("combine")).toEqual({ waiting: true, invalid: true, attributes: [true, true] });
    document.getElementById("before")?.focus();
    await commands.press("Tab");

    const cues = workflowStateCues();
    expect({ labels: cues.labels, fits: cues.fits }).toEqual({ labels: ["Selected", "Waiting", "Invalid"], fits: true });
    expect(cues.titleLines).toBeGreaterThan(1);
    expect(readWorkflowFocus()).toBe("review >> button");
    expect(await commands.axState("review", "button")).toMatchObject({ role: "button", name: longWorkflowStep.label, description: combinedWorkflowDescription, pressed: "true" });
    const paint = workflowPaint();
    expect(paint.outline).toBe("solid");
    expect(paint.outlineWidth).toBeGreaterThan(0);
    expect(paint.min).toBeGreaterThan(0);
    expect(Math.min(...paint.size)).toBeGreaterThanOrEqual(paint.min);
    const thresholds = [4.5, 3, 3, 3, 4.5, 4.5, 4.5, 4.5];
    const contrasts = workflowContrast([...paint.colors, ...cues.colors]);
    expect(thresholds.map((threshold, at) => (contrasts[at] ?? 0) >= threshold)).toEqual(thresholds.map(() => true));

    expect(await updateWorkflowStates("clear-waiting")).toEqual({ waiting: false, invalid: true, attributes: [false, true] });
    expect(workflowStateCues().labels).toEqual(["Selected", "Invalid"]);
    expect(await updateWorkflowStates("clear-invalid")).toEqual({ waiting: false, invalid: false, attributes: [false, false] });
    expect(workflowStateCues().labels).toEqual(["Selected"]);
    expect(await updateWorkflowStates("other-states")).toEqual({ waiting: true, invalid: true, attributes: [true, true] });
    expect(workflowStateCues().labels).toEqual(["Waiting", "Invalid"]);
    expect(await commands.axState("review", "button")).toMatchObject({ pressed: "false", description: combinedWorkflowDescription.replace(" Selected", "") });
    expect(readWorkflowActivity()).toEqual([]);
  });

  it("updates and clears literal name, description and current-step context while retaining focused built-in information", async () => {
    await mountWorkflowNodes("literal");
    await updateWorkflowNode("select");
    await workflowTabParticipation("focus");
    await changeWorkflowContext("replace-literal");
    expect(workflowAria()).toMatchObject({ current: "location", nameContext: ["Retrospective context"], descriptionContext: ["Policy applies"] });
    expect(await commands.axState("review", "button")).toMatchObject({
      name: "Security review Retrospective context",
      description: `${workflowDescription} Selected Policy applies`,
      pressed: "true",
    });
    await changeWorkflowContext("clear-literal");
    expect(workflowAria()).toMatchObject({ current: null, nameContext: [], descriptionContext: [] });
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: `${workflowDescription} Selected`, pressed: "true" });
    expect(readWorkflowFocus()).toBe("review >> button");
    expect(readWorkflowActivity()).toEqual([]);
  });

  it("reads live reference text and refreshes same-ID replacements through the host attributes", async () => {
    await mountWorkflowNodes("references");
    await updateWorkflowNode("select");
    const description = `${workflowDescription} Selected`;
    await changeWorkflowContext("edit-targets");
    expect(await commands.axState("review", "button")).toMatchObject({
      name: "Security review Edited workspace Stage two",
      description: `${description} Edited description Policy applies`,
    });
    await changeWorkflowContext("replace-targets");
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review Release approvals", description });
    await changeWorkflowContext("restore-targets");
    expect(await commands.axState("review", "button")).toMatchObject({
      name: "Security review Replacement workspace Stage two",
      description: `${description} Replacement description Policy applies`,
    });
    expect(readWorkflowActivity()).toEqual([]);
  });

  it("recomputes the accessible references in the host's shadow root on reconnection", async () => {
    await mountWorkflowNodes("references");
    await changeWorkflowContext("move-root");
    expect(await commands.axState("review", "button")).toMatchObject({
      name: "Security review Shadow workspace Shadow stage",
      description: `${workflowDescription} Shadow hint Shadow policy`,
    });
  });

  it.each([
    {
      attribute: "aria-label",
      initial: "Release approvals",
      replacement: "Retrospective context",
      added: { name: "Security review Release approvals" },
      changed: { name: "Security review Retrospective context" },
    },
    {
      attribute: "aria-labelledby",
      initial: "workspace stage",
      replacement: "stage unknown",
      added: { name: "Security review Release workspace Stage two" },
      changed: { name: "Security review Stage two" },
    },
    {
      attribute: "aria-describedby",
      initial: "hint policy",
      replacement: "policy",
      added: { description: `${workflowDescription} Review the security findings Policy applies` },
      changed: { description: `${workflowDescription} Policy applies` },
    },
    {
      attribute: "aria-current",
      initial: "step",
      replacement: "location",
      added: { current: "step" },
      changed: { current: "location" },
    },
  ] as const)("forwards an isolated $attribute addition, change and removal to the native action", async ({ attribute, initial, replacement, added, changed }) => {
    await mountWorkflowNodes();
    const node = document.querySelector<HTMLElementTagNameMap["ocelle-workflow-node"]>("#review");
    if (node === null) throw new Error("the review node must be mounted");

    const update = async (value: string | null) => {
      if (value === null) node.removeAttribute(attribute);
      else node.setAttribute(attribute, value);
      await node.updateComplete;
      const { name, description } = await commands.axState("review", "button");
      const current = node.shadowRoot?.querySelector("button")?.getAttribute("aria-current") ?? null;
      return { name, description, current };
    };

    const builtIn = { name: "Security review", description: workflowDescription, current: null };
    expect(await update(null)).toEqual(builtIn);
    expect(await update(initial)).toEqual({ ...builtIn, ...added });
    expect(await update(replacement)).toEqual({ ...builtIn, ...changed });
    expect(await update(null)).toEqual(builtIn);
  });
});

describe("ocelle-workflow-node recorded run inspection in process", () => {
  beforeEach(async () => {
    const sheets = [...document.adoptedStyleSheets];
    const theme = document.documentElement.dataset.theme;
    await driver.mount("");
    return () => {
      document.adoptedStyleSheets = sheets;
      if (theme === undefined) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = theme;
    };
  });

  it("reads the recorded status outside the action and requests selection without changing the host's record", async () => {
    await mountWorkflowNodes("literal");
    await changeRecordedStatus(["add", recordedStatus]);
    const expected = {
      target: "status",
      outsideAction: true,
      associated: true,
      status: [{ text: recordedStatus, visible: true }],
      actionCount: 1,
      outcomes: ["Approved", "Rejected"],
    };
    expect(recordedStep()).toEqual(expected);
    expect(await commands.axState("review", "button")).toMatchObject({
      role: "button",
      name: "Security review Release approvals",
      description: `${workflowDescription} ${recordedStatus} Review the security findings Policy applies`,
      pressed: "false",
    });
    const status = document.getElementById("recorded-status");
    const unchanged = { pressed: "false", selected: false, reflected: false, sameOutcomes: true, data: originalWorkflowStep };
    expect(workflowSelectionState()).toEqual(unchanged);
    await commands.pointer("click", "recorded-status");
    await commands.pointer("click", "review", { inner: "li" });
    expect(readWorkflowRequests()).toEqual([]);
    const passiveClicks = readWorkflowActivity();

    await commands.pointer("click", "review", { inner: "button", position: { x: 4, y: 4 } });
    const selection = selectionActivity("review", "review-12");
    expect(readWorkflowActivity()).toEqual([...passiveClicks, ...selection]);
    await commands.press("Enter");
    expect(readWorkflowActivity()).toEqual([...passiveClicks, ...selection, ...selection]);
    await commands.press("Space");
    expect(readWorkflowActivity()).toEqual([...passiveClicks, ...selection, ...selection, ...selection]);

    expect(workflowSelectionState()).toEqual(unchanged);
    expect(document.getElementById("recorded-status")).toBe(status);
    expect(recordedStep()).toEqual(expected);
  });

  it("keeps the built-in description through status addition, replacement, editing, empty content and removal", async () => {
    await mountWorkflowNodes();
    expect(recordedStep()).toMatchObject({ target: "status", status: [], actionCount: 1, outsideAction: true });
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: workflowDescription });

    await changeRecordedStatus(["add", recordedStatus]);
    expect(recordedStep().status).toEqual([{ text: recordedStatus, visible: true }]);
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: `${workflowDescription} ${recordedStatus}` });
    await changeRecordedStatus(["replace", replacementStatus]);
    expect(recordedStep().status).toEqual([{ text: replacementStatus, visible: true }]);
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: `${workflowDescription} ${replacementStatus}` });
    await changeRecordedStatus(["edit", editedStatus]);
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: `${workflowDescription} ${editedStatus}` });
    await changeRecordedStatus(["empty"]);
    expect(recordedStep().status).toEqual([{ text: "", visible: false }]);
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: workflowDescription });
    await changeRecordedStatus(["remove"]);
    expect(recordedStep()).toMatchObject({ target: "status", status: [], actionCount: 1, outsideAction: true });
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review", description: workflowDescription });
    expect(readWorkflowActivity()).toEqual([]);
  });

  it("honors hidden, revealed and rehidden status while keeping the host context", async () => {
    await mountWorkflowNodes("literal");
    const name = "Security review Release approvals";
    const context = "Review the security findings Policy applies";
    const visibility = [
      { change: ["add-hidden", recordedStatus], visible: false, description: `${workflowDescription} ${context}` },
      { change: ["reveal"], visible: true, description: `${workflowDescription} ${recordedStatus} ${context}` },
      { change: ["hide"], visible: false, description: `${workflowDescription} ${context}` },
    ] as const;
    for (const { change, visible, description } of visibility) {
      await changeRecordedStatus(change);
      expect({ status: recordedStep().status, action: await commands.axState("review", "button") }, change[0]).toMatchObject({
        status: [{ text: recordedStatus, visible }],
        action: { name, description },
      });
    }
    expect(readWorkflowActivity()).toEqual([]);
  });
});

type WorkflowNode = HTMLElementTagNameMap["ocelle-workflow-node"];

function reviewNode(): WorkflowNode {
  const node = document.querySelector<WorkflowNode>("#review");
  if (node === null) throw new Error("the review node must be mounted");
  return node;
}

function reviewAction(node: WorkflowNode): HTMLButtonElement {
  const action = node.shadowRoot?.querySelector<HTMLButtonElement>("button[part=control]");
  if (action === undefined || action === null) throw new Error("the native selection action must be mounted");
  return action;
}

function visibleTextElement(root: ParentNode, text: string): Element | undefined {
  const tree = root instanceof HTMLButtonElement ? root.getRootNode() : root;
  const scope = tree instanceof ShadowRoot ? tree : root;
  const face = root instanceof HTMLButtonElement ? root.getBoundingClientRect() : undefined;
  return Array.from(scope.querySelectorAll("*")).find((element) => {
    const { visibility, opacity } = getComputedStyle(element);
    const ownText = Array.from(element.childNodes).filter((child) => child.nodeType === Node.TEXT_NODE).map((child) => child.textContent).join("");
    const bounds = element.getBoundingClientRect();
    const onFace = face === undefined || (bounds.top >= face.top && bounds.bottom <= face.bottom && bounds.left >= face.left && bounds.right <= face.right);
    return ownText.trim().replace(/\s+/gu, " ") === text && bounds.height > 0 && onFace && visibility === "visible" && Number(opacity) > 0;
  });
}

function resolvedLengthToken(node: HTMLElement, token: string): number {
  const swatch = document.createElement("span");
  swatch.style.cssText = `display:block;inline-size:var(${token})`;
  node.append(swatch);
  const width = swatch.getBoundingClientRect().width;
  swatch.remove();
  return width;
}

function resolvedTint(node: WorkflowNode, token: string): string {
  const swatch = document.createElement("span");
  swatch.style.backgroundColor = `var(${token})`;
  node.before(swatch);
  const color = getComputedStyle(swatch).backgroundColor;
  swatch.remove();
  return color;
}

async function changeCardAttribute(node: WorkflowNode, name: string, value: string | null): Promise<void> {
  if (value === null) node.removeAttribute(name);
  else node.setAttribute(name, value);
  await node.updateComplete;
}

describe("ocelle-workflow-node compact presentation in process", () => {
  beforeEach(async () => {
    const sheets = [...document.adoptedStyleSheets];
    const theme = document.documentElement.dataset.theme;
    await driver.mount("");
    return () => {
      document.adoptedStyleSheets = sheets;
      if (theme === undefined) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = theme;
    };
  });

  it("routes trusted pointer and key gestures across the whole narrow painted card to the stable ID after rename", async () => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    await driver.viewport(320, 800);
    try {
      await mountWorkflowNodes();
      const node = reviewNode();
      const clip = document.createElement("div");
      clip.style.cssText = "box-sizing:border-box;inline-size:248px;overflow:hidden";
      node.before(clip);
      clip.append(node);
      node.setAttribute("presentation", "compact");
      node.setAttribute("type-label", "Independent approval and identity governance");
      node.setAttribute("icon", "inbox");
      await makeLongWorkflowStep(longWorkflowStep);
      const action = reviewAction(node);
      const face = node.getBoundingClientRect();
      const target = action.getBoundingClientRect();
      const edges = [[face.left + 4, face.top + face.height / 2], [face.right - 4, face.top + face.height / 2], [face.left + face.width / 2, face.top + 4], [face.left + face.width / 2, face.bottom - 4]];
      const reached: { trusted: boolean; action: boolean }[] = [];
      const keys: string[] = [];
      node.addEventListener("pointerdown", (event) => { reached.push({ trusted: event.isTrusted, action: event.composedPath().includes(action) }); });
      action.addEventListener("keydown", (event) => { if (event.isTrusted) keys.push(event.key); });
      for (const [x = 0, y = 0] of edges) await commands.pointerPath([{ x, y, down: true }, { x, y, up: true }]);
      expect(reached, "trusted presses at each painted edge reached the actual button").toEqual(edges.map(() => ({ trusted: true, action: true })));
      const edgeDifferences = [face.left - target.left, face.right - target.right, face.top - target.top, face.bottom - target.bottom];
      expect(Math.max(...edgeDifferences.map(Math.abs))).toBeLessThanOrEqual(1);
      const minimum = resolvedLengthToken(clip, "--ocelle-target-min");
      expect(minimum).toBeGreaterThan(0);
      expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(minimum);
      const title = visibleTextElement(action, longWorkflowStep.label);
      const range = document.createRange();
      range.selectNodeContents(title ?? action);
      expect(range.getClientRects().length).toBeGreaterThan(1);
      expect(clip.scrollWidth).toBe(clip.clientWidth);
      expect(await commands.axState("review", "button")).toMatchObject({ name: longWorkflowStep.label });

      document.getElementById("before")?.focus();
      await commands.press("Tab");
      expect(node.shadowRoot?.activeElement).toBe(action);
      const focus = getComputedStyle(action);
      const extension = Math.max(0, parseFloat(focus.outlineWidth) + parseFloat(focus.outlineOffset));
      const bounds = clip.getBoundingClientRect();
      expect(focus.outlineStyle).toBe("solid");
      expect(parseFloat(focus.outlineWidth)).toBeGreaterThan(0);
      expect(target.left - extension).toBeGreaterThanOrEqual(Math.max(0, bounds.left));
      expect(target.right + extension).toBeLessThanOrEqual(Math.min(innerWidth, bounds.right));
      expect(target.top - extension).toBeGreaterThanOrEqual(Math.max(0, bounds.top));
      expect(target.bottom + extension).toBeLessThanOrEqual(Math.min(innerHeight, bounds.bottom));
      await commands.press("Enter");
      await commands.press("Space");
      await updateWorkflowNode("rename");
      expect(await commands.axState("review", "button")).toMatchObject({ name: "Final security review" });
      expect(node.shadowRoot?.activeElement).toBe(action);
      await commands.pointer("click", "review", inner);
      await commands.press("Enter");
      await commands.press("Space");
      expect(keys).toEqual(["Enter", " ", "Enter", " "]);
      const [request] = selectionActivity("review", "review-12");
      expect(readWorkflowRequests()).toEqual(Array.from({ length: 9 }, () => request));
    } finally {
      await driver.viewport(viewport.width, viewport.height);
    }
  });

  it("renders an uppercase type above the title and falls back independently of the icon", async () => {
    await mountWorkflowNodes();
    const node = reviewNode();
    node.setAttribute("type-label", "  Release governance  ");
    await changeCardAttribute(node, "presentation", "compact");
    const action = reviewAction(node);
    const type = visibleTextElement(action, "Release governance");
    const title = visibleTextElement(action, "Security review");
    expect(type?.checkVisibility(), "the supplied type is visible inside the native action").toBe(true);
    expect(title?.checkVisibility()).toBe(true);
    expect(getComputedStyle(type ?? action).textTransform).toBe("uppercase");
    expect(parseFloat(getComputedStyle(type ?? action).fontSize)).toBeLessThan(parseFloat(getComputedStyle(title ?? action).fontSize));
    expect(type?.getBoundingClientRect().bottom ?? Infinity).toBeLessThanOrEqual(title?.getBoundingClientRect().top ?? -Infinity);
    expect(action.querySelector("svg")).toBeNull();
    for (const input of ["", "   ", null]) {
      await changeCardAttribute(node, "type-label", input);
      expect(visibleTextElement(action, "Approval")?.checkVisibility(), `kind fallback for ${JSON.stringify(input)}`).toBe(true);
      expect(visibleTextElement(action, "Release governance")).toBeUndefined();
    }
    for (const kind of ["", "  ", null]) {
      await changeCardAttribute(node, "kind", kind);
      expect(action.innerText.trim()).toBe("Security review");
      expect(visibleTextElement(action, "Approval")).toBeUndefined();
    }
    await changeCardAttribute(node, "type-label", "Integration");
    expect(visibleTextElement(action, "Integration")?.checkVisibility()).toBe(true);
  });

  it("draws the decorative icon with every supported and fallback tint and removes its footprint without a valid icon", async () => {
    await mountWorkflowNodes();
    const node = reviewNode();
    node.setAttribute("presentation", "compact");
    await changeCardAttribute(node, "icon", "inbox");
    const action = reviewAction(node);
    const glyph = action.querySelector("svg");
    expect(glyph?.getBoundingClientRect().width ?? 0, "the authored supported icon paints a real SVG").toBeGreaterThan(0);
    expect(glyph?.getBoundingClientRect().height ?? 0).toBeGreaterThan(0);
    expect(glyph?.getAttribute("aria-hidden")).toBe("true");
    expect(glyph?.getAttribute("focusable")).toBe("false");
    expect(Array.from(glyph?.querySelectorAll<SVGGeometryElement>("path, line, polyline, circle, rect") ?? []).some((shape) => shape.getTotalLength() > 0)).toBe(true);
    const square = glyph?.parentElement ?? action;
    const { width, height } = square.getBoundingClientRect();
    expect(width).toBeCloseTo(height, 0);
    expect(width).toBeGreaterThan(0);
    const tints = [
      [null, "neutral-bg"], ["", "neutral-bg"], ["custom", "neutral-bg"], ["neutral", "neutral-bg"],
      ["accent", "accent-low"], ["info", "info-bg"], ["warning", "warning-bg"], ["success", "success-bg"],
    ] as const;
    for (const [tint, token] of tints) {
      await changeCardAttribute(node, "icon-tint", tint);
      const background = resolvedTint(node, `--ocelle-color-${token}`);
      expect(background).not.toBe("rgba(0, 0, 0, 0)");
      expect(getComputedStyle(square).backgroundColor, `resolved tint for ${tint ?? "omitted"}`).toBe(background);
    }
    const titleLeft = visibleTextElement(action, "Security review")?.getBoundingClientRect().left ?? 0;
    const iconlessPositions: number[] = [];
    for (const icon of ["unsupported-icon", "", "  inbox  ", null]) {
      await changeCardAttribute(node, "icon", icon);
      expect(action.querySelector("svg")).toBeNull();
      expect(square.isConnected).toBe(false);
      iconlessPositions.push(visibleTextElement(action, "Security review")?.getBoundingClientRect().left ?? Infinity);
    }
    expect(new Set(iconlessPositions).size).toBe(1);
    expect(iconlessPositions[0]).toBeLessThan(titleLeft);
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review" });
  });

  it("keeps the original focused action and native tab order through compact data and mode changes", async () => {
    await mountWorkflowNodes();
    const node = reviewNode();
    const action = reviewAction(node);
    const fields = ["presentation", "typeLabel", "icon", "iconTint"] as const;
    const initial = fields.map((field): unknown => Reflect.get(node, field));
    expect(node.hasAttribute("presentation")).toBe(false);
    node.selectionTabIndex = -1;
    await node.updateComplete;
    node.focus();
    node.setAttribute("type-label", "Release governance");
    node.setAttribute("icon", "inbox");
    node.setAttribute("icon-tint", "info");
    await changeCardAttribute(node, "presentation", "compact");
    expect(visibleTextElement(action, "Release governance")?.checkVisibility(), "live attribute switch renders the compact type").toBe(true);
    expect(initial).toEqual([null, null, null, null]);
    const focused = () => ({ sameAction: reviewAction(node) === action, focus: node.shadowRoot?.activeElement === action, tabIndex: action.tabIndex });
    expect(focused()).toEqual({ sameAction: true, focus: true, tabIndex: -1 });
    expect(fields.map((field): unknown => Reflect.get(node, field))).toEqual(["compact", "Release governance", "inbox", "info"]);
    Reflect.set(node, "typeLabel", "Integration");
    Reflect.set(node, "icon", "search");
    Reflect.set(node, "iconTint", "warning");
    await node.updateComplete;
    expect(visibleTextElement(action, "Integration")?.checkVisibility()).toBe(true);
    expect(action.querySelector("svg circle")).not.toBeNull();
    expect(getComputedStyle(action.querySelector("svg")?.parentElement ?? action).backgroundColor).toBe(resolvedTint(node, "--ocelle-color-warning-bg"));
    expect([node.getAttribute("type-label"), node.getAttribute("icon"), node.getAttribute("icon-tint")]).toEqual(["Release governance", "inbox", "info"]);
    expect(focused()).toEqual({ sameAction: true, focus: true, tabIndex: -1 });
    Reflect.set(node, "typeLabel", null);
    Reflect.set(node, "icon", null);
    Reflect.set(node, "iconTint", null);
    await node.updateComplete;
    expect(visibleTextElement(action, "Approval")?.checkVisibility()).toBe(true);
    expect(action.querySelector("svg")).toBeNull();
    for (const mode of ["detailed", "compact", "unsupported", "", null]) {
      Reflect.set(node, "presentation", mode);
      await node.updateComplete;
      expect(node.getAttribute("presentation")).toBe(mode);
      expect(focused()).toEqual({ sameAction: true, focus: true, tabIndex: -1 });
      expect(visibleTextElement(action, "Approval")?.checkVisibility() ?? false).toBe(mode === "compact");
      expect(node.shadowRoot?.querySelector("#details")?.checkVisibility()).toBe(mode !== "compact");
    }
    document.getElementById("before")?.focus();
    await commands.press("Tab");
    expect(readWorkflowFocus()).toBe("planning >> button");
    node.selectionTabIndex = 0;
    await changeCardAttribute(node, "presentation", "compact");
    await commands.press("Tab", ["Shift"]);
    expect(focused()).toEqual({ sameAction: true, focus: true, tabIndex: 0 });
    await changeCardAttribute(node, "presentation", null);
    expect(focused()).toEqual({ sameAction: true, focus: true, tabIndex: 0 });
    expect(readWorkflowRequests()).toEqual([]);
  });

  it("keeps compact Chromium context ordered and reactive to visible and excluded status", async () => {
    await mountWorkflowNodes("references");
    const node = reviewNode();
    node.setAttribute("type-label", "Release governance");
    node.setAttribute("icon", "inbox");
    node.selected = true;
    node.waiting = true;
    node.invalid = true;
    node.selectionTabIndex = -1;
    await changeCardAttribute(node, "presentation", "compact");
    const action = reviewAction(node);
    node.focus();
    const name = "Security review Release workspace Stage two";
    const hostDescription = "Review the security findings Policy applies";
    const support = ["Kind Approval", "Role Reviewer", "Outcomes Approved Rejected", "Selected", "Waiting", "Invalid"] as const;
    const checkContext = async (status: string) => {
      const ax = await commands.axState("review", "button");
      expect(ax).toMatchObject({ role: "button", name, pressed: "true" });
      const description = ax.description;
      const segments = [support[0], "Release governance", ...support.slice(1), status, hostDescription].filter(Boolean);
      const order = segments.map((segment) => description.indexOf(segment));
      expect(order.every((index, at) => index > (order[at - 1] ?? -1)), description).toBe(true);
      expect(description.slice(description.indexOf("Invalid") + "Invalid".length, description.indexOf(hostDescription)).trim()).toBe(status);
      expect(node.shadowRoot?.activeElement).toBe(action);
      expect(action.tabIndex).toBe(-1);
    };
    await checkContext("");
    const distinctType = async (type: string | null) => {
      await changeCardAttribute(node, "type-label", type);
      return (await commands.axState("review", "button")).description;
    };
    const withoutDistinctType = [...support, hostDescription].join(" ");
    expect(await distinctType("  Approval  ")).toBe(withoutDistinctType);
    expect(await distinctType("  ")).toBe(withoutDistinctType);
    expect(await distinctType(null)).toBe(withoutDistinctType);
    await distinctType("  Release governance  ");
    const changes = [
      { change: ["add", recordedStatus], visible: recordedStatus },
      { change: ["replace", replacementStatus], visible: replacementStatus },
      { change: ["edit", editedStatus], visible: editedStatus },
      { change: ["hide"], visible: "" },
      { change: ["reveal"], visible: editedStatus },
      { change: ["hide"], visible: "" },
      { change: ["reveal"], visible: editedStatus },
      { change: ["empty"], visible: "" },
      { change: ["remove"], visible: "" },
      { change: ["add-hidden", recordedStatus], visible: "" },
    ] as const;
    for (const { change, visible } of changes) {
      await changeRecordedStatus(change);
      await checkContext(visible);
    }
    const status = document.createElement("span");
    status.slot = "status";
    status.innerHTML = 'Ready <span>for release <span hidden>hidden details</span><span style="display:none">excluded display</span><span style="visibility:hidden">excluded visibility</span><span aria-hidden="true">excluded accessibility</span></span>';
    node.querySelector('[slot="status"]')?.replaceWith(status);
    const settle = async () => {
      await new Promise<void>((resolve) => requestAnimationFrame(() => { resolve(); }));
      await node.updateComplete;
    };
    await settle();
    await checkContext("Ready for release");
    status.setAttribute("aria-hidden", "true");
    await settle();
    await checkContext("");
    status.removeAttribute("aria-hidden");
    status.style.visibility = "hidden";
    await settle();
    await checkContext("");
    status.style.visibility = "visible";
    await settle();
    await checkContext("Ready for release");
    status.style.display = "none";
    await settle();
    await checkContext("");
    status.style.display = "";
    await settle();
    await checkContext("Ready for release");
    expect(readWorkflowRequests()).toEqual([]);
  });

  it("omits empty compact kind and outcomes without repeating a matching type", async () => {
    await mountWorkflowNodes();
    const node = reviewNode();
    node.setAttribute("kind", "  Approval  ");
    node.setAttribute("type-label", " Approval ");
    await changeCardAttribute(node, "presentation", "compact");
    const description = async () => (await commands.axState("review", "button")).description;
    expect(await description(), "a type equal to the trimmed kind adds no duplicate description").toBe(workflowDescription);

    node.removeAttribute("type-label");
    await changeCardAttribute(node, "kind", null);
    expect(await description(), "an omitted kind contributes no placeholder text").toBe("Kind Role Reviewer Outcomes Approved Rejected");
    node.outcomes = [];
    await node.updateComplete;
    expect(await description(), "empty outcomes contribute no heading").toBe("Kind Role Reviewer");
  });

  it("refreshes compact status when an enclosing class changes its computed visibility", async () => {
    await mountWorkflowNodes();
    const node = reviewNode();
    const container = node.parentElement;
    if (container === null) throw new Error("the review node must have a host container");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(".hide-recorded-status > ocelle-workflow-node > [slot=status] { display: none; }");
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    await changeCardAttribute(node, "presentation", "compact");
    await changeRecordedStatus(["add", recordedStatus]);
    const status = document.getElementById("recorded-status");
    if (status === null) throw new Error("the recorded status must be assigned");
    const description = async () => (await commands.axState("review", "button")).description;
    expect(await description()).toBe(`${workflowDescription} ${recordedStatus}`);

    container.classList.add("hide-recorded-status");
    await new Promise<void>((resolve) => requestAnimationFrame(() => { resolve(); }));
    expect(getComputedStyle(status).display).toBe("none");
    expect(await description(), "the native action drops status that host CSS now hides").toBe(workflowDescription);

    container.classList.remove("hide-recorded-status");
    await new Promise<void>((resolve) => requestAnimationFrame(() => { resolve(); }));
    expect(getComputedStyle(status).display).toBe("block");
    expect(await description()).toBe(`${workflowDescription} ${recordedStatus}`);
  });

  it("keeps a named slotted status indicator in the computed description in both presentations", async () => {
    await mountWorkflowNodes();
    const node = reviewNode();
    const status = document.createElement("ocelle-status-indicator");
    status.slot = "status";
    status.setAttribute("label", "Waiting for signoff");
    node.append(status);
    await status.updateComplete;
    const description = async () => (await commands.axState("review", "button")).description;
    const expected = `${workflowDescription} Waiting for signoff`;
    expect(await description(), "the detailed action speaks the assigned indicator's accessible name").toBe(expected);

    await changeCardAttribute(node, "presentation", "compact");
    expect(await description(), "the compact action speaks the same assigned indicator's accessible name").toBe(expected);

    status.setAttribute("label", "Signoff recorded");
    await status.updateComplete;
    expect(await description()).toBe(`${workflowDescription} Signoff recorded`);
    status.setAttribute("aria-hidden", "true");
    expect(await description()).toBe(workflowDescription);
  });

  it("keeps compact visible cues outside the native control's computed label", async () => {
    await mountWorkflowNodes("references");
    const node = reviewNode();
    node.setAttribute("type-label", "Release governance");
    node.waiting = true;
    node.invalid = true;
    await changeCardAttribute(node, "presentation", "compact");
    expect(await commands.axState("review", "button")).toMatchObject({ name: "Security review Release workspace Stage two" });
    expect((await commands.axe()).filter(({ id }) => id === "label-content-name-mismatch")).toEqual([]);
  });

  it("keeps the compact whole-face action when host CSS sets the element to display block", async () => {
    await mountWorkflowNodes();
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("ocelle-workflow-node { display: block; }");
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    const node = reviewNode();
    node.setAttribute("type-label", "Release governance");
    node.setAttribute("icon", "inbox");
    node.waiting = true;
    await changeCardAttribute(node, "presentation", "compact");
    const action = reviewAction(node);
    const title = visibleTextElement(action, "Security review");
    const type = visibleTextElement(node.shadowRoot ?? node, "Release governance");
    if (title === undefined || type === undefined) throw new Error("the visible compact title and type must be mounted");
    expect(getComputedStyle(node).display).toBe("block");

    const face = node.getBoundingClientRect();
    const target = action.getBoundingClientRect();
    const titleBounds = title.getBoundingClientRect();
    const typeBounds = type.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(type);
    const text = range.getBoundingClientRect();
    expect(text.width).toBeGreaterThan(0);
    const press = { x: text.left + text.width / 2, y: text.top + text.height / 2 };
    const reached: { trusted: boolean; action: boolean }[] = [];
    node.addEventListener("pointerdown", (event) => {
      reached.push({ trusted: event.isTrusted, action: event.composedPath().includes(action) });
    });
    await commands.pointerPath([{ ...press, down: true }, { ...press, up: true }]);
    expect(reached.map(({ trusted }) => trusted)).toEqual([true]);
    const edges = [face.left - target.left, face.right - target.right, face.top - target.top, face.bottom - target.bottom];
    const [request] = selectionActivity("review", "review-12");
    expect({
      fillsFace: Math.max(...edges.map(Math.abs)) <= 1,
      typeAboveTitle: typeBounds.bottom <= titleBounds.top,
      reached,
      requests: readWorkflowRequests(),
    }, "the native button fills the compact face and receives the trusted press on its type").toEqual({
      fillsFace: true,
      typeAboveTitle: true,
      reached: [{ trusted: true, action: true }],
      requests: [request],
    });
  });

  it.each(["light", "dark", "forced"] as const)("shows separate compact selection, focus and independent validation in %s colors", async (mode) => {
    await mountWorkflowNodes();
    document.documentElement.dataset.theme = mode === "dark" ? "dark" : "light";
    await commands.emulateForcedColors(mode === "forced" ? "active" : "none");
    const node = reviewNode();
    node.setAttribute("type-label", "Release governance");
    node.waiting = true;
    node.invalid = true;
    await changeCardAttribute(node, "presentation", "compact");
    const action = reviewAction(node);
    const normal = getComputedStyle(action).borderTopColor;
    node.selected = true;
    await node.updateComplete;
    document.getElementById("before")?.focus();
    await commands.press("Tab");
    expect(node.shadowRoot?.activeElement).toBe(action);
    const stateNames = ["Waiting", "Invalid"];
    const visibleStates = () => stateNames.filter((state) => visibleTextElement(action, state) !== undefined);
    expect(visibleStates(), "both independent state cues are painted on the focused compact face").toEqual(stateNames);
    const paint = getComputedStyle(action);
    const selected = paint.borderTopColor;
    const focus = paint.outlineColor;
    expect(selected).not.toBe(normal);
    expect(parseFloat(paint.borderTopWidth)).toBeGreaterThan(0);
    expect(paint.outlineStyle).toBe("solid");
    expect(parseFloat(paint.outlineWidth)).toBeGreaterThan(0);
    expect(parseFloat(paint.outlineWidth) + parseFloat(paint.outlineOffset)).toBeLessThanOrEqual(0);
    const surface = paint.backgroundColor;
    const ground = resolvedTint(node, "--ocelle-color-sheet");
    const pairs = ["Security review", "Release governance", ...stateNames].map((text) => {
      const style = getComputedStyle(visibleTextElement(action, text) ?? action);
      const textGround = style.backgroundColor === "rgba(0, 0, 0, 0)" ? surface : style.backgroundColor;
      return [style.color, textGround] as const;
    });
    const thresholds = [4.5, 4.5, 4.5, 4.5, 3, 3, 3, 3];
    const contrasts = workflowContrast([...pairs, [normal, ground], [selected, ground], [selected, surface], [focus, surface]]);
    const measured = thresholds.map((threshold, at) => (contrasts[at] ?? 0) >= threshold);
    expect(mode === "forced" ? focus !== selected : measured, "separate forced-color paints or measured themed contrast").toEqual(
      mode === "forced" ? true : thresholds.map(() => true),
    );
    const ax = () => commands.axState("review", "button");
    expect(await ax()).toMatchObject({ name: "Security review", pressed: "true" });
    expect((await ax()).description).toContain("Selected Waiting Invalid");
    node.waiting = false;
    await node.updateComplete;
    expect(visibleStates()).toEqual(["Invalid"]);
    expect((await ax()).description).toContain("Selected Invalid");
    expect((await ax()).description).not.toContain("Waiting");
    node.waiting = true;
    node.invalid = false;
    await node.updateComplete;
    expect(visibleStates()).toEqual(["Waiting"]);
    expect((await ax()).description).toContain("Selected Waiting");
    expect((await ax()).description).not.toContain("Invalid");
    node.selected = false;
    await node.updateComplete;
    expect(visibleStates()).toEqual(["Waiting"]);
    expect(await ax()).toMatchObject({ name: "Security review", pressed: "false" });
    expect((await ax()).description).not.toContain("Selected");
    expect(node.shadowRoot?.activeElement).toBe(action);
    expect(getComputedStyle(action).outlineColor).toBe(focus);
    expect(readWorkflowRequests()).toEqual([]);
  });
});
