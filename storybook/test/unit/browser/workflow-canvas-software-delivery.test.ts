/// <reference types="vite/client" />
import { afterEach, expect, it } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import "../../../../packages/elements/src/ocelle-workflow-canvas.ts";
import { css } from "../../../../packages/tokens/src/generate.ts";
import { source } from "../../../../packages/tokens/src/source.ts";

type Recipe = typeof import("../../../stories/workflow-canvas-software-delivery.ts");
type Canvas = HTMLElementTagNameMap["ocelle-workflow-canvas"];

// Eager loading attributes coverage of the fixture's initializers to the Storybook host.
const recipes = import.meta.glob<Recipe>("../../../stories/workflow-canvas-software-delivery.ts", { eager: true });
const styles = import.meta.glob<string>("../../../stories/workflow-canvas-software-delivery.css", {
  eager: true,
  import: "default",
  query: "?raw",
});
const events = {
  selection: "ocelle-workflow-node-select",
  viewport: "ocelle-workflow-canvas-viewport-request",
  position: "ocelle-workflow-canvas-position-request",
  connection: "ocelle-workflow-canvas-connection-request",
} as const;
const intake = "feature-request";
const plan = "plan-feature";
const ratify = "ratify-plan";
const implement = "implement-changes";
const revise = "revise-plan";
const complete = "complete";

interface Request {
  readonly type: string;
  readonly detail: unknown;
  readonly bubbles: boolean;
  readonly composed: boolean;
  readonly cancelable: boolean;
}

const originalSheets = document.adoptedStyleSheets;
const originalTheme = document.documentElement.getAttribute("data-theme");
let mounted: HTMLElement | undefined;
let emulatedMotion = false;

afterEach(async () => {
  mounted?.remove();
  document.adoptedStyleSheets = originalSheets;
  if (originalTheme === null) document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", originalTheme);
  if (emulatedMotion) await cdp().send("Emulation.setEmulatedMedia", { features: [] });
  emulatedMotion = false;
});

function required<T>(value: T | null | undefined, name: string): T {
  if (value == null) throw new Error(`The Software delivery fixture did not render ${name}`);
  return value;
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => { requestAnimationFrame(() => { resolve(); }); }));
}

async function settle(canvas: Canvas): Promise<void> {
  await canvas.updateComplete;
  await Promise.all([...canvas.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].map((node) => node.updateComplete));
  await nextPaint();
  await canvas.updateComplete;
}

function renderEmptyCanvas(): HTMLElement {
  const frame = document.createElement("article");
  frame.dataset.story = "workflow-canvas-software-delivery";
  frame.append(document.createElement("ocelle-workflow-canvas"));
  return frame;
}

async function mount(theme: "light" | "dark" = "light") {
  const tokens = new CSSStyleSheet();
  tokens.replaceSync(css(source).replace(/@font-face\s*\{[^}]*\}/g, ""));
  const recipeStyles = new CSSStyleSheet();
  recipeStyles.replaceSync(styles["../../../stories/workflow-canvas-software-delivery.css"] ?? "");
  document.adoptedStyleSheets = [...originalSheets, tokens, recipeStyles];
  document.documentElement.setAttribute("data-theme", theme);

  // The pre-scaffold checkout has no recipe module. It can still reach the behavior assertions with the neutral canvas.
  const recipe = recipes["../../../stories/workflow-canvas-software-delivery.ts"];
  const frame = recipe === undefined ? renderEmptyCanvas() : recipe.renderSoftwareDelivery();
  mounted = document.createElement("section");
  mounted.style.inlineSize = "min(72rem, 100%)";
  mounted.append(frame);
  document.body.append(mounted);
  const canvas = required(frame.querySelector("ocelle-workflow-canvas"), "the actual workflow canvas");
  const requests: Request[] = [];
  for (const type of Object.values(events)) {
    frame.addEventListener(type, (event) => {
      const { detail, bubbles, composed, cancelable } = event as CustomEvent<unknown>;
      requests.push({ type, detail: structuredClone(detail), bubbles, composed, cancelable });
    }, { capture: true });
  }
  await settle(canvas);
  return { frame, canvas, requests };
}

function request(type: string, detail: unknown): Request {
  return { type, detail, bubbles: true, composed: true, cancelable: false };
}

function rootOf(canvas: Canvas): ShadowRoot {
  return required(canvas.shadowRoot, "the canvas shadow tree");
}

function nodeAction(canvas: Canvas, id: string): HTMLButtonElement {
  const card = [...rootOf(canvas).querySelectorAll("ocelle-workflow-node")].find((node) => node.nodeId === id);
  return required(card?.shadowRoot?.querySelector("button"), `the visible ${id} step action`);
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function activate(control: HTMLElement): Promise<void> {
  control.focus();
  await userEvent.keyboard("{Enter}");
}

async function chooseMode(canvas: Canvas, mode: "Author" | "Inspect"): Promise<void> {
  await button(mode).click();
  await settle(canvas);
}

async function reveal(canvas: Canvas, id: string): Promise<HTMLButtonElement> {
  await page.getByRole("combobox", { name: "Step" }).selectOptions(id);
  await activate(required([...rootOf(canvas).querySelectorAll("button")].find((control) => control.textContent.trim() === "Reveal step"), "Reveal step"));
  const native = nodeAction(canvas, id);
  await expect.poll(() => native.matches(":focus"), { message: `the named navigator focuses ${id}` }).toBe(true);
  return native;
}

async function tap(control: HTMLElement): Promise<void> {
  control.scrollIntoView({ block: "nearest", inline: "nearest" });
  const { left, top, width, height } = control.getBoundingClientRect();
  let x = left + width / 2;
  let y = top + height / 2;
  for (let view: Window = window; view.frameElement !== null; view = view.parent) {
    const frame = view.frameElement;
    const rect = frame.getBoundingClientRect();
    x += rect.left + frame.clientLeft;
    y += rect.top + frame.clientTop;
  }
  const delivery: string[] = [];
  control.addEventListener("pointerdown", (event) => { delivery.push(`${event.pointerType}:${String(event.isTrusted)}`); }, { once: true });
  control.addEventListener("click", (event) => { delivery.push(`click:${String(event.isTrusted)}`); }, { once: true });
  await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  try {
    await cdp().send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await cdp().send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false });
  }
  await expect.poll(() => delivery).toEqual(["touch:true", "click:true"]);
}

async function openCanvasControls(canvas: Canvas): Promise<void> {
  await activate(required(rootOf(canvas).querySelector("summary"), "Canvas controls"));
  await expect.poll(() => rootOf(canvas).querySelector(".command-panel")).toBeInstanceOf(HTMLElement);
}

it.each(["light", "dark"] as const)("renders the six real compact cards and named delivery branches in %s", async (theme) => {
  const { frame, canvas } = await mount(theme);
  expect(frame.matches('article[data-story="workflow-canvas-software-delivery"]')).toBe(true);
  const root = rootOf(canvas);
  const compact = [...root.querySelectorAll("ocelle-workflow-node")]
    .filter((card) => card.getAttribute("presentation") === "compact").map(({ nodeId }) => nodeId);
  expect(compact.sort(), "the rendered standalone canvas contains the six real compact step cards").toEqual([intake, plan, ratify, implement, revise, complete].sort());

  const named = new Map(canvas.graph.nodes.map(({ id, label, outcomes }) => [id, { label, outcomes }]));
  const relationships = canvas.graph.connections.map(({ sourceId, outcomeId, destinationId }) => {
    const label = named.get(sourceId)?.outcomes.find(({ id }) => id === outcomeId)?.label;
    return { sourceId, destinationId, label };
  });
  expect(relationships).toHaveLength(6);
  expect(relationships).toEqual(expect.arrayContaining([
    expect.objectContaining({ sourceId: intake, destinationId: plan }),
    expect.objectContaining({ sourceId: plan, destinationId: ratify }),
    { sourceId: ratify, destinationId: implement, label: "Approved" },
    { sourceId: ratify, destinationId: revise, label: "Changes requested" },
    expect.objectContaining({ sourceId: implement, destinationId: complete }),
    expect.objectContaining({ sourceId: revise, destinationId: complete }),
  ]));
  const namedRoutes = [...root.querySelectorAll<HTMLButtonElement>('ul[aria-label="Outcome connections"] button')]
    .map((control) => control.getAttribute("aria-label"));
  expect(namedRoutes).toEqual(expect.arrayContaining([
    `Follow ${named.get(implement)?.label ?? ""} from ${named.get(ratify)?.label ?? ""} via Approved`,
    `Follow ${named.get(revise)?.label ?? ""} from ${named.get(ratify)?.label ?? ""} via Changes requested`,
  ]));
  const edges = root.querySelectorAll("path.edge");
  expect(edges.length).toBeGreaterThan(0);
  expect(root.querySelectorAll("polygon.edge-arrow")).toHaveLength(edges.length);
  expect(root.querySelector("svg.map rect.grid")).toBeInstanceOf(SVGRectElement);
  expect([...root.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Zoom and fit"] button')]
    .map((control) => control.getAttribute("aria-label") ?? control.textContent.trim())).toEqual(["Zoom out", "Fit", "Zoom in"]);
});

it.each([
  ["Author", "author", "light"],
  ["Inspect", "read-only", "dark"],
] as const)("keeps controlled selection separate from named keyboard focus in %s", async (label, mode, theme) => {
  const { canvas, requests } = await mount(theme);
  expect(canvas.graph.nodes.map(({ id }) => id), "the real selectable intake and planning steps are present").toEqual(expect.arrayContaining([intake, plan]));
  await chooseMode(canvas, label);
  expect(canvas.mode).toBe(mode);
  const chosen = await reveal(canvas, intake);
  requests.length = 0;
  if (mode === "author") await userEvent.click(chosen);
  else await tap(chosen);
  await settle(canvas);
  expect(canvas.selectedNodeId).toBe(intake);
  expect(requests).toEqual([request(events.selection, { nodeId: intake })]);

  const focused = await reveal(canvas, plan);
  expect([chosen.getAttribute("aria-pressed"), focused.getAttribute("aria-pressed"), focused.matches(":focus-visible")])
    .toEqual(["true", "false", true]);
  expect(getComputedStyle(focused).outlineStyle).not.toBe("none");
  expect(getComputedStyle(chosen).backgroundColor).not.toBe(getComputedStyle(focused).backgroundColor);
  expect(requests.filter(({ type }) => type !== events.viewport)).toEqual([request(events.selection, { nodeId: intake })]);
});

it.each([true, false])("keeps the host's layout authoritative when Apply edits is %s", async (accept) => {
  const { canvas, requests } = await mount();
  expect(canvas.layout.map(({ nodeId }) => nodeId), "the intake step has a committed graph position").toContain(intake);
  await chooseMode(canvas, "Author");
  const apply = page.getByRole("checkbox", { name: "Apply edits", exact: true });
  await expect.element(apply).toBeChecked();
  if (!accept) await apply.click();
  const before = structuredClone(canvas.layout);
  const original = required(before.find(({ nodeId }) => nodeId === intake), "the starting intake position");
  const position = { x: original.x + 17, y: original.y + 13 };
  await page.getByRole("combobox", { name: "Step" }).selectOptions(intake);
  await openCanvasControls(canvas);
  await page.getByRole("spinbutton", { name: "X position" }).fill(String(position.x));
  await page.getByRole("spinbutton", { name: "Y position" }).fill(String(position.y));
  await button("Move step").click();
  await settle(canvas);

  const committed = accept ? position : { x: original.x, y: original.y };
  expect(requests).toEqual([request(events.position, { nodeId: intake, position })]);
  expect(canvas.layout).toEqual(before.map((entry) => entry.nodeId === intake ? { nodeId: intake, ...committed } : entry));
  const card = [...rootOf(canvas).querySelectorAll("ocelle-workflow-node")].find((node) => node.nodeId === intake);
  const face = card?.parentElement?.parentElement;
  expect(face).toBeInstanceOf(SVGForeignObjectElement);
  const { x, y, scale } = canvas.viewport;
  expect([Number(face?.getAttribute("x")), Number(face?.getAttribute("y"))]).toEqual([x + committed.x * scale, y + committed.y * scale]);
});

async function chooseApproved(canvas: Canvas, outcomeId: string): Promise<void> {
  await button("Edit connection").click();
  const root = rootOf(canvas);
  const sourceButton = required(root.querySelector<HTMLButtonElement>(`button[data-source-id="${ratify}"]`), "the Ratify plan source");
  await userEvent.click(sourceButton);
  await userEvent.click(required(root.querySelector<HTMLButtonElement>(`button[data-outcome-id="${outcomeId}"]`), "the Approved outcome"));
}

it("declines then accepts the same named wiring intent and applies disconnect and reconnect", async () => {
  const { canvas, requests } = await mount();
  const approved = canvas.graph.nodes.find(({ id }) => id === ratify)?.outcomes.find(({ label }) => label === "Approved");
  expect(approved, "ratification supplies an Approved outcome for the named wiring editor").toBeDefined();
  const outcomeId = required(approved, "the Approved outcome").id;
  await chooseMode(canvas, "Author");
  const initial = structuredClone(canvas.graph);
  const apply = page.getByRole("checkbox", { name: "Apply edits", exact: true });
  await apply.click();
  await openCanvasControls(canvas);
  const proposed = { sourceId: ratify, outcomeId, destinationId: revise };
  const reroute = async () => {
    await chooseApproved(canvas, outcomeId);
    await userEvent.click(required(rootOf(canvas).querySelector<HTMLButtonElement>(`button[data-destination-id="${revise}"]`), "the revision destination"));
    await button("Apply connection").click();
    await settle(canvas);
  };
  await reroute();
  const reassign = request(events.connection, { operation: "reassign", ...proposed });
  expect(requests).toEqual([reassign]);
  expect(canvas.graph).toEqual(initial);

  await apply.click();
  await reroute();
  const remaining = initial.connections.filter((edge) => edge.sourceId !== ratify || edge.outcomeId !== outcomeId);
  expect(canvas.graph.nodes).toEqual(initial.nodes);
  expect(canvas.graph.connections).toHaveLength(initial.connections.length);
  expect(canvas.graph.connections).toEqual(expect.arrayContaining([...remaining, proposed]));

  await chooseApproved(canvas, outcomeId);
  await button("Disconnect connection").click();
  await settle(canvas);
  expect(canvas.graph.connections).toEqual(remaining);
  await chooseApproved(canvas, outcomeId);
  await userEvent.click(required(rootOf(canvas).querySelector<HTMLButtonElement>(`button[data-destination-id="${implement}"]`), "the implementation destination"));
  await button("Apply connection").click();
  await settle(canvas);
  const restored = { ...proposed, destinationId: implement };
  expect(canvas.graph.connections).toHaveLength(initial.connections.length);
  expect(canvas.graph.connections).toEqual(expect.arrayContaining([...initial.connections]));
  expect(requests).toEqual([
    reassign,
    reassign,
    request(events.connection, { operation: "disconnect", ...proposed }),
    request(events.connection, { operation: "connect", ...restored }),
  ]);
});

it("follows a named branch while inspection keeps authoring controls and requests absent", async () => {
  const { canvas, requests } = await mount();
  const forward = canvas.graph.nodes.find(({ id }) => id === ratify)?.outcomes.find(({ label }) => label === "Changes requested");
  expect(forward, "the inspection fixture supplies the named Changes requested branch").toBeDefined();
  await chooseMode(canvas, "Inspect");
  expect(canvas.mode).toBe("read-only");
  const before = structuredClone({ graph: canvas.graph, layout: canvas.layout });
  const root = rootOf(canvas);
  await openCanvasControls(canvas);
  expect(root.querySelectorAll(".move-position, .connection-trigger, .move-handle, .outcome-handle")).toHaveLength(0);
  await activate(required(root.querySelector("summary"), "Canvas controls"));
  await settle(canvas);
  const outcome = required(forward, "the requested changes outcome").id;
  const follow = required(root.querySelector<HTMLButtonElement>(`button[data-follow-source="${ratify}"][data-follow-outcome="${outcome}"]`), "the named branch action");
  expect(follow.getAttribute("aria-label")).toContain("via Changes requested");
  follow.scrollIntoView({ block: "nearest", inline: "nearest" });
  await activate(follow);
  const destination = nodeAction(canvas, revise);
  await expect.poll(() => destination.matches(":focus")).toBe(true);
  await userEvent.keyboard("{Enter}");
  await settle(canvas);
  expect(canvas.selectedNodeId).toBe(revise);
  expect({ graph: canvas.graph, layout: canvas.layout }).toEqual(before);
  expect(requests.filter(({ type }) => type !== events.viewport)).toEqual([request(events.selection, { nodeId: revise })]);
});

it.each(["no-preference", "reduce"] as const)("accepts exact viewport requests and keeps dock keyboard focus with %s motion", async (motion) => {
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }] });
  emulatedMotion = true;
  const { canvas, requests } = await mount();
  const root = rootOf(canvas);
  const route = () => [...root.querySelectorAll("path.edge")].map((edge) => edge.getAttribute("d"));
  expect(route().length, "a painted compact route can witness the viewport change").toBeGreaterThan(0);
  await chooseMode(canvas, "Inspect");
  const startingRoutes = route();
  const zoom = required(root.querySelector<HTMLButtonElement>('button[aria-label="Zoom out"]'), "Zoom out");
  const map = required(root.querySelector("svg.map"), "the measured canvas map");
  const initial = { ...canvas.viewport };
  const centre = { x: map.clientWidth / 2, y: map.clientHeight / 2 };
  const expected = { x: centre.x - (centre.x - initial.x) * 0.8, y: centre.y - (centre.y - initial.y) * 0.8, scale: initial.scale * 0.8 };
  const samples: (typeof startingRoutes)[] = [];
  let running = true;
  function sample(): void {
    samples.push(route());
    if (running) requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
  try {
    await activate(zoom);
    await settle(canvas);
    await nextPaint();
  } finally {
    running = false;
  }
  const settledRoutes = route();
  expect(requests).toEqual([request(events.viewport, { viewport: expected })]);
  expect(canvas.viewport).toEqual(expected);
  expect(settledRoutes).not.toEqual(startingRoutes);
  expect(zoom.matches(":focus-visible")).toBe(true);
  expect(samples.length).toBeGreaterThan(1);
  const atEndpoints = samples.every((sampled) => [startingRoutes, settledRoutes]
    .some((end) => end.length === sampled.length && end.every((path, index) => path === sampled[index])));
  expect(motion === "no-preference" || atEndpoints, "reduced motion shows only pre-update and committed route geometry").toBe(true);
});
