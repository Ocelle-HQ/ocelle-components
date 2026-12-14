/// <reference types="vite/client" />
import { afterEach, describe, expect, it } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import "../../../../packages/elements/src/components/molecules/ocelle-action-row/ocelle-action-row.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-button/ocelle-button.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-code-block/ocelle-code-block.ts";
import "../../../../packages/elements/src/components/organisms/ocelle-dialog/ocelle-dialog.ts";
import "../../../../packages/elements/src/components/organisms/ocelle-drawer/ocelle-drawer.ts";
import "../../../../packages/elements/src/components/molecules/ocelle-event-timeline/ocelle-event-timeline.ts";
import "../../../../packages/elements/src/components/molecules/ocelle-facts/ocelle-facts.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-form-select/ocelle-form-select.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-form-textarea/ocelle-form-textarea.ts";
import "../../../../packages/elements/src/components/molecules/ocelle-list-detail/ocelle-list-detail.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-notice/ocelle-notice.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-status-indicator/ocelle-status-indicator.ts";
import "../../../../packages/elements/src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
import { css } from "../../../../packages/tokens/src/generate.ts";
import { source } from "../../../../packages/tokens/src/source.ts";

type AuthoringModule = typeof import("../../../stories/workflow-studio-authoring.ts");
type RunInspectionModule = typeof import("../../../stories/workflow-studio-run-inspection.ts");
type CatalogUpgradesModule = typeof import("../../../stories/workflow-studio-catalog-upgrades.ts");
type RenderAuthoring = AuthoringModule["renderWorkflowStudioAuthoring"];
type AuthoringOptions = NonNullable<Parameters<RenderAuthoring>[0]>;
type Canvas = HTMLElementTagNameMap["ocelle-workflow-canvas"];
type Connection = Canvas["graph"]["connections"][number];
interface SemanticState {
  readonly steps: readonly { readonly id: string; readonly reviewer: string }[];
  readonly connections: readonly Connection[];
}

const authoringPath = "../../../stories/workflow-studio-authoring.ts";
const authoringModules = import.meta.glob<AuthoringModule>("../../../stories/workflow-studio-authoring.ts", { eager: true });
const runInspectionPath = "../../../stories/workflow-studio-run-inspection.ts";
const runInspectionModules = import.meta.glob<RunInspectionModule>("../../../stories/workflow-studio-run-inspection.ts", { eager: true });
function requireRunInspection(): RunInspectionModule {
  const runInspection = runInspectionModules[runInspectionPath];
  if (runInspection === undefined) throw new Error(`Cannot find module '${runInspectionPath}'`);
  return runInspection;
}
const catalogUpgradesPath = "../../../stories/workflow-studio-catalog-upgrades.ts";
const catalogUpgradesModules = import.meta.glob<CatalogUpgradesModule>("../../../stories/workflow-studio-catalog-upgrades.ts", { eager: true });
function requireCatalogUpgrades(): CatalogUpgradesModule {
  const catalog = catalogUpgradesModules[catalogUpgradesPath];
  if (catalog === undefined) throw new Error(`Cannot find module '${catalogUpgradesPath}'`);
  return catalog;
}
const stylePath = "../../../stories/workflow-studio.css";
const styleModules = import.meta.glob<string>("../../../stories/workflow-studio.css", {
  eager: true,
  import: "default",
  query: "?raw",
});
const reviewId = "security-review-1";
const reviewer = "Avery Example";
const eventNames = {
  selection: "ocelle-workflow-node-select",
  viewport: "ocelle-workflow-canvas-viewport-request",
  position: "ocelle-workflow-canvas-position-request",
  connection: "ocelle-workflow-canvas-connection-request",
} as const;

interface Observation {
  readonly type: string;
  readonly detail: unknown;
}

const initialSheets = document.adoptedStyleSheets;
let fixtureFrame: HTMLElement | undefined;
let viewportChanged = false;
let mediaChanged = false;
afterEach(async () => {
  fixtureFrame?.remove();
  document.adoptedStyleSheets = initialSheets;
  if (mediaChanged) await cdp().send("Emulation.setEmulatedMedia", { features: [] });
  mediaChanged = false;
  if (viewportChanged) await page.viewport(1280, 800);
  viewportChanged = false;
});

function required<T>(element: T | null | undefined, label: string): T {
  if (element === null || element === undefined) throw new Error(`The authoring fixture did not render ${label}`);
  return element;
}

function readState(serialization: string): SemanticState {
  return JSON.parse(serialization) as SemanticState;
}

function publicationConnection(state: SemanticState): Connection {
  return required(
    state.connections.find(({ sourceId, destinationId }) => sourceId === "publish-decision" && destinationId === "record-decision"),
    "the initial publication connection",
  );
}

function activeElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement != null) active = active.shadowRoot.activeElement;
  return active;
}

async function settle(root: HTMLElement): Promise<void> {
  const updates = [...root.querySelectorAll<HTMLElement & { readonly updateComplete: Promise<boolean> }>(
    "ocelle-action-row,ocelle-button,ocelle-drawer,ocelle-form-select,ocelle-list-detail,ocelle-notice,ocelle-workflow-canvas",
  )];
  await Promise.all(updates.map((element) => element.updateComplete));
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await Promise.all(updates.map((element) => element.updateComplete));
}

async function mountAuthoring(render: RenderAuthoring, options: AuthoringOptions = {}, constrained = false) {
  const recipe = new CSSStyleSheet();
  recipe.replaceSync(styleModules[stylePath] ?? "");
  const tokens = new CSSStyleSheet();
  tokens.replaceSync(css(source).replace(/@font-face\s*\{[^}]*\}/g, ""));
  document.adoptedStyleSheets = [...initialSheets, tokens, recipe];

  const fixture = render(options);
  const frame = document.createElement("section");
  frame.style.inlineSize = constrained ? "32rem" : "min(76rem, 100%)";
  frame.append(fixture.root);
  document.body.append(frame);
  fixtureFrame = frame;
  await settle(fixture.root);
  const canvas = required(fixture.root.querySelector("ocelle-workflow-canvas"), "the workflow canvas");
  const requests: Observation[] = [];
  for (const type of Object.values(eventNames)) {
    canvas.addEventListener(type, (event) => {
      const { detail } = event as CustomEvent<unknown>;
      requests.push({ type, detail: structuredClone(detail) });
    }, { capture: true });
  }
  return { root: fixture.root, readSemanticSnapshot: () => fixture.readSemanticSnapshot(), canvas, frame, requests };
}

function nativeButton(root: HTMLElement, selector: string, label: string): HTMLButtonElement {
  const host = required(root.querySelector(selector), label);
  const button = required(host.shadowRoot?.querySelector<HTMLButtonElement>("button[part=control]"), label);
  expect(host.textContent.trim(), "the native control belongs to the named fixture action").toBe(label);
  return button;
}

function field(root: HTMLElement, selector = "[data-inspector-fields] ocelle-form-select"): HTMLSelectElement {
  const host = required(root.querySelector(selector), "the form-select host");
  return required(host.shadowRoot?.querySelector<HTMLSelectElement>("select[part=control]"), "the actual native select");
}

function command(canvas: Canvas, name: string): HTMLButtonElement {
  return required(
    [...canvas.shadowRoot?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent.trim() === name),
    name,
  );
}

async function activate(button: HTMLElement, by: "keyboard" | "pointer" = "keyboard"): Promise<void> {
  const delivered: boolean[] = [];
  button.addEventListener("click", (event) => delivered.push(event.isTrusted), { once: true });
  if (by === "keyboard") {
    button.focus();
    expect(activeElement(), "the keyboard target can receive focus").toBe(button);
    await userEvent.keyboard("{Enter}");
  } else {
    await userEvent.click(button);
  }
  expect(delivered, "the native action received exactly one trusted activation").toEqual([true]);
}

async function tap(button: HTMLElement): Promise<void> {
  button.scrollIntoView({ block: "center", inline: "center" });
  const { left, top, width, height } = button.getBoundingClientRect();
  let x = left + width / 2;
  let y = top + height / 2;
  for (let view: Window = window; view.frameElement !== null; view = view.parent) {
    const frame = view.frameElement;
    const rect = frame.getBoundingClientRect();
    x += rect.left + frame.clientLeft;
    y += rect.top + frame.clientTop;
  }
  const delivered: string[] = [];
  button.addEventListener("pointerdown", (event) => delivered.push(`${event.pointerType}:${String(event.isTrusted)}`), { once: true });
  button.addEventListener("click", (event) => delivered.push(`click:${String(event.isTrusted)}`), { once: true });
  await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  try {
    await cdp().send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await cdp().send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false });
  }
  await expect.poll(() => delivered).toEqual(["touch:true", "click:true"]);
}

async function disclose(canvas: Canvas): Promise<void> {
  const summary = required(canvas.shadowRoot?.querySelector("summary"), "Canvas controls");
  await activate(summary);
  await expect.poll(() => summary.parentElement?.hasAttribute("open")).toBe(true);
  await expect.poll(() => canvas.shadowRoot?.querySelector(".command-panel")).toBeInstanceOf(HTMLElement);
}

async function editConnection(canvas: Canvas, outcome: string, destination: string | null, source: string = reviewId): Promise<void> {
  await activate(command(canvas, "Edit connection"));
  await canvas.updateComplete;
  await activate(required(canvas.shadowRoot?.querySelector<HTMLElement>(`[data-source-id="${source}"]`), "the named connection source"));
  await canvas.updateComplete;
  await activate(required(canvas.shadowRoot?.querySelector<HTMLElement>(`[data-outcome-id="${outcome}"]`), "named outcome"));
  await canvas.updateComplete;
  if (destination === null) {
    await activate(command(canvas, "Disconnect connection"));
  } else {
    await activate(required(canvas.shadowRoot?.querySelector<HTMLElement>(`[data-destination-id="${destination}"]`), "named destination"));
    await canvas.updateComplete;
    await activate(command(canvas, "Apply connection"));
  }
  await canvas.updateComplete;
}

function face(canvas: Canvas, id: string): SVGForeignObjectElement {
  const node = [...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].find((item) => item.nodeId === id);
  const element = node?.parentElement?.parentElement;
  if (!(element instanceof SVGForeignObjectElement)) throw new Error(`No rendered canvas face for ${id}`);
  return element;
}

function positionOnMap(canvas: Canvas, id: string): readonly [number, number] {
  const map = required(canvas.shadowRoot?.querySelector("svg.map"), "the visible map").getBoundingClientRect();
  const bounds = face(canvas, id).getBoundingClientRect();
  return [Math.round(bounds.left - map.left), Math.round(bounds.top - map.top)];
}

function composedParent(element: Element): Element | null {
  const root = element.getRootNode();
  return element.assignedSlot ?? element.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
}

function checkFocusOutline(button: HTMLButtonElement): void {
  const style = getComputedStyle(button);
  const width = Number.parseFloat(style.outlineWidth);
  const extent = Math.max(0, width + Number.parseFloat(style.outlineOffset));
  const rect = button.getBoundingClientRect();
  const outline = { left: rect.left - extent, right: rect.right + extent, top: rect.top - extent, bottom: rect.bottom + extent };
  expect([activeElement(), button.matches(":focus-visible"), style.outlineStyle]).toEqual([button, true, "solid"]);
  expect(width).toBeGreaterThan(0);
  expect(outline.left).toBeGreaterThanOrEqual(0);
  expect(outline.right).toBeLessThanOrEqual(window.innerWidth);
  expect(outline.top).toBeGreaterThanOrEqual(0);
  expect(outline.bottom).toBeLessThanOrEqual(window.innerHeight);
  const clipping = new Set(["auto", "scroll", "hidden", "clip"]);
  const clipped: string[] = [];
  for (let ancestor = composedParent(button); ancestor !== null; ancestor = composedParent(ancestor)) {
    const style = getComputedStyle(ancestor);
    const rect = ancestor.getBoundingClientRect();
    const left = rect.left + ancestor.clientLeft;
    const top = rect.top + ancestor.clientTop;
    if (clipping.has(style.overflowX) && (outline.left < left || outline.right > left + ancestor.clientWidth)) clipped.push(ancestor.localName);
    if (clipping.has(style.overflowY) && (outline.top < top || outline.bottom > top + ancestor.clientHeight)) clipped.push(ancestor.localName);
  }
  expect(clipped, "the visible ring fits inside every composed clipping ancestor").toEqual([]);
}

function controlTarget(button: HTMLElement, root: HTMLElement): void {
  const tokenProbe = document.createElement("span");
  tokenProbe.style.inlineSize = "var(--ocelle-target-min)";
  tokenProbe.style.display = "block";
  root.append(tokenProbe);
  const target = tokenProbe.getBoundingClientRect().width;
  tokenProbe.remove();
  expect(target, "the minimum target token resolves to a positive length").toBeGreaterThan(0);
  const rect = button.getBoundingClientRect();
  expect(rect.width, "the native target meets the inline minimum").toBeGreaterThanOrEqual(target);
  expect(rect.height, "the native target meets the block minimum").toBeGreaterThanOrEqual(target);
}

describe("Workflow Studio authoring", () => {
  // Vitest wraps import-time errors in the browser. During suite collection the absent exact host
  // can be diagnosed directly, before any tests are registered on the pre-scaffold base.
  const authoring = authoringModules[authoringPath];
  if (authoring === undefined) throw new Error(`Cannot find module '${authoringPath}'`);
  // Diagnose an absent Phase 2 host during suite collection, before either suite registers tests.
  requireRunInspection();
  // The Phase 3 base must report the exact missing catalog host during collection.
  requireCatalogUpgrades();
  const mount = (options?: AuthoringOptions, constrained?: boolean) => mountAuthoring(authoring.renderWorkflowStudioAuthoring, options, constrained);

  it("adds exactly one palette step through the keyboard and leaves its reviewer unassigned", async () => {
    const { root, canvas, readSemanticSnapshot } = await mount();
    const before = readState(readSemanticSnapshot());
    const paletteRequests: unknown[] = [];
    root.addEventListener("ocelle-action-row-activate", (event) => {
      paletteRequests.push((event as CustomEvent<unknown>).detail);
    });
    const palette = nativeButton(root, "[data-workflow-palette] ocelle-action-row", "Add Security review");
    await activate(palette);
    await expect.poll(() => readState(readSemanticSnapshot()).steps.map(({ id }) => id))
      .toEqual(["collect-evidence", reviewId, "publish-decision", "request-changes", "record-decision"]);
    const state = readState(readSemanticSnapshot());
    expect(state.steps.find(({ id }) => id === reviewId)?.reviewer).toBe("");
    expect(state.steps.filter(({ id }) => id !== reviewId)).toEqual(before.steps);
    expect(state.connections).toEqual(before.connections);
    expect(root.querySelector("[data-finding]")?.textContent.trim()).toBe("Missing reviewer for Security review");
    await activate(nativeButton(root, `[data-select-step="${reviewId}"]`, "Select Security review"));
    await expect.poll(() => canvas.selectedNodeId).toBe(reviewId);
    expect(readState(readSemanticSnapshot()).connections).toEqual(before.connections);

    const chooser = field(root, "[data-step-selector]");
    expect(root.getAttribute("aria-label")).toBe("Workflow authoring");
    expect(root.querySelector("[data-workflow-palette]")?.getAttribute("aria-label")).toBe("Step palette");
    expect(root.querySelector("[data-workflow-detail]")?.getAttribute("aria-label")).toBe("Workflow graph");
    expect(root.querySelector('[role="group"][aria-label="Workflow step actions"]')).not.toBeNull();
    expect(chooser.labels[0]?.textContent.trim()).toBe("Select workflow step");
    expect([...chooser.options].map(({ value, label }) => [value, label])).toEqual([
      ["", "Choose a step"], ["collect-evidence", "Collect evidence"], [reviewId, "Security review"],
      ["publish-decision", "Publish decision"], ["request-changes", "Request changes"], ["record-decision", "Record decision"],
    ]);
    expect(chooser.value).toBe(reviewId);
    expect(palette.getAttribute("aria-disabled")).toBe("true");
    expect(canvas.graph.connections).toEqual(before.connections);
    expect(canvas.graph.nodes.filter(({ invalid }) => invalid).map(({ id }) => id)).toEqual([reviewId]);
    expect(face(canvas, reviewId).querySelector("ocelle-workflow-node")).toMatchObject({
      label: "Security review", kind: "Approval", accountableRole: "Security reviewer", outcomes: ["Approved", "Rejected"],
      invalid: true, selected: true,
    });
    expect(root.querySelector<HTMLElementTagNameMap["ocelle-status-indicator"]>("[data-reviewer-status] ocelle-status-indicator")?.tone).toBe("warning");
    const status = required(root.querySelector<HTMLElement>("[data-reviewer-status]"), "the reviewer status");
    expect(status.innerText).toBe("Reviewer unassigned");
    expect(status.getClientRects().length).toBeGreaterThan(0);
    expect(paletteRequests).toEqual([{ rowId: "security-review" }]);
    const unrelated = publicationConnection(before);
    expect(before.connections).toEqual([unrelated]);
    const actionGroup = required(root.querySelector('[role="group"][aria-label="Workflow step actions"]'), "the named step actions");
    expect([...actionGroup.querySelectorAll("ocelle-button")].slice(0, 5).map((button) => button.textContent.trim())).toEqual([
      "Select Collect evidence", "Select Security review", "Select Publish decision", "Select Request changes", "Select Record decision",
    ]);
    expect(getComputedStyle(actionGroup).flexWrap).toBe("wrap");
    expect(face(canvas, reviewId).getBoundingClientRect().height).toBeGreaterThan(0);

    chooser.focus();
    await userEvent.keyboard("{Home}");
    await expect.poll(() => canvas.selectedNodeId).toBeNull();
    expect(root.querySelector("[data-inspector-fields]")).toBeNull();
    expect(root.querySelector("[data-open-inspector], [data-remove-step]")).toBeNull();
    await userEvent.keyboard("{End}");
    await expect.poll(() => canvas.selectedNodeId).toBe("record-decision");
    expect(root.querySelector("[data-reviewer-status]")).toHaveProperty("hidden", true);
    expect(readState(readSemanticSnapshot())).toEqual(state);
  });

  it("focuses the real inline reviewer field from its finding and commits the named choice", async () => {
    const { root, canvas, frame, readSemanticSnapshot } = await mount({ scenario: "unassigned" });
    const before = readState(readSemanticSnapshot());
    const finding = nativeButton(root, "[data-finding]", "Missing reviewer for Security review");
    await activate(finding);
    await expect.poll(() => activeElement() === field(root)).toBe(true);
    const native = field(root);
    expect([native.value, native.selectedOptions.item(0)?.label, native.disabled]).toEqual(["", "Unassigned", false]);
    const changes: string[] = [];
    root.addEventListener("ocelle-form-select-change", (event) => {
      changes.push((event as CustomEvent<{ readonly value: string }>).detail.value);
    });
    const retained: readonly Node[] = [
      required(root.querySelector("[data-open-inspector]"), "the reviewer inspector action"),
      required(root.querySelector("[data-remove-step]"), "the Remove action"),
    ];
    const titles = retained.map((action) => action.textContent);
    const actionGroup = required(root.querySelector('[aria-label="Workflow step actions"]'), "the workflow action group");
    const actionChanges: MutationRecord[] = [];
    const actionObserver = new MutationObserver((records) => { actionChanges.push(...records); });
    actionObserver.observe(actionGroup, { childList: true, subtree: true });
    try {
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(() => readState(readSemanticSnapshot()).steps.find(({ id }) => id === reviewId)?.reviewer).toBe(reviewer);
      expect(actionChanges.filter((change) => retained.includes(change.target)
        || [...change.addedNodes, ...change.removedNodes].some((node) => retained.includes(node)))).toEqual([]);
      expect(retained.map((action) => action.textContent)).toEqual(titles);
    } finally {
      actionObserver.disconnect();
    }
    expect(changes).toEqual([reviewer]);
    expect(root.querySelector("[data-finding]")).toBeNull();
    expect(root.querySelector("[data-reviewer-status]")?.textContent.trim()).toBe("Reviewer assigned");
    expect(canvas.selectedNodeId).toBe(reviewId);
    expect(readState(readSemanticSnapshot())).toEqual({
      steps: before.steps.map((step) => step.id === reviewId ? { ...step, reviewer } : step), connections: before.connections,
    });

    expect(canvas.graph.nodes.filter(({ invalid }) => invalid)).toEqual([]);
    expect(root.querySelector<HTMLElementTagNameMap["ocelle-status-indicator"]>("[data-reviewer-status] ocelle-status-indicator")?.tone).toBe("success");
    expect(native.labels[0]?.textContent.trim()).toBe("Accountable reviewer");
    expect(activeElement()).toBe(native);
    const layout = required(root.querySelector("ocelle-list-detail"), "the responsive work area");
    const drawer = required(root.querySelector("ocelle-drawer"), "the reviewer drawer");
    const accepted = readSemanticSnapshot();
    frame.style.inlineSize = "32rem";
    await expect.poll(() => [layout.narrow, drawer.open]).toEqual([true, true]);
    expect(field(drawer).value).toBe(reviewer);
    frame.style.inlineSize = "min(76rem, 100%)";
    await expect.poll(() => [layout.narrow, drawer.open]).toEqual([false, false]);
    await expect.poll(() => layout.querySelector("[data-inspector-fields]")?.getAttribute("slot")).toBe("inspector");
    expect(field(layout).value).toBe(reviewer);
    expect(readSemanticSnapshot()).toBe(accepted);

    const form = document.createElement("form");
    frame.append(form);
    form.append(root);
    expect([...new FormData(form)]).toEqual([["reviewer", reviewer]]);

    const recipeInsets = frame.getBoundingClientRect().width - layout.getBoundingClientRect().width;
    frame.style.setProperty("--ocelle-list-detail-collapse", "560px");
    frame.style.inlineSize = String(560 + recipeInsets) + "px";
    await settle(root);
    expect(layout.getBoundingClientRect().width).toBe(560);
    expect(layout.narrow).toBe(false);
    frame.style.inlineSize = String(559 + recipeInsets) + "px";
    await expect.poll(() => layout.narrow).toBe(true);
    expect(field(drawer).value).toBe(reviewer);

    // The consumer changes the border box without changing the measured content width.
    layout.style.boxSizing = "content-box";
    layout.style.inlineSize = "559px";
    layout.style.borderInline = "0 solid";
    expect([layout.clientWidth, layout.getBoundingClientRect().width]).toEqual([559, 559]);
    layout.style.borderInlineWidth = "1px";
    await expect.poll(() => [layout.clientWidth, layout.getBoundingClientRect().width, layout.narrow]).toEqual([559, 561, false]);
    expect(field(layout).value).toBe(reviewer);
    expect(drawer.open).toBe(false);
    expect(readSemanticSnapshot()).toBe(accepted);

    // An empty optional custom-property suffix leaves real whitespace after the computed rem token.
    frame.style.setProperty("--ocelle-list-detail-collapse", "40rem var(--consumer-breakpoint-suffix, )");
    expect(getComputedStyle(layout).getPropertyValue("--ocelle-list-detail-collapse")).toMatch(/^40rem\s+$/);
    layout.style.inlineSize = "560px";
    await expect.poll(() => [layout.getBoundingClientRect().width, layout.narrow]).toEqual([562, true]);
    expect(field(drawer).value).toBe(reviewer);
  });

  it("uses the drawer for a constrained recipe container without changing selection", async () => {
    const { root, canvas, frame, readSemanticSnapshot } = await mount({ scenario: "unassigned" }, true);
    expect(window.innerWidth).toBeGreaterThan(frame.getBoundingClientRect().width);
    const finding = nativeButton(root, "[data-finding]", "Missing reviewer for Security review");
    controlTarget(finding, root);
    await tap(finding);
    await expect.poll(() => root.querySelector("ocelle-drawer")?.open).toBe(true);
    const drawer = required(root.querySelector("ocelle-drawer"), "the reviewer drawer");
    const actual = field(drawer);
    await expect.poll(activeElement).toBe(actual);
    expect(actual.selectedOptions.item(0)?.label).toBe("Unassigned");
    expect(canvas.selectedNodeId).toBe(reviewId);
    const closed: unknown[] = [];
    drawer.addEventListener("ocelle-drawer-close", (event) => closed.push((event as CustomEvent<unknown>).detail));
    const nativeDialog = required(drawer.shadowRoot?.querySelector("dialog"), "the native reviewer dialog");
    const widthBeforeClose = frame.getBoundingClientRect().width;
    const stillOpenAtResize: boolean[] = [];
    const resize = new ResizeObserver(() => {
      if (frame.getBoundingClientRect().width >= widthBeforeClose) return;
      stillOpenAtResize.push(nativeDialog.open);
      resize.disconnect();
    });
    resize.observe(frame);
    drawer.addEventListener("ocelle-drawer-close-request", () => { frame.style.inlineSize = "31rem"; }, { once: true });
    try {
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => closed).toEqual([{ reason: "escape" }]);
      expect(stillOpenAtResize).toEqual([true]);
    } finally {
      resize.disconnect();
    }
    expect(drawer.open).toBe(false);
    expect(nativeDialog.open).toBe(false);
    expect(activeElement()).toBe(finding);

    expect(drawer.label).toBe("Reviewer inspector");
    expect(drawer.querySelector("[data-inspector-fields]")?.getAttribute("aria-label")).toBe("Reviewer details");
    await activate(finding);
    await expect.poll(() => drawer.open).toBe(true);
    const layout = required(root.querySelector("ocelle-list-detail"), "the constrained work area");
    layout.detailOpen = false;
    await expect.poll(() => finding.getClientRects().length).toBe(0);
    expect(finding.isConnected).toBe(true);
    field(drawer).focus();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => closed).toHaveLength(2);
    await expect.poll(activeElement).toBe(field(root, "[data-step-selector]"));
    expect(canvas.selectedNodeId).toBe(reviewId);

    await activate(nativeButton(root, "[data-workflow-palette] ocelle-button", "Back to workflow"));
    const opener = nativeButton(root, "[data-open-inspector]", "Open reviewer inspector");
    await activate(opener);
    await expect.poll(activeElement).toBe(field(drawer));
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => readState(readSemanticSnapshot()).steps.find(({ id }) => id === reviewId)?.reviewer).toBe(reviewer);
    expect(drawer.open).toBe(true);
    expect(field(drawer).value).toBe(reviewer);
    const openerHost = required(root.querySelector<HTMLElement>("[data-open-inspector]"), "the connected inspector opener");
    openerHost.inert = true;
    expect(opener.getClientRects().length).toBeGreaterThan(0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => closed).toHaveLength(3);
    await expect.poll(activeElement).toBe(field(root, "[data-step-selector]"));

    openerHost.inert = false;
    await activate(opener);
    await expect.poll(activeElement).toBe(field(drawer));
    const inspect = nativeButton(root, "[data-inspect-workflow]", "Inspect workflow");
    drawer.addEventListener("ocelle-drawer-close", () => { inspect.focus(); }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => closed).toHaveLength(4);
    await settle(root);
    expect(activeElement()).toBe(inspect);

    const publish = nativeButton(root, '[data-select-step="publish-decision"]', "Select Publish decision");
    const staleOpener: unknown[] = [];
    root.addEventListener("ocelle-button-activate", (event) => {
      publish.click();
      staleOpener.push({ fromOpener: event.target === openerHost, connected: openerHost.isConnected, selected: canvas.selectedNodeId });
    }, { capture: true, once: true });
    await activate(opener);
    await settle(root);
    expect(staleOpener).toEqual([{ fromOpener: true, connected: false, selected: "publish-decision" }]);
    expect(nativeDialog.open).toBe(false);
    expect(root.querySelector("[data-inspector-fields]")).toBeNull();
    await activate(nativeButton(root, `[data-select-step="${reviewId}"]`, "Select Security review"));

    await activate(opener);
    const mountedField = field(drawer);
    await expect.poll(activeElement).toBe(mountedField);
    expect(nativeDialog.open).toBe(true);
    frame.style.setProperty("--ocelle-motion-base", "850ms");
    frame.style.inlineSize = "min(76rem, 100%)";
    await expect.poll(() => [layout.narrow, drawer.open, nativeDialog.open]).toEqual([false, false, true]);
    const closeDrawer = required(nativeDialog.querySelector<HTMLButtonElement>('[part="close-button"]'), "the native Close button");
    const inlineRequests: Event[] = [];
    openerHost.addEventListener("ocelle-button-activate", (event) => inlineRequests.push(event), { once: true });
    closeDrawer.focus();
    opener.click();
    await settle(root);
    expect(inlineRequests).toHaveLength(1);
    expect(nativeDialog.open).toBe(true);
    expect(activeElement()).toBe(closeDrawer);
    await expect.poll(() => closed.slice(4)).toEqual([{ reason: "host" }]);
    await expect.poll(() => [layout.narrow, nativeDialog.open]).toEqual([false, false]);
    await expect.poll(() => layout.querySelector("[data-inspector-fields]")?.getAttribute("slot")).toBe("inspector");
    expect(field(layout)).toBe(mountedField);
    expect(mountedField).toHaveProperty("value", reviewer);
    expect(mountedField.getClientRects().length).toBeGreaterThan(0);
    await expect.poll(activeElement).toBe(opener);
    expect(canvas.selectedNodeId).toBe(reviewId);

    frame.remove();
    const reopened = await mount({ scenario: "unassigned" }, true);
    const reopenedLayout = required(reopened.root.querySelector("ocelle-list-detail"), "the narrow work area");
    const reopenedDrawer = required(reopened.root.querySelector("ocelle-drawer"), "the reopening drawer");
    const reopenedDialog = required(reopenedDrawer.shadowRoot?.querySelector("dialog"), "the reopening native dialog");
    const reopenedFinding = nativeButton(reopened.root, "[data-finding]", "Missing reviewer for Security review");
    const reopen = nativeButton(reopened.root, "[data-open-inspector]", "Open reviewer inspector");
    const selector = field(reopened.root, "[data-step-selector]");
    const selectorFocus: FocusEvent[] = [];
    await activate(reopenedFinding);
    await expect.poll(activeElement).toBe(field(reopenedDrawer));
    reopenedLayout.detailOpen = false;
    await expect.poll(() => reopenedFinding.getClientRects().length).toBe(0);
    selector.addEventListener("focusin", (event) => selectorFocus.push(event));
    const reopenRequests: unknown[] = [];
    reopenedDrawer.addEventListener("ocelle-drawer-close", (event) => {
      reopenRequests.push((event as CustomEvent<unknown>).detail);
      reopenedLayout.detailOpen = true;
      reopen.click();
    }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reopenRequests).toEqual([{ reason: "escape" }]);
    await expect.poll(() => reopenedDialog.open).toBe(true);
    await expect.poll(activeElement).toBe(field(reopenedDrawer));
    expect(selectorFocus).toHaveLength(0);
    expect(reopened.canvas.selectedNodeId).toBe(reviewId);

    const inspectAgain = nativeButton(reopened.root, "[data-inspect-workflow]", "Inspect workflow");
    const inspectHost = required(reopened.root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-inspect-workflow]"), "the Inspect action host");
    const focusAtClose: (Element | null)[] = [];
    reopenedDrawer.addEventListener("ocelle-drawer-close", () => {
      inspectAgain.focus();
      inspectHost.busy = true;
      inspectHost.setAttribute("aria-disabled", "true");
      focusAtClose.push(activeElement());
    }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reopenedDialog.open).toBe(false);
    expect(focusAtClose).toEqual([inspectAgain]);
    expect(inspectAgain.getAttribute("aria-disabled")).toBe("true");
    await expect.poll(activeElement).toBe(reopen);

    await activate(reopenedFinding);
    await expect.poll(activeElement).toBe(field(reopenedDrawer));
    const restoredBeforeCollapse: (Element | null)[] = [];
    const paneFocus: FocusEvent[] = [];
    reopenedLayout.addEventListener("focusin", (event) => {
      if (event.target === reopenedLayout) paneFocus.push(event);
    });
    reopened.root.addEventListener("ocelle-drawer-close", () => {
      restoredBeforeCollapse.push(activeElement());
      reopenedLayout.detailOpen = false;
    }, { capture: true, once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reopenedDialog.open).toBe(false);
    await expect.poll(() => restoredBeforeCollapse).toEqual([reopenedFinding]);
    await expect.poll(activeElement).toBe(selector);
    expect(paneFocus).toHaveLength(1);
  });

  it.each(["hidden", "disabled"] as const)("returns focus to Step when a later public drawer close listener makes its opener %s", async (state) => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const { root, canvas, readSemanticSnapshot } = await mount({ scenario: "unassigned" });
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact authoring layout");
    const drawer = required(root.querySelector("ocelle-drawer"), "the reviewer drawer");
    const panel = required(drawer.shadowRoot?.querySelector("dialog"), "the native reviewer dialog");
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-finding]"), "the finding opener");
    const finding = nativeButton(root, "[data-finding]", "Missing reviewer for Security review");
    const selector = field(root, "[data-step-selector]");
    await expect.poll(() => [layout.narrow, layout.detailOpen]).toEqual([true, true]);
    await activate(finding);
    await expect.poll(activeElement).toBe(field(drawer));
    expect(panel.open).toBe(true);

    const trustedKeys: boolean[] = [];
    panel.addEventListener("keydown", (event) => trustedKeys.push(event.isTrusted && event.key === "Escape"), { capture: true, once: true });
    const atClose: { reason: string; restoredOpener: boolean }[] = [];
    drawer.addEventListener("ocelle-drawer-close", (event) => {
      atClose.push({ reason: (event as CustomEvent<{ reason: string }>).detail.reason, restoredOpener: activeElement() === finding });
      if (state === "hidden") layout.detailOpen = false;
      else host.disabled = true;
    }, { once: true });

    await userEvent.keyboard("{Escape}");
    expect(trustedKeys).toEqual([true]);
    await expect.poll(() => atClose).toEqual([{ reason: "escape", restoredOpener: true }]);
    expect(panel.open).toBe(false);
    await expect.poll(() => [finding.getClientRects().length > 0, finding.disabled, layout.detailOpen])
      .toEqual([state === "disabled", state === "disabled", state === "disabled"]);
    expect(finding.isConnected).toBe(true);
    expect(selector.getClientRects().length).toBeGreaterThan(0);
    expect(selector.disabled).toBe(false);
    expect(canvas.selectedNodeId).toBe(reviewId);
    expect(readSemanticSnapshot()).toBe(before);
    await expect.poll(() => activeElement() === selector, { message: "Step receives focus after a close listener changes the drawer opener" }).toBe(true);
  });

  it("keeps background Step unfocused when a public close listener schedules a drawer reopen", async () => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const { root, canvas, readSemanticSnapshot } = await mount({ scenario: "unassigned" });
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact authoring layout");
    const drawer = required(root.querySelector("ocelle-drawer"), "the reviewer drawer");
    const panel = required(drawer.shadowRoot?.querySelector("dialog"), "the native reviewer dialog");
    const finding = nativeButton(root, "[data-finding]", "Missing reviewer for Security review");
    const reopen = nativeButton(root, "[data-open-inspector]", "Open reviewer inspector");
    const selector = field(root, "[data-step-selector]");
    await expect.poll(() => [layout.narrow, layout.detailOpen]).toEqual([true, true]);
    await activate(finding);
    await expect.poll(activeElement).toBe(field(drawer));
    layout.detailOpen = false;
    await expect.poll(() => finding.getClientRects().length).toBe(0);
    expect(finding.isConnected).toBe(true);
    expect(panel.open).toBe(true);

    const listeners = new AbortController();
    const { signal } = listeners;
    const trustedKeys: boolean[] = [];
    const reasons: string[] = [];
    const reopening: { requested: boolean; modal: boolean }[] = [];
    const backgroundFocus: { requested: boolean; modal: boolean }[] = [];
    panel.addEventListener("keydown", (event) => trustedKeys.push(event.isTrusted && event.key === "Escape"), { capture: true, once: true, signal });
    selector.addEventListener("focusin", () => { backgroundFocus.push({ requested: drawer.open, modal: panel.open }); }, { signal });
    drawer.addEventListener("ocelle-drawer-close", (event) => {
      reasons.push((event as CustomEvent<{ reason: string }>).detail.reason);
      queueMicrotask(() => {
        reopen.click();
        reopening.push({ requested: drawer.open, modal: panel.open });
      });
    }, { once: true, signal });

    try {
      await userEvent.keyboard("{Escape}");
      expect(trustedKeys).toEqual([true]);
      await expect.poll(() => reasons).toEqual(["escape"]);
      await expect.poll(() => reopening).toEqual([{ requested: true, modal: false }]);
      await expect.poll(() => panel.open).toBe(true);
      await expect.poll(activeElement).toBe(field(drawer));
      expect(canvas.selectedNodeId).toBe(reviewId);
      expect(readSemanticSnapshot()).toBe(before);
      expect(backgroundFocus, "the already-requested reopen never transfers focus to the background Step").toEqual([]);
    } finally {
      listeners.abort();
    }
  });

  it("moves a named step visually and preserves the exact semantic serialization", async () => {
    const { canvas, readSemanticSnapshot, requests } = await mount({ scenario: "wired" });
    const original = readSemanticSnapshot();
    const picker = required(canvas.shadowRoot?.querySelector<HTMLSelectElement>(".navigator > label select"), "the canvas Step picker");
    picker.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(picker.value).toBe(reviewId);
    await disclose(canvas);
    const beforePosition = positionOnMap(canvas, reviewId);
    const untouched = ["collect-evidence", "publish-decision"];
    const untouchedPositions = untouched.map((id) => positionOnMap(canvas, id));
    const layout = structuredClone(canvas.layout);
    const x = required(canvas.shadowRoot?.querySelector<HTMLInputElement>('.move-position input[name="x"]'), "X position");
    const y = required(canvas.shadowRoot?.querySelector<HTMLInputElement>('.move-position input[name="y"]'), "Y position");
    await page.elementLocator(x).fill("64");
    await page.elementLocator(y).fill("36");
    await activate(command(canvas, "Move step"));
    expect(requests).toEqual([{ type: eventNames.position, detail: { nodeId: reviewId, position: { x: 64, y: 36 } } }]);
    await expect.poll(() => positionOnMap(canvas, reviewId)).toEqual([beforePosition[0] + 48, beforePosition[1] + 20]);
    expect(readSemanticSnapshot()).toBe(original);
    expect(canvas.layout).toEqual(layout.map((entry) => entry.nodeId === reviewId ? { nodeId: reviewId, x: 64, y: 36 } : entry));
    expect(untouched.map((id) => positionOnMap(canvas, id))).toEqual(untouchedPositions);
  });

  it("accepts a named destination edit without changing the other outcome or steps", async () => {
    const { canvas, readSemanticSnapshot, requests } = await mount({ scenario: "wired" });
    const before = readState(readSemanticSnapshot());
    await disclose(canvas);
    await editConnection(canvas, "approved", "record-decision");
    expect(requests).toEqual([{ type: eventNames.connection, detail: { sourceId: reviewId, outcomeId: "approved", destinationId: "record-decision", operation: "reassign" } }]);
    const expected = before.connections.map((edge) => edge.sourceId === reviewId && edge.outcomeId === "approved"
      ? { ...edge, destinationId: "record-decision" } : edge);
    await expect.poll(() => readState(readSemanticSnapshot()).connections).toEqual(expected);
    expect(readState(readSemanticSnapshot()).steps).toEqual(before.steps);
    expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Security review · Approved → Record decision");
    expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Security review · Rejected → Request changes");
    expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Collect evidence · Collected → Security review");
    await editConnection(canvas, "collected", "record-decision", "collect-evidence");
    const reassigned = { sourceId: "collect-evidence", outcomeId: "collected", destinationId: "record-decision" };
    expect(requests.at(-1)).toEqual({ type: eventNames.connection, detail: { ...reassigned, operation: "reassign" } });
    expect(readState(readSemanticSnapshot()).connections).toEqual([reassigned, ...expected.slice(1)]);
    expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Collect evidence · Collected → Record decision");

    await editConnection(canvas, "rejected", "publish-decision");
    const rejected = { sourceId: reviewId, outcomeId: "rejected", destinationId: "publish-decision" };
    const edges = [reassigned, ...expected.slice(1)].map((edge) => edge.sourceId === reviewId && edge.outcomeId === "rejected" ? rejected : edge);
    expect(requests.at(-1)).toEqual({ type: eventNames.connection, detail: { ...rejected, operation: "reassign" } });
    expect(readState(readSemanticSnapshot())).toEqual({ steps: before.steps, connections: edges });
    expect(canvas.graph.connections).toEqual(edges);
    expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Security review · Approved → Record decision");
    expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Security review · Rejected → Publish decision");
  });

  it("creates two separate named outcome edges without replacing the unrelated edge", async () => {
    const { canvas, readSemanticSnapshot, requests } = await mount({ scenario: "unassigned" });
    const before = readState(readSemanticSnapshot());
    await disclose(canvas);
    await editConnection(canvas, "approved", "publish-decision");
    const approved: Connection = { sourceId: reviewId, outcomeId: "approved", destinationId: "publish-decision" };
    expect(requests).toEqual([{ type: eventNames.connection, detail: { ...approved, operation: "connect" } }]);
    await expect.poll(() => readState(readSemanticSnapshot()).connections).toContainEqual(approved);
    const unrelated = publicationConnection(before);
    expect(before.connections).toEqual([unrelated]);
    expect(readState(readSemanticSnapshot()).connections).toEqual([unrelated, approved]);
    await editConnection(canvas, "rejected", "request-changes");
    const rejected: Connection = { sourceId: reviewId, outcomeId: "rejected", destinationId: "request-changes" };
    const state = readState(readSemanticSnapshot());
    expect(requests).toEqual([approved, rejected].map((detail) => ({ type: eventNames.connection, detail: { ...detail, operation: "connect" } })));
    expect(state.connections).toEqual(expect.arrayContaining([approved, rejected, unrelated]));
    expect(state.connections).toHaveLength(3);
    expect(state.steps).toEqual(before.steps);
  });

  it("retains the accepted edge and announces a delivered rejected destination once", async () => {
    const { root, canvas, readSemanticSnapshot, requests } = await mount({ scenario: "wired" });
    const before = readSemanticSnapshot();
    const notice = required(root.querySelector("ocelle-notice"), "the existing edit notice");
    const shadow = required(notice.shadowRoot, "the notice live region");
    const announcements: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (!(record.target instanceof Element) || !record.target.matches('[aria-live="polite"]')) continue;
        for (const node of record.addedNodes) {
          const value = node.textContent?.trim();
          if (value) announcements.push(value);
        }
      }
    });
    observer.observe(shadow, { subtree: true, childList: true });
    try {
      await disclose(canvas);
      await editConnection(canvas, "approved", "collect-evidence");
      expect(requests).toEqual([{ type: eventNames.connection, detail: { sourceId: reviewId, outcomeId: "approved", destinationId: "collect-evidence", operation: "reassign" } }]);
      await expect.poll(() => root.querySelector("ocelle-notice")?.hidden).toBe(false);
      expect(readSemanticSnapshot()).toBe(before);
      expect(canvas.shadowRoot?.querySelector(".relationships")?.textContent).toContain("Security review · Approved → Publish decision");
      await expect.poll(() => announcements).toEqual([expect.stringContaining("Collect evidence")]);
      expect(activeElement()).toBe(command(canvas, "Edit connection"));
      expect(notice).toMatchObject({ tone: "warning", announce: true });
      expect(notice.getAttribute("role")).toBe("status");
      expect(notice.textContent).toBe("Collect evidence starts this workflow. Choose a later destination.");
      await editConnection(canvas, "approved", null);
      expect(requests.at(-1)).toEqual({ type: eventNames.connection, detail: {
        sourceId: reviewId, outcomeId: "approved", destinationId: "publish-decision", operation: "disconnect",
      } });
      const previous = readState(before);
      const disconnected = previous.connections.filter(({ sourceId, outcomeId }) => sourceId !== reviewId || outcomeId !== "approved");
      expect(readState(readSemanticSnapshot())).toEqual({ ...previous, connections: disconnected });
      expect(canvas.graph.connections).toEqual(disconnected);
      expect(notice.hidden).toBe(true);
      expect(announcements).toHaveLength(1);
      await editConnection(canvas, "rejected", "collect-evidence");
      expect(notice.hidden).toBe(false);
      await activate(nativeButton(root, "[data-inspect-workflow]", "Inspect workflow"));
      expect(notice.hidden).toBe(true);
      expect(readState(readSemanticSnapshot()).connections).toEqual(disconnected);

      await activate(nativeButton(root, "[data-inspect-workflow]", "Edit workflow"));
      await editConnection(canvas, "rejected", "collect-evidence");
      expect(notice.getClientRects().length).toBeGreaterThan(0);
      await activate(nativeButton(root, "[data-remove-step]", "Remove Security review"));
      expect(notice.getClientRects().length).toBe(0);
      expect(readState(readSemanticSnapshot())).toEqual({
        steps: previous.steps.filter(({ id }) => id !== reviewId), connections: [publicationConnection(previous)],
      });
      expect(canvas.selectedNodeId).toBe("publish-decision");
    } finally {
      observer.disconnect();
    }
  });

  it.each([
    { scenario: "wired", focus: "next", selected: "publish-decision", beforeLast: "record-decision", rightClipped: [] },
    { scenario: "previous", focus: "previous", selected: "publish-decision", beforeLast: reviewId, rightClipped: [] },
    { scenario: "clipped", focus: "selector", selected: "publish-decision", beforeLast: "record-decision",
      rightClipped: ["collect-evidence", "publish-decision", "request-changes", "record-decision"] },
    { scenario: "sole-step", focus: "add", selected: null, beforeLast: reviewId, rightClipped: [] },
  ] as const)("removes only the selected step and restores $focus focus in the $scenario specimen", async ({ scenario, focus, selected, beforeLast, rightClipped }) => {
    const { root, canvas, readSemanticSnapshot } = await mount({ scenario });
    const before = readState(readSemanticSnapshot());
    const remove = nativeButton(root, "[data-remove-step]", "Remove Security review");
    const chooser = field(root, "[data-step-selector]");
    const choiceAtDelivery: (string | undefined)[] = [];
    root.addEventListener("ocelle-button-activate", () => { choiceAtDelivery.push(chooser.selectedOptions[0]?.value); }, { once: true });
    const mapBox = required(canvas.shadowRoot?.querySelector("svg.map"), "the visible workflow map").getBoundingClientRect();
    const selectedBox = face(canvas, reviewId).getBoundingClientRect();
    const visibleActions = [...root.querySelectorAll<HTMLElement>("[data-select-step]")]
      .filter((action) => action.getClientRects().length > 0).map((action) => action.dataset.selectStep);
    await activate(remove);
    await expect.poll(() => readState(readSemanticSnapshot()).steps).toEqual(before.steps.filter(({ id }) => id !== reviewId));
    expect(readState(readSemanticSnapshot()).connections).toEqual(before.connections.filter((edge) => ![edge.sourceId, edge.destinationId].includes(reviewId)));
    expect(canvas.layout.some(({ nodeId }) => nodeId === reviewId)).toBe(false);
    expect(canvas.selectedNodeId).not.toBe(reviewId);
    expect(root.querySelector(`[data-select-step="${reviewId}"]`)).toBeNull();
    const target = focus === "add" ? nativeButton(root, "[data-add-step]", "Add step")
      : focus === "selector" ? field(root, "[data-step-selector]")
        : nativeButton(root, '[data-select-step="publish-decision"]', "Select Publish decision");
    await expect.poll(activeElement).toBe(target);
    expect(target.disabled).toBe(false);
    expect(target.getBoundingClientRect().width).toBeGreaterThan(0);
    const survivingConnections = scenario === "sole-step" ? [] : [publicationConnection(before)];
    expect(readState(readSemanticSnapshot()).connections).toEqual(survivingConnections);
    const remaining = readState(readSemanticSnapshot()).steps.map(({ id }) => id);
    expect([...chooser.options].map(({ value }) => value)).toEqual(["", ...remaining]);
    expect([chooser.disabled, chooser.value]).toEqual([remaining.length === 0, canvas.selectedNodeId ?? ""]);
    expect(choiceAtDelivery).toEqual([selected ?? ""]);
    expect(chooser.selectedOptions[0]?.value).toBe(selected ?? "");
    expect(visibleActions).toEqual(scenario === "clipped" ? [reviewId] : before.steps.map(({ id }) => id));
    expect(selectedBox.left >= mapBox.left && selectedBox.right <= mapBox.right).toBe(true);
    expect(canvas.graph.nodes.map(({ id }) => id)).toEqual(remaining);
    expect(canvas.layout.map(({ nodeId }) => nodeId)).toEqual(remaining);
    expect([...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []]
      .filter((node) => node.shadowRoot?.querySelector("button")?.getAttribute("aria-pressed") === "true")
      .map(({ nodeId }) => nodeId)).toEqual(selected === null ? [] : [selected]);
    expect(root.querySelector<HTMLElementTagNameMap["ocelle-action-row"]>("[data-workflow-palette] ocelle-action-row")?.unavailable).toBe(false);
    expect(canvas.selectedNodeId).toBe(selected);
    expect(before.steps.at(-1)?.id).toBe(beforeLast);
    const mapRight = required(canvas.shadowRoot?.querySelector("svg.map"), "the remaining workflow map").getBoundingClientRect().right;
    expect(remaining.filter((id) => face(canvas, id).getBoundingClientRect().left >= mapRight)).toEqual(rightClipped);
  });

  it("keeps focus on an unaffected control while the remove action is delivered", async () => {
    const { root, canvas, readSemanticSnapshot } = await mount({ scenario: "wired" });
    const inspect = nativeButton(root, "[data-inspect-workflow]", "Inspect workflow");
    const remove = nativeButton(root, "[data-remove-step]", "Remove Security review");
    inspect.focus();
    expect(activeElement()).toBe(inspect);
    // Keep the focus owner outside the removal, while exercising the same trusted activation.
    remove.addEventListener("pointerdown", (event) => { event.preventDefault(); }, { once: true });
    await activate(remove, "pointer");
    await expect.poll(() => readState(readSemanticSnapshot()).steps.some(({ id }) => id === reviewId)).toBe(false);
    expect(activeElement()).toBe(inspect);
    expect(root.querySelector("[data-reviewer-status]")?.getClientRects().length ?? 0, "removing the final review hides its rendered status").toBe(0);

    const request = required(root.querySelector<HTMLElement>('[data-select-step="request-changes"]'), "the Request changes action");
    request.style.visibility = "hidden";
    const record = required(root.querySelector<HTMLElement>('[data-select-step="record-decision"]'), "the Record decision action");
    record.inert = true;
    await activate(nativeButton(root, "[data-remove-step]", "Remove Publish decision"));
    const collect = nativeButton(root, '[data-select-step="collect-evidence"]', "Select Collect evidence");
    await expect.poll(activeElement).toBe(collect);
    expect(canvas.selectedNodeId).toBe("collect-evidence");
    const layout = required(root.querySelector("ocelle-list-detail"), "the authoring work area");
    await activate(nativeButton(root, "[data-add-step]", "Add step"));
    const palette = nativeButton(root, "[data-workflow-palette] ocelle-action-row", "Add Security review");
    await expect.poll(activeElement).toBe(palette);
    expect(layout.detailOpen).toBe(false);
    await activate(palette);
    expect(layout.detailOpen).toBe(true);
    expect(canvas.selectedNodeId).toBe(reviewId);
    expect(readState(readSemanticSnapshot()).steps.map(({ id }) => id)).toEqual(["collect-evidence", "request-changes", "record-decision", reviewId]);
    expect(canvas.graph.connections).toEqual([]);

    const collectHost = required(root.querySelector<HTMLElement>('[data-select-step="collect-evidence"]'), "the Collect evidence action");
    collectHost.inert = true;
    await activate(nativeButton(root, "[data-remove-step]", "Remove Security review"));
    await expect.poll(activeElement).toBe(field(root, "[data-step-selector]"));
    expect(canvas.selectedNodeId).toBe("record-decision");
    expect(field(root, "[data-step-selector]").value).toBe("record-decision");
    expect(canvas.layout.map(({ nodeId }) => nodeId)).toEqual(["collect-evidence", "request-changes", "record-decision"]);
  });

  it("changes to read-only while keeping delivered selection and viewport navigation", async () => {
    const { root, canvas, readSemanticSnapshot, requests } = await mount({ scenario: "wired" });
    const before = readSemanticSnapshot();
    const beforeLayout = structuredClone(canvas.layout);
    await activate(nativeButton(root, "[data-inspect-workflow]", "Inspect workflow"));
    await expect.poll(() => canvas.mode).toBe("read-only");
    const target = required(face(canvas, "collect-evidence").querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button"), "the rendered Collect evidence canvas action");
    await activate(target, "pointer");
    await expect.poll(() => canvas.selectedNodeId).toBe("collect-evidence");
    await disclose(canvas);
    await activate(command(canvas, "Pan right"));
    await expect.poll(() => canvas.viewport.x).toBe(64);
    const navigation = [
      { type: eventNames.selection, detail: { nodeId: "collect-evidence" } },
      { type: eventNames.viewport, detail: { viewport: { x: 64, y: 0, scale: 1 } } },
    ];
    expect(requests).toEqual(navigation);
    const destination = required(face(canvas, reviewId).querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button"), "the rendered Security review canvas action");
    const delivered: Observation[] = [];
    target.addEventListener("pointerdown", (event) => delivered.push({ type: "down", detail: event.isTrusted }), { once: true });
    destination.addEventListener("pointerup", (event) => delivered.push({ type: "up", detail: event.isTrusted }), { once: true });
    await page.elementLocator(target).dropTo(page.elementLocator(destination));
    expect(delivered).toEqual([{ type: "down", detail: true }, { type: "up", detail: true }]);
    expect(requests).toEqual(navigation);
    expect(readSemanticSnapshot()).toBe(before);
    expect(canvas.layout).toEqual(beforeLayout);
    expect(canvas.shadowRoot?.querySelector(".move-position, .connection-trigger, .move-handle, .outcome-handle")).toBeNull();
    expect(root.querySelector<HTMLElement>("[data-add-step]")?.hidden).toBe(true);
    expect(root.querySelector<HTMLElementTagNameMap["ocelle-action-row"]>("[data-workflow-palette] ocelle-action-row")?.hidden).toBe(true);
    expect(root.querySelector("[data-remove-step], [data-finding]")).toBeNull();
    await activate(nativeButton(root, `[data-select-step="${reviewId}"]`, "Select Security review"));
    expect(field(root).disabled).toBe(true);
    expect(field(root).value).toBe(reviewer);
    await activate(nativeButton(root, "[data-inspect-workflow]", "Edit workflow"));
    expect(canvas.mode).toBe("author");
    await expect.poll(() => field(root).disabled).toBe(false);
    expect(nativeButton(root, "[data-add-step]", "Add step").getClientRects().length).toBeGreaterThan(0);
    expect(readSemanticSnapshot()).toBe(before);
    const reviewerInput = field(root);
    reviewerInput.focus();
    await userEvent.keyboard("{Home}");
    await expect.poll(() => [reviewerInput.value, canvas.graph.nodes.find(({ id }) => id === reviewId)?.invalid]).toEqual(["", true]);
    expect(root.querySelector("[data-finding]")?.textContent.trim()).toBe("Missing reviewer for Security review");

    const accepted = readSemanticSnapshot();
    const inspect = nativeButton(root, "[data-inspect-workflow]", "Inspect workflow");
    const delayedChoice: unknown[] = [];
    // A consumer can react to the real composed event before it reaches the recipe's target listener.
    root.addEventListener("ocelle-form-select-change", (event) => {
      inspect.click();
      delayedChoice.push({ detail: (event as CustomEvent<unknown>).detail, mode: canvas.mode });
    }, { capture: true, once: true });
    reviewerInput.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(delayedChoice).toEqual([{ detail: { value: reviewer }, mode: "read-only" }]);
    expect(readSemanticSnapshot()).toBe(accepted);

    await activate(nativeButton(root, "[data-inspect-workflow]", "Edit workflow"));
    const again = field(root);
    await expect.poll(() => again.disabled).toBe(false);
    again.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => readState(readSemanticSnapshot()).steps.find(({ id }) => id === reviewId)?.reviewer).toBe(reviewer);
    const rebound = readSemanticSnapshot();
    const publish = nativeButton(root, '[data-select-step="publish-decision"]', "Select Publish decision");
    const displacedChoice: unknown[] = [];
    root.addEventListener("ocelle-form-select-change", (event) => {
      publish.click();
      displacedChoice.push({ detail: (event as CustomEvent<unknown>).detail, selected: canvas.selectedNodeId });
    }, { capture: true, once: true });
    await userEvent.keyboard("{Home}");
    expect(displacedChoice).toEqual([{ detail: { value: "" }, selected: "publish-decision" }]);
    expect(readSemanticSnapshot()).toBe(rebound);
    await activate(nativeButton(root, `[data-select-step="${reviewId}"]`, "Select Security review"));
    expect(field(root).value).toBe(reviewer);

    const remove = nativeButton(root, "[data-remove-step]", "Remove Security review");
    root.addEventListener("ocelle-button-activate", () => { inspect.click(); }, { capture: true, once: true });
    await activate(remove);
    expect(canvas.mode).toBe("read-only");
    expect(readSemanticSnapshot()).toBe(rebound);

    fixtureFrame?.remove();
    const stale = await mount({ scenario: "wired" });
    const removedNode = required(face(stale.canvas, reviewId).querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button"), "the selected Security review node");
    const removeBeforeSelection = nativeButton(stale.root, "[data-remove-step]", "Remove Security review");
    const acceptedBeforeRemoval = readState(stale.readSemanticSnapshot());
    stale.canvas.addEventListener(eventNames.selection, () => { removeBeforeSelection.click(); }, { capture: true, once: true });
    await activate(removedNode, "pointer");
    expect(stale.requests).toEqual([{ type: eventNames.selection, detail: { nodeId: reviewId } }]);
    expect(readState(stale.readSemanticSnapshot())).toEqual({
      steps: acceptedBeforeRemoval.steps.filter(({ id }) => id !== reviewId), connections: [publicationConnection(acceptedBeforeRemoval)],
    });
    expect(stale.canvas.selectedNodeId).toBe("publish-decision");
    expect(field(stale.root, "[data-step-selector]").value).toBe("publish-decision");

    fixtureFrame?.remove();
    const resynced = await mount({ scenario: "unassigned" });
    const selectReview = nativeButton(resynced.root, `[data-select-step="${reviewId}"]`, "Select Security review");
    const input = field(resynced.root);
    const deliveredChoice: unknown[] = [];
    resynced.root.addEventListener("ocelle-form-select-change", (event) => {
      selectReview.click();
      deliveredChoice.push([
        (event as CustomEvent<{ value: string }>).detail.value,
        input.value,
        resynced.canvas.selectedNodeId,
        resynced.canvas.mode,
      ]);
    }, { capture: true, once: true });
    input.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(deliveredChoice).toEqual([[reviewer, "", reviewId, "author"]]);
    const acceptedReviewer = readState(resynced.readSemanticSnapshot()).steps.find(({ id }) => id === reviewId)?.reviewer;
    expect(acceptedReviewer, "commits the delivered choice even if capture resynchronized the same selection").toBe(reviewer);
    expect(input.value).toBe(reviewer);

    fixtureFrame?.remove();
    const touch = await mount({ scenario: "wired" });
    const touchBefore = touch.readSemanticSnapshot();
    const touchLayout = structuredClone(touch.canvas.layout);
    await tap(nativeButton(touch.root, "[data-inspect-workflow]", "Inspect workflow"));
    await expect.poll(() => touch.canvas.mode).toBe("read-only");
    const touchStep = required(
      face(touch.canvas, "collect-evidence").querySelector("ocelle-workflow-node")?.shadowRoot?.querySelector("button"),
      "the read-only Collect evidence action",
    );
    await tap(touchStep);
    await expect.poll(() => touch.canvas.selectedNodeId).toBe("collect-evidence");
    await tap(required(touch.canvas.shadowRoot?.querySelector("summary"), "Canvas controls"));
    await tap(command(touch.canvas, "Pan right"));
    await expect.poll(() => touch.canvas.viewport.x).toBe(64);
    expect(touch.requests).toEqual(navigation);
    expect(touch.readSemanticSnapshot()).toBe(touchBefore);
    expect(touch.canvas.layout).toEqual(touchLayout);
  });

  it("opens the real reviewer drawer and focuses the field at the narrow viewport", async () => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    expect(window.matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(true);
    const { root, canvas } = await mount({ scenario: "unassigned", compact: true });
    const finding = nativeButton(root, "[data-finding]", "Missing reviewer for Security review");
    controlTarget(finding, root);
    await userEvent.keyboard("{Tab}");
    finding.focus();
    checkFocusOutline(finding);
    await activate(finding);
    await expect.poll(() => root.querySelector("ocelle-drawer")?.open).toBe(true);
    const drawer = required(root.querySelector("ocelle-drawer"), "the narrow reviewer drawer");
    const actual = field(drawer);
    await expect.poll(activeElement).toBe(actual);
    const bounds = actual.getBoundingClientRect();
    expect(bounds.left).toBeGreaterThanOrEqual(0);
    expect(bounds.right).toBeLessThanOrEqual(window.innerWidth);
    expect(canvas.selectedNodeId).toBe(reviewId);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => drawer.open).toBe(false);
    const layout = required(root.querySelector("ocelle-list-detail"), "the narrow work area");
    await activate(nativeButton(root, "[data-add-step]", "Add step"));
    expect(layout.detailOpen).toBe(false);
    const palette = root.querySelector("[data-workflow-palette]");
    const back = nativeButton(root, '[data-workflow-palette] ocelle-button', "Back to workflow");
    expect(palette?.getClientRects().length).toBeGreaterThan(0);
    await activate(back);
    expect(layout.detailOpen).toBe(true);
    await expect.poll(activeElement).toBe(field(root, "[data-step-selector]"));

    const add = nativeButton(root, "[data-add-step]", "Add step");
    await activate(add);
    expect(layout.detailOpen).toBe(false);
    expect(activeElement()).toBe(add);
    await activate(nativeButton(root, "[data-inspect-workflow]", "Inspect workflow"));
    await expect.poll(() => [canvas.mode, layout.detailOpen]).toEqual(["read-only", true]);

    fixtureFrame?.remove();
    const resumed = await mount({ scenario: "wired", compact: true, inspectorOpen: true });
    const resumedDrawer = required(resumed.root.querySelector("ocelle-drawer"), "the resumed reviewer drawer");
    await expect.poll(() => resumedDrawer.shadowRoot?.querySelector("dialog")?.open).toBe(true);
    expect(resumed.canvas.selectedNodeId).toBe(reviewId);
    const dialog = required(resumedDrawer.shadowRoot?.querySelector("dialog"), "the resumed native dialog");
    const resumedField = field(resumedDrawer);
    expect(dialog.contains(activeElement()) || activeElement() === resumedField).toBe(true);
    expect([resumedField.value, resumedField.disabled]).toEqual([reviewer, false]);
    resumedField.focus();
    expect(activeElement()).toBe(resumedField);
    await userEvent.keyboard("{Home}");
    await expect.poll(() => readState(resumed.readSemanticSnapshot()).steps.find(({ id }) => id === reviewId)?.reviewer).toBe("");

    fixtureFrame?.remove();
    const emptySelection = await mount({ scenario: "palette", compact: true, inspectorOpen: true });
    const idleDrawer = required(emptySelection.root.querySelector("ocelle-drawer"), "the unused inspector drawer");
    expect(idleDrawer.shadowRoot?.querySelector("dialog")?.open).toBe(false);
    expect(emptySelection.canvas.selectedNodeId).toBeNull();
    expect(emptySelection.root.querySelector("[data-inspector-fields]")).toBeNull();

    const idle = emptySelection.root;
    await activate(nativeButton(idle, "[data-add-step]", "Add step"));
    await activate(nativeButton(idle, "[data-workflow-palette] ocelle-action-row", "Add Security review"));
    await activate(nativeButton(idle, "[data-remove-step]", "Remove Security review"));
    const next = nativeButton(idle, '[data-select-step="publish-decision"]', "Select Publish decision");
    await expect.poll(activeElement).toBe(next);
    expect(emptySelection.canvas.selectedNodeId).toBe("publish-decision");

    fixtureFrame?.remove();
    const NativeResizeObserver = globalThis.ResizeObserver;
    const disconnected: Element[] = [];
    const measurements: { connected: boolean; inlineSize: number; blockSize: number }[] = [];
    class ObservedLayout extends NativeResizeObserver {
      #layout: Element | undefined;

      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => {
          for (const entry of entries) {
            const size = entry.borderBoxSize[0];
            if (entry.target === this.#layout && size !== undefined) {
              measurements.push({ connected: entry.target.isConnected, inlineSize: size.inlineSize, blockSize: size.blockSize });
            }
          }
          callback(entries, observer);
        });
      }

      override observe(target: Element, options?: ResizeObserverOptions): void {
        if (target.localName === "ocelle-list-detail" && options?.box === "border-box") this.#layout = target;
        super.observe(target, options);
      }

      override disconnect(): void {
        if (this.#layout !== undefined) disconnected.push(this.#layout);
        super.disconnect();
      }
    }
    globalThis.ResizeObserver = ObservedLayout;
    try {
      // Give the controls their shadow roots, then leave the layout detached for its first native measurement.
      const mounting = mount({ scenario: "unassigned" }, true);
      const firstFrame = required(fixtureFrame, "the newly attached frame");
      expect(firstFrame.isConnected).toBe(true);
      firstFrame.remove();
      const observed = await mounting;
      const measured = required(observed.root.querySelector("ocelle-list-detail"), "the measured fixture layout");
      const detached = { connected: false, inlineSize: 0, blockSize: 0 };
      await expect.poll(() => measurements.at(-1)).toEqual(detached);
      expect(disconnected).toEqual([]);
      expect(measured.narrow).toBe(false);

      document.body.append(observed.frame);
      await expect.poll(() => measurements.some(({ connected, inlineSize, blockSize }) => connected && inlineSize > 0 && blockSize > 0)).toBe(true);
      await expect.poll(() => measured.narrow).toBe(true);
      expect(disconnected).toEqual([]);
      observed.frame.remove();
      await expect.poll(() => measurements.at(-1)).toEqual(detached);
      await expect.poll(() => disconnected).toEqual([measured]);
    } finally {
      globalThis.ResizeObserver = NativeResizeObserver;
    }
  });
});

describe("Workflow Studio run inspection", () => {
  const { renderWorkflowStudioRunInspection } = requireRunInspection();
  const interviewId = "planning-interview";
  const revisionReviewId = "plan-revision-review";
  const saveError = "Answer could not be saved. Try again.";

  async function mountRun(compact?: boolean) {
    const tokens = new CSSStyleSheet();
    tokens.replaceSync(css(source).replace(/@font-face\s*\{[^}]*\}/g, ""));
    const recipe = new CSSStyleSheet();
    recipe.replaceSync(styleModules[stylePath] ?? "");
    document.adoptedStyleSheets = [...initialSheets, tokens, recipe];

    const fixture = renderWorkflowStudioRunInspection(compact === undefined ? undefined : { compact });
    const frame = document.createElement("section");
    frame.style.inlineSize = "min(76rem, 100%)";
    frame.append(fixture.root);
    document.body.append(frame);
    fixtureFrame = frame;
    const canvas = required(fixture.root.querySelector("ocelle-workflow-canvas"), "the recorded workflow canvas");
    // Keep both drag targets within the test viewport even on the neutral host.
    if (!compact) canvas.style.blockSize = "calc(15 * var(--ocelle-target-min))";
    await settle(fixture.root);
    const dialog = required(fixture.root.querySelector("ocelle-dialog"), "the planning interview dialog");
    const answerHost = required(dialog.querySelector("ocelle-form-textarea"), "the answer field");
    const form = required(dialog.querySelector<HTMLFormElement>("form[data-interview-form]"), "the native interview form");
    const save = required(form.querySelector<HTMLButtonElement>("button[data-save-answer]"), "the native Save answer button");
    await Promise.all([dialog.updateComplete, answerHost.updateComplete]);
    const answer = required(answerHost.shadowRoot?.querySelector("textarea"), "the native interview textarea");
    const panel = required(dialog.shadowRoot?.querySelector("dialog"), "the native modal panel");
    const close = required(panel.querySelector<HTMLButtonElement>("[part=close-button]"), "the native Close button");
    const requests: Observation[] = [];
    for (const type of Object.values(eventNames)) {
      canvas.addEventListener(type, (event) => {
        requests.push({ type, detail: structuredClone((event as CustomEvent<unknown>).detail) });
      }, { capture: true });
    }
    const submissions: unknown[] = [];
    form.addEventListener("submit", (event) => {
      submissions.push([event.isTrusted, event.submitter === save, new FormData(form).get("answer")]);
    }, { capture: true });
    return { ...fixture, canvas, dialog, answerHost, answer, panel, close, save, requests, submissions };
  }

  type RunFixture = Awaited<ReturnType<typeof mountRun>>;

  async function runStep(canvas: Canvas, id: string, label: string): Promise<HTMLButtonElement> {
    const node = required(face(canvas, id).querySelector("ocelle-workflow-node"), label);
    expect(node.label).toBe(label);
    await expect.poll(() => node.parentElement?.inert).toBe(false);
    return required(node.shadowRoot?.querySelector("button"), `the native ${label} step control`);
  }

  async function openInterview(fixture: RunFixture, gesture: "keyboard" | "tap" = "keyboard"): Promise<HTMLButtonElement> {
    const opener = nativeButton(fixture.root, "[data-open-interview]", "Open planning interview");
    await (gesture === "tap" ? tap(opener) : activate(opener));
    await expect.poll(() => fixture.panel.open).toBe(true);
    expect(fixture.panel.querySelector("[part=heading]")?.textContent.trim()).toBe("Planning interview");
    expect(fixture.answerHost.label).toBe("Interview answer");
    expect(fixture.save.textContent.trim()).toBe("Save answer");
    return opener;
  }

  function runEvents({ root }: RunFixture): readonly HTMLElementTagNameMap["ocelle-timeline-event"][] {
    const timeline = required(root.querySelector("ocelle-event-timeline"), "the run timeline");
    return [...timeline.querySelectorAll("ocelle-timeline-event")];
  }

  it("accepts a delivered keyboard selection and reads the selected run status", async () => {
    const fixture = await mountRun();
    const { root, canvas, requests, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    expect(canvas.mode).toBe("read-only");
    expect(canvas.selectedNodeId).toBe(interviewId);
    expect(root.querySelector("[data-run-status]")?.textContent).toContain("Awaiting answer");
    expect(root.querySelector("ocelle-facts")?.textContent).toContain("PLAN-007");
    const target = await runStep(canvas, revisionReviewId, "Plan revision review");
    await activate(target);
    expect(requests).toEqual([{ type: eventNames.selection, detail: { nodeId: revisionReviewId } }]);
    await expect.poll(() => canvas.selectedNodeId, { message: "the host accepts the delivered read-only step selection" }).toBe(revisionReviewId);
    expect(field(root, "[data-step-selector]").value).toBe(revisionReviewId);
    expect(root.querySelector("[data-run-status]")?.textContent).toContain("Pending");
    expect(readSemanticSnapshot()).toBe(before);
    expect(JSON.parse(before) as unknown).toEqual({
      graph: {
        nodes: [
          { id: interviewId, label: "Planning interview", kind: "Interview", accountableRole: "Data owner", waiting: true,
            status: "Awaiting answer", outcomes: [{ id: "answer", label: "Answer recorded" }] },
          { id: revisionReviewId, label: "Plan revision review", kind: "Review", accountableRole: "Engineering lead", status: "Pending", outcomes: [] },
        ],
        connections: [{ sourceId: interviewId, outcomeId: "answer", destinationId: revisionReviewId }],
      },
      run: { id: "northbridge-planning-run", name: "Northbridge planning run", revision: "PLAN-007" },
      events: [],
    });
    expect(root.querySelector("h2")?.textContent).toBe("Northbridge planning run");
    expect(root.dataset.story).toBe("workflow-studio-run-inspection");
    expect([root.getAttribute("aria-label"), canvas.getAttribute("aria-label")]).toEqual(["Run inspection", "Run workflow"]);
    expect([...root.querySelectorAll("section")].map((section) => section.getAttribute("aria-label"))).toEqual(["Run steps", "Run details"]);
    expect(root.querySelector("ocelle-form-select")?.label).toBe("Select workflow step");
    expect([...root.querySelectorAll("ocelle-fact")].map((fact) => [fact.label, fact.textContent])).toEqual([
      ["Plan revision", "PLAN-007"], ["Decision", "Engineering review follows the planning interview"],
    ]);
    expect(root.querySelector("ocelle-status-indicator")?.tone).toBe("neutral");
  });

  it("accepts viewport navigation and refuses a trusted drag between recorded steps", async () => {
    const { canvas, requests, readSemanticSnapshot } = await mountRun();
    const before = readSemanticSnapshot();
    const positions = structuredClone(canvas.layout);
    const source = await runStep(canvas, interviewId, "Planning interview");
    const destination = await runStep(canvas, revisionReviewId, "Plan revision review");
    const delivered: Observation[] = [];
    source.addEventListener("pointerdown", (event) => delivered.push({ type: event.type, detail: event.isTrusted }), { once: true });
    destination.addEventListener("pointerup", (event) => delivered.push({ type: event.type, detail: event.isTrusted }), { once: true });
    await page.elementLocator(source).dropTo(page.elementLocator(destination));
    expect(delivered).toEqual([{ type: "pointerdown", detail: true }, { type: "pointerup", detail: true }]);
    expect(requests).toEqual([]);
    await disclose(canvas);
    expect(canvas.shadowRoot?.querySelector(".move-position, .connection-trigger, .move-handle, .outcome-handle")).toBeNull();
    await activate(command(canvas, "Pan right"));
    const viewport = { x: 64, y: 0, scale: 1 };
    expect(requests).toEqual([{ type: eventNames.viewport, detail: { viewport } }]);
    expect(readSemanticSnapshot()).toBe(before);
    expect(canvas.layout).toEqual(positions);
    await expect.poll(() => canvas.viewport, { message: "the host accepts the delivered read-only viewport request" }).toEqual(viewport);
    const interview = required(face(canvas, interviewId).querySelector("ocelle-workflow-node"), "the rendered planning interview");
    const review = required(face(canvas, revisionReviewId).querySelector("ocelle-workflow-node"), "the rendered plan review");
    const interviewBox = interview.getBoundingClientRect();
    const reviewBox = review.getBoundingClientRect();
    expect(interviewBox.right < reviewBox.left || interviewBox.bottom < reviewBox.top, "the two recorded cards do not overlap").toBe(true);
  });

  it("announces the first refused save and keeps the same editable one-line textarea", async () => {
    const fixture = await mountRun();
    const { answer, answerHost, panel, save, submissions, readSubmissions, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    await openInterview(fixture);
    await page.elementLocator(answer).fill("one hour");
    await activate(save);
    expect(submissions).toEqual([[true, true, "one hour"]]);
    expect(readSubmissions()).toEqual(["one hour"]);
    expect(panel.open).toBe(true);
    expect(answerHost.shadowRoot?.querySelector("textarea")).toBe(answer);
    expect({ value: answer.value, disabled: answer.disabled, readOnly: answer.readOnly }).toEqual({
      value: "one hour", disabled: false, readOnly: false,
    });
    expect(readSemanticSnapshot()).toBe(before);
    expect(runEvents(fixture)).toEqual([]);

    const error = required(answerHost.shadowRoot?.querySelector<HTMLElement>("[part=error]"), "the textarea error part");
    await expect.poll(() => error.textContent, { message: "a delivered one-line submission exposes the visible refusal" }).toBe(saveError);
    expect(error.hidden).toBe(false);
    expect(error.getClientRects().length).toBeGreaterThan(0);
    expect(answer.getAttribute("aria-invalid")).toBe("true");
    expect(answer.getAttribute("aria-describedby")?.split(" ")).toContain(error.id);
    await expect.poll(() => answerHost.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent).toBe(saveError);
    expect(answer.required).toBe(true);
  });

  it("retains the exact multiline draft through the narrow pane transition and resubmits the edit", async () => {
    await page.viewport(375, 750);
    viewportChanged = true;
    const fixture = await mountRun(true);
    const { root, answer, answerHost, panel, save, submissions, readSubmissions, readSemanticSnapshot } = fixture;
    const layout = required(root.querySelector("ocelle-list-detail"), "the narrow run layout");
    const before = readSemanticSnapshot();
    const opener = await openInterview(fixture, "tap");
    const draft = "one hour\nfor the initial review";
    await page.elementLocator(answer).fill(draft);
    await tap(save);
    expect(submissions).toEqual([[true, true, draft]]);
    expect(panel.open).toBe(true);
    const error = required(answerHost.shadowRoot?.querySelector<HTMLElement>("[part=error]"), "the textarea error part");
    layout.detailOpen = false;
    await expect.poll(() => opener.getClientRects().length).toBe(0);
    expect(opener.isConnected).toBe(true);
    expect(panel.open).toBe(true);
    expect(answerHost.shadowRoot?.querySelector("textarea")).toBe(answer);
    expect(answer.value).toBe(draft);
    expect(answer.readOnly || answer.disabled).toBe(false);
    expect(readSemanticSnapshot()).toBe(before);
    expect(layout.narrow).toBe(true);
    expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(375);
    await expect.poll(() => [error.hidden, error.textContent], { message: "the refused multiline draft keeps its error through a narrow pane transition" }).toEqual([false, saveError]);

    layout.detailOpen = true;
    await expect.poll(() => opener.getClientRects().length).toBeGreaterThan(0);
    const edit = "one hour\nfor the initial engineering review";
    await page.elementLocator(answer).fill(edit);
    await tap(save);
    expect(submissions).toEqual([[true, true, draft], [true, true, edit]]);
    expect(readSubmissions()).toEqual([draft, edit]);
    await expect.poll(() => runEvents(fixture)[0]?.textContent).toContain(edit);
  });

  it("records one answer on retry and shows the later plan revision review as distinct evidence", async () => {
    const fixture = await mountRun();
    const { root, canvas, answer, answerHost, save, submissions, readSubmissions, readSemanticSnapshot } = fixture;
    const stepStates = () => [interviewId, revisionReviewId].map((id) => {
      const step = required(face(canvas, id).querySelector("ocelle-workflow-node"), `the rendered ${id} step`);
      return [step.querySelector('[slot="status"]')?.textContent, step.waiting];
    });
    const initialStates = stepStates();
    const initialGraph = structuredClone(canvas.graph);
    const before = readSemanticSnapshot();
    const initialAttempts = readSubmissions();
    await openInterview(fixture);
    await page.elementLocator(answer).fill("one hour");
    await activate(save);
    expect(readSemanticSnapshot()).toBe(before);
    expect(runEvents(fixture)).toEqual([]);
    expect(stepStates()).toEqual(initialStates);
    await activate(save);
    expect(submissions).toEqual([[true, true, "one hour"], [true, true, "one hour"]]);
    expect(readSubmissions()).toEqual(["one hour", "one hour"]);

    await expect.poll(() => runEvents(fixture).length, { message: "only the accepted retry produces an answer and the subsequent review" }).toBe(2);
    const [answerEvent, reviewEvent] = runEvents(fixture);
    expect(answerEvent?.innerText).toMatch(/Mira Example[\s\S]*Data owner|Data owner[\s\S]*Mira Example/);
    expect(answerEvent?.innerText).toContain("Answer recorded");
    expect(answerEvent?.innerText).toContain("one hour");
    expect(reviewEvent?.innerText).toMatch(/Rowan Example[\s\S]*Engineering lead|Engineering lead[\s\S]*Rowan Example/);
    expect(reviewEvent?.innerText).toContain("Plan revision reviewed");
    expect(reviewEvent?.innerText).toContain("PLAN-007");
    expect(reviewEvent?.innerText).not.toContain("one hour");
    expect(answerEvent?.getClientRects().length).toBeGreaterThan(0);
    expect(reviewEvent?.getClientRects().length).toBeGreaterThan(0);
    expect([answerEvent?.time, reviewEvent?.time]).toEqual(["09:10", "09:25"]);
    expect(root.querySelector("ocelle-event-timeline")?.label).toBe("Run timeline");
    expect(root.querySelector('[data-interview-form] [role="status"]')?.textContent).toBe("Answer recorded.");
    expect({ error: answerHost.error, value: answer.value, readOnly: answer.readOnly, saved: save.disabled })
      .toEqual({ error: "", value: "one hour", readOnly: true, saved: true });
    expect(root.querySelector("[data-run-status]")?.textContent).toBe("Answer recorded");
    expect(root.querySelector("ocelle-status-indicator")?.tone).toBe("success");
    expect(root.querySelector("ocelle-fact[label=Decision]")?.textContent).toBe("Approved for initial review");
    expect(JSON.parse(readSemanticSnapshot()) as unknown).toMatchObject({ events: [
      { actor: "Mira Example", title: "Answer recorded", evidence: "one hour" },
      { actor: "Rowan Example", title: "Plan revision reviewed", evidence: "PLAN-007 · Approved for initial review" },
    ] });
    const accepted = readSemanticSnapshot();
    save.form?.requestSubmit();
    expect(readSubmissions()).toEqual(["one hour", "one hour"]);
    expect(initialAttempts).toEqual([]);
    expect(readSemanticSnapshot()).toBe(accepted);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => fixture.panel.open).toBe(false);
    await page.elementLocator(field(root, "[data-step-selector]")).selectOptions(revisionReviewId);
    await expect.poll(() => root.querySelector("[data-run-status]")?.textContent).toBe("Reviewed");
    expect(readSemanticSnapshot()).toBe(accepted);
    expect(initialStates).toEqual([["Awaiting answer", true], ["Pending", false]]);
    await expect.poll(stepStates, { message: "the visible recorded cards reflect the accepted answer and the reviewed revision" })
      .toEqual([["Answer recorded", false], ["Reviewed", false]]);
    expect(canvas.graph.connections).toEqual(initialGraph.connections);
    expect(JSON.parse(accepted) as unknown).toMatchObject({ graph: initialGraph });
  });

  it("returns dialog focus to the visible opener or to Step after a narrow pane hides the opener", async () => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const fixture = await mountRun(true);
    const { root, dialog, panel, close } = fixture;
    const layout = required(root.querySelector("ocelle-list-detail"), "the narrow run layout");
    const selector = field(root, "[data-step-selector]");
    expect(selector.getClientRects().length).toBeGreaterThan(0);
    expect(selector.disabled).toBe(false);
    const reasons: string[] = [];
    dialog.addEventListener("ocelle-dialog-close", (event) => {
      reasons.push((event as CustomEvent<{ reason: string }>).detail.reason);
    });

    const opener = await openInterview(fixture);
    controlTarget(opener, root);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    expect(panel.open).toBe(false);
    await expect.poll(activeElement).toBe(opener);

    await openInterview(fixture, "tap");
    layout.detailOpen = false;
    await expect.poll(() => opener.getClientRects().length).toBe(0);
    expect(opener.isConnected).toBe(true);
    expect(selector.getClientRects().length).toBeGreaterThan(0);
    await tap(close);
    await expect.poll(() => reasons).toEqual(["escape", "close-button"]);
    expect(panel.open).toBe(false);
    await expect.poll(() => activeElement() === selector, { message: "closing after the opener is hidden restores focus to the visible Step" }).toBe(true);
  });

  it("returns focus to Step when a later public interview close listener hides the opener", async () => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const fixture = await mountRun(true);
    const { root, dialog, panel, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact run layout");
    const selector = field(root, "[data-step-selector]");
    const opener = await openInterview(fixture);
    expect(layout.detailOpen).toBe(true);
    expect(opener.getClientRects().length).toBeGreaterThan(0);
    const trustedKeys: boolean[] = [];
    panel.addEventListener("keydown", (event) => trustedKeys.push(event.isTrusted && event.key === "Escape"), { capture: true, once: true });
    const atClose: { reason: string; restoredOpener: boolean }[] = [];
    dialog.addEventListener("ocelle-dialog-close", (event) => {
      atClose.push({ reason: (event as CustomEvent<{ reason: string }>).detail.reason, restoredOpener: activeElement() === opener });
      layout.detailOpen = false;
    }, { once: true });

    await userEvent.keyboard("{Escape}");
    expect(trustedKeys).toEqual([true]);
    await expect.poll(() => atClose).toEqual([{ reason: "escape", restoredOpener: true }]);
    expect(panel.open).toBe(false);
    await expect.poll(() => [layout.detailOpen, opener.getClientRects().length]).toEqual([false, 0]);
    expect(opener.isConnected).toBe(true);
    expect(selector.getClientRects().length).toBeGreaterThan(0);
    expect(selector.disabled).toBe(false);
    expect(readSemanticSnapshot()).toBe(before);
    await expect.poll(() => activeElement() === selector, { message: "Step receives focus after a close listener hides the interview opener" }).toBe(true);
  });

  it.each(["disabled", "inert"] as const)("returns focus to Step when a later public interview close listener makes the visible opener %s", async (state) => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const fixture = await mountRun(true);
    const { root, dialog, panel, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact run layout");
    const selector = field(root, "[data-step-selector]");
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-open-interview]"), "the interview opener");
    const opener = await openInterview(fixture);
    expect([layout.detailOpen, opener.disabled, host.inert]).toEqual([true, false, false]);
    const trustedKeys: boolean[] = [];
    panel.addEventListener("keydown", (event) => trustedKeys.push(event.isTrusted && event.key === "Escape"), { capture: true, once: true });
    const atClose: { reason: string; restoredOpener: boolean }[] = [];
    dialog.addEventListener("ocelle-dialog-close", (event) => {
      atClose.push({ reason: (event as CustomEvent<{ reason: string }>).detail.reason, restoredOpener: activeElement() === opener });
      if (state === "disabled") host.disabled = true;
      else host.inert = true;
    }, { once: true });

    await userEvent.keyboard("{Escape}");
    expect(trustedKeys).toEqual([true]);
    await expect.poll(() => atClose).toEqual([{ reason: "escape", restoredOpener: true }]);
    expect(panel.open).toBe(false);
    await expect.poll(() => [opener.disabled, host.inert]).toEqual([state === "disabled", state === "inert"]);
    expect([layout.detailOpen, opener.isConnected, opener.getClientRects().length > 0]).toEqual([true, true, true]);
    expect(selector.getClientRects().length).toBeGreaterThan(0);
    expect(selector.disabled).toBe(false);
    expect(readSemanticSnapshot()).toBe(before);
    await expect.poll(() => activeElement() === selector, { message: "Step receives focus after a close listener makes the visible interview opener unavailable" }).toBe(true);
  });

  it("uses the step chooser and Back action to navigate a constrained recipe", async () => {
    const fixture = await mountRun();
    const { root, canvas, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the run list-detail");
    const frame = required(root.parentElement, "the rendered recipe container");
    const selector = field(root, "[data-step-selector]");
    const back = nativeButton(root, "[data-workflow-detail] > ocelle-button", "Back to run steps");
    expect(layout.narrow).toBe(false);
    expect(back.getClientRects().length).toBe(0);
    expect(root.hasAttribute("data-compact")).toBe(false);

    frame.style.inlineSize = "24rem";
    await expect.poll(() => layout.narrow).toBe(true);
    await expect.poll(() => back.getClientRects().length).toBeGreaterThan(0);
    const options = [...selector.options].map((option) => [option.value, option.text]);
    expect(options).toEqual([[interviewId, "Planning interview"], [revisionReviewId, "Plan revision review"]]);
    await page.elementLocator(selector).selectOptions(revisionReviewId);
    await expect.poll(() => canvas.selectedNodeId).toBe(revisionReviewId);
    await activate(back);

    const priorStep = nativeButton(root, `[data-select-step="${revisionReviewId}"]`, "Select Plan revision review");
    const interview = nativeButton(root, `[data-select-step="${interviewId}"]`, "Select Planning interview");
    await expect.poll(() => layout.detailOpen).toBe(false);
    await expect.poll(activeElement).toBe(priorStep);
    expect([priorStep.getAttribute("aria-current"), interview.getAttribute("aria-current")]).toEqual(["step", null]);
    await tap(interview);
    await expect.poll(() => layout.detailOpen).toBe(true);
    expect([canvas.selectedNodeId, selector.value]).toEqual([interviewId, interviewId]);
    expect(root.querySelector("ocelle-status-indicator")?.tone).toBe("warning");
    expect(readSemanticSnapshot()).toBe(before);
  });

  it("leaves focus with an unaffected control chosen while the compact dialog closes", async () => {
    const fixture = await mountRun(true);
    const { root, dialog, panel } = fixture;
    const frame = required(root.parentElement, "the rendered recipe container");
    const layout = required(root.querySelector("ocelle-list-detail"), "the run list-detail");
    const next = document.createElement("button");
    next.textContent = "Continue reviewing";
    frame.append(next);
    expect(layout.narrow).toBe(true);
    expect(root.hasAttribute("data-compact")).toBe(true);

    await openInterview(fixture);
    dialog.addEventListener("ocelle-dialog-close", () => { next.focus(); }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => panel.open).toBe(false);
    await expect.poll(activeElement).toBe(next);
  });

  it("restores the visible opener after a pointer activation that did not focus it", async () => {
    const { root, panel, dialog } = await mountRun();
    const opener = nativeButton(root, "[data-open-interview]", "Open planning interview");
    const beforeOpening: (Element | null)[] = [];
    // Keep the trusted click while preventing its usual pointer focus transfer.
    opener.addEventListener("mousedown", (event) => { event.preventDefault(); }, { once: true });
    opener.addEventListener("click", () => { beforeOpening.push(activeElement()); }, { capture: true, once: true });
    await activate(opener, "pointer");
    expect(beforeOpening).toEqual([document.body]);
    await expect.poll(() => panel.open).toBe(true);

    const afterNativeClose: (Element | null)[] = [];
    dialog.addEventListener("ocelle-dialog-close", () => { afterNativeClose.push(activeElement()); }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => afterNativeClose).toEqual([document.body]);
    await expect.poll(activeElement, { message: "the visible planning interview opener receives focus" }).toBe(opener);
  });

  it("focuses Step when a returned opener becomes invisible while close settles", async () => {
    const fixture = await mountRun();
    const { root, panel, dialog } = fixture;
    const opener = await openInterview(fixture);
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-open-interview]"), "the interview opener");
    const selector = field(root, "[data-step-selector]");
    const afterNativeClose: (Element | null)[] = [];
    dialog.addEventListener("ocelle-dialog-close", () => {
      afterNativeClose.push(activeElement());
      host.style.visibility = "hidden";
    }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => afterNativeClose).toEqual([opener]);
    expect(panel.open).toBe(false);
    expect(host.checkVisibility({ visibilityProperty: true })).toBe(false);
    await expect.poll(activeElement, { message: "Step receives focus after the returned opener becomes invisible" }).toBe(selector);
  });

  it("focuses Step when the visible interview opener's native control cannot receive focus", async () => {
    await page.viewport(375, 750);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const fixture = await mountRun(true);
    const { root, dialog, panel, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const opener = await openInterview(fixture);
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-open-interview]"), "the interview opener");
    const selector = field(root, "[data-step-selector]");
    const styles = new CSSStyleSheet();
    styles.replaceSync("[data-open-interview]::part(control) { visibility: hidden; }");
    const previousStyles = [...document.adoptedStyleSheets];
    document.adoptedStyleSheets = [...previousStyles, styles];
    try {
      expect([host.isConnected, host.disabled, host.busy, host.closest("[inert]")]).toEqual([true, false, false, null]);
      expect(host.checkVisibility({ visibilityProperty: true })).toBe(true);
      expect(opener.getClientRects().length).toBeGreaterThan(0);
      expect(opener.checkVisibility({ visibilityProperty: true })).toBe(false);

      const trustedKeys: boolean[] = [];
      panel.addEventListener("keydown", (event) => trustedKeys.push(event.isTrusted && event.key === "Escape"), { capture: true, once: true });
      const reasons: string[] = [];
      dialog.addEventListener("ocelle-dialog-close", (event) => { reasons.push((event as CustomEvent<{ reason: string }>).detail.reason); }, { once: true });
      await userEvent.keyboard("{Escape}");
      expect(trustedKeys).toEqual([true]);
      await expect.poll(() => reasons).toEqual(["escape"]);
      expect(panel.open).toBe(false);
      expect(selector.getClientRects().length).toBeGreaterThan(0);
      expect(selector.disabled).toBe(false);
      expect(readSemanticSnapshot()).toBe(before);
      await expect.poll(() => activeElement() === selector, { message: "a failed native focus attempt on a visible opener yields focus to Step" }).toBe(true);
    } finally {
      document.adoptedStyleSheets = previousStyles;
    }
  });

  it.each(["disabled", "busy", "visibility", "inert", "removed"] as const)(
    "returns dialog focus to Step after the opener becomes %s",
    async (unavailable) => {
      const fixture = await mountRun();
      const opener = await openInterview(fixture);
      const host = required(fixture.root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-open-interview]"), "the interview opener");
      const selector = field(fixture.root, "[data-step-selector]");
      const closed = new Promise<Event>((resolve) => { fixture.dialog.addEventListener("ocelle-dialog-close", resolve, { once: true }); });
      if (unavailable === "disabled") host.disabled = true;
      if (unavailable === "busy") host.busy = true;
      if (unavailable === "visibility") host.style.visibility = "hidden";
      if (unavailable === "inert") host.inert = true;
      if (unavailable === "removed") host.remove();
      await host.updateComplete;
      expect(statusOf(opener, host)).toEqual({
        present: unavailable !== "removed",
        visible: unavailable !== "visibility" && unavailable !== "removed",
        disabled: unavailable === "disabled",
        busy: unavailable === "busy",
        inert: unavailable === "inert",
      });

      await userEvent.keyboard("{Escape}");
      await closed;
      expect(fixture.panel.open).toBe(false);
      expect(selector.getClientRects().length).toBeGreaterThan(0);
      await expect.poll(activeElement, { message: "the unavailable opener falls back to the visible Step" }).toBe(selector);
    },
  );

  function statusOf(opener: HTMLButtonElement, host: HTMLElementTagNameMap["ocelle-button"]) {
    return {
      present: host.isConnected,
      visible: host.checkVisibility({ visibilityProperty: true }),
      disabled: opener.disabled,
      busy: host.busy,
      inert: host.inert,
    };
  }

  it("ignores an unknown selection request and keeps the pending interview selected", async () => {
    const { root, canvas, requests, readSemanticSnapshot } = await mountRun();
    const before = readSemanticSnapshot();
    const selector = field(root, "[data-step-selector]");
    canvas.dispatchEvent(new CustomEvent(eventNames.selection, { detail: { nodeId: "outside-the-run" }, bubbles: true }));
    expect(requests).toEqual([{ type: eventNames.selection, detail: { nodeId: "outside-the-run" } }]);
    expect([selector.value, canvas.selectedNodeId]).toEqual([interviewId, interviewId]);
    expect(root.querySelector("ocelle-status-indicator")?.tone).toBe("warning");
    expect(root.querySelector("[data-run-status]")?.textContent).toBe("Awaiting answer");
    expect(readSemanticSnapshot()).toBe(before);
  });

  it("uses the host font size for the relative collapse token and stays wide at the threshold", async () => {
    const { root, readSemanticSnapshot } = await mountRun();
    const before = readSemanticSnapshot();
    const frame = required(root.parentElement, "the rendered recipe container");
    const layout = required(root.querySelector("ocelle-list-detail"), "the run list-detail");
    const back = nativeButton(root, "[data-workflow-detail] > ocelle-button", "Back to run steps");
    layout.style.setProperty("--ocelle-list-detail-collapse", "40em");
    layout.style.fontSize = "14px";
    const padding = frame.getBoundingClientRect().width - layout.getBoundingClientRect().width;
    frame.style.inlineSize = `${String(559 + padding)}px`;
    await expect.poll(() => [layout.getBoundingClientRect().width, layout.narrow]).toEqual([559, true]);
    await expect.poll(() => back.getClientRects().length).toBeGreaterThan(0);

    frame.style.inlineSize = `${String(560 + padding)}px`;
    await expect.poll(() => [layout.getBoundingClientRect().width, layout.narrow]).toEqual([560, false]);
    expect(back.getClientRects().length).toBe(0);
    expect(readSemanticSnapshot()).toBe(before);
  });

  it("keeps the run layout observation until its first mounted measurement and then releases it on detachment", async () => {
    const NativeResizeObserver = globalThis.ResizeObserver;
    const observations: { target: Element; box: ResizeObserverBoxOptions | undefined }[] = [];
    const connected: boolean[] = [];
    const disconnected: Element[] = [];
    class ObservedRunLayout extends NativeResizeObserver {
      #target: Element | undefined;

      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => {
          if (this.#target !== undefined) connected.push(this.#target.isConnected);
          callback(entries, observer);
        });
      }

      override observe(target: Element, options?: ResizeObserverOptions): void {
        // The canvas also observes the same ancestor with the default box.
        if (target.localName === "ocelle-list-detail" && options?.box === "border-box") {
          this.#target = target;
          observations.push({ target, box: options.box });
        }
        super.observe(target, options);
      }

      override disconnect(): void {
        if (this.#target !== undefined) disconnected.push(this.#target);
        super.disconnect();
      }
    }
    globalThis.ResizeObserver = ObservedRunLayout;
    try {
      const mounting = mountRun();
      const frame = required(fixtureFrame, "the rendered recipe container");
      const layout = required(frame.querySelector("ocelle-list-detail"), "the run list-detail");
      const back = required(layout.querySelector<HTMLElement>('[data-workflow-detail] > ocelle-button'), "Back to run steps");
      expect(back.hidden).toBe(true);
      expect(observations).toEqual([{ target: layout, box: "border-box" }]);
      frame.remove();
      await mounting;
      await expect.poll(() => connected).toEqual([false]);
      expect(disconnected).toEqual([]);
      expect([layout.narrow, back.hidden]).toEqual([false, true]);

      frame.style.inlineSize = "24rem";
      document.body.append(frame);
      await expect.poll(() => [connected.at(-1), layout.narrow, back.hidden]).toEqual([true, true, false]);
      frame.style.inlineSize = "min(76rem, 100%)";
      await expect.poll(() => [layout.narrow, back.hidden]).toEqual([false, true]);
      frame.remove();
      await expect.poll(() => connected.at(-1)).toBe(false);
      await expect.poll(() => disconnected).toEqual([layout]);
      expect([layout.narrow, back.hidden]).toEqual([false, true]);
    } finally {
      globalThis.ResizeObserver = NativeResizeObserver;
    }
  });
});

describe("Workflow Studio catalog upgrades", () => {
  const { renderWorkflowStudioCatalogUpgrades } = requireCatalogUpgrades();
  const first = "security-review-1";
  const second = "security-review-2";
  const originalPin = { version: "1.0.0", digest: "sha256:" + "0123456789abcdef".repeat(4) };
  const offeredPin = { version: "1.1.0", digest: "sha256:" + "fedcba9876543210".repeat(4) };
  const originalReviewer = "Rowan Example";
  const firstInstance = { id: first, reviewer: originalReviewer, ...originalPin };
  const secondInstance = { id: second, reviewer: originalReviewer, ...originalPin };
  const initialInstances = [firstInstance, secondInstance];
  interface CatalogState {
    readonly instances: readonly (typeof firstInstance)[];
    readonly acceptedUpgrades: readonly string[];
  }

  async function mountCatalog(options?: Parameters<typeof renderWorkflowStudioCatalogUpgrades>[0]) {
    const tokens = new CSSStyleSheet();
    tokens.replaceSync(css(source).replace(/@font-face\s*\{[^}]*\}/g, ""));
    const recipe = new CSSStyleSheet();
    recipe.replaceSync(styleModules[stylePath] ?? "");
    document.adoptedStyleSheets = [...initialSheets, tokens, recipe];

    const fixture = renderWorkflowStudioCatalogUpgrades(options);
    const frame = document.createElement("section");
    frame.style.inlineSize = "min(76rem, 100%)";
    frame.append(fixture.root);
    document.body.append(frame);
    fixtureFrame = frame;
    await settle(fixture.root);
    const dialog = required(fixture.root.querySelector<HTMLElementTagNameMap["ocelle-dialog"]>("ocelle-dialog[data-upgrade-comparison]"), "the catalog comparison");
    await dialog.updateComplete;
    const panel = required(dialog.shadowRoot?.querySelector("dialog"), "the native catalog comparison panel");
    const close = required(panel.querySelector<HTMLButtonElement>("[part=close-button]"), "the native Close button");
    const reasons: string[] = [];
    dialog.addEventListener("ocelle-dialog-close", (event) => {
      reasons.push((event as CustomEvent<{ reason: string }>).detail.reason);
    });
    const read = () => JSON.parse(fixture.readSemanticSnapshot()) as CatalogState;
    return { ...fixture, dialog, panel, close, read, reasons };
  }

  type CatalogFixture = Awaited<ReturnType<typeof mountCatalog>>;

  async function openComparison(fixture: CatalogFixture, gesture: "keyboard" | "tap" = "keyboard"): Promise<HTMLButtonElement> {
    const compare = nativeButton(fixture.root, "[data-compare-upgrade]", "Compare available version");
    await (gesture === "tap" ? tap(compare) : activate(compare));
    await expect.poll(() => fixture.panel.open).toBe(true);
    expect(fixture.panel.querySelector("[part=heading]")?.textContent.trim()).toBe("Compare Security review versions");
    return compare;
  }

  async function changeFirstReviewer({ root }: CatalogFixture): Promise<void> {
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-form-select"]>("ocelle-form-select[data-catalog-reviewer]"), "the catalog reviewer field");
    expect(host.label).toBe("Accountable reviewer");
    const select = field(root, "[data-catalog-reviewer]");
    expect(select.value).toBe(originalReviewer);
    const nativeChanges: boolean[] = [];
    const choices: string[] = [];
    select.addEventListener("change", (event) => nativeChanges.push(event.isTrusted), { once: true });
    host.addEventListener("ocelle-form-select-change", (event) => {
      choices.push((event as CustomEvent<{ value: string }>).detail.value);
    }, { once: true });
    select.focus();
    expect(activeElement()).toBe(select);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => [nativeChanges, choices]).toEqual([[true], [reviewer]]);
  }

  async function measureKeyboardControl(button: HTMLButtonElement, root: HTMLElement): Promise<void> {
    controlTarget(button, root);
    await userEvent.keyboard("{Tab}");
    button.focus();
    checkFocusOutline(button);
  }

  it("places the same available entry twice with separate IDs, reviewers and pins", async () => {
    const { root, read } = await mountCatalog();
    expect(read()).toEqual({ instances: [], acceptedUpgrades: [] });
    const delivered: string[] = [];
    root.addEventListener("ocelle-action-row-activate", (event) => {
      delivered.push((event as CustomEvent<{ rowId: string }>).detail.rowId);
    });
    await activate(nativeButton(root, "[data-place-catalog-entry]", "Add Security review"));
    await tap(nativeButton(root, "[data-place-catalog-entry]", "Add Security review"));
    expect(delivered).toEqual(["security-review", "security-review"]);

    await expect.poll(read, { message: "two delivered placements create two separately pinned instances" })
      .toEqual({ instances: initialInstances, acceptedUpgrades: [] });
    expect(nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1").isConnected).toBe(true);
    expect(nativeButton(root, `[data-select-instance="${second}"]`, "Select Security review 2").isConnected).toBe(true);
  });

  it("retains each account binding across real instance selections", async () => {
    const fixture = await mountCatalog({ seeded: true });
    const { root, read } = fixture;
    expect(read().instances).toEqual(initialInstances);
    await changeFirstReviewer(fixture);
    await tap(nativeButton(root, `[data-select-instance="${second}"]`, "Select Security review 2"));
    await settle(root);
    const secondReviewer = field(root, "[data-catalog-reviewer]").value;
    await activate(nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1"));
    await settle(root);
    const firstReviewer = field(root, "[data-catalog-reviewer]").value;

    await expect.poll(() => [read(), firstReviewer, secondReviewer], { message: "the first reviewer change is isolated from the second instance" })
      .toEqual([{ instances: [{ ...firstInstance, reviewer }, secondInstance], acceptedUpgrades: [] }, reviewer, originalReviewer]);
  });

  it("shows a real offered capability and keeps both accepted pins through preview and dismissal", async () => {
    const fixture = await mountCatalog({ seeded: true });
    const { dialog, panel, close, reasons, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    expect(fixture.read().instances).toEqual(initialInstances);
    await openComparison(fixture);
    const headings = [...dialog.querySelectorAll("h3")].slice(0, 2);
    const pinned = required(dialog.querySelector("[data-pinned-digest]"), "the current version digest");
    const offered = required(dialog.querySelector("[data-offered-digest]"), "the offered version digest");
    expect(headings.map((heading) => heading.textContent.trim())).toEqual(["Previous", "New"]);
    expect(headings.map((heading) => heading.nextElementSibling?.textContent.trim())).toEqual([originalPin.version, offeredPin.version]);
    expect([pinned.textContent.trim(), offered.textContent.trim()]).toEqual([originalPin.digest, offeredPin.digest]);
    expect(readSemanticSnapshot()).toBe(before);
    const changes = required(dialog.querySelector("[data-upgrade-capabilities]"), "the capability changes");
    const previewed = changes.textContent;
    await tap(close);
    await expect.poll(() => reasons).toEqual(["close-button"]);
    expect(panel.open).toBe(false);
    expect(readSemanticSnapshot()).toBe(before);

    expect(previewed, "the rendered comparison communicates the added outbound capability").toContain("metrics:write");
  });

  async function checkNarrowUpgradeControls(): Promise<void> {
    fixtureFrame?.remove();
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, reasons } = fixture;
    await measureKeyboardControl(nativeButton(root, "[data-compare-upgrade]", "Compare available version"), root);
    await openComparison(fixture);
    await measureKeyboardControl(nativeButton(root, "[data-accept-upgrade]", "Accept upgrade"), root);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
  }

  it("returns narrow keyboard focus to Compare and falls back when a tap closes with that opener hidden", async () => {
    await page.viewport(320, 760);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, close, panel, reasons, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const compare = await openComparison(fixture);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    expect(panel.open).toBe(false);
    await settle(root);
    const visibleReturn = activeElement();

    const opener = await openComparison(fixture, "tap");
    const layout = required(root.querySelector("ocelle-list-detail"), "the narrow catalog layout");
    layout.detailOpen = false;
    await expect.poll(() => opener.getClientRects().length).toBe(0);
    expect(opener.isConnected).toBe(true);
    const fallback = nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1");
    expect(fallback.getClientRects().length).toBeGreaterThan(0);
    expect(fallback.disabled).toBe(false);
    await tap(close);
    await expect.poll(() => reasons).toEqual(["escape", "close-button"]);
    expect(panel.open).toBe(false);
    expect(readSemanticSnapshot()).toBe(before);

    await expect.poll(activeElement, { message: "a still-connected hidden Compare returns focus to the visible selected instance" })
      .toBe(fallback);
    expect(visibleReturn, "Escape restores focus to the visible Compare opener").toBe(compare);
    await checkNarrowUpgradeControls();
  });

  it("accepts one selected upgrade through the forced-colour narrow controls without changing either binding", async () => {
    await page.viewport(320, 760);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
    mediaChanged = true;
    expect(matchMedia("(forced-colors: active)").matches).toBe(true);
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, read } = fixture;
    await changeFirstReviewer(fixture);
    await openComparison(fixture);
    const accept = nativeButton(root, "[data-accept-upgrade]", "Accept upgrade");
    await activate(accept);

    await expect.poll(read, { message: "explicit acceptance upgrades only the selected instance and retains both bindings" })
      .toEqual({ instances: [{ ...firstInstance, reviewer, ...offeredPin }, secondInstance], acceptedUpgrades: [first] });
    const displayed = required(root.querySelector("[data-current-digest]"), "the selected instance's displayed pin");
    expect(displayed.textContent.trim()).toBe(offeredPin.digest);
    expect(displayed.previousElementSibling?.textContent.trim()).toBe(offeredPin.version);
    await checkNarrowUpgradeControls();
  });

  it("returns focus to the instance after a public close listener synchronously changes the pane", async () => {
    await page.viewport(320, 760);
    viewportChanged = true;
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    mediaChanged = true;
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, dialog, panel, reasons, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact catalog layout");
    const opener = await openComparison(fixture);
    const atClose: (Element | null)[] = [];
    dialog.addEventListener("ocelle-dialog-close", () => {
      atClose.push(activeElement());
      layout.detailOpen = false;
    }, { once: true });

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    expect(atClose).toEqual([opener]);
    expect(panel.open).toBe(false);
    await expect.poll(() => [layout.detailOpen, opener.getClientRects().length]).toEqual([false, 0]);
    expect(opener.isConnected).toBe(true);
    const fallback = nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1");
    expect(fallback.getClientRects().length).toBeGreaterThan(0);
    expect(readSemanticSnapshot()).toBe(before);
    await expect.poll(activeElement, { message: "the selected instance receives focus after the same-task pane change" }).toBe(fallback);
  });

  it("labels the empty catalog and exposes readable, announced comparison evidence", async () => {
    const empty = await mountCatalog();
    expect([empty.root.dataset.story, empty.root.getAttribute("aria-label"), empty.root.querySelector("h2")?.textContent]).toEqual([
      "workflow-studio-catalog-upgrades", "Catalog upgrades", "Catalog upgrades",
    ]);
    const list = required(empty.root.querySelector("[data-catalog-instances]"), "catalog instances");
    const detail = required(empty.root.querySelector<HTMLElement>("[data-catalog-detail]"), "instance details");
    expect([list.getAttribute("aria-label"), detail.getAttribute("aria-label"), detail.hidden]).toEqual(["Catalog instances", "Instance details", true]);
    expect(nativeButton(empty.root, "[data-place-catalog-entry]", "Add Security review").getClientRects().length).toBeGreaterThan(0);

    fixtureFrame?.remove();
    const fixture = await mountCatalog({ seeded: true });
    const { dialog, root } = fixture;
    expect(root.querySelector("[data-catalog-detail] h3")?.textContent).toBe("Current pin");
    expect([...field(root, "[data-catalog-reviewer]").options].map(({ text, value }) => [text, value])).toEqual([
      [originalReviewer, originalReviewer], [reviewer, reviewer],
    ]);
    await openComparison(fixture);
    const changes = required(dialog.querySelector("ocelle-facts"), "capability facts");
    const capability = required(changes.querySelector("ocelle-fact"), "added capability");
    expect([changes.layout, capability.label, capability.textContent]).toEqual(["stacked", "Added outbound capability", "metrics:write"]);
    const accept = nativeButton(root, "[data-accept-upgrade]", "Accept upgrade");
    const acceptHost = required(root.querySelector("[data-accept-upgrade]"), "the acceptance host");
    expect(acceptHost.assignedSlot?.name).toBe("footer");
    expect(accept.getClientRects().length).toBeGreaterThan(0);

    for (const [selector, digest] of [["[data-pinned-digest]", originalPin.digest], ["[data-offered-digest]", offeredPin.digest]] as const) {
      const code = required(dialog.querySelector<HTMLElementTagNameMap["ocelle-code-block"]>(selector), "a grouped version digest");
      await code.updateComplete;
      const segments = [...code.shadowRoot?.querySelectorAll('[part~="code"] span') ?? []].map((span) => span.textContent);
      expect(segments).toEqual(["sha256:", ...(digest.slice("sha256:".length).match(/.{4}/g) ?? [])]);
    }
    const notice = required(dialog.querySelector("ocelle-notice"), "the comparison notice");
    const live = required(notice.shadowRoot?.querySelector('[aria-live="polite"]'), "the polite comparison announcement");
    expect(notice.tone).toBe("info");
    expect(notice.textContent).toBe("Review the outbound capability before upgrading.");
    await expect.poll(() => live.textContent).toBe(notice.textContent);
  });

  it("focuses the current selection on Back and maintains exactly one current instance", async () => {
    const { root, readSemanticSnapshot } = await mountCatalog({ seeded: true, compact: true });
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact catalog layout");
    const firstAction = nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1");
    const secondAction = nativeButton(root, `[data-select-instance="${second}"]`, "Select Security review 2");
    const back = nativeButton(root, "[data-back-to-instances]", "Back to catalog instances");
    const currentActions = () => [firstAction, secondAction].map((action) => action.getAttribute("aria-current"));
    expect(currentActions()).toEqual(["true", null]);
    expect(layout.detailOpen).toBe(true);
    await activate(back);
    await expect.poll(() => [layout.detailOpen, activeElement() === firstAction]).toEqual([false, true]);
    await tap(secondAction);
    await expect.poll(() => [layout.detailOpen, currentActions()]).toEqual([true, [null, "true"]]);
    await activate(back);
    await expect.poll(() => [layout.detailOpen, activeElement() === secondAction]).toEqual([false, true]);
    expect(readSemanticSnapshot()).toBe(before);
  });

  it("sticks to the reviewed instance and commits a duplicate delivered acceptance only once", async () => {
    const fixture = await mountCatalog({ seeded: true });
    const { root, dialog, panel, read } = fixture;
    await changeFirstReviewer(fixture);
    await openComparison(fixture);
    const secondAction = nativeButton(root, `[data-select-instance="${second}"]`, "Select Security review 2");
    const acceptHost = required(root.querySelector("[data-accept-upgrade]"), "the acceptance host");
    const accept = nativeButton(root, "[data-accept-upgrade]", "Accept upgrade");
    const currentDigest = required(root.querySelector("[data-current-digest]"), "the currently selected pin");
    const notice = required(dialog.querySelector("ocelle-notice"), "the outcome notice");

    // A host can route its own selection while the native modal blocks user input outside it.
    secondAction.click();
    await expect.poll(() => field(root, "[data-catalog-reviewer]").value).toBe(originalReviewer);
    expect(currentDigest.textContent).toBe(originalPin.digest);
    await activate(accept);
    acceptHost.dispatchEvent(new CustomEvent("ocelle-button-activate", { bubbles: true, composed: true }));
    expect(read()).toEqual({ instances: [{ ...firstInstance, reviewer, ...offeredPin }, secondInstance], acceptedUpgrades: [first] });
    expect(currentDigest.textContent).toBe(originalPin.digest);
    await expect.poll(() => accept.disabled).toBe(true);
    expect([notice.tone, notice.textContent]).toEqual(["success", "Upgrade accepted."]);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => panel.open).toBe(false);

    await activate(nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1"));
    await expect.poll(() => currentDigest.textContent).toBe(offeredPin.digest);
    const compareHost = required(root.querySelector<HTMLElement>("[data-compare-upgrade]"), "comparison action for the upgraded instance");
    expect(compareHost.hidden).toBe(true);
    compareHost.dispatchEvent(new CustomEvent("ocelle-button-activate", { bubbles: true, composed: true }));
    await dialog.updateComplete;
    expect(panel.open).toBe(false);

    await activate(secondAction);
    await openComparison(fixture);
    expect([accept.disabled, notice.tone, notice.textContent]).toEqual([false, "info", "Review the outbound capability before upgrading."]);
  });

  it("recovers the visible Compare after a trusted pointer activation without focus transfer", async () => {
    const { root, dialog, panel } = await mountCatalog({ seeded: true });
    const compare = nativeButton(root, "[data-compare-upgrade]", "Compare available version");
    const atClick: (Element | null)[] = [];
    compare.addEventListener("mousedown", (event) => { event.preventDefault(); }, { once: true });
    compare.addEventListener("click", () => { atClick.push(activeElement()); }, { capture: true, once: true });
    await activate(compare, "pointer");
    expect(atClick).toEqual([document.body]);
    await expect.poll(() => panel.open).toBe(true);
    const atClose: (Element | null)[] = [];
    dialog.addEventListener("ocelle-dialog-close", () => { atClose.push(activeElement()); }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => atClose).toEqual([document.body]);
    await expect.poll(activeElement).toBe(compare);
  });

  it.each(["visibility", "busy"] as const)("reveals and focuses the selected instance when Compare becomes %s", async (state) => {
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, dialog, reasons } = fixture;
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact catalog layout");
    const opener = await openComparison(fixture);
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-compare-upgrade]"), "the comparison opener");
    const firstAction = nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1");
    const atClose: (Element | null)[] = [];
    dialog.addEventListener("ocelle-dialog-close", () => {
      atClose.push(activeElement());
      if (state === "visibility") host.style.visibility = "hidden";
      else host.busy = true;
    }, { once: true });
    expect(layout.detailOpen).toBe(true);
    expect(firstAction.getClientRects().length).toBe(0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    expect(atClose).toEqual([opener]);
    await expect.poll(() => [layout.detailOpen, activeElement() === firstAction]).toEqual([false, true]);
    expect(firstAction.getClientRects().length).toBeGreaterThan(0);
  });

  it("falls back when the visible Compare opener cannot receive focus because it is inert", async () => {
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, panel, reasons, readSemanticSnapshot } = fixture;
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact catalog layout");
    const opener = await openComparison(fixture);
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-compare-upgrade]"), "the comparison opener");
    host.inert = true;
    expect([host.inert, host.isConnected, host.checkVisibility({ visibilityProperty: true }), host.busy]).toEqual([true, true, true, false]);
    expect(opener.getClientRects().length).toBeGreaterThan(0);
    const fallback = nativeButton(root, `[data-select-instance="${first}"]`, "Select Security review 1");
    expect(fallback.getClientRects().length).toBe(0);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    expect(panel.open).toBe(false);
    await expect.poll(() => [layout.detailOpen, activeElement() === fallback], { message: "an inert opener yields focus to the selected instance" })
      .toEqual([false, true]);
    expect(fallback.getClientRects().length).toBeGreaterThan(0);
    expect(readSemanticSnapshot()).toBe(before);
  });

  it.each(["close", "pane"] as const)("preserves unrelated focus chosen by the host during %s settlement", async (when) => {
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, dialog, reasons } = fixture;
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact catalog layout");
    const frame = required(root.parentElement, "the rendered recipe container");
    const next = document.createElement("button");
    next.textContent = "Continue reviewing";
    frame.append(next);
    await openComparison(fixture);
    if (when === "close") {
      dialog.addEventListener("ocelle-dialog-close", () => { next.focus(); }, { once: true });
    } else {
      const opener = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-compare-upgrade]"), "the comparison opener");
      opener.busy = true;
      layout.addEventListener("focusin", (event) => {
        const [target] = event.composedPath();
        if (target instanceof Element && target.getRootNode() === layout.shadowRoot) next.focus();
      });
    }
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    await expect.poll(activeElement).toBe(next);
    expect(layout.detailOpen).toBe(when === "close");
  });

  it("leaves a freshly reopened comparison and its underlying detail pane intact", async () => {
    const fixture = await mountCatalog({ seeded: true, compact: true });
    const { root, close, dialog, panel, readSemanticSnapshot, reasons } = fixture;
    const before = readSemanticSnapshot();
    const layout = required(root.querySelector("ocelle-list-detail"), "the compact catalog layout");
    const opener = await openComparison(fixture);
    const host = required(root.querySelector<HTMLElementTagNameMap["ocelle-button"]>("[data-compare-upgrade]"), "the comparison opener");
    dialog.addEventListener("ocelle-dialog-close", () => {
      opener.click();
      host.busy = true;
    }, { once: true });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => reasons).toEqual(["escape"]);
    await expect.poll(() => [panel.open, activeElement() === close]).toEqual([true, true]);
    expect(layout.detailOpen).toBe(true);
    expect(readSemanticSnapshot()).toBe(before);
  });
});
