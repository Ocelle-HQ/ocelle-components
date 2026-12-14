/// <reference types="vite/client" />
import { afterEach, expect, it } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import "../../../../packages/elements/src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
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
  expect(canvas.layout.map(({ nodeId }) => nodeId).sort(), "all six rendered steps have committed layout positions").toEqual(compact);
  expect(canvas.layout).toEqual([
    { nodeId: intake, x: 290, y: 22 },
    { nodeId: plan, x: 290, y: 130 },
    { nodeId: ratify, x: 290, y: 238 },
    { nodeId: implement, x: 140, y: 364 },
    { nodeId: revise, x: 440, y: 364 },
    { nodeId: complete, x: 290, y: 484 },
  ]);
  const finish = nodeAction(canvas, complete);
  expect(finish.checkVisibility(), "the Complete step has a rendered face").toBe(true);
  const finishBounds = finish.getBoundingClientRect();
  expect(finishBounds.width).toBeGreaterThan(0);
  expect(finishBounds.height).toBeGreaterThan(0);
  await expect.element(page.getByRole("article", { name: "Software delivery" })).toBeVisible();
  const controls = required(frame.querySelector('[role="group"][aria-label="Canvas mode"]')?.parentElement, "the canvas controls row");
  expect(getComputedStyle(controls).display, "the mode and edit controls form a flex row").toBe("flex");
  const modes = page.getByRole("group", { name: "Canvas mode" });
  await expect.element(modes.getByRole("button", { name: "Author" })).toHaveAttribute("aria-pressed", "true");
  await expect.element(modes.getByRole("button", { name: "Inspect" })).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByRole("checkbox", { name: "Apply edits", exact: true })).toBeChecked();
  expect(canvas.mode).toBe("author");
  expect(canvas.selectedNodeId).toBe(ratify);
  expect(nodeAction(canvas, ratify).getAttribute("aria-pressed")).toBe("true");
  const cardDetails = Object.fromEntries([...root.querySelectorAll("ocelle-workflow-node")].map((card) => [card.nodeId, {
    label: card.shadowRoot?.querySelector("#title")?.textContent.trim(),
    type: card.shadowRoot?.querySelector(".compact-type")?.textContent.trim(),
    kind: card.kind,
    role: card.accountableRole,
    icon: card.icon,
    tint: card.shadowRoot?.querySelector(".compact-icon")?.getAttribute("data-tint"),
    hasArtwork: card.shadowRoot?.querySelector(".compact-icon svg") instanceof SVGSVGElement,
    waiting: card.shadowRoot?.querySelector(".compact-waiting")?.textContent.trim() ?? "",
  }]));
  expect(cardDetails).toEqual({
    [intake]: { label: "Feature request", type: "Trigger", kind: "Trigger", role: "Requester", icon: "inbox", tint: "success", hasArtwork: true, waiting: "" },
    [plan]: { label: "Plan feature", type: "Spec Kitty", kind: "Integration", role: "Planner", icon: "folder", tint: "accent", hasArtwork: true, waiting: "" },
    [ratify]: { label: "Ratify plan", type: "Governance", kind: "Governance", role: "Reviewer", icon: "file", tint: "warning", hasArtwork: true, waiting: "Waiting" },
    [implement]: { label: "Implement changes", type: "Execution", kind: "Execution", role: "Implementer", icon: "settings", tint: "info", hasArtwork: true, waiting: "" },
    [revise]: { label: "Revise plan", type: "Planning", kind: "Planning", role: "Planner", icon: "history", tint: "accent", hasArtwork: true, waiting: "" },
    [complete]: { label: "Complete", type: "State", kind: "State", role: "Release lead", icon: "arrow-end", tint: "neutral", hasArtwork: true, waiting: "" },
  });

  const named = new Map(canvas.graph.nodes.map(({ id, label, outcomes }) => [id, { label, outcomes }]));
  const expectedBranches = [
    { sourceId: intake, outcomeId: "submitted", destinationId: plan, label: "Submitted" },
    { sourceId: plan, outcomeId: "planned", destinationId: ratify, label: "Plan ready" },
    { sourceId: ratify, outcomeId: "approved", destinationId: implement, label: "Approved" },
    { sourceId: ratify, outcomeId: "changes-requested", destinationId: revise, label: "Changes requested" },
    { sourceId: implement, outcomeId: "implemented", destinationId: complete, label: "Implemented" },
    { sourceId: revise, outcomeId: "revised", destinationId: complete, label: "Revised" },
  ];
  const branches = canvas.graph.connections.map(({ sourceId, outcomeId, destinationId }) => {
    const label = named.get(sourceId)?.outcomes.find(({ id }) => id === outcomeId)?.label;
    return { sourceId, outcomeId, destinationId, label };
  });
  expect(branches, "each connection uses its source step's exact named outcome").toEqual(expectedBranches);
  const relationships = branches.map(({ sourceId, destinationId, label }) => ({ sourceId, destinationId, label }));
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
  expect(namedRoutes, "the canvas names all six relationships").toEqual(expectedBranches.map(({ sourceId, destinationId, label }) =>
    `Follow ${named.get(destinationId)?.label ?? ""} from ${named.get(sourceId)?.label ?? ""} via ${label}`));
  const edges = root.querySelectorAll<SVGPathElement>("path.edge");
  expect(edges.length).toBeGreaterThan(0);
  expect(root.querySelectorAll("polygon.edge-arrow")).toHaveLength(edges.length);
  expect(edges).toHaveLength(expectedBranches.length);
  const map = required(root.querySelector("svg.map"), "the workflow route surface").getBoundingClientRect();
  const routesInView = [...edges].filter((edge) => {
    const bounds = edge.getBoundingClientRect();
    const style = getComputedStyle(edge);
    return style.display !== "none" && style.visibility === "visible" && edge.getTotalLength() > 0
      && bounds.right > map.left && bounds.left < map.right && bounds.bottom > map.top && bounds.top < map.bottom;
  });
  expect(routesInView, "all six mounted routes are visible on the wide canvas").toHaveLength(expectedBranches.length);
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
  const modes = page.getByRole("group", { name: "Canvas mode" });
  await expect.element(modes.getByRole("button", { name: "Author" })).toHaveAttribute("aria-pressed", String(mode === "author"));
  await expect.element(modes.getByRole("button", { name: "Inspect" })).toHaveAttribute("aria-pressed", String(mode === "read-only"));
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
  const graph = canvas.graph;
  const unrelated = { sourceId: implement, outcomeId, destinationId: complete };
  // Outcome IDs are local to the source step. Reuse this ID without changing the other step's label or destination.
  canvas.graph = {
    nodes: graph.nodes.map((node) => node.id === implement ? {
      ...node,
      outcomes: node.outcomes.map((outcome) => outcome.id === "implemented" ? { ...outcome, id: outcomeId } : outcome),
    } : node),
    connections: graph.connections.map((edge) => edge.sourceId === implement && edge.outcomeId === "implemented"
      ? { ...edge, outcomeId } : edge),
  };
  await settle(canvas);
  const initial = structuredClone(canvas.graph);
  expect(initial.connections.filter((edge) => edge.outcomeId === outcomeId)).toEqual([
    { sourceId: ratify, outcomeId, destinationId: implement }, unrelated,
  ]);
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
  expect(canvas.graph.connections, "reassigning preserves the other source's equal outcome ID").toContainEqual(unrelated);
  expect(canvas.graph.connections).toHaveLength(initial.connections.length);
  expect(canvas.graph.connections).toEqual(expect.arrayContaining([...remaining, proposed]));

  await chooseApproved(canvas, outcomeId);
  await button("Disconnect connection").click();
  await settle(canvas);
  expect(canvas.graph.connections, "disconnecting preserves the other source's equal outcome ID").toContainEqual(unrelated);
  expect(canvas.graph.connections).toEqual(remaining);
  await chooseApproved(canvas, outcomeId);
  await userEvent.click(required(rootOf(canvas).querySelector<HTMLButtonElement>(`button[data-destination-id="${implement}"]`), "the implementation destination"));
  await button("Apply connection").click();
  await settle(canvas);
  const restored = { ...proposed, destinationId: implement };
  expect(canvas.graph.connections, "reconnecting preserves the other source's equal outcome ID").toContainEqual(unrelated);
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

function routePaths(canvas: Canvas): (string | null)[] {
  return [...rootOf(canvas).querySelectorAll("path.edge")].map((edge) => edge.getAttribute("d"));
}

function branchFrame(canvas: Canvas, map: SVGSVGElement) {
  const origin = canvas.getBoundingClientRect();
  const cardBounds = (id: string) => {
    const { left, top, width, height } = nodeAction(canvas, id).getBoundingClientRect();
    return { x: left - origin.left, y: top - origin.top, width, height };
  };
  const edge = map.querySelector<SVGPathElement>("path.edge");
  const matrix = edge?.getScreenCTM();
  const length = edge?.getTotalLength() ?? 0;
  const near = Math.min(2, length / 4);
  const points = edge == null || matrix == null ? [] : [0, near, length / 2, length - near, length].map((distance) => {
    const point = edge.getPointAtLength(distance).matrixTransform(matrix);
    return { x: point.x - origin.left, y: point.y - origin.top };
  });
  return { path: edge?.getAttribute("d"), points, intake: cardBounds(intake), plan: cardBounds(plan) };
}

function expectIntakeToPlan(frame: ReturnType<typeof branchFrame>): void {
  const [start, departure, , approach, end] = frame.points;
  const separated = frame.plan.y > frame.intake.y + frame.intake.height;
  const tolerance = 0.6;
  type Point = NonNullable<typeof start>;
  type Face = typeof frame.intake;
  const clearOf = (point: Point, face: Face) => point.x <= face.x + tolerance || point.x >= face.x + face.width - tolerance
    || point.y <= face.y + tolerance || point.y >= face.y + face.height - tolerance;
  const followsPerimeter = (endpoint: Point | undefined, outside: Point | undefined, face: Face, other: Face, side?: "top" | "bottom") => {
    if (endpoint === undefined || outside === undefined || !clearOf(endpoint, other) || !clearOf(outside, other)) return false;
    const { x, y, width, height } = face;
    const anchors = [
      { side: "top", x: x + width / 2, y, dx: 0, dy: -1 },
      { side: "right", x: x + width, y: y + height / 2, dx: 1, dy: 0 },
      { side: "bottom", x: x + width / 2, y: y + height, dx: 0, dy: 1 },
      { side: "left", x, y: y + height / 2, dx: -1, dy: 0 },
    ];
    return anchors.some((anchor) => (side === undefined || anchor.side === side)
      && Math.hypot(endpoint.x - anchor.x, endpoint.y - anchor.y) < tolerance
      && (outside.x - anchor.x) * anchor.dx + (outside.y - anchor.y) * anchor.dy > tolerance);
  };
  expect(followsPerimeter(start, departure, frame.intake, frame.plan, separated ? "bottom" : undefined),
    "the route departs the measured intake midpoint towards the exterior of both cards").toBe(true);
  expect(followsPerimeter(end, approach, frame.plan, frame.intake, separated ? "top" : undefined),
    "the route approaches the measured plan midpoint from the exterior of both cards").toBe(true);
}

async function observeBranchUpdate(canvas: Canvas, map: SVGSVGElement, update: () => void | Promise<void>) {
  const before = branchFrame(canvas, map);
  const samples: ReturnType<typeof branchFrame>[] = [];
  const animations: string[] = [];
  const listeners = new AbortController();
  const note = (event: Event): void => { animations.push(event.type); };
  map.addEventListener("animationstart", note, { capture: true, signal: listeners.signal });
  map.addEventListener("transitionrun", note, { capture: true, signal: listeners.signal });
  let frame = 0;
  function sample(): void {
    samples.push(branchFrame(canvas, map));
    if (map.getAnimations({ subtree: true }).some((animation) => animation.pending || animation.playState === "running")) {
      animations.push("animation frame");
    }
    frame = requestAnimationFrame(sample);
  }
  try {
    // Take the first frame and arm the next before changing the host's inputs.
    await new Promise<void>((resolve) => {
      frame = requestAnimationFrame(() => { sample(); resolve(); });
    });
    await update();
    await settle(canvas);
    const finiteAnimations = map.getAnimations({ subtree: true })
      .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
    await Promise.allSettled(finiteAnimations.map((animation) => animation.finished));
    await nextPaint();
    const after = branchFrame(canvas, map);
    const ends = new Set([JSON.stringify(before), JSON.stringify(after)]);
    return { before, after, samples, animations, atEndpoints: samples.every((sampled) => ends.has(JSON.stringify(sampled))) };
  } finally {
    cancelAnimationFrame(frame);
    listeners.abort();
  }
}

function dockLabel(control: HTMLButtonElement): string {
  return control.getAttribute("aria-label") ?? control.textContent.trim();
}

async function exerciseMotion(canvas: Canvas, requests: Request[], motion: "no-preference" | "reduce") {
  expect(matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(motion === "reduce");
  await chooseMode(canvas, "Inspect");
  const root = rootOf(canvas);
  const startingRoutes = routePaths(canvas);
  const zoom = required(root.querySelector<HTMLButtonElement>('button[aria-label="Zoom out"]'), "Zoom out");
  const map = required(root.querySelector<SVGSVGElement>("svg.map"), "the measured canvas map");
  const initial = { ...canvas.viewport };
  const centre = { x: map.clientWidth / 2, y: map.clientHeight / 2 };
  const expected = { x: centre.x - (centre.x - initial.x) * 0.8, y: centre.y - (centre.y - initial.y) * 0.8, scale: initial.scale * 0.8 };
  const viewportMotion = await observeBranchUpdate(canvas, map, () => activate(zoom));
  expect(requests).toEqual([request(events.viewport, { viewport: expected })]);
  expect(canvas.viewport).toEqual(expected);
  expect(routePaths(canvas)).not.toEqual(startingRoutes);
  expect(zoom.matches(":focus-visible")).toBe(true);
  expect(viewportMotion.samples.length).toBeGreaterThan(1);
  expect(viewportMotion.samples[0]).toEqual(viewportMotion.before);
  expect(viewportMotion.samples).toContainEqual(viewportMotion.after);
  expect(viewportMotion.after.points).not.toEqual(viewportMotion.before.points);
  expect(viewportMotion.after.intake).not.toEqual(viewportMotion.before.intake);
  const verticalGap = ({ intake, plan }: ReturnType<typeof branchFrame>) => plan.y - (intake.y + intake.height);
  expect(verticalGap(viewportMotion.before), "the compact cards start vertically separated").toBeGreaterThan(0);
  const overlapped = viewportMotion.after;
  expect(verticalGap(overlapped), "zooming the origins with fixed-size cards causes vertical overlap").toBeLessThan(0);
  expect(Math.min(overlapped.intake.x + overlapped.intake.width, overlapped.plan.x + overlapped.plan.width)
    - Math.max(overlapped.intake.x, overlapped.plan.x), "the compact cards still overlap horizontally").toBeGreaterThan(0);
  expectIntakeToPlan(viewportMotion.before);
  expectIntakeToPlan(viewportMotion.after);

  const graph = canvas.graph;
  const nextLayout = canvas.layout.map((entry) => entry.nodeId === plan ? { ...entry, x: entry.x + 24 } : entry);
  const layoutMotion = await observeBranchUpdate(canvas, map, () => { canvas.layout = nextLayout; });
  expect(canvas.layout).toBe(nextLayout);
  expect(canvas.graph).toBe(graph);
  expect(canvas.viewport).toEqual(expected);
  expect(requests).toEqual([request(events.viewport, { viewport: expected })]);
  expect(layoutMotion.samples.length).toBeGreaterThan(1);
  expect(layoutMotion.before).toEqual(viewportMotion.after);
  expect(layoutMotion.after.intake).toEqual(layoutMotion.before.intake);
  expect(layoutMotion.after.plan.x - layoutMotion.before.plan.x).toBeCloseTo(24 * expected.scale, 1);
  expect(layoutMotion.after.points).not.toEqual(layoutMotion.before.points);
  expectIntakeToPlan(layoutMotion.after);
  expect(zoom.matches(":focus-visible")).toBe(true);

  const atEndpoints = [viewportMotion, layoutMotion].every(({ atEndpoints, animations }) => atEndpoints && animations.length === 0);
  expect(motion === "no-preference" || atEndpoints,
    "reduced motion shows only pre-update and committed route geometry during viewport and layout updates").toBe(true);

  const dock = [...root.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Zoom and fit"] button')];
  expect(dock.map(dockLabel)).toEqual(["Zoom out", "Fit", "Zoom in"]);
  const reachable = dock.filter((control) => !control.disabled && control.tabIndex === 0 && control.checkVisibility());
  expect(reachable.map(dockLabel)).toEqual(expect.arrayContaining(["Zoom out", "Zoom in"]));
  await userEvent.keyboard("{Tab}");
  expect(root.activeElement).toBe(reachable[1]);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(root.activeElement).toBe(zoom);
  return { viewport: canvas.viewport, afterZoom: viewportMotion.after, afterLayout: layoutMotion.after,
    reachable: reachable.map(dockLabel), focused: dock.filter((control) => control.matches(":focus-visible")).map(dockLabel) };
}

it.each(["no-preference", "reduce"] as const)("accepts exact viewport requests and keeps dock keyboard focus with %s motion", async (motion) => {
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }] });
  emulatedMotion = true;
  const { canvas, requests } = await mount();
  const route = () => routePaths(canvas);
  expect(route().length, "a painted compact route can witness the viewport change").toBeGreaterThan(0);
  const observed = await exerciseMotion(canvas, requests, motion);

  mounted?.remove();
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  const usual = await mount();
  const normal = await exerciseMotion(usual.canvas, usual.requests, "no-preference");
  expect(observed, "motion preference retains committed route geometry, viewport and dock keyboard reachability").toEqual(normal);
});
