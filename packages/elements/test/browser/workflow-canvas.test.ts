import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser, ElementHandle, Locator, Page } from "playwright";
import { PNG } from "pngjs";
import { build } from "vite";
import { afterAll, afterEach, beforeAll, describe, expect, inject, it } from "vitest";
import { contrastRatio } from "../../../../gates/lib/wcag.ts";
import type { OcelleWorkflowCanvas } from "../../src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
import type { OcelleWorkflowNode } from "../../src/components/organisms/ocelle-workflow-node/ocelle-workflow-node.ts";
import type { WorkflowCanvasGraph, WorkflowCanvasViewportRequestDetail } from "../../src/shared/workflow-canvas-types.ts";
import { audit, axDetails, axSubtree, axeSetup } from "../commands.ts";
import { clean, launch, policy, serve, visit } from "./serve.ts";
import type { Served } from "./serve.ts";

const built = inject("elementsFixture");
const selection = "ocelle-workflow-node-select";
const viewport = "ocelle-workflow-canvas-viewport-request";
const graph: WorkflowCanvasGraph = {
  nodes: [
    { id: "review", label: "Initial review", kind: "Approval", accountableRole: "Reviewer", outcomes: [{ id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" }] },
    { id: "publish", label: "Publish", kind: "Publication", accountableRole: "Author", outcomes: [] },
    { id: "revise", label: "Revise", kind: "Planning", accountableRole: "Author", outcomes: [] },
  ],
  connections: [
    { sourceId: "review", outcomeId: "approved", destinationId: "publish" },
    { sourceId: "review", outcomeId: "rejected", destinationId: "revise" },
  ],
};
let served: Served | undefined;
let browser: Browser | undefined;
let openPage: Page | undefined;
let standaloneNodeScript: string | undefined;

beforeAll(async () => {
  served = await serve(built);
  browser = await launch();
}, 120_000);

afterEach(async () => {
  await openPage?.context().close();
  openPage = undefined;
});

afterAll(async () => {
  await browser?.close();
  await served?.close();
});

async function mount(nested = false, standaloneNodeFirst = false) {
  if (served === undefined || browser === undefined) throw new Error("The strict-CSP workflow canvas fixture did not start");
  const mounted = standaloneNodeFirst
    ? await visit(browser, served.origin, "workflow-canvas-mixed.html", ["workflow-node-bundle.js", "ocelle-elements.js"])
    : await visit(browser, served.origin, "workflow-canvas.html", ["ocelle-elements.js", "axe.js"]);
  const { page } = mounted;
  openPage = page;
  if (standaloneNodeFirst) await loadAggregateAfterStandaloneNode(page);
  expect(await page.evaluate(() => customElements.get("ocelle-workflow-canvas") !== undefined), "the built aggregate registers the workflow canvas").toBe(true);
  await page.evaluate(async ({ graph, nested }) => {
    const host = document.createElement("section");
    host.id = "host";
    host.setAttribute("aria-label", "Built workflow fixture");
    const before = document.createElement("button");
    before.textContent = "Before canvas";
    const after = document.createElement("button");
    after.textContent = "After canvas";
    const canvas = document.createElement("ocelle-workflow-canvas");
    canvas.id = "canvas";
    canvas.graph = graph;
    canvas.layout = [
      { nodeId: "review", x: 30, y: 20 },
      { nodeId: "publish", x: 321, y: 20 },
      { nodeId: "revise", x: 1080, y: 20 },
    ];
    canvas.viewport = { x: 0, y: 0, scale: 1 };
    canvas.mode = "author";
    canvas.selectedNodeId = "publish";
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      #pane { overflow: auto; inline-size: 760px; block-size: 490px; }
      #pane.moved { transform: translateX(-1200px); }
      #canvas { display: block; inline-size: 720px; block-size: 430px; }
    `);
    const pane = document.createElement("div");
    pane.id = "pane";
    pane.append(canvas);
    if (nested) {
      const root = host.attachShadow({ mode: "open" });
      root.adoptedStyleSheets = [sheet];
      root.append(before, pane, after);
    } else {
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      host.append(before, pane, after);
    }
    const requests: { type: string; detail: unknown }[] = [];
    for (const type of ["ocelle-workflow-node-select", "ocelle-workflow-canvas-viewport-request", "ocelle-workflow-canvas-position-request", "ocelle-workflow-canvas-connection-request"]) {
      host.addEventListener(type, (event) => {
        requests.push({ type, detail: (event as CustomEvent<unknown>).detail });
        host.dataset.requests = JSON.stringify(requests);
      });
    }
    document.body.append(host);
    await canvas.updateComplete;
  }, { graph, nested });
  return mounted;
}

async function loadStandaloneNode(page: Page): Promise<void> {
  standaloneNodeScript ??= await bundleStandaloneNode();
  const source = standaloneNodeScript;
  const url = new URL("workflow-node-bundle.js", page.url());
  await page.route(url.href, async (route) => {
    await route.fulfill({ body: source, contentType: "text/javascript", headers: { "Content-Security-Policy": policy } });
  });
  await page.addScriptTag({ type: "module", url: url.href });
}

async function loadAggregateAfterStandaloneNode(page: Page): Promise<void> {
  await loadStandaloneNode(page);
  await page.evaluate(() => {
    document.body.append(document.createElement("ocelle-workflow-node"));
  });
  const standalone = page.locator("body > ocelle-workflow-node");
  expect(await standalone.evaluate((node) => ({
    registered: node.constructor === customElements.get("ocelle-workflow-node"),
    canvasRegistered: customElements.get("ocelle-workflow-canvas") !== undefined,
  })), "the standalone entry defines its node before the browser aggregate loads").toEqual({ registered: true, canvasRegistered: false });
  await page.addScriptTag({ type: "module", url: "ocelle-elements.js" });
  expect(await standalone.evaluate((node) => {
    const stillRegistered = node.constructor === customElements.get("ocelle-workflow-node");
    node.remove();
    return stillRegistered;
  }), "the aggregate retains the standalone node constructor").toBe(true);
}

async function bundleStandaloneNode(): Promise<string> {
  if (!("dir" in built)) throw new Error(built.problem);
  const host = join(built.dir, "host");
  const outDir = join(built.dir, "workflow-node-only");
  await build({
    configFile: false,
    root: host,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: {
      outDir,
      lib: { entry: join(host, "module", "ocelle-workflow-node.js"), formats: ["es"], fileName: () => "workflow-node-bundle.js" },
    },
  });
  return readFile(join(outDir, "workflow-node-bundle.js"), "utf8");
}

async function requests(page: Page): Promise<unknown> {
  const encoded = await page.locator("#host").getAttribute("data-requests");
  return JSON.parse(encoded ?? "[]") as unknown;
}

async function focusedId(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    let current = document.activeElement;
    while (current !== null) {
      if (current.localName === "ocelle-workflow-node") return (current as OcelleWorkflowNode).nodeId;
      current = current.shadowRoot?.activeElement ?? null;
    }
    return null;
  });
}

async function controlledState(canvas: Locator) {
  return canvas.evaluate((element: OcelleWorkflowCanvas) => ({
    graph: element.graph,
    layout: element.layout,
    viewport: element.viewport,
    selectedNodeId: element.selectedNodeId,
    scroll: [element.parentElement?.scrollLeft, element.parentElement?.scrollTop],
  }));
}

async function watchRestoredAction(canvas: Locator, eventType: "click" | "keydown"): Promise<void> {
  await canvas.evaluate((element, type) => {
    const pane = element.parentElement;
    const root = pane?.getRootNode();
    const node = element.shadowRoot?.querySelector("ocelle-workflow-node");
    const face = node?.parentElement;
    const action = node?.shadowRoot?.querySelector("button");
    if (!(root instanceof ShadowRoot) || pane === null || face == null || action == null || node?.nodeId !== "review") {
      throw new Error("The nested fixture's Review action is missing");
    }
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("#pane { block-size: 390px; } #canvas.shifted { transform: translateX(-80px); }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    pane.scrollTop = 4;
    element.classList.add("shifted");
    document.addEventListener(type, (event) => {
      const clipped = action.getBoundingClientRect().left < pane.getBoundingClientRect().left;
      element.classList.remove("shifted");
      const bounds = action.getBoundingClientRect();
      const clip = pane.getBoundingClientRect();
      element.dataset.restoreInput = JSON.stringify({
        trusted: event.isTrusted,
        clipped,
        exposed: bounds.left > clip.left && bounds.right < clip.right && bounds.top > clip.top && bounds.bottom < clip.bottom,
        inert: face.inert,
      });
    }, { capture: true, once: true });
  }, eventType);
}

async function setUpPaintPane(canvas: Locator, clipped: boolean): Promise<void> {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, clipped) => {
    const pane = element.parentElement;
    if (pane === null) throw new Error("The paint containment fixture is missing its pane");
    const relationships = element.shadowRoot?.querySelector(".relationships")?.getBoundingClientRect().height ?? 0;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      #pane { inline-size: 700px; block-size: 180px; overflow: visible; }
      #pane.paint-clipped { contain: paint; }
      #canvas { inline-size: 700px; block-size: ${String(390 + relationships)}px; }
    `);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    pane.classList.toggle("paint-clipped", clipped);
    element.layout = [
      { nodeId: "review", x: 35, y: 15 },
      { nodeId: "publish", x: 330, y: 220 },
      { nodeId: "revise", x: 1080, y: 20 },
    ];
    element.selectedNodeId = "review";
    await element.updateComplete;
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, clipped);
}

interface RevealPaneInset {
  readonly fraction: number;
  readonly pixels: number;
}

interface RevealEllipse {
  readonly x: number;
  readonly y: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

interface RevealCap {
  readonly x: number;
  readonly gapFromMapTop: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

const revealFixtures = {
  notch: { left: 394, startFromActionTop: 5, height: 10 },
  lowerArmTop: 360,
  ellipse: { x: 300, y: 115, radiusX: 440, radiusY: 150 },
  circle: { x: 228, y: 5, radiusX: 268, radiusY: 268 },
  highEllipse: { x: 200, gapFromMapTop: 60, radiusX: 450, radiusY: 117 },
  highCircle: { x: 200, gapFromMapTop: 389, radiusX: 450, radiusY: 450 },
} as const;

type RevealPane =
  | { readonly kind: "client" }
  | { readonly kind: "box"; readonly margin?: true; readonly bottomInset?: RevealPaneInset; readonly topInset?: number }
  | { readonly kind: "ellipse"; readonly ellipse: RevealEllipse }
  | { readonly kind: "cap"; readonly cap: RevealCap };

function measuredRevealProposal(canvas: Locator, action: ElementHandle<HTMLElement | SVGElement>, paneGeometry: RevealPane = { kind: "client" }) {
  return canvas.evaluate((element: OcelleWorkflowCanvas, { action, paneGeometry }) => {
    const pane = element.parentElement;
    const map = element.shadowRoot?.querySelector<SVGSVGElement>("svg.map");
    const transform = map?.getScreenCTM();
    if (pane === null || map == null || transform == null) {
      throw new Error("The Reveal fixture is missing its usable map geometry");
    }
    const viewport = element.viewport;
    const paneBox = pane.getBoundingClientRect();
    const mapBox = map.getBoundingClientRect();
    const actionBox = action.getBoundingClientRect();
    let { left, top, right, bottom } = paneBox;
    let cap: RevealEllipse | null = null;
    switch (paneGeometry.kind) {
      case "client":
        left += pane.clientLeft;
        top += pane.clientTop;
        right = left + pane.clientWidth;
        bottom = top + pane.clientHeight;
        break;
      case "box": {
        if (paneGeometry.margin === true) {
          const style = getComputedStyle(pane);
          left -= Number.parseFloat(style.marginLeft);
          top -= Number.parseFloat(style.marginTop);
          right += Number.parseFloat(style.marginRight);
          bottom += Number.parseFloat(style.marginBottom);
        }
        const inset = paneGeometry.bottomInset;
        if (inset !== undefined) bottom -= inset.fraction * (bottom - top) + inset.pixels;
        top += paneGeometry.topInset ?? 0;
        break;
      }
      case "ellipse": {
        const { x, y, radiusX, radiusY } = paneGeometry.ellipse;
        left = paneBox.left + x - radiusX;
        top = paneBox.top + y - radiusY;
        right = paneBox.left + x + radiusX;
        bottom = paneBox.top + y + radiusY;
        break;
      }
      case "cap": {
        const { x, gapFromMapTop, radiusX, radiusY } = paneGeometry.cap;
        cap = { x: paneBox.left + x, y: mapBox.top - gapFromMapTop, radiusX, radiusY };
        left = cap.x - radiusX;
        top = cap.y - radiusY;
        right = cap.x + radiusX;
        bottom = cap.y + radiusY;
        break;
      }
    }
    const usable = {
      left: Math.max(0, left, mapBox.left),
      top: Math.max(0, top, mapBox.top),
      right: Math.min(innerWidth, right, mapBox.right),
      bottom: Math.min(innerHeight, bottom, mapBox.bottom),
    };
    const center = { x: (usable.left + usable.right) / 2, y: (usable.top + usable.bottom) / 2 };
    if (cap !== null) {
      // The curve's center is above the map. The closest full outline starts at the first exposed map row.
      const style = getComputedStyle(action);
      const outset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width")) +
        Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
      center.x = cap.x;
      center.y = usable.top + actionBox.height / 2 + outset;
    }
    const delta = new DOMPoint(center.x - (actionBox.left + actionBox.right) / 2, center.y - (actionBox.top + actionBox.bottom) / 2, 0, 0)
      .matrixTransform(transform.inverse());
    return { usable, center, cap, proposed: { x: viewport.x + delta.x, y: viewport.y + delta.y, scale: viewport.scale } };
  }, { action, paneGeometry });
}

type PaneClip = "inset" | "calculated" | "margin-box" | "rounded" | "corner" | "notched" | "transformed-notch" | "c-shaped" | "ellipse" | "high-ellipse" | "circle" | "high-circle" | "fallback-notch" | "overflow" | "contents" | "ordinary";

async function setUpClippingPane(canvas: Locator, mode: PaneClip, clipped = true): Promise<void> {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, { mode, clipped, fixtures }) => {
    const pane = element.parentElement;
    const root = element.getRootNode();
    if (pane === null || !(root instanceof ShadowRoot)) throw new Error("The nested clipping fixture is missing its pane");
    const relationships = element.shadowRoot?.querySelector(".relationships")?.getBoundingClientRect().height ?? 0;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      #pane { overflow: visible; block-size: 445px; }
      #canvas { block-size: ${String(430 + relationships)}px; }
      #pane.inset.clipped { clip-path: inset(0 0 220px 0); }
      #pane.calculated { clip-path: inset(0 0 calc(50% - 2.5px) 0); }
      #pane.margin-box { margin-block-end: 36px; }
      #pane.margin-box.clipped { clip-path: inset(0 0 220px 0) margin-box; }
      #pane.rounded.clipped { clip-path: inset(0 0 220px 0 round 4px); }
      #pane.rounded.clipped.reopened { clip-path: inset(0 round 4px); }
      #pane.corner.clipped { clip-path: inset(0 255px 72px 0 round 100px); }
      #pane.transformed-notch, #pane.c-shaped, #pane.high-ellipse, #pane.high-circle { transform: translateX(1px); }
      #pane.ellipse.clipped { clip-path: ellipse(${String(fixtures.ellipse.radiusX)}px ${String(fixtures.ellipse.radiusY)}px at ${String(fixtures.ellipse.x)}px ${String(fixtures.ellipse.y)}px); }
      #pane.circle.clipped { clip-path: circle(${String(fixtures.circle.radiusX)}px at ${String(fixtures.circle.x)}px ${String(fixtures.circle.y)}px); }
      #pane.c-shaped.clipped {
        clip-path: polygon(0 0, 100% 0, 100% 65px, 180px 65px, 180px ${String(fixtures.lowerArmTop)}px, 100% ${String(fixtures.lowerArmTop)}px, 100% 100%, 0 100%);
      }
      #pane.overflow { block-size: 250px; overflow: clip; }
      #pane.contents { display: contents; overflow: hidden; }
    `);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    pane.classList.toggle("clipped", clipped);
    pane.classList.add(mode);
    element.layout = [
      mode === "c-shaped" || mode === "high-ellipse" || mode === "high-circle"
        ? { nodeId: "review", x: 330, y: 160 } : { nodeId: "review", x: 24, y: 14 },
      { nodeId: "publish", x: 330, y: 236 },
      { nodeId: "revise", x: 1080, y: 20 },
    ];
    element.selectedNodeId = clipped ? "review" : "publish";
    await element.updateComplete;
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const paneTop = pane.getBoundingClientRect().top;
    let clipPath: string | undefined;
    if (mode === "notched" || mode === "transformed-notch") {
      const nodes = element.shadowRoot?.querySelectorAll<OcelleWorkflowNode>("ocelle-workflow-node") ?? [];
      const publish = [...nodes].find(({ nodeId }) => nodeId === "publish")?.shadowRoot?.querySelector("button");
      if (publish == null) throw new Error("The notch fixture has no rendered Publish action");
      // The band cuts inside Publish without cutting its four sampled corners, even if the navigator moves the map.
      const start = publish.getBoundingClientRect().top - paneTop + fixtures.notch.startFromActionTop;
      const end = start + fixtures.notch.height;
      const left = fixtures.notch.left;
      clipPath = `polygon(0 0, 100% 0, 100% ${String(start)}px, ${String(left)}px ${String(start)}px, ${String(left)}px ${String(end)}px, 100% ${String(end)}px, 100% 100%, 0 100%)`;
    } else if (mode === "high-ellipse" || mode === "high-circle") {
      const map = element.shadowRoot?.querySelector("svg.map");
      if (map == null) throw new Error("The translated cap fixture has no rendered map");
      const ellipse = mode === "high-ellipse";
      const cap = ellipse ? fixtures.highEllipse : fixtures.highCircle;
      const y = map.getBoundingClientRect().top - paneTop - cap.gapFromMapTop;
      // Keep the original curve and the same exposed depth above the translated map.
      clipPath = ellipse
        ? `ellipse(${String(cap.radiusX)}px ${String(cap.radiusY)}px at ${String(cap.x)}px ${String(y)}px)`
        : `circle(${String(cap.radiusX)}px at ${String(cap.x)}px ${String(y)}px)`;
    }
    if (clipPath !== undefined) {
      const anchored = new CSSStyleSheet();
      anchored.replaceSync(`#pane.clipped { clip-path: ${clipPath}; }`);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, anchored];
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  }, { mode, clipped, fixtures: revealFixtures });
}

async function watchRoundFiveCapture(action: Locator, fallback: boolean): Promise<void> {
  await action.evaluate(async (button, fallback) => {
    const root = button.getRootNode() as ShadowRoot;
    const canvas = (root.host.getRootNode() as ShadowRoot).host;
    const canvasRoot = canvas.shadowRoot;
    const pane = canvas.parentElement;
    const step = canvasRoot?.querySelector("select");
    const reveal = [...canvasRoot?.querySelectorAll("button") ?? []]
      .find((control) => control.textContent.trim() === "Reveal step");
    if (pane === null || canvasRoot === null || step == null || reveal == null) throw new Error("The clipping fixture is missing its controls");
    const hitControl = (control: HTMLElement) => {
      const box = control.getBoundingClientRect();
      return control.contains(canvasRoot.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2));
    };
    let observed: number | undefined;
    await new Promise<void>((resolve) => {
      const observer = new IntersectionObserver(([entry]) => { observed = entry?.intersectionRatio; resolve(); });
      observer.observe(button);
      document.addEventListener("click", (event) => {
        const { left, right, top, bottom } = button.getBoundingClientRect();
        const center = (left + right) / 2;
        const points: readonly (readonly [number, number])[] = [
          [center, (top + bottom) / 2], [left + 4, top + 4], [right - 4, top + 4],
          [left + 4, bottom - 4], [right - 4, bottom - 4], [center, top + 10],
        ];
        const hits = () => points.map(([x, y]) => button.contains(root.elementFromPoint(x, y)));
        const before = hits();
        if (fallback) {
          const paneBounds = pane.getBoundingClientRect();
          const pickerBounds = step.getBoundingClientRect();
          const revealBounds = reveal.getBoundingClientRect();
          const left = pickerBounds.left - paneBounds.left - 2;
          const right = pickerBounds.right - paneBounds.left + 2;
          const cut = pickerBounds.bottom - paneBounds.top + 2;
          const bottom = Math.max(pickerBounds.bottom, revealBounds.bottom) - paneBounds.top + 8;
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(`#pane.clipped { clip-path: polygon(0 0, ${String(left)}px 0, ${String(left)}px ${String(cut)}px, ${String(right)}px ${String(cut)}px, ${String(right)}px 0, 100% 0, 100% ${String(bottom)}px, 0 ${String(bottom)}px); }`);
          const host = pane.getRootNode() as ShadowRoot;
          host.adoptedStyleSheets = [...host.adoptedStyleSheets, sheet];
        }
        pane.classList.add("clipped");
        canvas.setAttribute("data-round-five-input", JSON.stringify({
          trusted: event.isTrusted, native: event.composedPath().includes(button), observed, before, after: hits(),
          namedHits: [hitControl(step), hitControl(reveal)],
        }));
        observer.disconnect();
      }, { capture: true, once: true });
    });
  }, fallback);
}

async function canvasActionNames(page: Page): Promise<string[]> {
  const session = await page.context().newCDPSession(page);
  try {
    const { nodes } = await session.send("Accessibility.getFullAXTree");
    return nodes.flatMap(({ ignored, role, name }) => {
      const label: unknown = name?.value;
      return !ignored && role?.value === "button" && typeof label === "string" && /^(Initial review|Publish)/.test(label) ? [label] : [];
    });
  } finally {
    await session.detach();
  }
}

async function assertBuiltMoveHandleOverlap(addCustomClip = false) {
  const { page, finish } = await mount(true);
  const canvas = page.locator("#canvas");
  await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
    element.graph = {
      nodes: element.graph.nodes.slice(0, 2),
      connections: element.graph.connections.filter(({ destinationId }) => destinationId === "publish"),
    };
    element.selectedNodeId = "review";
    element.layout = [{ nodeId: "review", x: 330, y: 100 }, { nodeId: "publish", x: 80, y: 100 }];
    await element.updateComplete;
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const original = await canvas.locator("ocelle-workflow-node").first().locator("button").elementHandle();
  await original.evaluate((button) => { button.focus({ preventScroll: true }); });
  expect(await focusedId(page)).toBe("review");
  const geometry = await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
    const root = element.shadowRoot;
    const [review, publish] = root?.querySelectorAll("ocelle-workflow-node") ?? [];
    const action = review?.shadowRoot?.querySelector("button");
    const outline = review?.closest("foreignObject")?.nextElementSibling;
    const card = publish?.closest("foreignObject");
    const handle = root?.querySelector('.move-handle[data-node-id="publish"]');
    if (root === null || action == null || outline == null || card == null || handle == null) {
      throw new Error("The built fixture needs both cards, the native action, and its outlined Move overlap");
    }
    const bounds = action.getBoundingClientRect();
    const earlierOutline = outline.getBoundingClientRect();
    const before = handle.getBoundingClientRect();
    const midY = (bounds.top + bounds.bottom) / 2;
    element.layout = [
      { nodeId: "review", x: 330, y: 100 },
      { nodeId: "publish", x: 80 + bounds.left - 8 - before.left, y: 100 + midY - (before.top + before.bottom) / 2 },
    ];
    await element.updateComplete;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
      cardClearsOutline: card.getBoundingClientRect().right < earlierOutline.left,
      handleWinsHitTest: root.elementFromPoint(bounds.left + 1, midY) === handle,
      handleReady: handle.hasAttribute("data-ready"),
    };
  });
  expect(geometry).toEqual({ cardClearsOutline: true, handleWinsHitTest: true, handleReady: true });
  const state = await controlledState(canvas);
  expect(state.scroll).toEqual([0, 0]);
  expect(await canvasActionNames(page), "the built AX tree excludes Review under the ready later Move handle").toEqual(["Publish"]);
  expect(await focusedId(page)).toBe("publish");
  expect(await requests(page)).toEqual([]);

  if (addCustomClip) {
    await customClipPane(canvas, "curve");
    const eligible = await canvasActionNames(page);
    await changeCustomClip(canvas, "cut");
    const hidden = await canvasActionNames(page);
    await changeCustomClip(canvas, "restore");
    const restored = await canvasActionNames(page);
    expect(await controlledState(canvas)).toEqual(state);
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
    return { eligible, hidden, restored };
  }

  const reveal = page.getByRole("button", { name: "Reveal step" });
  await reveal.focus();
  await page.keyboard.press("Tab");
  expect(await focusedId(page)).toBe("publish");
  expect(await requests(page)).toEqual([]);

  const picker = page.getByRole("combobox", { name: "Step" });
  await picker.selectOption("review");
  await picker.focus();
  await page.keyboard.press("Tab");
  expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
  await page.keyboard.press("Enter");
  await expect.poll(() => focusedId(page)).toBe("review");
  expect(await original.evaluate((button) => button.isConnected && button.matches(":focus"))).toBe(true);
  expect((await canvasActionNames(page)).sort()).toEqual(["Initial review", "Publish"]);
  expect(await requests(page)).toEqual([]);
  expect(await controlledState(canvas)).toEqual(state);

  await page.keyboard.press("ArrowRight");
  expect(await focusedId(page)).toBe("publish");
  await page.keyboard.press("ArrowLeft");
  expect(await focusedId(page)).toBe("review");
  expect(await requests(page)).toEqual([]);
  await page.keyboard.press("Enter");
  expect(await requests(page)).toEqual([{ type: selection, detail: { nodeId: "review" } }]);
  expect(await controlledState(canvas)).toEqual(state);
  expect(await finish()).toEqual(clean);
}

async function observeClipping(action: Locator) {
  return action.evaluate(async (button) => {
    const node = (button.getRootNode() as ShadowRoot).host;
    const canvas = (node.getRootNode() as ShadowRoot).host;
    const pane = canvas.parentElement;
    if (pane === null) throw new Error("The nested clipping fixture is missing its pane");
    const intersectionRatio = await new Promise<number | undefined>((resolve) => {
      const observer = new IntersectionObserver(([entry]) => {
        observer.disconnect();
        resolve(entry?.intersectionRatio);
      });
      observer.observe(button);
    });
    const bounds = button.getBoundingClientRect();
    const paneBounds = pane.getBoundingClientRect();
    return {
      intersectionRatio,
      hasPaneBox: pane.getClientRects().length > 0,
      insidePaneBox: paneBounds.top < bounds.top && bounds.bottom < paneBounds.bottom,
    };
  });
}

async function canvasControlOutlinePaints(control: Locator): Promise<boolean> {
  return control.evaluate((element) => {
    const root = element.getRootNode();
    const pane = root instanceof ShadowRoot ? root.host.parentElement : null;
    const paneRoot = pane?.getRootNode();
    if (pane == null || !(paneRoot instanceof ShadowRoot) || !(element instanceof HTMLElement)) return false;
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const outset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width"))
      + Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
    const x = outset * bounds.width / element.offsetWidth;
    const y = outset * bounds.height / element.offsetHeight;
    const corners = [[bounds.left - x, bounds.top - y], [bounds.right + x, bounds.top - y],
      [bounds.left - x, bounds.bottom + y], [bounds.right + x, bounds.bottom + y]] as const;
    return corners.every(([x, y]) => pane.contains(paneRoot.elementFromPoint(x, y)));
  });
}

describe("workflow canvas on the built aggregate under strict CSP", () => {
  it("renders stable steps and a branching map, emitting exact native pointer and keyboard selection requests", async () => {
    const { page, finish } = await mount();
    const review = page.getByRole("button", { name: /^Initial review/ });
    await review.click();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    const expected = { type: selection, detail: { nodeId: "review" } };
    expect(await requests(page)).toEqual([expected, expected, expected]);
    expect(await page.locator("ocelle-workflow-canvas").evaluate((canvas: OcelleWorkflowCanvas) => ({ graph: canvas.graph, selected: canvas.selectedNodeId })))
      .toEqual({ graph, selected: "publish" });
    expect(await page.locator("ocelle-workflow-canvas svg g[aria-hidden='true'] path").count()).toBe(2);

    const publish = page.getByRole("button", { name: /^Publish/ });
    await publish.waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((resolve) => requestAnimationFrame(resolve))));
    const findings = await audit(page.mainFrame(), () => page.addScriptTag({ url: "axe.js" }), axeSetup().rules, "host");
    const contrastTitles = findings.flatMap(({ id, targets }) =>
      id === "color-contrast" ? targets.filter((target) => target.endsWith(" >>> #title")) : []);
    expect(contrastTitles, "axe can measure color contrast for the visible native workflow action titles").toEqual([]);

    const canvas = page.locator("ocelle-workflow-canvas");
    await publish.evaluate((button) => {
      const pane = document.getElementById("pane");
      if (pane === null) throw new Error("Canvas test pane unavailable");
      const style = getComputedStyle(button);
      const focusOutset = parseFloat(style.getPropertyValue("--ocelle-focus-width"))
        + parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
      const width = Math.ceil(button.getBoundingClientRect().right - pane.getBoundingClientRect().left + focusOutset + 2);
      const shift = focusOutset / 2 + 2;
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`#pane { inline-size: ${String(width)}px; }
        #canvas.focus-outline-clipped { transform: translateX(${String(shift)}px); }`);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    });
    await publish.focus();
    expect(await focusedId(page)).toBe("publish");
    await canvas.evaluate((element) => { element.classList.add("focus-outline-clipped"); });
    await expect.poll(() => publish.count()).toBe(0);
    expect(await canvas.evaluate((element) => {
      const pane = document.getElementById("pane");
      const node = [...element.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].find(({ nodeId }) => nodeId === "publish");
      const button = node?.shadowRoot?.querySelector("button");
      return pane !== null && button !== null && button !== undefined
        && button.getBoundingClientRect().right < pane.getBoundingClientRect().right;
    }), "the host pane clips only the focus outline").toBe(true);
    expect(await focusedId(page)).not.toBe("publish");

    await canvas.evaluate((element) => { element.classList.remove("focus-outline-clipped"); });
    await expect.poll(() => publish.count()).toBe(1);
    expect(await requests(page)).toEqual([expected, expected, expected]);
    expect(await finish()).toEqual(clean);
  });

  it("retains focus in a nested strict-CSP host while the viewport is withheld, and reveals on host acceptance", async () => {
    const { page, finish } = await mount(true);
    const reveal = page.getByRole("button", { name: /^Reveal\b/i });
    await page.getByRole("combobox").selectOption("revise");
    await reveal.focus();
    await page.keyboard.press("Enter");
    expect(await focusedId(page)).toBeNull();
    expect(await reveal.evaluate((button) => button.getRootNode() instanceof ShadowRoot && (button.getRootNode() as ShadowRoot).activeElement === button)).toBe(true);
    const recorded = await requests(page);
    expect(recorded).toMatchObject([{ type: viewport, detail: { viewport: {} } }]);
    expect(recorded).toHaveLength(1);

    await page.locator("ocelle-workflow-canvas").evaluate(async (current: OcelleWorkflowCanvas) => {
      const host = document.getElementById("host");
      const events = JSON.parse(host?.dataset.requests ?? "[]") as { detail: WorkflowCanvasViewportRequestDetail }[];
      const proposed = events.at(-1)?.detail.viewport;
      if (proposed === undefined) throw new Error("The host did not receive a viewport proposal");
      current.viewport = proposed;
      await current.updateComplete;
    });
    await expect.poll(() => focusedId(page)).toBe("revise");
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([...(recorded as unknown[]), { type: selection, detail: { nodeId: "revise" } }]);
    expect(await finish()).toEqual(clean);
  });

  it.each(["removed position", "revealing viewport"] as const)("uses a focus-time host %s on a native Step reveal under strict CSP", async (response) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: "Reveal step" });
    await picker.selectOption("revise");
    await reveal.focus();
    await page.keyboard.press("Enter");
    const initial = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
    const proposal = initial[0]?.detail.viewport;
    if (proposal === undefined) throw new Error("The initial native reveal needs one withheld viewport");
    expect(initial).toEqual([{ type: viewport, detail: { viewport: proposal } }]);
    expect(await focusedId(page)).toBeNull();
    await page.getByRole("button", { name: "Before canvas" }).focus();
    const original = await controlledState(canvas);

    await reveal.evaluate((button, { response, proposal }) => {
      const root = button.getRootNode();
      const element = root instanceof ShadowRoot ? root.host : null;
      if (element?.localName !== "ocelle-workflow-canvas" || element.parentElement === null) throw new Error("The host pane and Reveal are required");
      const canvas = element as OcelleWorkflowCanvas;
      const native: { event: string; trusted: boolean }[] = [];
      element.parentElement.addEventListener("mousedown", (event) => {
        if (event.composedPath()[0] === button) event.preventDefault();
      }, { capture: true, once: true });
      element.parentElement.addEventListener("click", (event) => {
        if (event.composedPath()[0] === button) native.push({ event: "click", trusted: event.isTrusted });
      }, { capture: true, once: true });
      button.addEventListener("focus", (event) => {
        native.push({ event: "focus", trusted: event.isTrusted });
        canvas.dataset.nativeStepReveal = JSON.stringify(native);
        if (response === "removed position") canvas.layout = canvas.layout.filter(({ nodeId }) => nodeId !== "revise");
        else canvas.viewport = proposal;
      }, { once: true });
    }, { response, proposal });
    await reveal.click();
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    });
    expect(JSON.parse(await canvas.getAttribute("data-native-step-reveal") ?? "null") as unknown).toEqual([
      { event: "click", trusted: true }, { event: "focus", trusted: true },
    ]);
    expect(await requests(page), "the built Step reveal does not send a stale viewport request during its own focus").toEqual(initial);
    expect(await controlledState(canvas)).toEqual(response === "removed position"
      ? { ...original, layout: original.layout.filter(({ nodeId }) => nodeId !== "revise") } : { ...original, viewport: proposal });

    const expectedFocus = response === "removed position" ? { picker: true, node: null } : { picker: false, node: "revise" };
    const currentFocus = async () => ({ picker: await picker.evaluate((element) => element.matches(":focus")), node: await focusedId(page) });
    expect(await currentFocus()).toEqual(expectedFocus);
    if (response === "removed position") {
      await canvas.evaluate(async (element: OcelleWorkflowCanvas, { layout, proposal }) => {
        element.layout = layout;
        element.viewport = proposal;
        await element.updateComplete;
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
      }, { layout: original.layout, proposal });
    }
    expect(await currentFocus()).toEqual(expectedFocus);
    expect(await requests(page)).toEqual(initial);
    expect((await controlledState(canvas)).scroll).toEqual(original.scroll);
    expect(await finish()).toEqual(clean);
  });

  it("recovers focus to the visible named picker when the idle strict-CSP host clips the reveal button", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("ocelle-workflow-canvas");
    const reveal = page.getByRole("button", { name: /^Reveal\b/i });
    const picker = page.getByRole("combobox", { name: /^Step/i });
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      const pane = element.parentElement;
      const hostRoot = pane?.getRootNode();
      if (!(hostRoot instanceof ShadowRoot) || pane === null) throw new Error("The nested clip fixture is missing");
      element.graph = { nodes: element.graph.nodes.filter(({ id }) => id === "revise"), connections: [] };
      element.layout = [{ nodeId: "revise", x: 2000, y: 20 }];
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("#pane { inline-size: 440px; overflow: hidden; }");
      hostRoot.adoptedStyleSheets = [...hostRoot.adoptedStyleSheets, sheet];
      await element.updateComplete;
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const button = [...element.shadowRoot?.querySelectorAll("button") ?? []]
        .find((control) => control.textContent.trim() === "Reveal step");
      if (button === undefined) throw new Error("The reveal control is missing");
      const shift = pane.getBoundingClientRect().right - button.getBoundingClientRect().right + 15;
      sheet.insertRule(`#canvas.reveal-clipped { transform: translateX(${String(shift)}px); }`);
    });
    await reveal.focus();
    await page.keyboard.press("Enter");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    const recorded = await requests(page);
    expect(recorded).toMatchObject([{ type: viewport, detail: { viewport: {} } }]);
    const before = await canvas.evaluate((element: OcelleWorkflowCanvas) => ({
      viewport: element.viewport, scroll: element.parentElement?.scrollLeft,
      width: element.offsetWidth, height: element.offsetHeight,
    }));
    await canvas.evaluate((element) => { element.classList.add("reveal-clipped"); });
    expect(await canvas.evaluate((element) => {
      const clip = element.parentElement?.getBoundingClientRect();
      const button = [...element.shadowRoot?.querySelectorAll("button") ?? []]
        .find((control) => control.textContent.trim() === "Reveal step")?.getBoundingClientRect();
      const select = element.shadowRoot?.querySelector("select")?.getBoundingClientRect();
      return clip !== undefined && button !== undefined && select !== undefined
        && button.right > clip.right && select.left >= clip.left && select.right < clip.right;
    }), "the translated pane clips only the reveal button").toBe(true);
    await expect.poll(() => picker.evaluate((control) => control.matches(":focus")), {
      message: "the still-visible native picker takes focus without host interaction",
    }).toBe(true);
    expect(await canvas.evaluate((element: OcelleWorkflowCanvas) => ({
      viewport: element.viewport, scroll: element.parentElement?.scrollLeft,
      width: element.offsetWidth, height: element.offsetHeight,
    }))).toEqual(before);
    expect(await requests(page)).toEqual(recorded);
    expect(await finish()).toEqual(clean);
  });

  it("changes native focus eligibility after a host pane translates away and back without canvas inputs", async () => {
    const { page, finish } = await mount(true);
    const publish = page.getByRole("button", { name: /^Publish/ });
    await publish.focus();
    expect(await focusedId(page)).toBe("publish");

    await page.locator("#pane").evaluate((pane) => { pane.classList.add("moved"); });
    await expect.poll(() => publish.count()).toBe(0);
    expect(await focusedId(page)).not.toBe("publish");
    expect(await requests(page)).toEqual([]);

    await page.locator("#pane").evaluate((pane) => { pane.classList.remove("moved"); });
    await expect.poll(() => publish.count()).toBe(1);
    await publish.click();
    expect(await requests(page)).toEqual([{ type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it("excludes a paint-clipped action from native traversal and the accessibility tree", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await setUpPaintPane(canvas, true);
    const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const geometry = await publish.evaluate(async (button) => {
      const pane = document.getElementById("pane");
      if (pane === null) throw new Error("The paint containment fixture is missing its pane");
      const bounds = button.getBoundingClientRect();
      const intersectionRatio = await new Promise<number | undefined>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          observer.disconnect();
          resolve(entry?.intersectionRatio);
        });
        observer.observe(button);
      });
      return {
        belowPane: bounds.top > pane.getBoundingClientRect().bottom,
        intersectionRatio,
        overflow: getComputedStyle(pane).overflow,
      };
    });
    expect(geometry, "Chromium clips Publish even with visible overflow").toEqual({ belowPane: true, intersectionRatio: 0, overflow: "visible" });

    const review = page.getByRole("button", { name: /^Initial review/ });
    await review.focus();
    expect(await review.evaluate((button) => button.matches(":focus"))).toBe(true);
    await page.keyboard.press("ArrowRight");
    const traversed = await review.evaluate((button) => button.matches(":focus"));
    expect(await requests(page)).toEqual([]);
    await page.keyboard.press("Enter");
    const recorded = await requests(page);
    const accessibility = await canvas.ariaSnapshot();
    await publish.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    const focused = await review.evaluate((button) => button.matches(":focus"));
    const afterFocus = { recorded: await requests(page), diagnostics: await finish() };
    expect(accessibility).toMatch(/button "Initial review/);
    expect({ traversed, recorded, publishInTree: accessibility.includes('button "Publish'), focused },
      "paint-clipped Publish is unavailable to native traversal, activation, accessibility and direct focus")
      .toEqual({ traversed: true, recorded: [{ type: selection, detail: { nodeId: "review" } }], publishInTree: false, focused: true });
    expect(afterFocus).toEqual({ recorded, diagnostics: clean });
  });

  it("guards a trusted native activation when paint containment clips the action during capture", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await setUpPaintPane(canvas, false);
    const publish = page.getByRole("button", { name: /^Publish/ });
    await publish.focus();
    expect(await publish.evaluate((button) => button.matches(":focus"))).toBe(true);
    const before = await controlledState(canvas);
    await page.keyboard.press("Enter");
    const expected = [{ type: selection, detail: { nodeId: "publish" } }];
    expect(await requests(page)).toEqual(expected);

    await publish.evaluate((button) => {
      const node = (button.getRootNode() as ShadowRoot).host;
      const canvas = (node.getRootNode() as ShadowRoot).host;
      const pane = canvas.parentElement;
      const face = node.parentElement;
      if (pane === null || face === null) throw new Error("The paint containment fixture is missing its action wrapper");
      document.addEventListener("click", (event) => {
        pane.classList.add("paint-clipped");
        canvas.setAttribute("data-paint-input", JSON.stringify({
          trusted: event.isTrusted,
          nativeTarget: event.composedPath().includes(button),
          clipped: button.getBoundingClientRect().top > pane.getBoundingClientRect().bottom,
          inert: face.inert,
        }));
      }, { capture: true, once: true });
    });
    await page.keyboard.press("Enter");
    expect(JSON.parse(await canvas.getAttribute("data-paint-input") ?? "null") as unknown,
      "paint containment clips the trusted click target before the canvas makes it inert")
      .toEqual({ trusted: true, nativeTarget: true, clipped: true, inert: false });
    const recorded = await requests(page);
    const focused = await page.getByRole("button", { name: /^Initial review/ }).evaluate((button) => button.matches(":focus"));
    expect(await controlledState(canvas)).toEqual(before);
    const afterActivation = { available: await publish.count(), diagnostics: await finish() };
    expect(recorded, "activating the newly paint-clipped action adds no selection request").toEqual(expected);
    expect(afterActivation).toEqual({ available: 0, diagnostics: clean });
    expect(focused, "the visible native Review action recovers focus").toBe(true);
  });

  it("proposes and accepts a named reveal through a paint-containing host pane", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await setUpPaintPane(canvas, true);
    const picker = page.getByRole("combobox", { name: /^Step/i });
    const reveal = page.getByRole("button", { name: /^Reveal\b/i });
    const publish = page.getByRole("button", { name: /^Publish/ });
    expect(await picker.getByRole("option", { name: /^Publish/ }).count(), "the clipped step remains available by name").toBe(1);
    expect(await requests(page)).toEqual([]);
    const before = await controlledState(canvas);
    await picker.selectOption("publish");
    expect(await requests(page)).toEqual([]);
    const originalAction = await canvas.evaluateHandle((element: OcelleWorkflowCanvas) => {
      const nodes = element.shadowRoot?.querySelectorAll<OcelleWorkflowNode>("ocelle-workflow-node") ?? [];
      const node = [...nodes].find(({ nodeId }) => nodeId === "publish");
      const button = node?.shadowRoot?.querySelector("button");
      if (button == null) throw new Error("The paint containment fixture is missing the original Publish action");
      return button;
    });
    const { usable, center, proposed } = await measuredRevealProposal(canvas, originalAction);
    await reveal.focus();
    await page.keyboard.press("Enter");
    const recorded = await requests(page);
    const proposal = { type: viewport, detail: { viewport: proposed } };
    expect({
      recorded,
      revealFocused: await reveal.evaluate((button) => button.matches(":focus")),
      publishActions: await publish.count(),
    }, "the hidden destination issues one proposal centered in the visible map and keeps focus on Reveal")
      .toEqual({ recorded: [proposal], revealFocused: true, publishActions: 0 });
    expect(await controlledState(canvas)).toEqual(before);

    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, (recorded as [typeof proposal])[0].detail.viewport);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await publish.evaluate((button) => {
      const pane = document.getElementById("pane");
      if (pane === null) throw new Error("The paint containment fixture is missing its pane");
      const bounds = button.getBoundingClientRect();
      const clip = pane.getBoundingClientRect();
      return button.matches(":focus") && clip.left < bounds.left && bounds.right < clip.right
        && clip.top < bounds.top && bounds.bottom < clip.bottom;
    }), "acceptance exposes and focuses the actual native Publish action").toBe(true);
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: proposed });
    expect(await requests(page), "acceptance sends no follow-up request").toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await publish.evaluate((button, original) => button === original, originalAction),
      "the accepted proposal retains the original native action").toBe(true);
    const accepted = await publish.evaluate((button, clip) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      const outline = getComputedStyle(button);
      const outset = Number.parseFloat(outline.outlineWidth) + Number.parseFloat(outline.outlineOffset);
      return {
        center: { x: (left + right) / 2, y: (top + bottom) / 2 },
        contained: left - outset >= clip.left && top - outset >= clip.top && right + outset <= clip.right && bottom + outset <= clip.bottom,
      };
    }, usable);
    expect(accepted, "the full accepted outline fits the independently measured usable map").toEqual({ center, contained: true });
    expect(await builtPaintedFocus(page, publish), "all four edges of the original action's focus outline paint")
      .toEqual({ focused: true, painted: [true, true, true, true] });
    await originalAction.dispose();
    expect(await finish()).toEqual(clean);
  });

  it("excludes an inset-clipped action inside the pane box from native focus, selection and accessibility", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "inset");
    const nodes = canvas.locator("ocelle-workflow-node");
    const review = nodes.nth(0).locator("button");
    const publish = nodes.nth(1).locator("button");
    expect(await observeClipping(publish), "Chromium clips Publish inside the pane border box").toEqual({
      intersectionRatio: 0, hasPaneBox: true, insidePaneBox: true,
    });

    await page.getByRole("button", { name: /^Reveal / }).focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("review");
    await page.keyboard.press("ArrowRight");
    const afterArrow = await focusedId(page);
    const navigationRequests = await requests(page);
    await page.keyboard.press("Enter");
    const selectionRequests = await requests(page);
    const actionNames = await canvasActionNames(page);
    await review.focus();
    await publish.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    expect({
      actionNames, afterArrow, navigationRequests, selectionRequests,
      afterDirectFocus: await focusedId(page),
      finalRequests: await requests(page),
      diagnostics: await finish(),
    }).toEqual({
      actionNames: ["Initial review"], afterArrow: "review", navigationRequests: [], selectionRequests: [{ type: selection, detail: { nodeId: "review" } }],
      afterDirectFocus: "review",
      finalRequests: [{ type: selection, detail: { nodeId: "review" } }], diagnostics: clean,
    });
  });

  it("guards a trusted native click when an inset clips the action during capture", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "inset", false);
    const publish = page.getByRole("button", { name: /^Publish/ });
    await page.getByRole("button", { name: /^Reveal / }).focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("publish");
    await page.keyboard.press("Enter");
    const expected = [{ type: selection, detail: { nodeId: "publish" } }];
    expect(await requests(page)).toEqual(expected);
    const before = await controlledState(canvas);
    await publish.evaluate(async (button) => {
      const node = (button.getRootNode() as ShadowRoot).host;
      const canvas = (node.getRootNode() as ShadowRoot).host;
      const root = button.getRootNode() as ShadowRoot;
      const pane = canvas.parentElement;
      const face = node.parentElement;
      if (pane === null || face === null) throw new Error("The inset fixture is missing its action wrapper");
      let lastObservedRatio: number | undefined;
      await new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          lastObservedRatio = entry?.intersectionRatio;
          resolve();
        });
        observer.observe(button);
        document.addEventListener("click", (event) => {
          const bounds = button.getBoundingClientRect();
          const x = (bounds.left + bounds.right) / 2;
          const y = (bounds.top + bounds.bottom) / 2;
          const hitBefore = root.elementFromPoint(x, y) === button;
          pane.classList.add("clipped");
          canvas.setAttribute("data-inset-input", JSON.stringify({
            trusted: event.isTrusted,
            nativeTarget: event.composedPath().includes(button),
            hitBefore,
            hitAfter: root.elementFromPoint(x, y) === button,
            lastObservedRatio,
            inert: face.inert,
          }));
          observer.disconnect();
        }, { capture: true, once: true });
      });
    });

    await page.keyboard.press("Enter");
    expect(JSON.parse(await canvas.getAttribute("data-inset-input") ?? "null") as unknown,
      "capture changes the native hit test before inert or a new observer result").toEqual({
      trusted: true, nativeTarget: true, hitBefore: true, hitAfter: false, lastObservedRatio: 1, inert: false,
    });
    expect(await controlledState(canvas)).toEqual(before);
    expect({
      recorded: await requests(page), focused: await focusedId(page), exposedActions: await publish.count(), diagnostics: await finish(),
    }, "the clipped click is suppressed and native focus returns to Review")
      .toEqual({ recorded: expected, focused: "review", exposedActions: 0, diagnostics: clean });
  });

  it.each([
    { mode: "inset", bottomInset: { fraction: 0, pixels: 220 }, insidePaneBox: true },
    { mode: "calculated", bottomInset: { fraction: 0.5, pixels: -2.5 }, insidePaneBox: true },
    { mode: "overflow", bottomInset: null, insidePaneBox: false },
  ] as const)("keeps named Reveal focused until the host reveals the same native action through $mode clipping", async ({ mode, bottomInset, insidePaneBox }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const action = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const nativeAction = await action.elementHandle();
    expect(await observeClipping(action)).toEqual({ intersectionRatio: 0, hasPaneBox: true, insidePaneBox });
    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: /^Reveal / });
    expect(await picker.getByRole("option", { name: "Publish" }).count()).toBe(1);
    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await requests(page)).toEqual([]);
    const before = await controlledState(canvas);
    const { proposed } = await measuredRevealProposal(canvas, nativeAction,
      bottomInset === null ? { kind: "client" } : { kind: "box", bottomInset });
    await page.keyboard.press("Enter");

    const proposal = { type: viewport, detail: { viewport: proposed } };
    expect(await controlledState(canvas)).toEqual(before);
    expect({
      recorded: await requests(page),
      revealFocused: await reveal.evaluate((button) => button.matches(":focus")),
      actions: await page.getByRole("button", { name: /^Publish/ }).count(),
    }, "the withheld proposal keeps focus on visible Reveal").toEqual({
      recorded: [proposal], revealFocused: true, actions: 0,
    });

    const stillClipped = { ...before.viewport, y: 5 };
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, stillClipped);
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await requests(page)).toEqual([proposal]);
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, proposed);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await nativeAction.evaluate((button) => button.isConnected && button.matches(":focus")),
      "the host's accepted proposal focuses the original native action").toBe(true);
    expect(await observeClipping(action)).toEqual({ intersectionRatio: 1, hasPaneBox: true, insidePaneBox: true });
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: proposed });
    expect(await requests(page)).toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it.each([
    "margin-box", "rounded",
  ] as const)("excludes an action clipped by %s from native focus, selection and accessibility", async (mode) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const nodes = canvas.locator("ocelle-workflow-node");
    const review = nodes.nth(0).locator("button");
    const publish = nodes.nth(1).locator("button");
    expect(await observeClipping(publish), "Chromium clips Publish inside the pane border box").toEqual({
      intersectionRatio: 0, hasPaneBox: true, insidePaneBox: true,
    });

    await page.getByRole("button", { name: /^Reveal / }).focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("review");
    await page.keyboard.press("ArrowRight");
    const afterArrow = await focusedId(page);
    const navigationRequests = await requests(page);
    await page.keyboard.press("Enter");
    const selectionRequests = await requests(page);
    const actionNames = await canvasActionNames(page);
    await review.focus();
    await publish.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    expect({
      actionNames, afterArrow, navigationRequests, selectionRequests,
      afterDirectFocus: await focusedId(page),
      finalRequests: await requests(page),
      diagnostics: await finish(),
    }, "the clip restricts native traversal, activation, and accessibility").toEqual({
      actionNames: ["Initial review"], afterArrow: "review", navigationRequests: [], selectionRequests: [{ type: selection, detail: { nodeId: "review" } }],
      afterDirectFocus: "review",
      finalRequests: [{ type: selection, detail: { nodeId: "review" } }], diagnostics: clean,
    });
  });

  it.each([
    { mode: "margin-box" },
    { mode: "rounded" },
  ] as const)("proposes a named reveal through $mode and waits for host exposure", async ({ mode }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const action = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const nativeAction = await action.elementHandle();
    expect(await observeClipping(action)).toEqual({ intersectionRatio: 0, hasPaneBox: true, insidePaneBox: true });
    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: /^Reveal / });
    expect(await picker.getByRole("option", { name: "Publish" }).count()).toBe(1);
    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await requests(page)).toEqual([]);
    const before = await controlledState(canvas);
    const { proposed } = await measuredRevealProposal(canvas, nativeAction, {
      kind: "box", bottomInset: { fraction: 0, pixels: 220 }, ...(mode === "margin-box" ? { margin: true } : {}),
    });
    await page.keyboard.press("Enter");

    const proposal = { type: viewport, detail: { viewport: proposed } };
    expect(await controlledState(canvas)).toEqual(before);
    expect({
      recorded: await requests(page),
      revealFocused: await reveal.evaluate((button) => button.matches(":focus")),
      actions: await page.getByRole("button", { name: /^Publish/ }).count(),
    }, "named Reveal requests exactly one viewport and holds focus while clipped").toEqual({
      recorded: [proposal], revealFocused: true, actions: 0,
    });

    const stillClipped = { ...before.viewport, y: 5 };
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, stillClipped);
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await requests(page)).toEqual([proposal]);
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, proposed);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await nativeAction.evaluate((button) => button.isConnected && button.matches(":focus")),
      "the host's accepted proposal focuses the original native action").toBe(true);
    expect(await observeClipping(action)).toEqual({ intersectionRatio: 1, hasPaneBox: true, insidePaneBox: true });
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: proposed });
    expect(await requests(page)).toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it.each([
    { mode: "margin-box", hits: [false, false, false, false, false, false] },
    { mode: "rounded", hits: [false, false, false, false, false, false] },
    { mode: "corner", hits: [true, true, true, true, false, true] },
  ] as const)("guards the native action when a $mode clip takes effect during capture", async ({ mode, hits }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode, false);
    const rawAction = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const publish = page.getByRole("button", { name: /^Publish/ });
    await page.getByRole("button", { name: /^Reveal / }).focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("publish");
    await page.keyboard.press("Enter");
    const accepted = [{ type: selection, detail: { nodeId: "publish" } }];
    expect(await requests(page)).toEqual(accepted);
    await rawAction.evaluate(async (button) => {
      const root = button.getRootNode() as ShadowRoot;
      const canvas = (root.host.getRootNode() as ShadowRoot).host;
      const pane = canvas.parentElement;
      if (pane === null) throw new Error("The corner fixture is missing its pane");
      let ratio: number | undefined;
      await new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => { ratio = entry?.intersectionRatio; resolve(); });
        observer.observe(button);
        document.addEventListener("click", (event) => {
          const { left, right, top, bottom } = button.getBoundingClientRect();
          const midX = (left + right) / 2;
          const points: readonly (readonly [number, number])[] = [[midX, (top + bottom) / 2], [left + 4, top + 4], [right - 4, top + 4],
            [left + 4, bottom - 4], [right - 4, bottom - 4], [midX, top + 10]];
          const hits = () => points.map(([x, y]) => root.elementFromPoint(x, y) === button);
          const open = hits();
          pane.classList.add("clipped");
          canvas.setAttribute("data-live-clip", JSON.stringify({
            trusted: event.isTrusted, nativeTarget: event.composedPath().includes(button), ratio, open, clipped: hits(),
          }));
          observer.disconnect();
        }, { capture: true, once: true });
      });
    });

    await page.keyboard.press("Enter");
    expect(JSON.parse(await canvas.getAttribute("data-live-clip") ?? "null") as unknown).toEqual({
      trusted: true, nativeTarget: true, ratio: 1, open: [true, true, true, true, true, true], clipped: hits,
    });
    expect({
      recorded: await requests(page),
      publishedFocused: await focusedId(page) === "publish",
      available: await publish.count(),
      inTree: (await canvasActionNames(page)).includes("Publish"),
      diagnostics: await finish(),
    }).toEqual({ recorded: accepted, publishedFocused: false, available: 0, inTree: false, diagnostics: clean });
  });

  it("updates idle native focus and accessibility after the host clips only a rounded corner", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "corner", false);
    const publish = page.getByRole("button", { name: "Publish", exact: true });
    await publish.focus();
    expect(await focusedId(page)).toBe("publish");
    const before = await publish.boundingBox();
    await page.locator("#pane").evaluate(async (pane) => {
      pane.classList.add("clipped");
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const rawAction = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    expect(await rawAction.boundingBox(), "the host leaves the action's laid-out rectangle unchanged").toEqual(before);
    expect(await observeClipping(rawAction), "the intersection rectangle still contains the entire action").toEqual({
      intersectionRatio: 1, hasPaneBox: true, insidePaneBox: true,
    });
    expect({
      names: await canvasActionNames(page), focused: await focusedId(page), recorded: await requests(page), diagnostics: await finish(),
    }).toEqual({ names: ["Initial review"], focused: "review", recorded: [], diagnostics: clean });
  });

  it("focuses the original rounded-clipped action on the same trusted Reveal that opens the pane", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "rounded");
    const action = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const reveal = page.getByRole("button", { name: /^Reveal / });
    const nativeAction = await action.elementHandle();
    expect(await observeClipping(action)).toEqual({ intersectionRatio: 0, hasPaneBox: true, insidePaneBox: true });
    await page.getByRole("combobox", { name: "Step" }).selectOption("publish");
    await reveal.focus();
    await action.evaluate((button) => {
      const root = button.getRootNode() as ShadowRoot;
      const face = root.host.parentElement;
      const canvas = (root.host.getRootNode() as ShadowRoot).host;
      const pane = canvas.parentElement;
      if (face === null || pane === null) throw new Error("The rounded fixture is missing its action wrapper");
      document.addEventListener("click", (event) => {
        const { left, right, top, bottom } = button.getBoundingClientRect();
        const hit = () => root.elementFromPoint((left + right) / 2, (top + bottom) / 2) === button;
        const before = hit();
        pane.classList.add("reopened");
        canvas.setAttribute("data-live-clip", JSON.stringify({ trusted: event.isTrusted, inert: face.inert, before, after: hit() }));
      }, { capture: true, once: true });
    });
    expect(await requests(page)).toEqual([]);
    await page.keyboard.press("Enter");
    expect({
      beforeCanvas: JSON.parse(await canvas.getAttribute("data-live-clip") ?? "null") as unknown,
      focused: await nativeAction.evaluate((button) => button.matches(":focus")),
      recorded: await requests(page),
      diagnostics: await finish(),
    }).toEqual({
      beforeCanvas: { trusted: true, inert: true, before: false, after: false },
      focused: true, recorded: [], diagnostics: clean,
    });
  });

  it("keeps Review available while a polygon notch blocks a trusted Publish click", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "notched", false);
    const publish = page.getByRole("button", { name: "Publish", exact: true });
    await page.getByRole("button", { name: /^Reveal / }).focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("publish");
    await page.keyboard.press("Enter");
    const publishRequest = { type: selection, detail: { nodeId: "publish" } };
    expect(await requests(page)).toEqual([publishRequest]);
    expect(await observeClipping(publish)).toEqual({ intersectionRatio: 1, hasPaneBox: true, insidePaneBox: true });

    await publish.evaluate((button) => {
      const root = button.getRootNode() as ShadowRoot;
      const canvas = (root.host.getRootNode() as ShadowRoot).host;
      const pane = canvas.parentElement;
      if (pane === null) throw new Error("The polygon fixture is missing its pane");
      document.addEventListener("click", (event) => {
        const { left, right, top, bottom } = button.getBoundingClientRect();
        const middle = (left + right) / 2;
        const points: readonly (readonly [number, number])[] = [
          [middle, (top + bottom) / 2], [left + 4, top + 4], [right - 4, top + 4],
          [left + 4, bottom - 4], [right - 4, bottom - 4], [middle, top + 10],
        ];
        pane.classList.add("clipped");
        canvas.setAttribute("data-polygon-input", JSON.stringify({
          trusted: event.isTrusted, nativeTarget: event.composedPath().includes(button),
          hits: points.map(([x, y]) => button.contains(root.elementFromPoint(x, y))),
        }));
      }, { capture: true, once: true });
    });

    await page.keyboard.press("Enter");
    expect(JSON.parse(await canvas.getAttribute("data-polygon-input") ?? "null") as unknown).toEqual({
      trusted: true, nativeTarget: true, hits: [true, true, true, true, true, false],
    });
    const afterCapture = await requests(page);
    const recovered = await focusedId(page);
    await page.keyboard.press("ArrowRight");
    const afterArrow = await focusedId(page);
    const afterNavigation = await requests(page);
    await page.keyboard.press("Enter");
    expect({
      afterCapture, recovered, afterArrow, afterNavigation,
      names: await canvasActionNames(page), recorded: await requests(page), diagnostics: await finish(),
    }, "the notch excludes only Publish and the next native Enter selects Review").toEqual({
      afterCapture: [publishRequest], recovered: "review", afterArrow: "review",
      afterNavigation: [publishRequest], names: ["Initial review"],
      recorded: [publishRequest, { type: selection, detail: { nodeId: "review" } }], diagnostics: clean,
    });
  });

  it("proposes a named reveal for a notched action and focuses it after acceptance clears the contour", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "notched");
    const nativeAction = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const handle = await nativeAction.elementHandle();
    expect(await observeClipping(nativeAction)).toEqual({ intersectionRatio: 1, hasPaneBox: true, insidePaneBox: true });

    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: /^Reveal / });
    expect(await picker.getByRole("option", { name: "Publish" }).count()).toBe(1);
    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await requests(page)).toEqual([]);
    const before = await controlledState(canvas);
    const { proposed } = await measuredRevealProposal(canvas, handle, { kind: "box" });
    await page.keyboard.press("Enter");

    const proposal = { type: viewport, detail: { viewport: proposed } };
    expect({
      recorded: await requests(page), names: await canvasActionNames(page),
      focused: await reveal.evaluate((button) => button.matches(":focus")),
      state: await controlledState(canvas),
    }, "the browser-painted notch requires one proposal and retains visible Reveal focus").toEqual({
      recorded: [proposal], names: ["Initial review"], focused: true, state: before,
    });
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, proposed);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await handle.evaluate((button) => button.isConnected && button.matches(":focus"))).toBe(true);
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: proposed });
    expect(await requests(page)).toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it.each([
    { mode: "transformed-notch", ratio: 1 },
    { mode: "ellipse", ratio: 0 },
    { mode: "circle", ratio: 0 },
  ] as const)("keeps the action clipped by $mode out of native traversal and selection", async ({ mode, ratio }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const reveal = page.getByRole("button", { name: "Reveal step" });
    expect(await observeClipping(publish)).toEqual({ intersectionRatio: ratio, hasPaneBox: true, insidePaneBox: true });
    const before = await controlledState(canvas);
    await reveal.focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("review");
    await page.keyboard.press("ArrowRight");
    const afterArrow = await focusedId(page);
    expect(await requests(page)).toEqual([]);
    await page.keyboard.press("Enter");

    expect({
      afterArrow, actualFocus: await focusedId(page), names: await canvasActionNames(page),
      recorded: await requests(page), state: await controlledState(canvas), diagnostics: await finish(),
    }, "native traversal and selection use the browser-painted clip").toEqual({
      afterArrow: "review", actualFocus: "review", names: ["Initial review"],
      recorded: [{ type: selection, detail: { nodeId: "review" } }], state: before, diagnostics: clean,
    });
  });

  it.each([
    { mode: "transformed-notch", ratio: 1, pane: { kind: "box" } },
    { mode: "ellipse", ratio: 0, pane: { kind: "ellipse", ellipse: revealFixtures.ellipse } },
    { mode: "circle", ratio: 0, pane: { kind: "ellipse", ellipse: revealFixtures.circle } },
  ] as const)("proposes a usable $mode reveal and awaits the host before focusing Publish", async ({ mode, ratio, pane }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const original = await publish.elementHandle();
    const reveal = page.getByRole("button", { name: "Reveal step" });
    expect(await observeClipping(publish)).toEqual({ intersectionRatio: ratio, hasPaneBox: true, insidePaneBox: true });
    const before = await controlledState(canvas);
    const picker = page.getByRole("combobox", { name: "Step" });
    expect(await picker.getByRole("option", { name: "Publish" }).count()).toBe(1);
    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await requests(page)).toEqual([]);
    const { proposed } = await measuredRevealProposal(canvas, original, pane);
    await page.keyboard.press("Enter");

    const proposal = { type: viewport, detail: { viewport: proposed } };
    expect({
      recorded: await requests(page), focused: await reveal.evaluate((button) => button.matches(":focus")),
      names: await canvasActionNames(page), state: await controlledState(canvas),
    }, "Reveal requests one actually usable viewport while the host owns focus handoff").toEqual({
      recorded: [proposal], focused: true, names: ["Initial review"], state: before,
    });
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, proposed);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await original.evaluate((button) => button.isConnected && button.matches(":focus"))).toBe(true);
    expect(await observeClipping(publish)).toEqual({ intersectionRatio: 1, hasPaneBox: true, insidePaneBox: true });
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: proposed });
    expect(await requests(page)).toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it("reveals Publish into the C-shaped pane when no map action is initially visible", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, "c-shaped");
    const original = await canvas.locator("ocelle-workflow-node").nth(1).locator("button").elementHandle();
    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: "Reveal step" });
    const before = await controlledState(canvas);
    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await canvasActionNames(page)).toEqual([]);
    expect(await requests(page)).toEqual([]);
    const { proposed } = await measuredRevealProposal(canvas, original, { kind: "box", topInset: revealFixtures.lowerArmTop });
    await page.keyboard.press("Enter");

    const proposal = { type: viewport, detail: { viewport: proposed } };
    const issued = await requests(page);
    expect(issued, "the one named Reveal proposal uses the exposed lower arm").toEqual([proposal]);
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await controlledState(canvas)).toEqual(before);
    const accepted = (issued as [typeof proposal])[0].detail.viewport;
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, accepted);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await original.evaluate((button) => button.isConnected && button.matches(":focus"))).toBe(true);
    expect(await canvasActionNames(page)).toEqual(["Publish"]);
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: accepted });
    expect(await requests(page)).toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it("pans the built canvas background with one trusted viewport request", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    const map = canvas.locator("svg.map");
    const state = await controlledState(canvas);
    const box = await map.boundingBox();
    if (box === null) throw new Error("Map is not rendered");
    const down = { x: box.x + box.width - 50, y: box.y + box.height - 75 };
    await page.mouse.move(down.x, down.y);
    await page.mouse.down();
    await page.mouse.move(down.x - 36, down.y + 28);
    await page.mouse.up();
    expect(await requests(page), "trusted background pan emits one exact viewport proposal").toEqual([
      { type: viewport, detail: { viewport: { x: -36, y: 28, scale: 1 } } },
    ]);
    expect(await controlledState(canvas)).toEqual(state);
    expect(await finish()).toEqual(clean);
  });

  it("clears the built move preview on a nested shadow pane scroll before pointer release", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      const root = element.getRootNode();
      if (!(root instanceof ShadowRoot)) throw new Error("Nested pane is missing");
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("#pane { block-size: 330px; }");
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      element.viewport = { x: 18, y: 24, scale: 2 };
      element.layout = [{ nodeId: "review", x: 25, y: 35 }, { nodeId: "publish", x: 135, y: 35 }, { nodeId: "revise", x: 245, y: 35 }];
      await element.updateComplete;
    });
    const handle = canvas.locator('svg.map rect.move-handle[data-node-id="publish"]');
    expect(await handle.count(), "the built canvas supplies a native browser hit target for a positioned step").toBe(1);
    const box = await handle.boundingBox();
    if (box === null) throw new Error("Move handle is not rendered");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const orig = canvas.locator("foreignObject").nth(1);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y - 20);
    await expect.poll(() => orig.getAttribute("x")).toBe("328");
    expect(await orig.getAttribute("y")).toBe("74");
    expect(await requests(page)).toEqual([]);

    await canvas.evaluate((element) => {
      if (element.parentElement !== null) element.parentElement.scrollTop = 28;
    });
    await expect.poll(() => orig.getAttribute("x")).toBe("288");
    expect(await orig.getAttribute("y")).toBe("94");
    expect((await controlledState(canvas)).scroll).toEqual([0, 28]);
    expect(await requests(page)).toEqual([]);
    await page.mouse.up();
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
    await page.context().close();
    await assertBuiltMoveHandleOverlap();
  });

  it.each([
    { mode: "high-ellipse", shape: "ellipse", curve: revealFixtures.highEllipse },
    { mode: "high-circle", shape: "circle", curve: revealFixtures.highCircle },
  ] as const)("reveals the original Publish action through the translated $shape's exposed cap", async ({ mode, curve }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const original = await publish.elementHandle();
    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: "Reveal step" });
    const before = await controlledState(canvas);
    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await canvasActionNames(page)).toEqual([]);
    expect(await requests(page)).toEqual([]);
    const { usable, center, cap, proposed } = await measuredRevealProposal(canvas, original, { kind: "cap", cap: curve });
    if (cap === null) throw new Error("The translated fixture must expose a measured cap");
    await page.keyboard.press("Enter");

    const proposal = { type: viewport, detail: { viewport: proposed } };
    const issued = await requests(page);
    expect(issued, "the single rounded clip proposal fits the exposed map cap").toEqual([proposal]);
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await controlledState(canvas)).toEqual(before);
    const accepted = (issued as [typeof proposal])[0].detail.viewport;
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
      element.viewport = accepted;
      await element.updateComplete;
    }, accepted);
    await expect.poll(() => focusedId(page)).toBe("publish");
    expect(await original.evaluate((button) => button.isConnected && button.matches(":focus"))).toBe(true);
    const acceptedOutline = await original.evaluate((button, { cap, usable }) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      const outline = getComputedStyle(button);
      const inset = Number.parseFloat(outline.outlineWidth) + Number.parseFloat(outline.outlineOffset);
      const corners = [left - inset, right + inset].flatMap((x) => [top - inset, bottom + inset].map((y) => ({ x, y })));
      return {
        center: { x: (left + right) / 2, y: (top + bottom) / 2 },
        contained: corners.every(({ x, y }) => x >= usable.left && x <= usable.right && y >= usable.top && y <= usable.bottom &&
          ((x - cap.x) / cap.radiusX) ** 2 + ((y - cap.y) / cap.radiusY) ** 2 <= 1),
      };
    }, { cap, usable });
    expect(acceptedOutline, "the full outline of the accepted action fits the measured translated cap").toEqual({ center, contained: true });
    expect(await builtPaintedFocus(page, publish), "the original native action paints all four focus edges in the cap")
      .toEqual({ focused: true, painted: [true, true, true, true] });
    expect(await canvasActionNames(page)).toEqual(["Publish"]);
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: accepted });
    expect(await requests(page)).toEqual([proposal]);
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([proposal, { type: selection, detail: { nodeId: "publish" } }]);
    expect(await finish()).toEqual(clean);
  });

  it.each([
    { mode: "transformed-notch", hits: [true, true, true, true, true, false], namedHits: [true, true], names: ["Initial review"], focus: "review", reveal: false },
    { mode: "ellipse", hits: [false, false, false, false, false, false], namedHits: [true, true], names: ["Initial review"], focus: "review", reveal: false },
    { mode: "circle", hits: [false, false, false, false, false, false], namedHits: [true, true], names: ["Initial review"], focus: "review", reveal: false },
    { mode: "fallback-notch", hits: [false, false, false, false, false, false], namedHits: [false, true], names: [], focus: null, reveal: true },
  ] as const)("uses the live $mode clip for a trusted click and its focus recovery", async (scenario) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, scenario.mode, false);
    const publish = page.getByRole("button", { name: "Publish", exact: true });
    const reveal = page.getByRole("button", { name: "Reveal step" });
    await reveal.focus();
    await page.keyboard.press("Tab");
    expect(await focusedId(page)).toBe("publish");
    expect(await requests(page)).toEqual([]);
    const before = await controlledState(canvas);
    await watchRoundFiveCapture(publish, scenario.mode === "fallback-notch");
    await page.keyboard.press("Enter");
    expect(JSON.parse(await canvas.getAttribute("data-round-five-input") ?? "null") as unknown).toEqual({
      trusted: true, native: true, observed: 1, before: [true, true, true, true, true, true],
      after: scenario.hits, namedHits: scenario.namedHits,
    });

    expect({
      focus: await focusedId(page), reveal: await reveal.evaluate((button) => button.matches(":focus")),
      names: await canvasActionNames(page), recorded: await requests(page),
      state: await controlledState(canvas), diagnostics: await finish(),
    }, "the stale observer cannot admit a clipped action or a clipped named fallback").toEqual({
      focus: scenario.focus, reveal: scenario.reveal, names: scenario.names, recorded: [], state: before, diagnostics: clean,
    });
  });

  it.each([
    { mode: "ordinary", hasPaneBox: true },
    { mode: "contents", hasPaneBox: false },
  ] as const)("keeps the $mode pane's visible actions in the native Tab, accessibility and local reveal paths", async ({ mode, hasPaneBox }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await setUpClippingPane(canvas, mode);
    const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    expect(await observeClipping(publish)).toEqual({ intersectionRatio: 1, hasPaneBox, insidePaneBox: hasPaneBox });
    const actionNames = await canvasActionNames(page);
    const picker = page.getByRole("combobox", { name: "Step" });
    const reveal = page.getByRole("button", { name: /^Reveal / });
    const after = page.getByRole("button", { name: "After canvas" });
    const followPublish = canvas.getByRole("button", { name: /^Follow Publish / });
    const followRevise = canvas.getByRole("button", { name: /^Follow Revise / });
    const dock = canvas.getByRole("group", { name: zoomDockName, exact: true });
    const fit = dock.getByRole("button", { name: "Fit", exact: true });
    expect(await dock.getByRole("button").allTextContents()).toEqual(["Zoom out", "Fit", "Zoom in"]);
    const tabThroughDock = async (key: "Tab" | "Shift+Tab") => {
      const fitDisabled = await fit.evaluate((button) => {
        if (!(button instanceof HTMLButtonElement)) throw new Error("Fit must be a native button");
        return button.disabled;
      });
      const names = fitDisabled ? ["Zoom out", "Zoom in"] : ["Zoom out", "Fit", "Zoom in"];
      for (const name of key === "Tab" ? names : names.reverse()) {
        await page.keyboard.press(key);
        const control = dock.getByRole("button", { name, exact: true });
        expect(await control.evaluate((button) => button.matches(":focus")), `${key} reaches ${name} in the dock`).toBe(true);
      }
    };

    await reveal.focus();
    await page.keyboard.press("Tab");
    const forwardEntry = await focusedId(page);
    await page.keyboard.press("Tab");
    expect(await followPublish.evaluate((button) => button.matches(":focus"))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await followRevise.evaluate((button) => button.matches(":focus"))).toBe(true);
    await tabThroughDock("Tab");
    await page.keyboard.press("Tab");
    const tabExits = await after.evaluate((button) => button.matches(":focus"));
    await after.focus();
    await tabThroughDock("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    expect(await followRevise.evaluate((button) => button.matches(":focus"))).toBe(true);
    await page.keyboard.press("Shift+Tab");
    expect(await followPublish.evaluate((button) => button.matches(":focus"))).toBe(true);
    await page.keyboard.press("Shift+Tab");
    const backwardEntry = await focusedId(page);
    await page.keyboard.press("ArrowRight");
    const afterArrow = await focusedId(page);
    const navigationRequests = await requests(page);
    await page.keyboard.press("Enter");
    const recorded = await requests(page);

    await picker.selectOption("publish");
    await picker.focus();
    await page.keyboard.press("Tab");
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    const before = await controlledState(canvas);
    await page.keyboard.press("Enter");
    expect(await controlledState(canvas)).toEqual(before);
    const expected = [{ type: selection, detail: { nodeId: "publish" } }];
    expect({
      actionNames,
      forwardEntry, tabExits, backwardEntry, afterArrow, navigationRequests, recorded,
      revealed: await publish.evaluate((button) => button.matches(":focus")),
      finalRequests: await requests(page), diagnostics: await finish(),
    }).toEqual({
      actionNames: ["Initial review", "Publish"],
      forwardEntry: "review", tabExits: true, backwardEntry: "review", afterArrow: "publish", navigationRequests: [], recorded: expected,
      revealed: true, finalRequests: expected, diagnostics: clean,
    });
  });

  it.each([
    { input: "ArrowLeft", eventType: "keydown" },
    { input: "Enter on Reveal step", eventType: "click" },
  ] as const)("focuses a newly exposed Review on the first trusted $input before observers deliver", async ({ input, eventType }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("ocelle-workflow-canvas");
    const review = page.getByRole("button", { name: /^Initial review/ });
    const initiator = page.getByRole("button", { name: eventType === "keydown" ? /^Publish/ : /^Reveal\b/i });
    await expect.poll(() => review.count()).toBe(1);
    await watchRestoredAction(canvas, eventType);
    await expect.poll(() => review.count(), { message: "the clipped Review is unavailable before input" }).toBe(0);
    await initiator.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    expect(await initiator.evaluate((button) => button.matches(":focus"))).toBe(true);
    const before = await controlledState(canvas);
    expect(before.scroll).toEqual([0, 4]);

    await page.keyboard.press(eventType === "keydown" ? "ArrowLeft" : "Enter");
    expect(JSON.parse(await canvas.getAttribute("data-restore-input") ?? "null") as unknown, `the trusted ${input} exposes Review while its wrapper is still inert`)
      .toEqual({ trusted: true, clipped: true, exposed: true, inert: true });
    await expect.poll(() => review.count()).toBe(1);
    expect(await controlledState(canvas)).toEqual(before);
    expect(await requests(page), "an already exposed target needs zero canvas requests").toEqual([]);
    const focused = await review.evaluate((button) => button.matches(":focus"));
    expect(await finish()).toEqual(clean);
    expect(focused, `the same trusted ${input} focuses the newly exposed native action`).toBe(true);
  });

  it.each([
    { destination: "the visible Step picker", external: false, keepPublish: false },
    { destination: "the host's external button", external: true, keepPublish: false },
    { destination: "the still-enabled Reveal button", external: false, keepPublish: true },
  ])("keeps focus on $destination when the host removes the pending reveal target", async ({ destination, external, keepPublish }) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("ocelle-workflow-canvas");
    const reveal = page.getByRole("button", { name: /^Reveal\b/i });
    const picker = page.getByRole("combobox", { name: /^Step/i });
    const externalButton = page.getByRole("button", { name: "After canvas" });
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, keepSuccessor) => {
      const pane = element.parentElement;
      const root = pane?.getRootNode();
      if (!(root instanceof ShadowRoot) || pane === null) throw new Error("The nested reveal fixture is missing");
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("#pane { block-size: 390px; }");
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      element.graph = { nodes: element.graph.nodes.filter(({ id }) => id === "review" || (keepSuccessor && id === "publish")), connections: [] };
      element.layout = [{ nodeId: "review", x: 2000, y: 20 }, { nodeId: "publish", x: 321, y: 20 }];
      await element.updateComplete;
      await document.fonts.ready;
      pane.scrollTop = 3;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, keepPublish);
    expect(await canvasControlOutlinePaints(picker), "the prospective Step outline is inside the scrolled pane").toBe(true);
    await reveal.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    expect(await reveal.evaluate((button) => button.matches(":focus") && !button.matches(":disabled")), "Reveal is focused and enabled before the native request").toBe(true);
    await page.keyboard.press("Enter");
    expect(await reveal.evaluate((button) => button.matches(":focus") && !button.matches(":disabled")), "the focused Reveal stays enabled when the host withholds its viewport").toBe(true);
    const before = await controlledState(canvas);
    expect(before.scroll).toEqual([0, 3]);
    const recorded = await requests(page);
    expect(recorded, "the pending reveal has exactly one viewport proposal").toMatchObject([{ type: viewport, detail: { viewport: { scale: 1 } } }]);
    if (external) await externalButton.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });

    const remaining = { nodes: before.graph.nodes.filter(({ id }) => keepPublish && id === "publish"), connections: [] };
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, graph) => {
      element.graph = graph;
      await element.updateComplete;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, remaining);
    const focusTarget = external ? externalButton : keepPublish ? reveal : picker;
    const [revealDisabled, pickerVisible, focused] = await Promise.all([
      reveal.isDisabled(),
      picker.isVisible(),
      focusTarget.evaluate((control) => control.matches(":focus")),
    ]);
    expect(revealDisabled).toBe(!keepPublish);
    expect(pickerVisible).toBe(true);
    expect(await controlledState(canvas)).toEqual({ ...before, graph: remaining });
    expect(await requests(page), "target removal emits no additional request").toEqual(recorded);
    expect(await finish()).toEqual(clean);
    expect(focused, `${destination} owns focus after the pending target is removed`).toBe(true);
  });

  it("draws the compact glyph from the isolated installed node entry under strict CSP", async () => {
    if (served === undefined || browser === undefined) throw new Error("The strict-CSP standalone node fixture did not start");
    const { page, finish } = await visit(browser, served.origin, "workflow-canvas-mixed.html", ["workflow-node-bundle.js"]);
    openPage = page;
    await loadStandaloneNode(page);
    await page.evaluate(async () => {
      const template = document.querySelector<HTMLTemplateElement>("#standalone-compact-fixture");
      if (template == null) throw new Error("the isolated compact fixture must be present");
      const node = document.importNode(template.content, true).querySelector<OcelleWorkflowNode>("ocelle-workflow-node");
      if (node == null) throw new Error("the isolated node host must be present");
      document.body.append(node);
      node.outcomes = ["Accepted"];
      await node.updateComplete;
      await document.fonts.ready;
    });
    const geometry = async (direction: "ltr" | "rtl") => page.locator("#standalone-compact").evaluate((node, dir) => {
      node.setAttribute("dir", dir);
      const glyph = node.shadowRoot?.querySelector<SVGSVGElement>("button svg");
      const shape = glyph?.querySelector<SVGPolylineElement>("polyline");
      const bounds = glyph?.getBoundingClientRect();
      const matrix = shape?.getScreenCTM();
      const points = shape?.points;
      const start = points?.getItem(0);
      const tip = points?.getItem(1);
      const tipOffset = matrix == null || tip == null || start == null
        ? 0
        : tip.matrixTransform(matrix).x - start.matrixTransform(matrix).x;
      return {
        painted: bounds !== undefined && bounds.width > 0 && bounds.height > 0
          && glyph != null && getComputedStyle(glyph).visibility === "visible",
        points: shape?.getAttribute("points") ?? null,
        direction: Math.sign(tipOffset),
        decorative: glyph?.getAttribute("aria-hidden") === "true" && glyph.getAttribute("focusable") === "false",
      };
    }, direction);
    const ltr = await geometry("ltr");
    const rtl = await geometry("rtl");
    const registered = await page.evaluate(() => ["ocelle-workflow-node", "ocelle-icon", "ocelle-workflow-canvas"]
      .filter((name) => customElements.get(name) !== undefined));
    const session = await page.context().newCDPSession(page);
    const namedActions = (await axDetails(session, "standalone-compact")).filter(({ role }) => role === "button");
    const glyphs = (await axSubtree(session, "standalone-compact")).filter(({ role }) => role === "image" || role === "img");
    await session.detach();
    expect(await finish()).toEqual(clean);
    const drawing = { painted: true, points: "9 5 16 12 9 19", decorative: true };
    expect({ ltr, rtl, registered, namedActions, glyphs }, "the standalone module paints the native decorative glyph and mirrors it in RTL").toMatchObject({
      ltr: { ...drawing, direction: 1 },
      rtl: { ...drawing, direction: -1 },
      registered: ["ocelle-workflow-node"],
      namedActions: [{ name: "Forward review", description: expect.stringContaining("Outcomes Accepted") as unknown }],
      glyphs: [],
    });
  });

  it("traverses standalone nodes from the aggregate canvas and requests only the native destination selection", async () => {
    const { page, finish } = await mount(false, true);
    const canvas = page.locator("ocelle-workflow-canvas");
    const review = page.getByRole("button", { name: /^Initial review/ });
    await review.focus();
    expect(await focusedId(page)).toBe("review");
    const before = await controlledState(canvas);
    await page.keyboard.press("ArrowRight");
    const focused = await focusedId(page);
    expect(await requests(page), "mixed-bundle traversal emits no request").toEqual([]);
    await page.keyboard.press("Enter");
    const recorded = await requests(page);
    expect(await controlledState(canvas)).toEqual(before);
    expect(await finish()).toEqual(clean);
    expect(focused, "the trusted ArrowRight focuses the actual standalone Publish action").toBe("publish");
    expect(recorded, "native Enter requests the destination ID once with both bundles loaded").toEqual([{ type: selection, detail: { nodeId: "publish" } }]);
  });

  it("blocks a trusted selection click when a standalone node becomes clipped before its handler runs", async () => {
    const { page, finish } = await mount(true, true);
    const canvas = page.locator("ocelle-workflow-canvas");
    const publish = page.getByRole("button", { name: /^Publish/ });
    await publish.focus();
    expect(await focusedId(page)).toBe("publish");
    const before = await controlledState(canvas);
    await page.keyboard.press("Enter");
    const expected = [{ type: selection, detail: { nodeId: "publish" } }];
    expect(await requests(page), "the available standalone action emits one selection").toEqual(expected);

    await publish.evaluate((button) => {
      const node = (button.getRootNode() as ShadowRoot).host;
      const canvas = (node.getRootNode() as ShadowRoot).host as OcelleWorkflowCanvas;
      const pane = canvas.parentElement;
      const root = pane?.getRootNode();
      const face = node.parentElement;
      if (!(root instanceof ShadowRoot) || pane === null || face === null) throw new Error("The mixed-bundle clipping fixture is missing");
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("#canvas.clipped { transform: translateX(350px); }");
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      document.addEventListener("click", (event) => {
        canvas.classList.add("clipped");
        canvas.dataset.staleInput = JSON.stringify({
          trusted: event.isTrusted,
          clipped: button.getBoundingClientRect().right > pane.getBoundingClientRect().right,
          inert: face.inert,
        });
      }, { capture: true, once: true });
    });
    await page.keyboard.press("Enter");
    expect(JSON.parse(await canvas.getAttribute("data-stale-input") ?? "null") as unknown, "native Enter reaches the now-clipped action before inert is applied")
      .toEqual({ trusted: true, clipped: true, inert: false });
    await expect.poll(() => publish.count()).toBe(0);
    const focused = await focusedId(page);
    const recorded = await requests(page);
    expect(await controlledState(canvas)).toEqual(before);
    expect(await finish()).toEqual(clean);
    expect(recorded, "the mixed-bundle activation guard suppresses the stale selection").toEqual(expected);
    expect(focused, "focus recovers from the clipped standalone action to Review").toBe("review");
  });
});

function editRequest(operation: "connect" | "reassign" | "disconnect", destinationId: string) {
  return { type: "ocelle-workflow-canvas-connection-request", detail: { operation, sourceId: "review", outcomeId: "approved", destinationId } };
}

async function builtOutcomeDrag(page: Page, canvas: Locator, targetId: string, preview: Locator, releaseOnly = false): Promise<void> {
  const handle = canvas.locator('rect.outcome-handle[data-node-id="review"][data-outcome-id="approved"]');
  expect(await handle.count(), "the built canvas exposes the named pointer outcome").toBe(1);
  expect(await handle.getAttribute("aria-hidden")).toBe("true");
  const start = await handle.boundingBox();
  const end = await canvas.getByRole("button", { name: targetId === "publish" ? "Publish" : "Revise", exact: true }).boundingBox();
  if (start === null || end === null) throw new Error("Built outcome drag geometry missing");
  const x = end.x + end.width / 2;
  const y = end.y + end.height / 2;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 3 });
  if (!releaseOnly) await expect.poll(() => preview.count()).toBe(1);
  await page.mouse.up();
  await expect.poll(() => preview.count()).toBe(0);
}

describe("workflow canvas outcome editing in the strict-CSP aggregate", () => {
  it("uses real mouse connect, rejected and accepted reassign, no-op, and native disconnect", async () => {
    const mounted = await mount(true);
    const { page, finish } = mounted;
    const canvas = page.locator("ocelle-workflow-canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      element.graph = { ...element.graph, connections: [] };
      element.layout = [{ nodeId: "review", x: 25, y: 20 }, { nodeId: "publish", x: 310, y: 20 }, { nodeId: "revise", x: 520, y: 132 }];
      const host = (element.getRootNode() as ShadowRoot).host as HTMLElement;
      element.addEventListener("ocelle-workflow-canvas-connection-request", (event) => {
        const { operation, sourceId, outcomeId, destinationId } = (event as CustomEvent<{
          operation: string; sourceId: string; outcomeId: string; destinationId: string;
        }>).detail;
        if (host.dataset.reject === "true") return;
        const rest = element.graph.connections.filter((current) => current.sourceId !== sourceId || current.outcomeId !== outcomeId);
        element.graph = { ...element.graph, connections: operation === "disconnect" ? rest : [...rest, { sourceId, outcomeId, destinationId }] };
      });
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    });
    const supplied = await controlledState(canvas);
    const preview = canvas.locator("path.connection-preview");
    const edge = canvas.locator("path.edge");
    const connect = editRequest("connect", "publish");
    const reassign = editRequest("reassign", "revise");
    await builtOutcomeDrag(page, canvas, "publish", preview);
    expect(await requests(page)).toEqual([connect]);
    expect(await edge.count()).toBe(1);
    const published = await edge.getAttribute("d");
    await page.locator("#host").evaluate((host) => { host.dataset.reject = "true"; });
    await builtOutcomeDrag(page, canvas, "revise", preview);
    expect(await requests(page)).toEqual([connect, reassign]);
    expect(await edge.getAttribute("d")).toBe(published);
    await page.locator("#host").evaluate((host) => { host.dataset.reject = "false"; });
    await builtOutcomeDrag(page, canvas, "revise", preview);
    expect(await requests(page)).toEqual([connect, reassign, reassign]);
    expect(await edge.count()).toBe(1);
    expect(await edge.getAttribute("d")).not.toBe(published);
    await builtOutcomeDrag(page, canvas, "revise", preview, true);
    expect(await requests(page)).toEqual([connect, reassign, reassign]);

    await canvas.locator("summary").click();
    await canvas.getByRole("button", { name: "Edit connection", exact: true }).click();
    await canvas.locator('button[data-source-id="review"]').click();
    await canvas.locator('button[data-outcome-id="approved"]').click();
    await canvas.getByRole("button", { name: "Disconnect connection", exact: true }).click();
    expect(await requests(page)).toEqual([connect, reassign, reassign, editRequest("disconnect", "revise")]);
    await expect.poll(() => edge.count()).toBe(0);
    expect(await controlledState(canvas)).toEqual(supplied);
    expect(await finish()).toEqual(clean);
  });
});

describe("workflow canvas run inspection in the strict-CSP aggregate", () => {
  it.each(["light", "dark"] as const)("lets Axe measure visible relationship text beside clipped cards in %s", async (theme) => {
    const { page, finish } = await mount();
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, theme) => {
      document.documentElement.dataset.theme = theme;
      const wide = new CSSStyleSheet();
      wide.replaceSync("#pane { inline-size: 876px; } #canvas { inline-size: 876px; block-size: calc(8 * var(--ocelle-target-min)); }");
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, wide];
      element.mode = "read-only";
      element.selectedNodeId = "review";
      element.layout = [{ nodeId: "review", x: 36, y: 72 }, { nodeId: "publish", x: 556, y: 22 }, { nodeId: "revise", x: 556, y: 152 }];
      await element.updateComplete;
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    }, theme);
    const relationships = canvas.getByRole("list", { name: "Outcome connections" });
    expect(await relationships.getByRole("button", { name: /^Follow / }).count(), "both supplied relationships remain exposed").toBe(2);
    const findings = await audit(page.mainFrame(), () => page.addScriptTag({ url: "axe.js" }), axeSetup().rules, "host");
    const contrast = findings.flatMap(({ id, kind, targets }) => id !== "color-contrast" ? []
      : targets.filter((target) => target.includes(".relationship")).map((target) => ({ kind, target })));
    expect(contrast, "the full Axe rule set determines contrast for all visible relationship text").toEqual([]);
    expect(await relationships.locator("li > span").evaluateAll((labels) => labels.map((label) => [...label.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent))),
    "each visible relationship is one complete native text phrase").toEqual([
      ["Initial review · Approved → Publish"], ["Initial review · Rejected → Revise"],
    ]);
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
  });

  it("recovers the visible Step on a native wheel while the host still withholds Follow", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      const source = element.graph.nodes[0];
      if (source === undefined) throw new Error("The scroll fixture requires its Review source");
      const more = Array.from({ length: 18 }, (_, index) => ({ ...source, id: `review-${String(index)}`, label: `Review step ${String(index)}` }));
      element.mode = "read-only";
      element.graph = {
        nodes: [...element.graph.nodes, ...more],
        connections: [source, ...more].map(({ id }) => ({ sourceId: id, outcomeId: "approved", destinationId: "publish" })),
      };
      element.layout = element.layout.map((entry) => entry.nodeId === "publish" ? { ...entry, x: 1080 } : entry);
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    });
    const initial = await controlledState(canvas);
    const list = canvas.getByRole("list", { name: "Outcome connections" });
    const follow = list.getByRole("button", { name: "Follow Publish from Initial review via Approved", exact: true });
    const step = canvas.getByRole("combobox", { name: "Step" });
    await follow.click();
    expect(await follow.evaluate((button) => button.matches(":focus"))).toBe(true);
    const proposal = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
    expect(proposal).toHaveLength(1);
    expect(proposal[0]?.type).toBe(viewport);
    const accepted = proposal[0]?.detail.viewport;
    expect([accepted?.x, accepted?.y].every(Number.isFinite)).toBe(true);
    expect(accepted?.scale).toBe(1);
    const bounds = await list.boundingBox();
    if (bounds === null) throw new Error("The long relationship list needs its browser viewport");
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.wheel(0, 1200);
    await page.waitForFunction(() => (document.querySelector("ocelle-workflow-canvas")?.shadowRoot?.querySelector(".relationships")?.scrollTop ?? 0) > 100);
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); }))));
    expect(await follow.evaluate((button) => button.getBoundingClientRect().bottom < (button.closest("ul")?.getBoundingClientRect().top ?? 0))).toBe(true);
    expect(await controlledState(canvas)).toEqual(initial);
    expect(await step.evaluate((picker) => picker.matches(":focus")), "native list scroll recovers a visible named focus target before a host response").toBe(true);
    const internal = await list.evaluate((element) => element.scrollTop);
    if (accepted === undefined) throw new Error("The withheld viewport proposal must be available for the host");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, value) => {
      element.viewport = value;
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    }, accepted);
    expect(await step.evaluate((picker) => picker.matches(":focus"))).toBe(true);
    expect(await list.evaluate((element) => element.scrollTop)).toBe(internal);
    expect(await controlledState(canvas)).toEqual({ ...initial, viewport: accepted });
    expect(await requests(page)).toEqual(proposal);
    expect(await finish()).toEqual(clean);
  });

  it.each(["light", "dark", "forced colors"] as const)("keeps full repeated names and distinct selected, invalid and focus cues at narrow width in %s", async (display) => {
    const { page, finish } = await mount();
    await page.setViewportSize({ width: 400, height: 920 });
    await page.emulateMedia({ colorScheme: display === "dark" ? "dark" : "light", forcedColors: display === "forced colors" ? "active" : "none" });
    const canvas = page.locator("#canvas");
    const label = "Review the complete publication proposal and its dependent approval records";
    const outcome = "Ready for the next stage with exhaustive workflow transition criteria";
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, { label, outcome, display }) => {
      document.documentElement.dataset.theme = display === "dark" ? "dark" : "light";
      const narrow = new CSSStyleSheet();
      narrow.replaceSync("#pane { inline-size: 360px; block-size: 790px; } #canvas { inline-size: 360px; block-size: 770px; }");
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, narrow];
      element.mode = "read-only";
      element.selectedNodeId = "review";
      element.graph = {
        nodes: element.graph.nodes.map((node) => ({
          ...node, label, invalid: node.id === "review", outcomes: node.outcomes.map((entry) => ({ ...entry, label: outcome })),
        })),
        connections: element.graph.connections,
      };
      element.layout = [{ nodeId: "review", x: 24, y: 20 }, { nodeId: "publish", x: 900, y: 20 }, { nodeId: "revise", x: 1400, y: 20 }];
      await element.updateComplete;
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
      const source = [...element.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].find((node) => node.nodeId === "review");
      if (source !== undefined) source.id = "phase-4-inspection-source";
    }, { label, outcome, display });

    const source = canvas.locator("#phase-4-inspection-source button");
    expect(await source.count(), "the narrow canvas renders the existing native selection action").toBe(1);
    await page.keyboard.press("Tab");
    await source.focus();
    const cues = await source.evaluate((action) => {
      const root = action.getRootNode();
      const detail = action.ariaDescribedByElements?.map((part) => part.textContent).join(" ") ?? "";
      const states = root instanceof ShadowRoot ? [...root.querySelectorAll("div")]
        .filter((element) => ["Selected", "Invalid"].includes(element.textContent.trim()) && element.getBoundingClientRect().height > 0)
        .map((element) => element.textContent.trim()) : [];
      const style = getComputedStyle(action);
      const bounds = action.getBoundingClientRect();
      const inset = Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset);
      return {
        pressed: action.getAttribute("aria-pressed"), invalid: /\bInvalid\b/.test(detail),
        fullOutcome: detail.includes("Ready for the next stage with exhaustive workflow transition criteria"), states,
        focus: action.matches(":focus-visible") && style.outlineStyle === "solid" && Number.parseFloat(style.outlineWidth) > 0,
        fitsWidth: bounds.left - inset >= 0 && bounds.right + inset <= window.innerWidth,
      };
    });
    expect(cues, "native selection, visible validation text and the keyboard focus outline coexist")
      .toEqual({ pressed: "true", invalid: true, fullOutcome: true, states: ["Selected", "Invalid"], focus: true, fitsWidth: true });
    const session = await page.context().newCDPSession(page);
    const accessibility = await axDetails(session, "phase-4-inspection-source");
    const namedActions = (await axSubtree(session, "canvas")).filter(({ role }) => role === "button").map(({ name }) => name);
    await session.detach();
    const nativeFocus = accessibility.find(({ role, focused }) => role === "button" && focused);
    expect(nativeFocus?.name).toMatch(new RegExp(`${label}.*Reviewer.*Approval`));
    expect(nativeFocus?.description).toMatch(new RegExp(`${outcome}.*Selected.*Invalid`));
    expect(namedActions.filter((name) => new RegExp(`\\b(?:follow|reveal)\\b.*${label} \\([^)]*\\b(?:Publication|publish)\\b[^)]*\\)`, "i").test(name)),
      "the narrow relationship view exposes the full first repeated destination with distinct context").toHaveLength(1);
    expect(namedActions.filter((name) => new RegExp(`\\b(?:follow|reveal)\\b.*${label} \\([^)]*\\b(?:Planning|revise)\\b[^)]*\\)`, "i").test(name)),
      "the second repeated destination remains independently named").toHaveLength(1);
    expect(namedActions).toEqual(expect.arrayContaining([
      expect.stringContaining(`${outcome} (approved)`), expect.stringContaining(`${outcome} (rejected)`),
    ]));
    const followLabels = await canvas.getByRole("list", { name: "Outcome connections" })
      .getByRole("button", { name: /^Follow / }).evaluateAll((buttons) => buttons.map((button) => {
        const label = document.createRange();
        label.selectNodeContents(button);
        const rects = [...label.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
        const bounds = button.getBoundingClientRect();
        return {
          text: button.textContent.trim(),
          lines: new Set(rects.map(({ top }) => top)).size,
          fits: rects.every((rect) => rect.left >= bounds.left && rect.right <= bounds.right),
        };
      }));
    expect(await requests(page)).toEqual([]);
    await source.click();
    expect(await requests(page)).toEqual([{ type: selection, detail: { nodeId: "review" } }]);
    expect((await controlledState(canvas)).selectedNodeId).toBe("review");
    expect(await finish()).toEqual(clean);
    expect(followLabels, "both native Follow captions fit as a whole on one rendered line beside the long relationships").toEqual([
      { text: "Follow", lines: 1, fits: true }, { text: "Follow", lines: 1, fits: true },
    ]);
  });

  it("honors reduced motion during native follow and immediate host viewport acceptance", async () => {
    const { page, finish } = await mount(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      element.mode = "read-only";
      await element.updateComplete;
    });
    expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
    const follow = canvas.getByRole("button", { name: /\b(?:follow|reveal)\b.*\bRevise\b/i });
    expect(await follow.count(), "a named follow to the clipped step remains available with reduced motion").toBe(1);
    await canvas.evaluate((element: OcelleWorkflowCanvas) => {
      element.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
        element.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
        void element.updateComplete.then(() => {
          const playing = () => element.getAnimations({ subtree: true }).filter((animation) => animation.pending || animation.playState === "running").length;
          const first = playing();
          requestAnimationFrame(() => { element.dataset.followMotion = JSON.stringify([first, playing()]); });
        });
      }, { once: true });
    });
    await follow.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => focusedId(page)).toBe("revise");
    const supplied = await controlledState(canvas);
    await expect.poll(() => canvas.getAttribute("data-follow-motion"), { message: "viewport acceptance creates no pending or running presentation animation" }).toBe("[0,0]");
    expect(await requests(page)).toEqual([{ type: viewport, detail: { viewport: supplied.viewport } }]);
    expect(supplied.selectedNodeId).toBe("publish");
    expect(await finish()).toEqual(clean);
  });
});

async function packagedCanvasPresentation(canvas: Locator) {
  return canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
    await element.updateComplete;
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => { resolve(); }));
    const map = element.shadowRoot?.querySelector<SVGSVGElement>("svg.map");
    const transform = map?.getScreenCTM();
    if (map == null || transform == null) throw new Error("The existing rendered map must be measurable");
    const inverse = transform.inverse();
    const geometry = (path: SVGGeometryElement, length: number) => {
      const point = path.getPointAtLength(length);
      const screen = path.getScreenCTM();
      const position = screen === null ? point : point.matrixTransform(screen).matrixTransform(inverse);
      return [position.x, position.y] as const;
    };
    const faces = [...map.querySelectorAll("foreignObject")].map((face) => {
      const bounds = face.getBoundingClientRect();
      const near = new DOMPoint(bounds.left, bounds.top).matrixTransform(inverse);
      const far = new DOMPoint(bounds.right, bounds.bottom).matrixTransform(inverse);
      return { id: face.querySelector("ocelle-workflow-node")?.nodeId, box: [near.x, near.y, far.x, far.y] as const };
    });
    const arrows = [...map.querySelectorAll<SVGGeometryElement>(".edge-arrow")];
    const edges = [...map.querySelectorAll<SVGPathElement>("path.edge")].map((path, index) => {
      const length = path.getTotalLength();
      const arrow = arrows[index];
      return {
        start: geometry(path, 0),
        end: geometry(path, length),
        approach: geometry(path, Math.max(0, length - 2)),
        arrow: arrow === undefined ? null : {
          tip: geometry(arrow, 0),
          wing: geometry(arrow, arrow.getTotalLength() * 0.25),
          length: arrow.getTotalLength(),
        },
      };
    });
    const tiles = [...map.querySelectorAll<SVGPatternElement>("pattern")];
    const surfaces = [...map.querySelectorAll<SVGGraphicsElement>("rect, path")];
    const tile = tiles.find((item) => item.getAttribute("patternUnits") === "userSpaceOnUse"
      && surfaces.some((surface) => getComputedStyle(surface).fill.includes(`#${item.id}`)));
    const shape = tile?.querySelector<SVGGraphicsElement>("circle, ellipse, path, rect");
    if (tile == null || shape == null) return { faces, edges, grid: null };
    const dot = shape.getBBox();
    const matrix = new DOMMatrix();
    for (let index = 0; index < tile.patternTransform.baseVal.numberOfItems; index += 1) {
      matrix.multiplySelf(tile.patternTransform.baseVal.getItem(index).matrix);
    }
    const center = new DOMPoint(tile.x.baseVal.value + dot.x + dot.width / 2, tile.y.baseVal.value + dot.y + dot.height / 2)
      .matrixTransform(matrix);
    return {
      faces,
      edges,
      grid: {
        origin: [center.x, center.y] as const,
        pitch: [tile.width.baseVal.value * Math.hypot(matrix.a, matrix.b), tile.height.baseVal.value * Math.hypot(matrix.c, matrix.d)] as const,
        painted: dot.width > 0 && dot.height > 0 && getComputedStyle(shape).fill !== "none",
      },
    };
  });
}

type CanvasSample = Awaited<ReturnType<typeof packagedCanvasPresentation>>;
type CanvasEdge = CanvasSample["edges"][number];
type CanvasPoint = CanvasEdge["start"];

function roundedCanvasPoint(point: CanvasPoint) {
  return point.map((coordinate) => Math.round(coordinate * 2) / 2);
}

function arrowFollowsEdge(edge: CanvasEdge) {
  const { arrow, end, approach } = edge;
  if (arrow === null || arrow.length <= 0) return false;
  const dx = end[0] - approach[0];
  const dy = end[1] - approach[1];
  return Math.hypot(arrow.tip[0] - end[0], arrow.tip[1] - end[1]) <= 2
    && dx * (arrow.tip[0] - arrow.wing[0]) + dy * (arrow.tip[1] - arrow.wing[1]) > 0;
}

async function packagedRouteFixture(canvas: Locator, sideways = false) {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, lateral) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("#pane { block-size: 720px; } #canvas { block-size: 650px; }");
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    element.mode = "read-only";
    element.layout = lateral
      ? [{ nodeId: "review", x: 410, y: 35 }, { nodeId: "publish", x: 25, y: 35 }, { nodeId: "revise", x: 25, y: 290 }]
      : [{ nodeId: "review", x: 230, y: 20 }, { nodeId: "publish", x: 25, y: 275 }, { nodeId: "revise", x: 430, y: 275 }];
    if (lateral) element.graph = { ...element.graph, connections: [
      { sourceId: "review", outcomeId: "approved", destinationId: "publish" },
      { sourceId: "review", outcomeId: "rejected", destinationId: "review" },
    ] };
    await element.updateComplete;
  }, sideways);
}

describe("workflow canvas direction and graph grid in the strict-CSP aggregate", () => {
  it("draws two downward routes and terminal arrows against the measured destination faces after a host moves a step", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await packagedRouteFixture(canvas);
    const before = await packagedCanvasPresentation(canvas);
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      element.layout = element.layout.map((position) => position.nodeId === "publish" ? { ...position, x: position.x + 36, y: position.y + 24 } : position);
      await element.updateComplete;
    });
    const moved = await packagedCanvasPresentation(canvas);
    const relationships = canvas.getByRole("list", { name: "Outcome connections" });
    const names = await Promise.all([
      relationships.getByRole("button", { name: "Follow Publish from Initial review via Approved", exact: true }).count(),
      relationships.getByRole("button", { name: "Follow Revise from Initial review via Rejected", exact: true }).count(),
    ]);
    const delivered = await requests(page);
    expect(await finish()).toEqual(clean);
    const summarize = (snapshot: CanvasSample) => {
      const boxes = new Map(snapshot.faces.map(({ id, box }) => [id, box]));
      const source = boxes.get("review");
      if (source === undefined) throw new Error("The detailed source face must be rendered");
      return ["publish", "revise"].map((id, index) => {
        const destination = boxes.get(id);
        const edge = snapshot.edges[index];
        if (destination === undefined || edge === undefined) throw new Error("The existing directed relation must be rendered");
        return {
          start: roundedCanvasPoint(edge.start),
          sourceBottom: roundedCanvasPoint([(source[0] + source[2]) / 2, source[3]]),
          end: roundedCanvasPoint(edge.end),
          destinationTop: roundedCanvasPoint([(destination[0] + destination[2]) / 2, destination[1]]),
          downward: edge.approach[1] < edge.end[1],
          arrow: arrowFollowsEdge(edge),
        };
      });
    };
    expect({ names, delivered }).toEqual({ names: [1, 1], delivered: [] });
    expect(moved.edges[0]?.end, "the rendered branch follows the moved destination").not.toEqual(before.edges[0]?.end);
    for (const observed of [...summarize(before), ...summarize(moved)]) {
      expect({ start: observed.start, end: observed.end, downward: observed.downward, arrow: observed.arrow },
        "a downward branch leaves the bottom center and enters the top center with a visible directional arrow").toEqual({
        start: observed.sourceBottom, end: observed.destinationTop, downward: true, arrow: true,
      });
    }
  });

  it("approaches a reverse lateral destination from the exterior and keeps a directional self-return", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await packagedRouteFixture(canvas, true);
    const sample = await packagedCanvasPresentation(canvas);
    expect(await finish()).toEqual(clean);
    const source = sample.faces.find(({ id }) => id === "review")?.box;
    const destination = sample.faces.find(({ id }) => id === "publish")?.box;
    const [reverse, loop] = sample.edges;
    if (source === undefined || destination === undefined || reverse === undefined || loop === undefined) throw new Error("The existing lateral relation and self-loop must render");
    const onFace = ([x, y]: CanvasPoint) => {
      const near = Math.min(Math.abs(x - source[0]), Math.abs(x - source[2]));
      const vertical = Math.min(Math.abs(y - source[1]), Math.abs(y - source[3]));
      return (near <= 1 && y >= source[1] && y <= source[3]) || (vertical <= 1 && x >= source[0] && x <= source[2]);
    };
    expect({
      source: roundedCanvasPoint(reverse.start),
      destination: roundedCanvasPoint(reverse.end),
      approachingFromRight: reverse.approach[0] > reverse.end[0],
      reverseArrow: arrowFollowsEdge(reverse),
      selfReturn: onFace(loop.start) && onFace(loop.end) && Math.hypot(loop.start[0] - loop.end[0], loop.start[1] - loop.end[1]) > 1,
      selfArrow: arrowFollowsEdge(loop),
    }, "the reverse route and self-return carry actual arrows pointed into their exterior destination boundaries").toEqual({
      source: roundedCanvasPoint([source[0], (source[1] + source[3]) / 2]),
      destination: roundedCanvasPoint([destination[2], (destination[1] + destination[3]) / 2]),
      approachingFromRight: true,
      reverseArrow: true,
      selfReturn: true,
      selfArrow: true,
    });
  });
});

describe("workflow canvas compact cards in the strict-CSP aggregate", () => {
  it.each(["author", "read-only"] as const)("projects compact cards over a branching graph in %s", async (mode) => {
    const { page, finish } = await mount();
    await page.emulateMedia({ forcedColors: mode === "read-only" ? "active" : "none" });
    const canvas = page.locator("#canvas");
    await packagedRouteFixture(canvas);
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, nextMode) => {
      element.mode = nextMode;
      element.selectedNodeId = "review";
      element.graph = {
        ...element.graph,
        nodes: element.graph.nodes.map((node) => {
          if (node.id === "review") return {
            ...node,
            waiting: true,
            invalid: true,
            status: "Policy check complete",
            compact: { typeLabel: "Delivery checks", icon: "folder", iconTint: "info" },
          };
          return node.id === "publish" ? { ...node, compact: {} } : node;
        }),
      };
      await element.updateComplete;
    }, mode);
    await setPackagedCanvasSize(canvas, 720, 660);
    const initial = await controlledState(canvas);
    const sample = await packagedCanvasPresentation(canvas);
    const review = canvas.getByRole("button", { name: "Initial review", exact: true });
    await expect.poll(() => review.count(), { message: "the built canvas exposes one native review action" }).toBe(1);
    const cards = await canvas.evaluate((element) => Object.fromEntries(
      [...element.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []].map((node) => {
        const root = node.shadowRoot;
        const type = root?.querySelector(".compact-type");
        const icon = root?.querySelector(".compact-icon");
        const path = icon?.querySelector("svg path");
        const button = root?.querySelector("button");
        const face = node.getBoundingClientRect();
        const action = button?.getBoundingClientRect();
        return [node.nodeId, {
          presentation: node.getAttribute("presentation"),
          type: type !== undefined && type !== null && type.getBoundingClientRect().height > 0 ? type.textContent.trim() : null,
          tint: path instanceof SVGGraphicsElement && path.getBBox().width > 0 ? icon?.getAttribute("data-tint") : null,
          pressed: button?.getAttribute("aria-pressed"),
          wholeFace: action !== undefined && face.width > 0 && face.height > 0
            && Math.abs(face.left - action.left) < 1 && Math.abs(face.top - action.top) < 1
            && Math.abs(face.right - action.right) < 1 && Math.abs(face.bottom - action.bottom) < 1,
        }];
      }),
    ));
    const relationships = await canvas.getByRole("list", { name: "Outcome connections" }).locator("li > span").allTextContents();
    const session = await page.context().newCDPSession(page);
    const accessible = (await axDetails(session, "canvas")).filter(({ role, name }) => role === "button" && name === "Initial review");
    await session.detach();

    await canvas.getByRole("button", { name: "Publish", exact: true }).click();
    const move = canvas.locator('.move-handle[data-node-id="review"][data-ready]');
    const outcome = canvas.locator('.outcome-handle[data-node-id="review"][data-outcome-id="approved"][data-ready]');
    const hitTargets = await Promise.all([move, outcome].map((target) => target.evaluateAll((elements) => elements.map((handle) => {
      const { width, height, left, top } = handle.getBoundingClientRect();
      const root = handle.getRootNode() as ShadowRoot;
      const minimum = getComputedStyle(root.host, "::before");
      return width >= Number.parseFloat(minimum.width) && height >= Number.parseFloat(minimum.height)
        && root.elementFromPoint(left + 3, top + 3) === handle;
    }))));
    if (mode === "author") {
      const bounds = await move.boundingBox();
      if (bounds === null) throw new Error("The packaged authoring fixture needs a reachable move handle");
      await page.mouse.move(bounds.x + 3, bounds.y + 3);
      await page.mouse.down();
      await page.mouse.move(bounds.x + 27, bounds.y + 19);
      await page.mouse.up();
    }
    const zoomAnchor = await canvas.locator("svg.map").evaluate((map) => ({ x: map.clientWidth / 2, y: map.clientHeight / 2 }));
    await canvas.getByRole("button", { name: "Zoom in", exact: true }).click();
    const delivered = await requests(page);
    const settled = await controlledState(canvas);
    expect(await finish()).toEqual(clean);

    expect.soft(cards, "the rendered compact card paints its type and tinted icon, while the legacy card remains detailed").toEqual({
      review: { presentation: "compact", type: "Delivery checks", tint: "info", pressed: "true", wholeFace: true },
      publish: { presentation: "compact", type: "Publication", tint: null, pressed: "false", wholeFace: true },
      revise: { presentation: null, type: null, tint: null, pressed: "false", wholeFace: false },
    });
    const expectedDescription: unknown = expect.stringMatching(/Approval.*Delivery checks.*Role Reviewer.*Outcomes Approved Rejected.*Selected.*Waiting.*Invalid.*Policy check complete/);
    expect.soft(accessible.map(({ name, description, focusable }) => ({ name, description, focusable }))).toEqual([{
      name: "Initial review",
      description: expectedDescription,
      focusable: true,
    }]);
    expect(relationships.map((label) => label.trim())).toEqual(["Initial review · Approved → Publish", "Initial review · Rejected → Revise"]);
    const source = sample.faces.find(({ id }) => id === "review")?.box;
    if (source === undefined) throw new Error("The built fixture must render the source face");
    expect(sample.edges.map((edge) => ({
      source: roundedCanvasPoint(edge.start), destination: roundedCanvasPoint(edge.end), directed: arrowFollowsEdge(edge),
    }))).toEqual(["publish", "revise"].map((id) => {
      const destination = sample.faces.find((face) => face.id === id)?.box;
      if (destination === undefined) throw new Error("The built fixture must render both destination faces");
      return {
        source: roundedCanvasPoint([(source[0] + source[2]) / 2, source[3]]),
        destination: roundedCanvasPoint([(destination[0] + destination[2]) / 2, destination[1]]),
        directed: true,
      };
    }));
    expect(hitTargets, "authoring targets reach their full size beside compact faces and inspection exposes no editing targets")
      .toEqual(mode === "author" ? [[true], [true]] : [[], []]);
    expect(delivered).toEqual([
      { type: selection, detail: { nodeId: "publish" } },
      ...(mode === "author" ? [{ type: "ocelle-workflow-canvas-position-request", detail: { nodeId: "review", position: { x: 254, y: 36 } } }] : []),
      { type: viewport, detail: { viewport: { x: zoomAnchor.x - zoomAnchor.x * 1.25, y: zoomAnchor.y - zoomAnchor.y * 1.25, scale: 1.25 } } },
    ]);
    expect(settled).toEqual(initial);
  });
});

describe("workflow canvas viewport projection in the strict-CSP aggregate", () => {
  it("moves painted dots, face and routes together through native preview, rejection, accepted zoom and Fit", async () => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await packagedRouteFixture(canvas);
    const initial = await packagedCanvasPresentation(canvas);
    const box = await canvas.locator("svg.map").boundingBox();
    if (box === null) throw new Error("The existing rendered map must be measurable");
    await canvas.evaluate((element) => {
      const map = element.shadowRoot?.querySelector("svg.map");
      map?.addEventListener("pointerdown", (event) => {
        if (!(event instanceof PointerEvent)) return;
        element.dataset.gridPanInput = JSON.stringify({
          trusted: event.isTrusted, map: event.target === map,
          captured: map.hasPointerCapture(event.pointerId),
        });
      }, { once: true });
    });
    const down = { x: box.x + box.width - 45, y: box.y + box.height - 45 };
    const delta = { x: -26, y: 30, scale: 1 };
    await page.mouse.move(down.x, down.y);
    await page.mouse.down();
    await page.mouse.move(down.x + delta.x, down.y + delta.y);
    const held = await packagedCanvasPresentation(canvas);
    const captured = await canvas.getAttribute("data-grid-pan-input");
    const whileHeld = await requests(page);
    await page.mouse.up();
    const rejected = await packagedCanvasPresentation(canvas);

    const recorded = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
    const acceptedPan = recorded[0]?.detail.viewport;
    if (acceptedPan === undefined) throw new Error("The existing canvas background pan must propose a viewport");
    const accept = async (position: WorkflowCanvasViewportRequestDetail["viewport"]) => {
      await canvas.evaluate(async (element: OcelleWorkflowCanvas, next) => {
        element.viewport = next;
        await element.updateComplete;
      }, position);
      return packagedCanvasPresentation(canvas);
    };
    const panned = await accept(acceptedPan);
    const afterCommands = [];
    for (const name of [/^Zoom in$/, /^Fit(?: graph)?$/]) {
      const command = canvas.getByRole("button", { name });
      if (!await command.isVisible()) await canvas.locator("summary").click();
      expect.soft(await canvas.getByRole("group", { name: "Zoom and fit", exact: true }).getByRole("button", { name }).count(),
        "the native viewport action belongs to the standalone dock").toBe(1);
      await command.click();
      const proposals = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
      const position = proposals.at(-1)?.detail.viewport;
      if (position === undefined) throw new Error("The existing native viewport control must produce a viewport");
      afterCommands.push({ position, sample: await accept(position) });
    }
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      element.layout = element.layout.map((item) => item.nodeId === "publish" ? { ...item, x: item.x + 19 } : item);
      await element.updateComplete;
    });
    const moved = await packagedCanvasPresentation(canvas);
    const finalRequests = await requests(page);
    expect(await finish()).toEqual(clean);

    const fixedOrigin = (observed: CanvasSample, position: WorkflowCanvasViewportRequestDetail["viewport"]) => {
      const base = initial.grid;
      const next = observed.grid;
      if (base === null || next === null || next.pitch.some((pitch) => !(pitch > 0))) return false;
      const expected = [base.origin[0] * position.scale + position.x, base.origin[1] * position.scale + position.y] as const;
      const pitchMatches = next.pitch.every((pitch, axis) => Math.abs(pitch - (base.pitch[axis] ?? 0) * position.scale) <= 0.1);
      const originMatches = next.origin.every((coordinate, axis) => {
        const pitch = next.pitch[axis] ?? 1;
        const offset = coordinate - (expected[axis] ?? 0);
        return Math.abs(offset - Math.round(offset / pitch) * pitch) <= 0.5;
      });
      return next.painted && pitchMatches && originMatches;
    };
    const shift = (snapshot: CanvasSample) => {
      const beforeFace = initial.faces.find(({ id }) => id === "review")?.box;
      const afterFace = snapshot.faces.find(({ id }) => id === "review")?.box;
      const beforeEdge = initial.edges[0]?.start;
      const afterEdge = snapshot.edges[0]?.start;
      if (beforeFace === undefined || afterFace === undefined || beforeEdge === undefined || afterEdge === undefined) return null;
      return {
        face: roundedCanvasPoint([afterFace[0] - beforeFace[0], afterFace[1] - beforeFace[1]]),
        edge: roundedCanvasPoint([afterEdge[0] - beforeEdge[0], afterEdge[1] - beforeEdge[1]]),
      };
    };
    const last = afterCommands.at(-1);
    expect({ captured, whileHeld, acceptedPan, count: Array.isArray(finalRequests) ? finalRequests.length : 0 }).toEqual({
      captured: '{"trusted":true,"map":true,"captured":true}', whileHeld: [], acceptedPan: delta, count: 3,
    });
    expect({ held: shift(held), rejected: shift(rejected), accepted: shift(panned) }).toEqual({
      held: { face: [delta.x, delta.y], edge: [delta.x, delta.y] },
      rejected: { face: [0, 0], edge: [0, 0] },
      accepted: { face: [delta.x, delta.y], edge: [delta.x, delta.y] },
    });
    expect(moved.edges[0]?.end, "independent movement changes the rendered branch endpoint").not.toEqual(last?.sample.edges[0]?.end);
    expect({
      held: fixedOrigin(held, delta),
      rejected: fixedOrigin(rejected, { x: 0, y: 0, scale: 1 }),
      accepted: fixedOrigin(panned, delta),
      commands: afterCommands.map(({ position, sample }) => fixedOrigin(sample, position)),
      moved: last !== undefined && fixedOrigin(moved, last.position),
    }, "the painted grid follows the projected origin and spacing through all viewport states, including held and rejected pan").toEqual({
      held: true, rejected: true, accepted: true, commands: [true, true], moved: true,
    });
  });
});

const zoomDockName = "Zoom and fit";
const fitName = /^Fit(?: graph)?$/;

async function setPackagedCanvasSize(canvas: Locator, width: number, height: number) {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, { width, height }) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      #pane, #canvas { inline-size: ${String(width)}px; block-size: ${String(height)}px; }
      #canvas::before {
        content: "";
        position: absolute;
        visibility: hidden;
        pointer-events: none;
        inline-size: var(--ocelle-target-min);
        block-size: var(--ocelle-target-min);
      }
    `);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    await element.updateComplete;
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
  }, { width, height });
}

type FitFixture = "empty" | "unpositioned" | "insufficient room";
const unavailableFit: readonly [OcelleWorkflowCanvas["mode"], FitFixture][] = [
  ["author", "empty"], ["author", "unpositioned"], ["author", "insufficient room"],
  ["read-only", "empty"], ["read-only", "unpositioned"], ["read-only", "insufficient room"],
];

describe("workflow canvas dock in the strict-CSP aggregate", () => {
  it.each(unavailableFit)("keeps dock Fit visible but genuinely unavailable in %s with %s", async (mode, fixture) => {
    const { page, finish } = await mount();
    await page.setViewportSize({ width: 400, height: 920 });
    const canvas = page.locator("#canvas");
    await canvas.evaluate((element: OcelleWorkflowCanvas, { mode, fixture }) => {
      element.mode = mode;
      if (fixture === "empty") element.graph = { nodes: [], connections: [] };
      if (fixture !== "insufficient room") element.layout = [];
    }, { mode, fixture });
    await setPackagedCanvasSize(canvas, 360, fixture === "insufficient room" ? 260 : 770);
    const dock = canvas.getByRole("group", { name: zoomDockName, exact: true });
    const dockControls = await dock.getByRole("button").allTextContents();
    const fit = canvas.getByRole("button", { name: fitName });
    const native = await fit.evaluateAll((elements) => elements.map((element) => {
      if (!(element instanceof HTMLButtonElement)) return "non-native";
      return element.disabled ? "disabled" : "enabled";
    }));
    const session = await page.context().newCDPSession(page);
    const ax = await axDetails(session, "canvas");
    await session.detach();
    const accessible = ax.filter(({ role, name }) => role === "button" && fitName.test(name))
      .map(({ disabled, focusable }) => ({ disabled, focusable }));

    await page.getByRole("button", { name: "Before canvas", exact: true }).focus();
    const visited: string[] = [];
    for (let count = 0; count < 14; count++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        let current = document.activeElement;
        while (current?.shadowRoot?.activeElement != null) current = current.shadowRoot.activeElement;
        return current?.textContent.trim() ?? "";
      });
      visited.push(focused);
      if (focused === "After canvas") break;
    }
    const bounds = await fit.count() === 1 ? await fit.boundingBox() : null;
    let pointerReached: string | null = null;
    if (bounds !== null) {
      await fit.evaluate((button) => {
        button.addEventListener("pointerdown", (event) => {
          button.setAttribute("data-fixture-fit-pointer", String((event as PointerEvent).isTrusted));
        }, { once: true });
      });
      await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      pointerReached = await fit.getAttribute("data-fixture-fit-pointer");
    }
    const frame = await canvas.locator(".canvas").boundingBox();
    const group = await dock.count() === 1 ? await dock.boundingBox() : null;
    const inLowerLeft = group !== null && frame !== null && group.x >= frame.x && group.y >= frame.y + frame.height / 2
      && group.x + group.width <= frame.x + frame.width && group.y + group.height <= frame.y + frame.height
      && group.x - frame.x < frame.x + frame.width - group.x - group.width;

    const recorded = await requests(page);
    expect(await finish()).toEqual(clean);
    expect.soft(dockControls.map((name) => name.trim()), "all three named controls are in the same accessible Zoom and fit group")
      .toEqual(["Zoom out", "Fit", "Zoom in"]);
    expect.soft(inLowerLeft, "the group is visible within the narrow lower-left canvas frame").toBe(true);
    expect.soft(native, "the visible native Fit button is disabled").toEqual(["disabled"]);
    expect.soft(accessible, "the visible named Fit is disabled and unfocusable in the computed accessibility tree")
      .toEqual([{ disabled: true, focusable: false }]);
    expect.soft(visited, "native Tab leaves the canvas without visiting disabled Fit").toEqual(expect.arrayContaining(["After canvas"]));
    expect.soft({ pointerReached, tabVisitedFit: visited.some((name) => fitName.test(name)) },
      "the trusted pointer reaches visible unavailable Fit and native Tab skips it").toEqual({ pointerReached: "true", tabVisitedFit: false });
    expect(recorded, "aiming a trusted pointer at unavailable Fit emits no requests").toEqual([]);
  });

  it("keeps viewport commands independent of named controls and reveals a clipped step after host acceptance", async () => {
    const { page, finish } = await mount();
    await page.setViewportSize({ width: 400, height: 920 });
    const canvas = page.locator("#canvas");
    await canvas.evaluate((element: OcelleWorkflowCanvas) => {
      element.mode = "read-only";
      element.layout = [{ nodeId: "review", x: 24, y: 30 }, { nodeId: "publish", x: 35, y: 260 }, { nodeId: "revise", x: 468, y: 60 }];
    });
    await setPackagedCanvasSize(canvas, 360, 770);
    const before = await controlledState(canvas);
    const dock = canvas.getByRole("group", { name: zoomDockName, exact: true });
    const fit = canvas.getByRole("button", { name: fitName });
    const zoomOut = canvas.getByRole("button", { name: "Zoom out", exact: true });
    const disclosure = canvas.locator("details.commands");
    const summary = disclosure.locator("summary");
    await summary.click();
    await page.keyboard.press("Tab");
    await zoomOut.focus();
    const focusedZoom = await zoomOut.evaluate((button) => {
      const style = getComputedStyle(button);
      const bounds = button.getBoundingClientRect();
      const root = button.getRootNode() as ShadowRoot;
      const minimum = getComputedStyle(root.host, "::before");
      const width = Number.parseFloat(minimum.width);
      const height = Number.parseFloat(minimum.height);
      return width > 0 && height > 0 && bounds.width >= width && bounds.height >= height
        && button.matches(":focus-visible") && style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
    });
    const zoomOutInDock = await dock.getByRole("button", { name: "Zoom out", exact: true }).count();
    const zoomAnchor = await canvas.locator("svg.map").evaluate((map) => ({ x: map.clientWidth / 2, y: map.clientHeight / 2 }));
    await page.keyboard.press("Enter");
    const zoomEvents = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
    expect(await controlledState(canvas)).toEqual(before);
    expect(zoomEvents).toEqual([{ type: viewport, detail: { viewport: {
      x: zoomAnchor.x - zoomAnchor.x * 0.8, y: zoomAnchor.y - zoomAnchor.y * 0.8, scale: 0.8,
    } } }]);

    await fit.focus();
    await page.keyboard.press("Enter");
    const rejected = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
    const fitViewport = rejected[1]?.detail.viewport;
    const fitFocus = () => fit.evaluateAll((buttons) => buttons.some((button) => button.matches(":focus")));
    const disclosureOpen = () => disclosure.evaluate((details: HTMLDetailsElement) => details.open);
    const keptOpen = await disclosureOpen();
    const keptFit = await fitFocus();
    expect(await controlledState(canvas)).toEqual(before);
    if (fitViewport === undefined) throw new Error("An operable native Fit should propose a fitted viewport");
    expect(Object.keys(fitViewport).sort()).toEqual(["scale", "x", "y"]);
    expect(Object.values(fitViewport).every(Number.isFinite)).toBe(true);
    expect(rejected).toEqual([...zoomEvents, { type: viewport, detail: { viewport: fitViewport } }]);

    await canvas.evaluate((element: OcelleWorkflowCanvas) => {
      element.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
        element.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
      }, { once: true });
    });
    if (!await fit.isVisible()) await summary.click();
    await fit.focus();
    await page.keyboard.press("Enter");
    const fitAccepted = await fitFocus();
    const keptDisclosureAfterAcceptance = await disclosureOpen();
    expect((await controlledState(canvas)).viewport).toEqual(fitViewport);
    const fittedRequests = [...rejected, { type: viewport, detail: { viewport: fitViewport } }];
    expect(await requests(page)).toEqual(fittedRequests);

    await canvas.evaluate(async (element: OcelleWorkflowCanvas, viewport) => {
      element.viewport = viewport;
      await element.updateComplete;
    }, before.viewport);
    await canvas.getByRole("combobox", { name: "Step" }).selectOption("revise");
    const revise = canvas.getByRole("button", { name: /^Revise(?:\b|$)/ });
    expect(await revise.count(), "the target is initially clipped and requires named reveal").toBe(0);
    const reveal = canvas.getByRole("button", { name: "Reveal step", exact: true });
    await reveal.focus();
    await page.keyboard.press("Enter");
    const revealEvents = await requests(page) as readonly { type: string; detail: WorkflowCanvasViewportRequestDetail }[];
    const revealed = revealEvents.at(-1)?.detail.viewport;
    if (revealed === undefined) throw new Error("Native named reveal must reach the host viewport contract");
    expect(revealed).not.toEqual(fitViewport);
    expect(revealEvents).toEqual([...fittedRequests, { type: viewport, detail: { viewport: revealed } }]);
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, viewport) => {
      element.viewport = viewport;
      await element.updateComplete;
    }, revealed);
    await expect.poll(() => focusedId(page)).toBe("revise");
    await page.keyboard.press("Enter");
    expect(await requests(page)).toEqual([...revealEvents, { type: selection, detail: { nodeId: "revise" } }]);
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: revealed });
    expect(await finish()).toEqual(clean);

    expect.soft(zoomOutInDock, "Zoom out is independently discoverable in the accessible dock").toBe(1);
    expect.soft(focusedZoom, "the real Zoom out target meets the design token and shows a keyboard focus cue").toBe(true);
    expect.soft({ keptOpen, keptFit, keptDisclosureAfterAcceptance, fitAccepted }, "docked Fit leaves the open pan disclosure intact and keeps native focus after either host response")
      .toEqual({ keptOpen: true, keptFit: true, keptDisclosureAfterAcceptance: true, fitAccepted: true });
  });
});

describe("workflow canvas quiet targets in the strict-CSP aggregate", () => {
  it.each(["light", "dark", "forced colors"] as const)("keeps compact paint separate from the complete authoring target in %s", async (display) => {
    const { page, finish } = await mount();
    await page.emulateMedia({ colorScheme: display === "dark" ? "dark" : "light", forcedColors: display === "forced colors" ? "active" : "none" });
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, display) => {
      document.documentElement.dataset.theme = display === "dark" ? "dark" : "light";
      element.graph = { ...element.graph, connections: [] };
      element.layout = [{ nodeId: "review", x: 25, y: 80 }, { nodeId: "publish", x: 310, y: 100 }, { nodeId: "revise", x: 538, y: 160 }];
      await element.updateComplete;
    }, display);
    await setPackagedCanvasSize(canvas, 720, 660);
    const initial = await controlledState(canvas);
    const review = canvas.getByRole("button", { name: /^Initial review/ });
    const publish = canvas.getByRole("button", { name: /^Publish/ });
    await page.keyboard.press("Tab");
    await review.focus();
    const targets = await canvas.evaluate((element: OcelleWorkflowCanvas) => {
      const root = element.shadowRoot;
      const map = root?.querySelector("svg.map");
      if (root === null || map == null) throw new Error("The packaged canvas must contain a real rendered map");
      const minimum = getComputedStyle(element, "::before");
      const minimumWidth = Number.parseFloat(minimum.width);
      const minimumHeight = Number.parseFloat(minimum.height);

      const opaqueHex = (value: string): string | null => {
        const rgb = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value);
        if (rgb === null || Number(rgb[4] ?? 1) === 0) return null;
        return `#${rgb.slice(1, 4).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("")}`;
      };
      const paint = (style: CSSStyleDeclaration) => {
        if (Number(style.opacity) === 0 || style.visibility !== "visible" || style.display === "none") return null;
        const stroke = Number(style.strokeOpacity) > 0 && Number.parseFloat(style.strokeWidth) > 0 ? opaqueHex(style.stroke) : null;
        return stroke ?? (Number(style.fillOpacity) > 0 ? opaqueHex(style.fill) : null);
      };
      const layer = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
      if (layer === null) throw new Error("The packaged map paint must be readable");
      const composite = (ground: string, color: string, opacity: number) => {
        layer.clearRect(0, 0, 1, 1);
        layer.globalAlpha = 1;
        layer.fillStyle = ground;
        layer.fillRect(0, 0, 1, 1);
        layer.globalAlpha = opacity;
        layer.fillStyle = color;
        layer.fillRect(0, 0, 1, 1);
        const channels = [...layer.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
      };
      const mapStyle = getComputedStyle(map);
      const background = mapStyle.backgroundColor;
      const grid = map.querySelector(".grid");
      const gridStyle = grid === null ? null : getComputedStyle(grid);
      const dot = map.querySelector<SVGGraphicsElement>("pattern .grid-dot");
      const dotStyle = dot === null ? null : getComputedStyle(dot);
      const tileId = dot?.closest("pattern")?.id;
      const dotOpacity = Number(dotStyle?.opacity) * Number(dotStyle?.fillOpacity)
        * Number(gridStyle?.opacity) * Number(gridStyle?.fillOpacity);
      const renderedDot = dot !== null && dotStyle !== null && gridStyle !== null && !!tileId
        && gridStyle.display !== "none" && gridStyle.visibility === "visible" && gridStyle.fill.includes(`#${tileId}`)
        && dotStyle.display !== "none" && dotStyle.visibility === "visible" && opaqueHex(dotStyle.fill) !== null
        && dot.getBBox().width > 0 && dotOpacity > 0;
      const dotGround = renderedDot ? composite(background, dotStyle.fill, dotOpacity) : null;
      map.addEventListener("pointerdown", (event) => {
        const target = event.target;
        if (!(event instanceof PointerEvent) || !(target instanceof SVGElement)) return;
        const value = { node: target.dataset.nodeId, outcome: target.dataset.outcomeId ?? null,
          trusted: event.isTrusted, captured: map.hasPointerCapture(event.pointerId) };
        const existing = JSON.parse(element.dataset.fixtureCanvasPointers ?? "[]") as unknown[];
        element.dataset.fixtureCanvasPointers = JSON.stringify([...existing, value]);
      });
      const handles = [
        { hit: '.move-handle[data-node-id="review"]', mark: ".move-mark" },
        { hit: '.outcome-handle[data-node-id="review"][data-outcome-id="approved"]', mark: ".outcome-mark" },
      ];
      return {
        ground: opaqueHex(background),
        dotGround,
        grid: { visible: renderedDot, hidden: gridStyle?.display === "none", inert: gridStyle?.pointerEvents === "none" },
        handles: handles.map(({ hit, mark }) => {
          const handle = root.querySelector(hit);
          if (handle === null) throw new Error(`The built graph must render ${hit}`);
          const bounds = handle.getBoundingClientRect();
          const decoration = handle.nextElementSibling?.matches(mark) === true ? handle.nextElementSibling : null;
          const inkBounds = decoration?.getBoundingClientRect();
          const inkStyle = decoration === null ? null : getComputedStyle(decoration);
          const stroke = Number.parseFloat(inkStyle?.strokeWidth ?? "0") || 0;
          const strokeColor = inkStyle === null ? null : opaqueHex(inkStyle.stroke);
          const strokeOpacity = Number(inkStyle?.opacity) * Number(inkStyle?.strokeOpacity);
          const strokeVisible = inkStyle !== null && strokeColor !== null && stroke > 0 && strokeOpacity > 0
            && inkStyle.visibility === "visible" && inkStyle.display !== "none";
          const point = { x: Math.ceil(bounds.left) + 3, y: Math.ceil(bounds.top) + 3 };
          return {
            hitSize: minimumWidth > 0 && minimumHeight > 0 && bounds.width >= minimumWidth && bounds.height >= minimumHeight,
            hitFound: root.elementFromPoint(point.x, point.y) === handle,
            hitPaint: paint(getComputedStyle(handle)),
            markPaint: strokeVisible ? composite(background, inkStyle.stroke, strokeOpacity) : null,
            markOnDot: strokeVisible && dotGround !== null ? composite(dotGround, inkStyle.stroke, strokeOpacity) : null,
            systemStroke: strokeVisible && strokeColor === opaqueHex(mapStyle.color),
            quiet: inkBounds !== undefined && inkBounds.width > 0 && inkBounds.height > 0
              && inkBounds.width + stroke < bounds.width && inkBounds.height + stroke < bounds.height
              && (inkBounds.width + stroke) * (inkBounds.height + stroke) < bounds.width * bounds.height / 3,
            inertMark: inkStyle?.pointerEvents === "none",
            nearEdge: point,
          };
        }),
      };
    });
    const cue = (button: Locator) => button.evaluate((element) => {
      const style = getComputedStyle(element);
      const root = element.getRootNode() as ShadowRoot;
      const hasVisibleSelection = [...root.querySelectorAll(".state")].some((state) =>
        state.textContent === "Selected" && state.getBoundingClientRect().height > 0 && getComputedStyle(state).visibility === "visible");
      return { pressed: element.getAttribute("aria-pressed"), label: hasVisibleSelection,
        outline: element.matches(":focus-visible") && style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0 };
    });
    const [move, wire] = targets.handles.map(({ nearEdge }) => nearEdge);
    const destination = await publish.boundingBox();
    if (move === undefined || wire === undefined || destination === null) throw new Error("Both built handles and their wiring destination must be measurable");
    const cues = { focused: await cue(review), selected: await cue(publish) };
    await page.mouse.move(move.x, move.y);
    await page.mouse.down();
    await page.mouse.move(move.x + 24, move.y + 16);
    await page.mouse.up();
    await packagedCanvasPresentation(canvas);
    await page.mouse.move(wire.x, wire.y);
    await page.mouse.down();
    await page.mouse.move(destination.x + destination.width / 2, destination.y + destination.height / 2);
    await page.mouse.up();
    const pointers = JSON.parse(await canvas.getAttribute("data-fixture-canvas-pointers") ?? "[]") as unknown;
    expect(await requests(page)).toEqual([
      { type: "ocelle-workflow-canvas-position-request", detail: { nodeId: "review", position: { x: 49, y: 96 } } },
      editRequest("connect", "publish"),
    ]);
    expect(pointers).toEqual([
      { node: "review", outcome: null, trusted: true, captured: true },
      { node: "review", outcome: "approved", trusted: true, captured: true },
    ]);
    expect(await controlledState(canvas)).toEqual(initial);
    const lattice = (await packagedCanvasPresentation(canvas)).grid;
    const overlapsDot = display !== "forced colors" && lattice !== null && await canvas.evaluate(async (element: OcelleWorkflowCanvas, lattice) => {
      const map = element.shadowRoot?.querySelector<SVGSVGElement>("svg.map");
      const frame = map?.getScreenCTM();
      const moveMark = '.move-handle[data-node-id="review"][data-ready] + .move-mark';
      const markCenter = () => {
        const mark = map?.querySelector<SVGGeometryElement>(moveMark);
        const transform = mark?.getScreenCTM();
        return mark == null || transform == null || frame == null ? null
          : mark.getPointAtLength(mark.getTotalLength() / 2).matrixTransform(transform).matrixTransform(frame.inverse());
      };
      const before = markCenter();
      const [pitchX, pitchY] = lattice.pitch;
      if (before === null || pitchX <= 0 || pitchY <= 0) return false;
      const nearest = (value: number, origin: number, pitch: number) => origin + Math.round((value - origin) / pitch) * pitch;
      const dot = new DOMPoint(nearest(before.x, lattice.origin[0], pitchX), nearest(before.y, lattice.origin[1], pitchY));
      const layout = element.layout;
      const scale = element.viewport.scale;
      element.layout = layout.map((entry) => entry.nodeId === "review" ? {
        ...entry, x: entry.x + (dot.x - before.x) / scale, y: entry.y + (dot.y - before.y) / scale,
      } : entry);
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => { resolve(); }));
      const aligned = markCenter();
      element.layout = layout;
      await element.updateComplete;
      return aligned !== null && Math.hypot(aligned.x - dot.x, aligned.y - dot.y) <= 0.25;
    }, lattice);
    expect(await finish()).toEqual(clean);

    expect.soft(cues, "an unselected keyboard-focused card and a separate selected card have independent visible treatments")
      .toEqual({ focused: { pressed: "false", label: false, outline: true }, selected: { pressed: "true", label: true, outline: false } });
    expect.soft(targets.handles.map(({ hitSize, hitFound, hitPaint }) => ({ hitSize, hitFound, hitPaint })),
      "the complete target remains reachable through the unpainted outer region on both handles").toEqual([
      { hitSize: true, hitFound: true, hitPaint: null }, { hitSize: true, hitFound: true, hitPaint: null },
    ]);
    expect(targets.handles.map(({ markPaint, quiet, inertMark }) => ({ quiet, inertMark,
      contrast: markPaint !== null && targets.ground !== null && contrastRatio(markPaint, targets.ground) >= 3,
    })), "the move and wire decorations are compact, noninteractive and visible over their real map ground").toEqual([
      { quiet: true, inertMark: true, contrast: true }, { quiet: true, inertMark: true, contrast: true },
    ]);
    const forced = display === "forced colors";
    expect(targets.grid, "the real dot lattice is visible in both themes and suppressed in forced colors").toEqual({ visible: !forced, hidden: forced, inert: true });
    expect(overlapsDot, "an accepted node position can bring the visible move stroke over the actual dot lattice").toBe(!forced);
    expect(targets.handles.map(({ systemStroke }) => !forced || systemStroke), "forced colors uses the system text stroke for both visible marks").toEqual([true, true]);
    const leastContrast = targets.handles.map(({ markPaint, markOnDot }) => Math.min(
      markPaint === null || targets.ground === null ? 0 : contrastRatio(markPaint, targets.ground),
      forced ? Infinity : markOnDot === null || targets.dotGround === null ? 0 : contrastRatio(markOnDot, targets.dotGround),
    ));
    for (const [index, ratio] of leastContrast.entries()) {
      const handle = index === 0 ? "move" : "wiring";
      expect.soft(ratio, `the compact ${handle} stroke meets 3:1 against its least favorable actual map ground`).toBeGreaterThanOrEqual(3);
    }
  });
});

interface CanvasMotionTrace {
  readonly before: readonly number[];
  readonly frames: readonly { geometry: readonly number[]; animating: boolean }[];
  readonly events: readonly string[];
}

async function armPackagedCanvasMotion(canvas: Locator, signal: string) {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, signal) => {
    const map = element.shadowRoot?.querySelector("svg.map");
    if (map == null) throw new Error("The packaged map is required to observe actual viewport and route geometry");
    const geometry = () => {
      const card = map.querySelector("foreignObject")?.getBoundingClientRect();
      const route = map.querySelector<SVGPathElement>("path.edge");
      const transform = route?.getScreenCTM();
      if (card === undefined || route == null || transform == null) throw new Error("The real rendered card and route must remain measurable");
      const end = route.getPointAtLength(route.getTotalLength()).matrixTransform(transform);
      return [card.x, card.y, end.x, end.y].map((point) => Math.round(point * 100) / 100);
    };
    const before = geometry();
    const frames: { geometry: number[]; animating: boolean }[] = [];
    const events: string[] = [];
    const observer = new AbortController();
    let active = false;
    let stable = 0;
    delete element.dataset.fixtureCanvasMotion;
    for (const type of ["animationstart", "transitionrun"]) {
      map.addEventListener(type, (event) => { if (active) events.push(event.type); }, { capture: true, signal: observer.signal });
    }
    element.addEventListener(signal, () => { active = true; }, { once: true });
    const sample = () => {
      if (active) {
        const coordinates = geometry();
        const animating = map.getAnimations({ subtree: true }).some((animation) => animation.pending || animation.playState === "running");
        const previous = frames.at(-1)?.geometry;
        stable = !animating && previous !== undefined && coordinates.every((point, index) => point === previous[index]) ? stable + 1 : 0;
        frames.push({ geometry: coordinates, animating });
        const changed = coordinates.some((point, index) => point !== before[index]);
        if ((changed && stable >= 4) || frames.length >= 60) {
          observer.abort();
          element.dataset.fixtureCanvasMotion = JSON.stringify({ before, frames, events } satisfies CanvasMotionTrace);
          return;
        }
      }
      requestAnimationFrame(sample);
    };
    await new Promise<void>((resolve) => requestAnimationFrame(() => { sample(); resolve(); }));
  }, signal);
  return async (): Promise<CanvasMotionTrace> => {
    await expect.poll(() => canvas.getAttribute("data-fixture-canvas-motion"), { timeout: 2_500 }).not.toBeNull();
    const observed = await canvas.getAttribute("data-fixture-canvas-motion");
    if (observed === null) throw new Error("The armed browser observer did not record the update");
    return JSON.parse(observed) as CanvasMotionTrace;
  };
}

describe("workflow canvas live motion in the strict-CSP aggregate", () => {
  it("keeps viewport and host route updates direct with reduced motion and retains normal final geometry and focus", async () => {
    const measure = async (reducedMotion: "reduce" | "no-preference") => {
      const { page, finish } = await mount();
      await page.emulateMedia({ reducedMotion });
      const canvas = page.locator("#canvas");
      await packagedRouteFixture(canvas);
      await packagedCanvasPresentation(canvas);
      const zoom = canvas.getByRole("button", { name: "Zoom in", exact: true });
      if (!await zoom.isVisible()) await canvas.locator("summary").click();
      await zoom.focus();
      const readControls = async () => {
        const named = canvas.getByRole("button", { name: /^(Zoom (?:in|out)|Fit(?: graph)?|Reveal step)$/ });
        const dock = canvas.getByRole("group", { name: zoomDockName, exact: true });
        return {
          focused: await zoom.evaluate((button) => button.matches(":focus")),
          reachable: await named.evaluateAll((buttons) => buttons.flatMap((button) =>
            button instanceof HTMLButtonElement && !button.disabled && button.getClientRects().length > 0 ? [button.textContent.trim()] : [])),
          docked: await dock.getByRole("button").allTextContents(),
        };
      };
      await canvas.evaluate((element: OcelleWorkflowCanvas) => {
        element.addEventListener("ocelle-workflow-canvas-viewport-request", (event) => {
          element.viewport = (event as CustomEvent<WorkflowCanvasViewportRequestDetail>).detail.viewport;
        }, { once: true });
      });
      const viewportTrace = await armPackagedCanvasMotion(canvas, viewport);
      await page.keyboard.press("Enter");
      const zoomed = await viewportTrace();
      const afterZoom = await readControls();
      const hostViewport = (await controlledState(canvas)).viewport;
      expect(await requests(page)).toEqual([{ type: viewport, detail: { viewport: hostViewport } }]);
      expect(hostViewport.scale).toBe(1.25);

      const hostRouteChange = "fixture-canvas-route-change";
      const routeTrace = await armPackagedCanvasMotion(canvas, hostRouteChange);
      await canvas.evaluate((element: OcelleWorkflowCanvas, signal) => {
        element.dispatchEvent(new Event(signal));
        element.layout = element.layout.map((position) => position.nodeId === "publish"
          ? { ...position, x: position.x + 29, y: position.y + 32 } : position);
      }, hostRouteChange);
      const routed = await routeTrace();
      const afterRoute = await readControls();
      expect(await requests(page)).toEqual([{ type: viewport, detail: { viewport: hostViewport } }]);
      expect(await finish()).toEqual(clean);
      return { zoomed, routed, afterZoom, afterRoute };
    };
    const normal = await measure("no-preference");
    const reduced = await measure("reduce");
    const settled = (trace: CanvasMotionTrace) => trace.frames.at(-1)?.geometry;
    for (const { observed, reference } of [
      { observed: reduced.zoomed, reference: normal.zoomed }, { observed: reduced.routed, reference: normal.routed },
    ]) {
      const final = settled(observed);
      expect(final, "the visible card or route actually changed during the sampled sequence").not.toEqual(observed.before);
      expect(final).toEqual(settled(reference));
      expect(observed.before).toEqual(reference.before);
      expect(observed.frames.length).toBeGreaterThanOrEqual(5);
      expect(observed.events, "no native transition or animation starts during the reduced-motion update").toEqual([]);
      expect(observed.frames.some(({ animating }) => animating)).toBe(false);
      expect(observed.frames.map(({ geometry }) => [observed.before, final].some((endpoint) =>
        endpoint?.every((point, index) => point === geometry[index]) === true)),
      "every frame during a reduced-motion update is at an endpoint, with no interpolated geometry").not.toContain(false);
    }
    expect([reduced.afterZoom, reduced.afterRoute]).toEqual([normal.afterZoom, normal.afterRoute]);
    expect(reduced.afterZoom.focused && reduced.afterRoute.focused, "native focus stays on Zoom in after both updates").toBe(true);
    for (const { reachable } of [reduced.afterZoom, reduced.afterRoute]) {
      expect(reachable, "the commands and named reveal stay reachable after each update")
        .toEqual(expect.arrayContaining(["Zoom out", "Zoom in", "Reveal step"]));
    }
    expect([reduced.afterZoom.docked, reduced.afterRoute.docked], "the independent dock keeps all three controls during both updates")
      .toEqual([["Zoom out", "Fit", "Zoom in"], ["Zoom out", "Fit", "Zoom in"]]);
  });
});

describe("workflow canvas directional paint in the strict-CSP aggregate", () => {
  it.each(["light", "dark", "forced"] as const)("keeps functional route and arrow paint legible in %s", async (theme) => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await packagedRouteFixture(canvas);
    await page.emulateMedia({ colorScheme: theme === "light" ? "light" : "dark", forcedColors: theme === "forced" ? "active" : "none" });
    await page.evaluate((theme) => { document.documentElement.dataset.theme = theme === "light" ? "light" : "dark"; }, theme);
    const paint = await canvas.evaluate((element) => {
      const map = element.shadowRoot?.querySelector("svg.map");
      const layer = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
      if (map == null || layer == null) throw new Error("The existing map paint must be readable");
      const mapStyle = getComputedStyle(map);
      const background = mapStyle.backgroundColor;
      const rgb = (ground: string, color = "transparent", alpha = 1) => {
        layer.clearRect(0, 0, 1, 1);
        layer.globalAlpha = 1;
        layer.fillStyle = ground;
        layer.fillRect(0, 0, 1, 1);
        layer.globalAlpha = alpha;
        layer.fillStyle = color;
        layer.fillRect(0, 0, 1, 1);
        const channels = [...layer.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
      };
      const paintOf = (element: Element, ground: string) => {
        const style = getComputedStyle(element);
        const fill = style.fill !== "none";
        const stroke = style.stroke !== "none";
        const color = fill ? style.fill : stroke ? style.stroke : "transparent";
        const opacity = Number(style.opacity) * Number(fill ? style.fillOpacity : style.strokeOpacity);
        return {
          shown: (fill || stroke) && opacity > 0 && style.display !== "none" && style.visibility === "visible",
          color: rgb(ground, color, opacity),
        };
      };
      const base = rgb(background);
      const dot = map.querySelector("pattern circle, pattern ellipse, pattern path, pattern rect");
      const dotGround = dot === null ? base : paintOf(dot, base).color;
      const marks = [...map.querySelectorAll("path.edge, .edge-arrow")];
      return {
        paths: map.querySelectorAll("path.edge").length,
        arrows: map.querySelectorAll(".edge-arrow").length,
        marks: marks.map((mark) => ({
          normal: paintOf(mark, base), dot: paintOf(mark, dotGround),
        })),
        base,
        dotGround,
      };
    });
    const clip = await canvas.getByRole("list", { name: "Outcome connections" })
      .getByRole("button", { name: "Follow Revise from Initial review via Rejected", exact: true }).count();
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
    const contrast = paint.marks.map(({ normal, dot }) => normal.shown
      && contrastRatio(normal.color, paint.base) >= 3
      && (theme === "forced" || contrastRatio(dot.color, paint.dotGround) >= 3));
    expect({ paths: paint.paths, arrows: paint.arrows, contrast, relationship: clip },
      "the real route and arrow marks meet functional contrast beside the named relationship").toEqual({
      paths: 2, arrows: 2, contrast: [true, true, true, true], relationship: 1,
    });
  });
});

const customClipCases = [
  { kind: "curve", name: "a curved CSS hole" },
  { kind: "notch", name: "a nonconvex CSS notch" },
  { kind: "d", name: "computed SVG path data in a shadow pane" },
  { kind: "slotted", name: "document SVG path data on a slotted pane" },
  { kind: "rule", name: "the inherited rule on an object-bounding-box SVG clip" },
  { kind: "definition-class", name: "a secondary class on the SVG definition" },
  { kind: "geometry-class", name: "a secondary class on the SVG path" },
  { kind: "definition-target", name: "SVG definition target churn" },
  { kind: "geometry-target", name: "SVG path target churn" },
  { kind: "unsupported", name: "an unsupported secondary shape on the SVG path" },
] as const;
type CustomClipKind = (typeof customClipCases)[number]["kind"];

/** Install the clip with CSS and DOM inputs a host can actually use under CSP. */
async function customClipPane(canvas: Locator, kind: CustomClipKind): Promise<void> {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, kind) => {
    const pane = element.parentElement;
    const host = document.getElementById("host");
    const node = element.shadowRoot?.querySelectorAll("ocelle-workflow-node")[1];
    const action = node?.shadowRoot?.querySelector("button");
    if (pane === null || host === null || action == null) throw new Error("Missing the custom clip fixture's pane or Publish action");
    await document.fonts.ready;
    const slotted = kind === "slotted";
    const slotRoot = slotted ? host.attachShadow({ mode: "open" }) : null;
    slotRoot?.append(document.createElement("slot"));
    const root = pane.getRootNode();
    if (!(root instanceof ShadowRoot || root instanceof Document)) throw new Error("Missing the clipping element's DOM tree");
    const stylesheet = new CSSStyleSheet();
    stylesheet.replaceSync("#pane { position: relative; } #fixture-clip-hit { position: absolute; inset: 0; z-index: 10; }");
    if (kind === "rule") stylesheet.insertRule("#pane { transform-origin: top left; transform: translateX(1px) scale(1.08, .94); }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, stylesheet];
    pane.classList.remove("fixture-custom-cut");
    const border = pane.getBoundingClientRect();
    const rect = action.getBoundingClientRect();
    const bounds = [rect.left - border.left, rect.top - border.top, rect.width, rect.height] as const;
    const [left, top, width, height] = bounds;
    const [cx, cy] = [left + width / 2, top + height / 2];
    const [rx, ry] = [width / 7, height / 6];
    const w = border.width;
    const h = border.height;
    const box = `M0 0H${String(w)}V${String(h)}H0Z`;
    const hole = `M${String(cx - rx)} ${String(cy - ry)}H${String(cx + rx)}V${String(cy + ry)}H${String(cx - rx)}Z`;
    const ruleBox = `M0 0H1V1H0Z M${String((cx - rx) / w)} ${String((cy - ry) / h)}H${String((cx + rx) / w)}V${String((cy + ry) / h)}H${String((cx - rx) / w)}Z`;
    const outer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    outer.id = "fixture-custom-definitions";
    outer.setAttribute("width", "0");
    outer.setAttribute("height", "0");
    outer.setAttribute("aria-hidden", "true");
    const defs = document.createElementNS(outer.namespaceURI, "defs");
    const definition = document.createElementNS(outer.namespaceURI, "clipPath");
    const path = document.createElementNS(outer.namespaceURI, "path");
    defs.id = "fixture-custom-defs";
    definition.id = "fixture-custom-primary";
    path.id = "fixture-custom-path";
    if (kind === "rule") definition.setAttribute("clipPathUnits", "objectBoundingBox");
    path.setAttribute("d", kind === "rule" ? ruleBox : box);
    definition.append(path);
    defs.append(definition);
    outer.append(defs);
    if (root instanceof Document) root.body.append(outer);
    else root.append(outer);
    // Pin a same-ID shadow decoy. The actual slotted element still resolves its document definition.
    const decoy = outer.cloneNode(true);
    if (!(decoy instanceof SVGSVGElement)) throw new Error("Could not create the shadow-local SVG control");
    decoy.removeAttribute("id");
    decoy.querySelector("path")?.setAttribute("d", "M0 0H4V4H0Z");
    slotRoot?.append(decoy);
    const secondary = document.createElementNS(outer.namespaceURI, "clipPath");
    const innerPath = document.createElementNS(outer.namespaceURI, "path");
    secondary.id = "fixture-custom-secondary";
    innerPath.setAttribute("d", `${box} ${hole}`);
    innerPath.setAttribute("clip-rule", "evenodd");
    secondary.append(innerPath);
    const attachment = kind.startsWith("definition") ? definition : path;
    const isTarget = kind.endsWith("target");
    const invalidated = () => {
      if (isTarget) defs.append(secondary);
      else if (kind.endsWith("class") || kind === "unsupported") attachment.classList.add("fixture-custom-secondary");
      else if (kind === "rule") defs.classList.add("fixture-custom-rule");
      else if (kind === "d" || slotted) path.classList.add("fixture-custom-data");
      else pane.classList.add("fixture-custom-cut");
    };
    const restored = () => {
      if (isTarget) secondary.remove();
      else attachment.classList.remove("fixture-custom-secondary");
      defs.classList.remove("fixture-custom-rule");
      path.classList.remove("fixture-custom-data");
      pane.classList.remove("fixture-custom-cut");
    };
    if (kind.endsWith("class")) defs.append(secondary);
    if (isTarget) attachment.classList.add("fixture-custom-secondary");
    const curve = `${box} M${String(cx - rx)} ${String(cy)}A${String(rx)} ${String(ry)} 0 1 0 ${String(cx + rx)} ${String(cy)}A${String(rx)} ${String(ry)} 0 1 0 ${String(cx - rx)} ${String(cy)}Z`;
    const notch = `M0 0H${String(w)}V${String(cy - ry)}H${String(cx - rx)}V${String(cy + ry)}H${String(w)}V${String(h)}H0Z`;
    const secondaryValue = kind === "unsupported" ? `path(evenodd, "${box} ${hole}")` : "url(#fixture-custom-secondary)";
    const rules = `
      .fixture-custom-rule { clip-rule: evenodd; }
      .fixture-custom-data { d: path("${box} ${hole}"); clip-rule: evenodd; }
      .fixture-custom-secondary { clip-path: ${secondaryValue}; }
    `;
    if (kind === "d") {
      if (!(root instanceof ShadowRoot)) throw new Error("The interior pane must have a shadow root");
      pane.setAttribute("part", "fixture-custom-pane");
      const partSheet = new CSSStyleSheet();
      partSheet.replaceSync("#host::part(fixture-custom-pane) { clip-path: url(#fixture-custom-primary); }");
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, partSheet];
      const homonym = outer.cloneNode(true);
      if (!(homonym instanceof SVGSVGElement)) throw new Error("Could not create the document SVG control");
      homonym.removeAttribute("id");
      homonym.querySelector("path")?.setAttribute("d", "M0 0H4V4H0Z");
      document.body.append(homonym);
    } else if (slotRoot !== null) {
      const slottedSheet = new CSSStyleSheet();
      slottedSheet.replaceSync("::slotted(#pane) { clip-path: url(#fixture-custom-primary); }");
      slotRoot.adoptedStyleSheets = [slottedSheet];
    } else stylesheet.insertRule(`#pane { clip-path: ${kind === "curve" || kind === "notch" ? "none" : "url(#fixture-custom-primary)"}; }`);
    const shape = new CSSStyleSheet();
    shape.replaceSync(`${rules} #pane.fixture-custom-cut { clip-path: path(evenodd, "${kind === "curve" ? curve : notch}"); }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, shape];
    // Dispatch only in the test's page context. No handler is added to the canvas implementation.
    pane.addEventListener("fixture-custom-cut", invalidated);
    pane.addEventListener("fixture-custom-restore", restored);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, kind);
}

/** Read native clipping independently of whether the canvas has made the real action inert. */
async function customClipSnapshot(canvas: Locator) {
  return canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
    const pane = element.parentElement;
    const action = element.shadowRoot?.querySelectorAll("ocelle-workflow-node")[1]?.shadowRoot?.querySelector("button");
    if (pane === null || action == null) throw new Error("Missing pane or Publish action for the native hit witness");
    const root = pane.getRootNode();
    if (!(root instanceof ShadowRoot || root instanceof Document)) throw new Error("Missing the native hit witness root");
    const bounds = action.getBoundingClientRect();
    const points = [[0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85], [0.5, 0.5]] as const;
    const probe = document.createElement("div");
    probe.id = "fixture-clip-hit";
    probe.setAttribute("aria-hidden", "true");
    pane.append(probe);
    const hits = points.map(([x, y]) => root.elementFromPoint(bounds.left + bounds.width * x, bounds.top + bounds.height * y) === probe);
    probe.remove();
    const intersection = await new Promise<number | undefined>((resolve) => {
      const observer = new IntersectionObserver(([entry]) => {
        observer.disconnect();
        resolve(entry?.intersectionRatio);
      });
      observer.observe(action);
    });
    return { hits, bounds: bounds.toJSON() as unknown, pane: pane.getBoundingClientRect().toJSON() as unknown, intersection };
  });
}

async function svgClipInputs(canvas: Locator) {
  return canvas.evaluate((element) => {
    const pane = element.parentElement;
    const root = pane?.getRootNode();
    if (pane == null || !(root instanceof ShadowRoot || root instanceof Document)) throw new Error("Missing the fixture's clip tree");
    const definition = root.querySelector("#fixture-custom-primary");
    const path = root.querySelector("#fixture-custom-path");
    if (definition === null || path === null) throw new Error("Missing the fixture's clip definition");
    const css = getComputedStyle(path);
    return { url: getComputedStyle(pane).clipPath, definitionUrl: getComputedStyle(definition).clipPath, pathUrl: css.clipPath,
      path: css.getPropertyValue("d"), rule: css.clipRule, transform: css.transform };
  });
}

async function changeCustomClip(canvas: Locator, state: "cut" | "restore"): Promise<void> {
  await canvas.evaluate(async (element, state) => {
    element.parentElement?.dispatchEvent(new Event(`fixture-custom-${state}`));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, state);
}

describe("workflow canvas custom host clips in the strict-CSP aggregate", () => {
  it.each(customClipCases)("updates the same action and raw accessibility membership for $name", async ({ kind }) => {
    const { page, finish } = await mount(kind !== "slotted");
    const canvas = page.locator("#canvas");
    await customClipPane(canvas, kind);
    const original = await canvas.locator("ocelle-workflow-node").nth(1).locator("button").elementHandle();
    const reveal = page.getByRole("button", { name: "Reveal step" });
    const before = await controlledState(canvas);
    const beforeHits = await customClipSnapshot(canvas);
    const beforeInputs = await svgClipInputs(canvas);
    const initialNames = await canvasActionNames(page);
    await changeCustomClip(canvas, "cut");
    const hiddenHits = await customClipSnapshot(canvas);
    const hiddenInputs = await svgClipInputs(canvas);
    const hiddenNames = await canvasActionNames(page);
    const hiddenState = await controlledState(canvas);
    const hiddenRequests = await requests(page);
    const discoverable = await page.getByRole("combobox", { name: "Step" }).getByRole("option", { name: "Publish" }).count();
    const checkRoutes = kind === "curve" || kind === "notch";
    const traverse = async () => {
      await reveal.focus();
      await page.keyboard.press("Tab");
      const forward = await focusedId(page);
      await canvas.getByRole("button", { name: /^Follow Publish / }).focus();
      await page.keyboard.press("Shift+Tab");
      return { forward, backward: await focusedId(page) };
    };
    let hiddenRoutes: unknown;
    if (checkRoutes) {
      const entered = await traverse();
      await original.evaluate((button) => { button.focus({ preventScroll: true }); });
      const direct = await focusedId(page);
      await page.keyboard.press("ArrowRight");
      const arrow = await focusedId(page);
      await page.keyboard.press("End");
      const end = await focusedId(page);
      await page.keyboard.press("Enter");
      hiddenRoutes = { entered, direct, arrow, end, recorded: await requests(page) };
    }
    const axe = () => audit(page.mainFrame(), () => page.addScriptTag({ url: "axe.js" }), axeSetup().rules, "host");
    const auditResults = kind === "definition-target" ? await axe() : [];
    await changeCustomClip(canvas, "restore");
    const restoredHits = await customClipSnapshot(canvas);
    const restoredInputs = await svgClipInputs(canvas);
    const restoredNames = await canvasActionNames(page);
    const sameAction = await original.evaluate((button) => {
      const node = (button.getRootNode() as ShadowRoot).host;
      const root = node.getRootNode() as ShadowRoot;
      return button.isConnected && root.querySelectorAll("ocelle-workflow-node")[1]?.shadowRoot?.querySelector("button") === button;
    });
    const restoredState = await controlledState(canvas);
    const restoredRequests = await requests(page);
    const restoredAuditResults = kind === "definition-target" ? await axe() : [];
    let restoredRoutes: unknown;
    if (checkRoutes) {
      const entered = await traverse();
      restoredRoutes = { entered, original: await original.evaluate((button) => button.isConnected && button.matches(":focus")) };
    }
    const full = [true, true, true, true, true];
    const hidden = [true, true, true, true, false];
    const selectedReview = [{ type: selection, detail: { nodeId: "review" } }];
    const nativeNames = ["Initial review", "Publish"].sort();
    expect(await finish()).toEqual(clean);
    expect([...auditResults, ...restoredAuditResults].filter(({ kind }) => kind === "violation")).toEqual([]);
    expect(beforeHits.hits, "paint probe reaches the complete original action").toEqual(full);
    expect(restoredHits).toEqual(beforeHits);
    expect({ ...hiddenHits, hits: beforeHits.hits }).toEqual(beforeHits);
    expect(hiddenHits.hits, "only the interior hit disappears").toEqual(hidden);
    expect(restoredInputs).toEqual(beforeInputs);
    expect(sameAction, "the same original button is available again before input").toBe(true);
    const targetOnlyInputs = kind.endsWith("target") ? hiddenInputs : beforeInputs;
    expect(targetOnlyInputs, "target-only churn keeps both CSS URLs and the primary silhouette inputs fixed").toEqual(beforeInputs);
    expect({ hiddenState, restoredState, hiddenRequests, discoverable }).toEqual({ hiddenState: before, restoredState: before, hiddenRequests: [], discoverable: 1 });
    expect({ initialNames: initialNames.sort(), hiddenNames: hiddenNames.sort(), restoredNames: restoredNames.sort() },
      "raw AX membership follows the proved outline before keyboard input").toEqual({
      initialNames: nativeNames,
      hiddenNames: /class|target|unsupported/.test(kind) ? [] : ["Initial review"],
      restoredNames: nativeNames,
    });
    expect(restoredRequests).toEqual(checkRoutes ? selectedReview : []);
    expect(hiddenRoutes).toEqual(checkRoutes ? { entered: { forward: "review", backward: "review" }, direct: "review", arrow: "review", end: "review", recorded: selectedReview } : undefined);
    expect(restoredRoutes).toEqual(checkRoutes ? { entered: { forward: "publish", backward: "publish" }, original: true } : undefined);
  });
});

it("treats the missing internal SVG reference like no clip despite a document homonym", async () => {
  const { page, finish } = await mount(true);
  const canvas = page.locator("#canvas");
  const before = await controlledState(canvas);
  const enterAndActivate = async () => {
    const names = await canvasActionNames(page);
    await page.getByRole("button", { name: "Reveal step" }).focus();
    await page.keyboard.press("Tab");
    const focused = await focusedId(page);
    await page.keyboard.press("Enter");
    return { names: names.sort(), focused };
  };
  const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
  const unstyled = await publish.evaluate((button) => button.getBoundingClientRect().toJSON() as unknown);
  const ordinary = await enterAndActivate();
  await customClipPane(canvas, "d");
  await changeCustomClip(canvas, "cut");
  const applied = await customClipSnapshot(canvas);
  const reference = await canvas.evaluate(async (element) => {
    const pane = element.parentElement;
    if (pane === null) throw new Error("Missing pane for dangling SVG control");
    const root = pane.getRootNode();
    if (!(root instanceof ShadowRoot)) throw new Error("The local SVG definition must be inside a shadow root");
    const local = root.getElementById("fixture-custom-primary");
    const outer = document.getElementById("fixture-custom-primary");
    if (local === null || outer === null) throw new Error("Both same-ID definitions must exist before removal");
    const before = getComputedStyle(pane).clipPath;
    local.remove();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { before, after: getComputedStyle(pane).clipPath, outside: outer.isConnected };
  });
  const dangling = await customClipSnapshot(canvas);
  const available = await enterAndActivate();
  const publishSelection = { type: selection, detail: { nodeId: "publish" } };
  expect(await requests(page)).toEqual([publishSelection, publishSelection]);
  expect(await controlledState(canvas)).toEqual(before);
  expect(await finish()).toEqual(clean);
  expect(reference).toEqual({ before: 'url("#fixture-custom-primary")', after: 'url("#fixture-custom-primary")', outside: true });
  expect(applied.hits).toEqual([true, true, true, true, false]);
  expect(dangling.hits).toEqual([true, true, true, true, true]);
  expect(dangling.bounds).toEqual(unstyled);
  expect(available).toEqual(ordinary);
  expect(ordinary).toEqual({ focused: "publish", names: ["Initial review", "Publish"] });
});

it("rejects a trusted native click after a custom clip changes during capture", async () => {
  const { page, finish } = await mount(true);
  const canvas = page.locator("#canvas");
  const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
  await customClipPane(canvas, "curve");
  const box = await publish.boundingBox();
  if (box === null) throw new Error("Publish must have a native hit location");
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const first = [{ type: selection, detail: { nodeId: "publish" } }];
  await page.mouse.click(point.x, point.y);
  expect(await requests(page), "trusted positive control activates the original Publish action").toEqual(first);
  const before = await controlledState(canvas);
  const original = await publish.elementHandle();
  await canvas.evaluate((element: OcelleWorkflowCanvas) => {
    const pane = element.parentElement;
    const button = element.shadowRoot?.querySelectorAll("ocelle-workflow-node")[1]?.shadowRoot?.querySelector("button");
    if (pane === null || button == null) throw new Error("The capture guard needs the original Publish action");
    document.addEventListener("click", (event) => {
      const root = button.getRootNode() as ShadowRoot;
      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const atButton = () => root.elementFromPoint(x, y)?.closest("button") === button;
      const before = atButton();
      pane.dispatchEvent(new Event("fixture-custom-cut"));
      element.dataset.fixtureCapture = JSON.stringify({ trusted: event.isTrusted, reached: event.composedPath().includes(button), before, after: atButton() });
    }, { capture: true, once: true });
  });
  await page.mouse.click(point.x, point.y);
  expect(await canvas.getAttribute("data-fixture-capture")).toBe('{"trusted":true,"reached":true,"before":true,"after":false}');
  const clipped = await customClipSnapshot(canvas);
  expect(clipped.intersection).toBe(1);
  expect(await original.evaluate((button) => button.isConnected)).toBe(true);
  expect(await controlledState(canvas)).toEqual(before);
  const result = { stream: await requests(page), names: await canvasActionNames(page) };
  expect(await finish()).toEqual(clean);
  expect(result, "the scoped captured click adds no selection and the changed clip removes Publish from the native tree")
    .toEqual({ stream: first, names: ["Initial review"] });
});

it("clears trusted move capture and preview after a custom clip hides its source", async () => {
  const { page, finish } = await mount(true);
  const canvas = page.locator("#canvas");
  await customClipPane(canvas, "notch");
  const obj = canvas.locator("svg.map foreignObject").nth(1);
  const start = await obj.getAttribute("x");
  const before = await controlledState(canvas);
  const handle = canvas.locator('svg.map .move-handle[data-node-id="publish"]');
  const point = await handle.evaluate((target) => {
    const map = target.closest("svg");
    if (map === null) throw new Error("The Move handle must have an SVG capture surface");
    map.addEventListener("pointerdown", (event) => {
      const hit = event;
      map.dataset.fixtureMove = JSON.stringify({ trusted: hit.isTrusted, target: hit.composedPath().includes(target), id: hit.pointerId, captured: map.hasPointerCapture(hit.pointerId) });
    }, { once: true });
    const rect = target.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 24, point.y + 8);
  const map = canvas.locator("svg.map");
  const active = await map.evaluate((map) => {
    const encoded = map.getAttribute("data-fixture-move");
    if (encoded === null) throw new Error("The trusted down event must reach the Move handle");
    const witness = JSON.parse(encoded) as { trusted: boolean; target: boolean; id: number; captured: boolean };
    const matrix = (map as SVGSVGElement).getScreenCTM();
    if (matrix === null) throw new Error("The captured source must have a screen transform");
    return { ...witness, frame: [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f] };
  });
  expect(active).toMatchObject({ trusted: true, target: true, captured: true });
  await expect.poll(() => obj.getAttribute("x"), { message: "the captured move enters a nonzero preview" }).not.toBe(start);
  expect(await requests(page)).toEqual([]);
  await changeCustomClip(canvas, "cut");
  const after = await map.evaluate((map, pointer) => {
    const matrix = (map as SVGSVGElement).getScreenCTM();
    if (matrix === null) throw new Error("The host-only clip must retain the map frame");
    return { captured: map.hasPointerCapture(pointer), frame: [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f] };
  }, active.id);
  const preview = await obj.getAttribute("x");
  await page.mouse.up();
  expect(await controlledState(canvas)).toEqual(before);
  const recorded = await requests(page);
  expect(await finish()).toEqual(clean);
  expect({ after, preview, requests: recorded }, "a clip-only edit cancels capture before release without sending a request")
    .toEqual({ after: { captured: false, frame: active.frame }, preview: start, requests: [] });
});

it("recovers from disabled Fit only to a control with a fully painted scaled outline", async () => {
  const { page, finish } = await mount(true);
  const canvas = page.locator("#canvas");
  await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
    const root = element.getRootNode();
    if (!(root instanceof ShadowRoot)) throw new Error("The scaled dock needs an enclosing shadow pane");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("#pane { overflow: visible; transform-origin: top left; transform: scale(2, 1); } #canvas { --ocelle-color-focus: #b411e9; }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    element.graph = { nodes: element.graph.nodes.slice(0, 2), connections: [] };
    element.layout = [{ nodeId: "review", x: 30, y: 30 }, { nodeId: "publish", x: 230, y: 70 }];
    await element.updateComplete;
    await document.fonts.ready;
  });
  const fit = canvas.getByRole("button", { name: "Fit", exact: true });
  const zoomOut = canvas.getByRole("button", { name: "Zoom out", exact: true });
  const zoomIn = canvas.getByRole("button", { name: "Zoom in", exact: true });
  await expect.poll(() => fit.isEnabled(), { message: "the two positioned cards have an enabled scoped Fit control" }).toBe(true);
  await zoomOut.focus();
  const guide = await zoomOut.evaluate((button) => {
    const root = button.getRootNode() as ShadowRoot;
    const pane = root.host.parentElement;
    const paneRoot = pane?.getRootNode();
    const map = root.querySelector("svg.map");
    if (pane == null || !(paneRoot instanceof ShadowRoot) || map === null) throw new Error("The Fit fixture needs its pane and map");
    const bounds = button.getBoundingClientRect();
    const paneBounds = pane.getBoundingClientRect();
    const mapBounds = map.getBoundingClientRect();
    const scale = paneBounds.width / pane.offsetWidth;
    const css = getComputedStyle(button);
    const width = Number.parseFloat(css.outlineWidth);
    const gap = Number.parseFloat(css.outlineOffset);
    const raw = width + gap;
    const mapped = raw * scale;
    const edge = bounds.left - (raw + mapped) / 2;
    const y = Math.floor((bounds.top + bounds.bottom) / 2);
    const top = mapBounds.bottom - paneBounds.top - 2;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`#pane.fixture-fit-cut { clip-path: inset(${String(top)}px 0 0 ${String((edge - paneBounds.left) / scale)}px); }`);
    paneRoot.adoptedStyleSheets = [...paneRoot.adoptedStyleSheets, sheet];
    return { rawFits: bounds.left - raw > edge, mappedClipped: bounds.left - mapped < edge, y, mapped,
      clipped: Math.ceil(bounds.left - mapped + 1), retained: Math.floor(bounds.left - gap * scale - 1) };
  });
  expect(guide).toMatchObject({ rawFits: true, mappedClipped: true });
  const ring = async () => {
    const image = PNG.sync.read(await page.screenshot());
    const colorAt = (x: number) => [...image.data.subarray((guide.y * image.width + x) * 4, (guide.y * image.width + x) * 4 + 3)];
    return { clipped: colorAt(guide.clipped), retained: colorAt(guide.retained) };
  };
  const ink = [180, 17, 233];
  const beforeRing = await ring();
  const clipDock = async (clipped: boolean) => canvas.evaluate(async (element, clipped) => {
    element.parentElement?.classList.toggle("fixture-fit-cut", clipped);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, clipped);
  await clipDock(true);
  const cutRing = await ring();
  expect(beforeRing).toEqual({ clipped: ink, retained: ink });
  expect(cutRing.clipped).not.toEqual(ink);
  expect(cutRing.retained).toEqual(ink);
  await clipDock(false);
  await expect.poll(() => fit.isEnabled()).toBe(true);
  await zoomOut.focus();
  await page.keyboard.press("Tab");
  expect(await fit.evaluate((button) => button.matches(":focus-visible"))).toBe(true);
  await zoomOut.evaluate((button) => {
    button.addEventListener("focus", () => { button.dataset.fixtureFitRecovery = "true"; }, { once: true });
  });
  const before = await controlledState(canvas);
  await clipDock(true);
  await expect.poll(() => fit.isEnabled()).toBe(false);
  expect(await canvasControlOutlinePaints(zoomIn), "the expected fallback has a fully painted prospective keyboard outline").toBe(true);
  const fallback = await zoomIn.boundingBox();
  if (fallback === null) throw new Error("The verified fallback must have a paint box");
  const image = PNG.sync.read(await page.screenshot());
  const pixel = (guide.y * image.width + Math.ceil(fallback.x - guide.mapped + 1)) * 4;
  const recovered = { wrongControlFocused: await zoomOut.getAttribute("data-fixture-fit-recovery"),
    fallbackFocused: await zoomIn.evaluate((button) => button.matches(":focus-visible")),
    fallbackInk: [...image.data.subarray(pixel, pixel + 3)], state: await controlledState(canvas), stream: await requests(page),
  };
  expect(await finish()).toEqual(clean);
  expect(recovered, "Fit skips a zoom control whose border fits but whose mapped focus ring is clipped")
    .toEqual({ wrongControlFocused: null, fallbackFocused: true, fallbackInk: ink, state: before, stream: [] });
});

it("composes a host CSS path with a second pane's established rectangular clip", async () => {
  const { page, finish } = await mount(true);
  const canvas = page.locator("#canvas");
  await customClipPane(canvas, "curve");
  await canvas.evaluate(async (element) => {
    const pane = element.parentElement;
    const root = pane?.getRootNode();
    if (pane == null || !(root instanceof ShadowRoot)) throw new Error("The composed case needs the existing shadow pane");
    const outer = document.createElement("div");
    outer.id = "fixture-second-pane";
    pane.before(outer);
    outer.append(pane);
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("#fixture-second-pane { inline-size: 760px; clip-path: inset(0 0 0 200px); }");
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const before = await controlledState(canvas);
  const available = await canvasActionNames(page);
  await changeCustomClip(canvas, "cut");
  const bothClipped = await canvasActionNames(page);
  await changeCustomClip(canvas, "restore");
  const result = { available, bothClipped, restored: await canvasActionNames(page), state: await controlledState(canvas), stream: await requests(page) };
  expect(await finish()).toEqual(clean);
  expect(result, "the outer inset and inner curved hole independently exclude their own native action")
    .toEqual({ available: ["Publish"], bothClipped: [], restored: ["Publish"], state: before, stream: [] });
});

it("composes a host CSS path with the established built Move handle overlap", async () => {
  expect(await assertBuiltMoveHandleOverlap(true), "the existing Move handle still occludes Review independently of the host clip on Publish")
    .toEqual({ eligible: ["Publish"], hidden: [], restored: ["Publish"] });
});

type BuiltRevealClip = "none" | "unapplied" | "curve" | "notch" | "document" | "bounds" | "internal" | "slotted" | "provisional";
type BuiltNamedRoute = "Reveal" | "Follow";
type BuiltRevealDisplay = "light" | "dark" | "forced colors";

async function builtRevealPocket(canvas: Locator, clip: BuiltRevealClip, readOnly = false) {
  return canvas.evaluate(async (element: OcelleWorkflowCanvas, { clip, readOnly }) => {
    const pane = element.parentElement;
    const host = document.getElementById("host");
    const root = pane?.getRootNode();
    if (pane == null || host === null || !(root instanceof Document || root instanceof ShadowRoot)) {
      throw new Error("The named handoff needs its real host pane");
    }
    const css = new CSSStyleSheet();
    css.replaceSync(`
      #pane { position: relative; overflow: scroll; }
      #canvas { margin: 12px; }
      #fixture-reveal-scroll, #fixture-reveal-paint { position: absolute; }
      #fixture-reveal-scroll { inset: 520px auto auto 790px; inline-size: 1px; block-size: 1px; pointer-events: none; }
      #fixture-reveal-paint { inset: 0; inline-size: 100%; block-size: 100%; z-index: 20; }
    `);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, css];
    const spacer = document.createElement("div");
    spacer.id = "fixture-reveal-scroll";
    pane.append(spacer);
    const slotRoot = clip === "slotted" ? host.attachShadow({ mode: "open" }) : null;
    slotRoot?.append(document.createElement("slot"));
    element.mode = readOnly ? "read-only" : "author";
    element.graph = { nodes: element.graph.nodes.slice(0, 2), connections: element.graph.connections.slice(0, 1) };
    const hasPocket = clip !== "none" && clip !== "unapplied";
    element.layout = [{ nodeId: "review", x: 12, y: 95 }, { nodeId: "publish", x: hasPocket ? 395 : 321, y: 95 }];
    await element.updateComplete;
    await document.fonts.ready;
    pane.scrollTo(5, 7);
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));

    const map = element.shadowRoot?.querySelector<SVGSVGElement>("svg.map");
    const publish = [...element.shadowRoot?.querySelectorAll("ocelle-workflow-node") ?? []]
      .find((node) => node.nodeId === "publish")?.shadowRoot?.querySelector("button");
    if (map == null || publish == null) throw new Error("The named handoff needs the real map and Publish action");
    const paneBox = pane.getBoundingClientRect();
    const mapBox = map.getBoundingClientRect();
    const action = publish.getBoundingClientRect();
    const token = getComputedStyle(publish);
    const outset = Number.parseFloat(token.getPropertyValue("--ocelle-focus-width"))
      + Number.parseFloat(token.getPropertyValue("--ocelle-focus-offset"));
    const halfWidth = action.width / 2 + outset;
    const halfHeight = action.height / 2 + outset;
    const cx = mapBox.left - paneBox.left + mapBox.width / 3;
    const cy = mapBox.top - paneBox.top + mapBox.height * 0.57;
    const rx = halfWidth * 1.29;
    const ry = halfHeight * 1.95;
    const top = mapBox.top - paneBox.top;
    const bottom = mapBox.bottom - paneBox.top;
    const cxScreen = cx + paneBox.left;
    const cyScreen = cy + paneBox.top;
    const columns = [mapBox.left + halfWidth, (mapBox.left + mapBox.right) / 2, mapBox.right - halfWidth];
    const knownViewport = { x: cxScreen - (action.left + action.right) / 2, y: cyScreen - (action.top + action.bottom) / 2, scale: 1 };
    const outlineFits = (left: number) => ((Math.abs(left - cxScreen) + halfWidth) / rx) ** 2 + (halfHeight / ry) ** 2 < 1;

    const id = "fixture-phase-two-clip";
    const objectBounds = clip === "bounds";
    const x = (value: number) => String(objectBounds ? value / paneBox.width : value);
    const y = (value: number) => String(objectBounds ? value / paneBox.height : value);
    const rect = (left: number, top: number, right: number, bottom: number) => `M${x(left)} ${y(top)}H${x(right)}V${y(bottom)}H${x(left)}Z`;
    const strips = `${rect(0, 0, paneBox.width, top)} ${rect(0, bottom, paneBox.width, paneBox.height)}`;
    const oval = `M${x(cx - rx)} ${y(cy)}A${x(rx)} ${y(ry)} 0 1 0 ${x(cx + rx)} ${y(cy)}A${x(rx)} ${y(ry)} 0 1 0 ${x(cx - rx)} ${y(cy)}Z`;
    const notch = `M${x(cx - rx)} ${y(cy - ry)}H${x(cx + rx)}V${y(cy - halfHeight * 0.8)}H${x(cx + rx * 0.9)}V${y(cy + halfHeight * 0.8)}H${x(cx + rx)}V${y(cy + ry)}H${x(cx - rx)}Z`;
    const path = clip === "provisional" ? strips : `${strips} ${clip === "notch" ? notch : oval}`;

    if (clip === "curve" || clip === "notch" || clip === "provisional") {
      css.insertRule(`#pane.fixture-reveal-active { clip-path: path(evenodd, "${path}"); }`);
    } else if (clip !== "none") {
      const addDefinition = (tree: Document | ShadowRoot, d: string) => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("width", "0");
        svg.setAttribute("height", "0");
        svg.setAttribute("aria-hidden", "true");
        const definition = document.createElementNS(svg.namespaceURI, "clipPath");
        definition.setAttribute("id", id);
        definition.setAttribute("clipPathUnits", objectBounds ? "objectBoundingBox" : "userSpaceOnUse");
        const shape = document.createElementNS(svg.namespaceURI, "path");
        shape.setAttribute("d", d);
        definition.append(shape);
        svg.append(definition);
        (tree instanceof Document ? tree.body : tree).append(svg);
      };
      if (clip !== "unapplied") addDefinition(root, path);
      if (clip === "internal") {
        pane.setAttribute("part", "fixture-handoff-pane");
        const rule = new CSSStyleSheet();
        rule.replaceSync(`#host::part(fixture-handoff-pane) { clip-path: url(#${id}); }`);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, rule];
        addDefinition(document, "M0 0H3V3H0Z");
      } else if (slotRoot !== null) {
        const rule = new CSSStyleSheet();
        rule.replaceSync(`::slotted(#pane) { clip-path: url(#${id}); }`);
        slotRoot.adoptedStyleSheets = [rule];
        addDefinition(slotRoot, "M0 0H3V3H0Z");
      } else css.insertRule(`#pane { clip-path: url(#${id}); }`);
    }
    pane.classList.add("fixture-reveal-active");
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    return {
      knownViewport, path, localTarget: root.getElementById(id)?.localName ?? null,
      computed: getComputedStyle(pane).clipPath, scroll: [pane.scrollLeft, pane.scrollTop],
      pocket: [cxScreen, cyScreen, rx, ry] as const, outline: [halfWidth, halfHeight] as const,
      columns: columns.map((column) => ({ x: column, fits: outlineFits(column) })), centerFits: outlineFits(cxScreen),
      mapInterior: [[mapBox.left + 25, cyScreen], [cxScreen, cyScreen], [mapBox.right - 25, cyScreen]],
    };
  }, { clip, readOnly });
}

async function builtRevealHits(canvas: Locator, control: Locator, extra: number[][] = []) {
  const bounds = await control.evaluate((action) => {
    const rect = action.getBoundingClientRect();
    const style = getComputedStyle(action);
    const outset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width"))
      + Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
    return { x: [rect.left - outset, (rect.left + rect.right) / 2, rect.right + outset],
      y: [rect.top - outset, (rect.top + rect.bottom) / 2, rect.bottom + outset] };
  });
  return canvas.evaluate((element, { bounds, extra }) => {
    const pane = element.parentElement;
    const tree = pane?.getRootNode();
    if (pane == null || !(tree instanceof Document || tree instanceof ShadowRoot)) throw new Error("Missing the original pane hit surface");
    const probe = document.createElement("div");
    probe.id = "fixture-reveal-paint";
    probe.setAttribute("aria-hidden", "true");
    pane.append(probe);
    const hit = (x: number, y: number) => tree.elementFromPoint(x, y) === probe;
    const outline = bounds.y.flatMap((y) => bounds.x.map((x) => hit(x, y)));
    const points = extra.map(([x, y]) => x !== undefined && y !== undefined && hit(x, y));
    probe.remove();
    return { outline, points };
  }, { bounds, extra });
}

async function builtPaintedFocus(page: Page, control: Locator) {
  const outline = await control.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const offset = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth) / 2;
    const centerX = (bounds.left + bounds.right) / 2;
    const centerY = (bounds.top + bounds.bottom) / 2;
    const swatch = document.createElement("canvas").getContext("2d");
    if (swatch === null) throw new Error("Cannot normalize the browser's actual outline color");
    swatch.fillStyle = style.outlineColor;
    swatch.fillRect(0, 0, 1, 1);
    const color = [...swatch.getImageData(0, 0, 1, 1).data];
    return { focused: element.matches(":focus-visible"), solid: style.outlineStyle === "solid", color,
      points: [[centerX, bounds.top - offset, 0, -1], [bounds.right + offset, centerY, 1, 0],
        [centerX, bounds.bottom + offset, 0, 1], [bounds.left - offset, centerY, -1, 0]] as const };
  });
  const image = PNG.sync.read(await page.screenshot());
  const alpha = (outline.color[3] ?? 0) / 255;
  const pixel = (x: number, y: number, channel: number) => image.data[(Math.floor(y) * image.width + Math.floor(x)) * 4 + channel];
  const painted = outline.points.map(([x, y, nx, ny]) => {
    if (!outline.solid || alpha === 0) return false;
    return [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => {
      return [-4, 4].some((distance) => outline.color.slice(0, 3).every((foreground, channel) => {
        const background = pixel(x + nx * distance, y + ny * distance, channel) ?? 0;
        const actual = pixel(x + dx, y + dy, channel) ?? 0;
        return Math.abs(actual - (foreground * alpha + background * (1 - alpha))) <= 1;
      }));
    }));
  });
  return { focused: outline.focused, painted };
}

async function builtRevealControls(page: Page, route: BuiltNamedRoute) {
  const picker = page.getByRole("combobox", { name: "Step" });
  const reveal = page.getByRole("button", { name: "Reveal step", exact: true });
  const follow = page.getByRole("button", { name: "Follow Publish from Initial review via Approved", exact: true });
  await picker.selectOption("publish");
  if (route === "Reveal") {
    await picker.evaluate((control) => { control.focus({ preventScroll: true }); });
    await page.keyboard.press("Tab");
  } else {
    await follow.evaluate((control) => { control.focus({ preventScroll: true }); });
  }
  return { picker, reveal, follow, initiator: route === "Reveal" ? reveal : follow };
}

async function acceptBuiltReveal(canvas: Locator, accepted: WorkflowCanvasViewportRequestDetail["viewport"]) {
  await canvas.evaluate(async (element: OcelleWorkflowCanvas, accepted) => {
    element.viewport = accepted;
    await element.updateComplete;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
  }, accepted);
}

async function builtNamedProposal(page: Page) {
  const stream = await requests(page) as readonly { readonly type: string; readonly detail: WorkflowCanvasViewportRequestDetail }[];
  expect(stream, "one finite viewport request, with no selection or edit request").toHaveLength(1);
  const proposal = stream[0];
  if (proposal === undefined) throw new Error("Missing the viewport request");
  expect(proposal).toEqual({ type: viewport, detail: { viewport: { x: expect.any(Number) as unknown, y: expect.any(Number) as unknown, scale: 1 } } });
  expect(Object.values(proposal.detail.viewport).every(Number.isFinite), "the proposed viewport is finite").toBe(true);
  return proposal;
}

describe("workflow canvas named handoff through a strict-CSP host clip", { timeout: 20_000 }, () => {
  it.each(["Reveal", "Follow"] as const)("keeps %s local with equivalent no-clip and browser-proven unapplied paint", async (route) => {
    const controls = [];
    for (const clip of ["none", "unapplied"] as const) {
      const { page, finish } = await mount();
      const canvas = page.locator("#canvas");
      const fixture = await builtRevealPocket(canvas, clip);
      const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
      const original = await publish.elementHandle();
      expect(fixture.scroll).toEqual([5, 7]);
      expect(fixture.localTarget).toBeNull();
      expect(fixture.computed).toMatch(clip === "none" ? /^none$/ : /url\(.*#fixture-phase-two-clip/);
      const paint = await builtRevealHits(canvas, publish, fixture.mapInterior);
      expect(paint, "the map and whole native outline paint in both cases")
        .toEqual({ outline: Array<boolean>(9).fill(true), points: [true, true, true] });
      expect(await canvasActionNames(page)).toEqual(["Initial review", "Publish"]);
      const { initiator } = await builtRevealControls(page, route);
      const before = await controlledState(canvas);
      controls.push({ paint, before });
      expect(await initiator.evaluate((control) => control.matches(":focus"))).toBe(true);
      await page.keyboard.press("Enter");
      expect(await original.evaluate((button) => button.isConnected && button.matches(":focus"))).toBe(true);
      expect(await controlledState(canvas)).toEqual(before);
      expect(await requests(page)).toEqual([]);
      expect(await finish()).toEqual(clean);
      openPage = undefined;
    }
    expect(controls[1], "the unresolved reference leaves the same inputs, scroll and paint as the no-clip control").toEqual(controls[0]);
  });

  it.each(["light", "dark", "forced colors"] as const)("paints the measured pocket and actual native focus in %s", async (display) => {
    const { page, finish } = await mount(true);
    await page.emulateMedia({ colorScheme: display === "dark" ? "dark" : "light", forcedColors: display === "forced colors" ? "active" : "none" });
    await page.evaluate((display) => { document.documentElement.dataset.theme = display === "dark" ? "dark" : "light"; }, display);
    const canvas = page.locator("#canvas");
    const fixture = await builtRevealPocket(canvas, "curve");
    const original = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
    const before = await controlledState(canvas);
    expect(await canvasActionNames(page)).toEqual([]);
    await acceptBuiltReveal(canvas, fixture.knownViewport);
    expect((await builtRevealHits(canvas, original)).outline).toEqual(Array<boolean>(9).fill(true));
    expect(await canvasActionNames(page), "the clipped peer stays absent when the original Publish is exposed").toEqual(["Publish"]);
    const reveal = page.getByRole("button", { name: "Reveal step", exact: true });
    await reveal.evaluate((control) => { control.focus({ preventScroll: true }); });
    await page.keyboard.press("Tab");
    expect(await builtPaintedFocus(page, original)).toEqual({ focused: true, painted: [true, true, true, true] });
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: fixture.knownViewport });
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
  });

  it.each([
    { route: "Reveal", clip: "curve", display: "light" },
    { route: "Follow", clip: "curve", display: "light" },
    { route: "Reveal", clip: "curve", display: "dark" },
    { route: "Follow", clip: "curve", display: "forced colors" },
    { route: "Reveal", clip: "notch", display: "light" },
    { route: "Reveal", clip: "document", display: "light" },
    { route: "Reveal", clip: "bounds", display: "light" },
    { route: "Reveal", clip: "internal", display: "light" },
    { route: "Reveal", clip: "slotted", display: "light" },
  ] satisfies { route: BuiltNamedRoute; clip: BuiltRevealClip; display: BuiltRevealDisplay }[])(
    "exposes the original native action after one $route proposal through $clip in $display", async ({ route, clip, display }) => {
      const { page, finish } = await mount(clip === "internal" || clip === "bounds");
      await page.emulateMedia({ colorScheme: display === "dark" ? "dark" : "light", forcedColors: display === "forced colors" ? "active" : "none" });
      await page.evaluate((display) => { document.documentElement.dataset.theme = display === "dark" ? "dark" : "light"; }, display);
      const canvas = page.locator("#canvas");
      const fixture = await builtRevealPocket(canvas, clip, display === "dark");
      const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
      const original = await publish.elementHandle();
      expect(fixture.scroll).toEqual([5, 7]);
      expect(fixture.centerFits && fixture.columns.every(({ fits }) => !fits), "the measured complete outline fits only between the inherited sample columns")
        .toBe(true);
      expect(await builtRevealHits(canvas, publish, fixture.mapInterior), "browser paint identifies the lone pocket and clips the initial destination")
        .toEqual({ outline: Array<boolean>(9).fill(false), points: [false, true, false] });
      expect(await canvasActionNames(page), "no native action seeds the custom placement").toEqual([]);
      const { reveal, follow, initiator } = await builtRevealControls(page, route);
      await reveal.evaluate((control) => { control.focus({ preventScroll: true }); });
      await page.keyboard.press("Tab");
      expect(await follow.evaluate((control) => control.matches(":focus")), "sequential entry skips the clipped native map").toBe(true);
      await initiator.evaluate((control) => { control.focus({ preventScroll: true }); });
      expect(await builtPaintedFocus(page, initiator), "the named strip paints all four sides of the initiating focus ring")
        .toEqual({ focused: true, painted: [true, true, true, true] });
      const before = await controlledState(canvas);
      await page.keyboard.press("Enter");
      const proposal = await builtNamedProposal(page);
      expect(await initiator.evaluate((control) => control.matches(":focus-visible"))).toBe(true);
      expect(await canvasActionNames(page)).toEqual([]);
      expect(await controlledState(canvas)).toEqual(before);
      const partial = { ...fixture.knownViewport, x: fixture.knownViewport.x + fixture.pocket[2] / 2 };
      await acceptBuiltReveal(canvas, partial);
      const partialPaint = (await builtRevealHits(canvas, publish)).outline;
      expect([partialPaint[4], partialPaint.every(Boolean)], "a partial update paints the action center without exposing the whole outline")
        .toEqual([true, false]);
      expect(await requests(page)).toEqual([proposal]);
      expect(await initiator.evaluate((control) => control.matches(":focus-visible"))).toBe(true);
      expect(await canvasActionNames(page)).toEqual([]);
      const accepted = proposal.detail.viewport;
      await acceptBuiltReveal(canvas, accepted);
      const observed = {
        outline: (await builtRevealHits(canvas, publish)).outline,
        original: await original.evaluate((button) => button.isConnected && button.matches(":focus-visible")),
        focus: await builtPaintedFocus(page, publish), names: await canvasActionNames(page), state: await controlledState(canvas),
        clip: await canvas.evaluate((element) => getComputedStyle(element.parentElement ?? element).clipPath), stream: await requests(page),
      };
      await reveal.evaluate((control) => { control.focus({ preventScroll: true }); });
      await page.keyboard.press("Tab");
      expect({ ...observed, sequential: await original.evaluate((button) => button.matches(":focus")),
        traversalStream: await requests(page), diagnostics: await finish() },
      "the one host-accepted proposal exposes the complete outline in the fixed pocket and focuses the identical action")
        .toEqual({ outline: Array<boolean>(9).fill(true), original: true, focus: { focused: true, painted: [true, true, true, true] },
          names: ["Publish"], state: { ...before, viewport: accepted }, clip: fixture.computed, stream: [proposal],
          sequential: true, traversalStream: [proposal], diagnostics: clean });
    });

  it("keeps Follow provisional when even an accepted finite proposal cannot expose an action", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await builtRevealPocket(canvas, "provisional");
    const { initiator } = await builtRevealControls(page, "Follow");
    const before = await controlledState(canvas);
    await page.keyboard.press("Enter");
    const proposal = await builtNamedProposal(page);
    await acceptBuiltReveal(canvas, proposal.detail.viewport);
    expect({ focused: await initiator.evaluate((button) => button.matches(":focus")), map: await canvasActionNames(page),
      state: await controlledState(canvas), stream: await requests(page), diagnostics: await finish() })
      .toEqual({ focused: true, map: [], state: { ...before, viewport: proposal.detail.viewport }, stream: [proposal], diagnostics: clean });
  });

  it("cancels a withheld Reveal when focus leaves and keeps unpositioned actions inert", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    const fixture = await builtRevealPocket(canvas, "curve");
    const { reveal, follow } = await builtRevealControls(page, "Reveal");
    const before = await controlledState(canvas);
    await page.keyboard.press("Enter");
    const proposal = await builtNamedProposal(page);
    expect(await reveal.evaluate((button) => button.matches(":focus"))).toBe(true);
    const after = page.getByRole("button", { name: "After canvas", exact: true });
    await after.click();
    await acceptBuiltReveal(canvas, fixture.knownViewport);
    expect(await canvasActionNames(page)).toEqual(["Publish"]);
    expect(await after.evaluate((button) => button.matches(":focus"))).toBe(true);
    expect(await controlledState(canvas)).toEqual({ ...before, viewport: fixture.knownViewport });
    await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
      element.layout = element.layout.filter(({ nodeId }) => nodeId !== "publish");
      await element.updateComplete;
    });
    expect(await reveal.isDisabled() && await follow.isDisabled()).toBe(true);
    await reveal.evaluate((button: HTMLButtonElement) => { button.click(); });
    await follow.evaluate((button: HTMLButtonElement) => { button.click(); });
    expect(await requests(page)).toEqual([proposal]);
    expect(await finish()).toEqual(clean);
  });

  it("recovers to a painted Step outline when the pending Reveal border fits and its ring is cut", async () => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    const fixture = await builtRevealPocket(canvas, "curve");
    const { reveal, picker } = await builtRevealControls(page, "Reveal");
    expect(await builtPaintedFocus(page, reveal)).toEqual({ focused: true, painted: [true, true, true, true] });
    const before = await controlledState(canvas);
    await page.keyboard.press("Enter");
    const proposal = await builtNamedProposal(page);
    await reveal.evaluate(async (button, path) => {
      const host = (button.getRootNode() as ShadowRoot).host;
      const pane = host.parentElement;
      if (pane === null || !(pane.getRootNode() instanceof ShadowRoot)) throw new Error("The named ring needs its shadow pane");
      const paneBox = pane.getBoundingClientRect();
      const bounds = button.getBoundingClientRect();
      const style = getComputedStyle(button);
      const outset = Number.parseFloat(style.getPropertyValue("--ocelle-focus-width"))
        + Number.parseFloat(style.getPropertyValue("--ocelle-focus-offset"));
      const left = bounds.left - paneBox.left - 1;
      const right = bounds.right - paneBox.left + 1;
      const top = bounds.top - paneBox.top;
      const notch = `M${String(left)} ${String(top - outset - 1)}H${String(right)}V${String(top - 0.5)}H${String(left)}Z`;
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`#pane.fixture-reveal-ring-cut { clip-path: path(evenodd, "${path} ${notch}"); }`);
      const root = pane.getRootNode() as ShadowRoot;
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      pane.classList.add("fixture-reveal-ring-cut");
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    }, fixture.path);
    const cut = await builtRevealHits(canvas, reveal);
    expect([cut.outline[1], cut.outline[4]], "native paint cuts the top prospective ring and leaves the control interior visible")
      .toEqual([false, true]);
    expect((await builtRevealHits(canvas, picker)).outline, "the recovery Step retains its complete prospective outline")
      .toEqual(Array<boolean>(9).fill(true));
    await acceptBuiltReveal(canvas, { ...before.viewport, x: 3, y: 2 });
    const observed = { focus: await builtPaintedFocus(page, picker), state: await controlledState(canvas),
      stream: await requests(page), action: await focusedId(page), diagnostics: await finish() };
    expect(observed, "pending focus recovers only to the verified named outline while the map action remains clipped")
      .toEqual({ focus: { focused: true, painted: [true, true, true, true] }, state: { ...before, viewport: { ...before.viewport, x: 3, y: 2 } },
        stream: [proposal], action: null, diagnostics: clean });
  });
});

async function builtRectangularEffects(canvas: Locator) {
  const review = canvas.locator("ocelle-workflow-node").nth(0).locator("button");
  const publish = canvas.locator("ocelle-workflow-node").nth(1).locator("button");
  const original = await review.elementHandle();
  await canvas.evaluate(async (element: OcelleWorkflowCanvas) => {
    const pane = element.parentElement;
    const root = pane?.getRootNode();
    const nodes = element.shadowRoot?.querySelectorAll("ocelle-workflow-node");
    const review = nodes?.[0]?.shadowRoot?.querySelector("button");
    const publish = nodes?.[1]?.shadowRoot?.querySelector("button");
    if (pane == null || !(root instanceof ShadowRoot) || review == null || publish == null) {
      throw new Error("The rectangular paint fixture needs the pane and both original actions");
    }
    await document.fonts.ready;
    const peer = publish.getBoundingClientRect();
    const frame = pane.getBoundingClientRect();
    const width = peer.left + peer.width * 0.75 - frame.left;
    const height = element.getBoundingClientRect().height * 0.9;
    const style = new CSSStyleSheet();
    style.replaceSync(`#pane { inline-size: ${String(width)}px; block-size: ${String(height)}px; overflow: hidden; }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, style];
    pane.scrollTop = 7;

    const input: { type: string; key?: string; target: string; trusted: boolean; point?: [number, number] }[] = [];
    const listen = (event: MouseEvent | KeyboardEvent) => {
      const path = event.composedPath();
      const target = path.includes(review) ? "review" : path.includes(publish) ? "publish" : path.includes(pane) ? "pane" : "other";
      const origin = event instanceof KeyboardEvent ? { key: event.key } : { point: [event.clientX, event.clientY] as [number, number] };
      input.push({ type: event.type, target, trusted: event.isTrusted, ...origin });
      element.dataset.rectangularInput = JSON.stringify(input);
    };
    document.addEventListener("keydown", listen, true);
    document.addEventListener("click", listen, true);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  return { review, publish, original };
}

async function builtRectangularGeometry(canvas: Locator) {
  return canvas.evaluate((element: OcelleWorkflowCanvas) => {
    const pane = element.parentElement;
    const nodes = element.shadowRoot?.querySelectorAll("ocelle-workflow-node");
    const review = nodes?.[0]?.shadowRoot?.querySelector("button");
    const publish = nodes?.[1]?.shadowRoot?.querySelector("button");
    if (pane === null || review == null || publish == null) throw new Error("Missing the measured rectangular fixture");
    const { left, top } = pane.getBoundingClientRect();
    const clip = { left, top, right: left + pane.clientWidth, bottom: top + pane.clientHeight };
    const measure = (button: HTMLButtonElement) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      const css = getComputedStyle(button);
      const outset = Number.parseFloat(css.getPropertyValue("--ocelle-focus-width"))
        + Number.parseFloat(css.getPropertyValue("--ocelle-focus-offset"));
      return {
        bounds: { left, top, right, bottom },
        fullOutline: outset > 0 && clip.left < left - outset && clip.top < top - outset
          && right + outset < clip.right && bottom + outset < clip.bottom,
        intersection: {
          left: Math.max(left, clip.left), top: Math.max(top, clip.top),
          right: Math.min(right, clip.right), bottom: Math.min(bottom, clip.bottom),
        },
      };
    };
    return { clip, review: measure(review), publish: measure(publish) };
  });
}

async function applyBuiltRectangularEffect(canvas: Locator, property: "filter" | "mask-image", value: string) {
  return canvas.evaluate(async (element: OcelleWorkflowCanvas, { property, value }) => {
    const pane = element.parentElement;
    const root = pane?.getRootNode();
    if (pane == null || !(root instanceof ShadowRoot)) throw new Error("Missing the rectangular effect pane");
    const effect = new CSSStyleSheet();
    effect.replaceSync(`#pane.effect { ${property}: ${value}; }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, effect];
    pane.classList.add("effect");
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await element.updateComplete;
    return getComputedStyle(pane).getPropertyValue(property);
  }, { property, value });
}

async function builtRectangularRing(page: Page, original: ElementHandle<HTMLElement | SVGElement>, filter: string) {
  const ring = await original.evaluate((button, filter) => {
    const box = button.getBoundingClientRect();
    const css = getComputedStyle(button);
    const distance = Number.parseFloat(css.outlineOffset) + Number.parseFloat(css.outlineWidth) / 2;
    const centerX = (box.left + box.right) / 2;
    const centerY = (box.top + box.bottom) / 2;
    const sample = document.createElement("canvas").getContext("2d");
    if (sample === null) throw new Error("The browser cannot represent the filtered focus color");
    sample.filter = filter;
    sample.fillStyle = css.outlineColor;
    sample.fillRect(0, 0, 1, 1);
    return {
      visible: button.isConnected && button.matches(":focus-visible") && css.outlineStyle === "solid",
      rgba: [...sample.getImageData(0, 0, 1, 1).data],
      points: [[centerX, box.top - distance, 0, -1], [box.right + distance, centerY, 1, 0],
        [centerX, box.bottom + distance, 0, 1], [box.left - distance, centerY, -1, 0]] as const,
    };
  }, filter);
  const image = PNG.sync.read(await page.screenshot());
  const alpha = (ring.rgba[3] ?? 0) / 255;
  const pixel = (x: number, y: number, channel: number) => image.data[(Math.floor(y) * image.width + Math.floor(x)) * 4 + channel];
  return ring.points.map(([x, y, nx, ny]) => ring.visible && alpha > 0 && [-1, 0, 1].some((dx) => {
    return [-1, 0, 1].some((dy) => [-4, 4].some((distance) => ring.rgba.slice(0, 3).every((foreground, channel) => {
      const background = pixel(x + nx * distance, y + ny * distance, channel) ?? 0;
      const actual = pixel(x + dx, y + dy, channel) ?? 0;
      return Math.abs(actual - (foreground * alpha + background * (1 - alpha))) <= 2;
    })));
  }));
}

async function rectangularClick(page: Page, part: { left: number; right: number; top: number; bottom: number }) {
  const point = [Math.floor((part.left + part.right) / 2), Math.floor((part.top + part.bottom) / 2)] as const;
  await page.mouse.click(...point);
  return { type: "click", target: "pane", trusted: true, point };
}

function rectangularInput(canvas: Locator): Promise<readonly unknown[]> {
  return canvas.evaluate((element) => JSON.parse(element.dataset.rectangularInput ?? "[]") as readonly unknown[]);
}

async function builtRectangularEffectSample(canvas: Locator, page: Page) {
  const [x, y] = await canvas.evaluate((element) => {
    const pane = element.parentElement;
    const root = pane?.getRootNode();
    if (pane == null || !(root instanceof ShadowRoot)) throw new Error("Missing the pane's paint witness surface");
    const style = new CSSStyleSheet();
    style.replaceSync(`#pane { position: relative; }
      #fixture-effect-swatch { position: absolute; left: ${String(Math.floor(pane.clientWidth * 0.75))}px; top: 24px;
        width: 3px; height: 3px; background: rgb(255, 0, 255); z-index: 20; pointer-events: none; }`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, style];
    const swatch = element.ownerDocument.createElement("span");
    swatch.id = "fixture-effect-swatch";
    swatch.setAttribute("aria-hidden", "true");
    pane.append(swatch);
    const box = swatch.getBoundingClientRect();
    return [Math.floor(box.left + box.width / 2), Math.floor(box.top + box.height / 2)] as const;
  });
  return async () => {
    const image = PNG.sync.read(await page.screenshot());
    const start = (y * image.width + x) * 4;
    return [...image.data.subarray(start, start + 3)];
  };
}

describe("workflow canvas rectangular host effects in the strict-CSP aggregate", () => {
  it.each(["grayscale(1)", "opacity(1)"])("retains the original fully painted native action through %s", async (filter) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    const { review, publish, original } = await builtRectangularEffects(canvas);
    const before = await controlledState(canvas);
    const geometry = await builtRectangularGeometry(canvas);
    const intersection = [await observeClipping(review), await observeClipping(publish)];
    expect(before.scroll).toEqual([0, 7]);
    expect(geometry.review.fullOutline).toBe(true);
    expect(geometry.review.intersection).toEqual(geometry.review.bounds);
    expect(geometry.publish.fullOutline).toBe(false);
    expect(geometry.publish.intersection.right).toBeLessThan(geometry.publish.bounds.right);
    expect(geometry.publish.intersection.right).toBeGreaterThan(geometry.publish.bounds.left);
    expect(intersection[0]?.intersectionRatio).toBe(1);
    const peerRatio = intersection[1]?.intersectionRatio ?? 0;
    expect(peerRatio).toBeGreaterThan(0);
    expect(peerRatio).toBeLessThan(1);
    expect(await canvasActionNames(page)).toEqual(["Initial review"]);
    const reveal = page.getByRole("button", { name: "Reveal step" });
    await reveal.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    await page.keyboard.press("Tab");
    expect(await original.evaluate((button) => button.matches(":focus-visible"))).toBe(true);
    expect(await builtRectangularRing(page, original, "none")).toEqual([true, true, true, true]);
    await reveal.evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    const oldInputCount = (await rectangularInput(canvas)).length;

    expect(await applyBuiltRectangularEffect(canvas, "filter", filter)).toBe(filter);
    expect(await builtRectangularGeometry(canvas)).toEqual(geometry);
    expect([await observeClipping(review), await observeClipping(publish)]).toEqual(intersection);
    expect(await requests(page), "a host-only filter update emits no requests").toEqual([]);

    const names = await canvasActionNames(page);
    await page.keyboard.press("Tab");
    const originalFocused = await original.evaluate((button) => button.isConnected && button.matches(":focus-visible"));
    const painted = await builtRectangularRing(page, original, filter);
    if (originalFocused) {
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
    }
    const beforePeer = await requests(page);
    const peerGesture = await rectangularClick(page, geometry.publish.intersection);
    const focusedPeer = await publish.evaluate((button: HTMLButtonElement) => {
      button.focus({ preventScroll: true });
      return button.matches(":focus");
    });
    expect(focusedPeer, "the partly painted peer cannot take native focus").toBe(false);
    expect(await requests(page), "a trusted click in the exposed part of the peer emits no selection").toEqual(beforePeer);
    expect(await rectangularInput(canvas)).toEqual(expect.arrayContaining([peerGesture]));
    const state = await controlledState(canvas);
    const input = (await rectangularInput(canvas)).slice(oldInputCount);
    expect(await finish()).toEqual(clean);
    expect({ names, originalFocused, painted, selection: beforePeer, input, state },
      "the verified filter preserves the original action, its painted outline, and the controlled host state").toMatchObject({
      names: ["Initial review"], originalFocused: true, painted: [true, true, true, true],
      selection: [{ type: selection, detail: { nodeId: "review" } }],
      state: before,
      input: expect.arrayContaining([
        { type: "keydown", key: "Tab", target: "pane", trusted: true },
        { type: "keydown", key: "Enter", target: "review", trusted: true },
        { type: "click", target: "review", trusted: true, point: [0, 0] },
      ]) as unknown,
    });
  });

  it.each([
    ["filter", "opacity(0)"],
    ["filter", "blur(1px)"],
    ["mask-image", "linear-gradient(to right, black 50%, transparent 50%)"],
  ] as const)("withholds native focus and activation with applied %s %s", async (property, effect) => {
    const { page, finish } = await mount(true);
    const canvas = page.locator("#canvas");
    await builtRectangularEffects(canvas);
    const samplePaint = await builtRectangularEffectSample(canvas, page);
    const originalPaint = await samplePaint();
    const before = await controlledState(canvas);
    const geometry = await builtRectangularGeometry(canvas);
    expect(originalPaint).toEqual([255, 0, 255]);
    expect(geometry.review.fullOutline).toBe(true);
    expect(await canvasActionNames(page)).toEqual(["Initial review"]);

    const applied = await applyBuiltRectangularEffect(canvas, property, effect);
    expect(property === "mask-image" ? applied.startsWith("linear-gradient(") : applied === effect).toBe(true);
    expect(await samplePaint(), "the applied host effect changes the real swatch pixels").not.toEqual(originalPaint);
    expect(await builtRectangularGeometry(canvas)).toEqual(geometry);
    expect(await requests(page)).toEqual([]);
    expect(await controlledState(canvas), "applying the host effect does not move or edit the canvas").toEqual(before);
    await page.getByRole("button", { name: "Reveal step" })
      .evaluate((button: HTMLButtonElement) => { button.focus({ preventScroll: true }); });
    expect(await controlledState(canvas)).toEqual(before);
    await page.keyboard.press("Tab");
    const focused = await focusedId(page);
    const afterKeyboard = await controlledState(canvas);
    expect({ ...afterKeyboard, scroll: before.scroll }, "native Tab navigation preserves the controlled canvas inputs").toEqual(before);
    const visiblePart = (await builtRectangularGeometry(canvas)).review.intersection;
    const gesture = await rectangularClick(page, visiblePart);

    expect(await canvasActionNames(page)).toEqual([]);
    expect(focused).toBeNull();
    expect(await rectangularInput(canvas)).toEqual(expect.arrayContaining([gesture]));
    expect(await requests(page)).toEqual([]);
    expect(await controlledState(canvas), "the blocked pointer input retains the host state after Tab").toEqual(afterKeyboard);
    expect(await finish()).toEqual(clean);
  });
});

describe("workflow canvas keyboard outline clearance", () => {
  it.each(["default", "larger"] as const)("paints every zoom dock stroke above adjacent controls with the %s outline", async (profile) => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, larger) => {
      const sheet = new CSSStyleSheet();
      const tokens = larger ? "--ocelle-focus-width: 5px; --ocelle-focus-offset: 3px;" : "";
      sheet.replaceSync(`#canvas { --ocelle-color-focus: rgb(180, 17, 233); ${tokens} }`);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    }, profile === "larger");
    const dock = canvas.getByRole("group", { name: zoomDockName, exact: true });
    await page.getByRole("button", { name: "After canvas" }).focus();
    const strokes = [];
    for (const name of ["Zoom in", "Fit", "Zoom out"]) {
      await page.keyboard.press("Shift+Tab");
      const button = dock.getByRole("button", { name, exact: true });
      const ring = await button.evaluate((control) => {
        const { left, right, top, bottom } = control.getBoundingClientRect();
        const style = getComputedStyle(control);
        const width = Number.parseFloat(style.outlineWidth);
        const offset = Number.parseFloat(style.outlineOffset);
        const x = (left + right) / 2;
        const y = (top + bottom) / 2;
        const points = Array.from({ length: width }, (_, index) => {
          const distance = offset + index + 0.5;
          return [[x, top - distance], [right + distance, y], [x, bottom + distance], [left - distance, y]] as const;
        });
        return { visible: control.matches(":focus-visible"), width, offset, points };
      });
      expect([ring.visible, ring.width, ring.offset], `keyboard outline on ${name}`).toEqual(profile === "larger" ? [true, 5, 3] : [true, 3, 2]);
      const image = PNG.sync.read(await page.screenshot());
      for (const row of ring.points) {
        for (const [x, y] of row) {
          const start = (Math.floor(y) * image.width + Math.floor(x)) * 4;
          const rgb = [...image.data.subarray(start, start + 3)];
          if (rgb.join(",") !== "180,17,233") strokes.push({ name, x, y, rgb });
        }
      }
    }
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
    expect(strokes, "no pixel across the width of a keyboard ring is obscured by a neighboring control").toEqual([]);
  });
});

describe("workflow canvas keyboard scroll clearance", () => {
  it.each(["default", "larger"] as const)("keeps the %s ring in the viewport on native Tab to the footer", async (profile) => {
    const { page, finish } = await mount();
    const canvas = page.locator("#canvas");
    await canvas.evaluate(async (element: OcelleWorkflowCanvas, larger) => {
      const sheet = new CSSStyleSheet();
      const tokens = larger ? "--ocelle-focus-width: 5px; --ocelle-focus-offset: 3px;" : "";
      sheet.replaceSync(`#host { padding-block-start: 0.3px; } #canvas { ${tokens} }`);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      await element.updateComplete;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); })));
    }, profile === "larger");
    const follow = canvas.getByRole("button", { name: /^Follow Publish / });
    const height = await follow.evaluate((button) => Math.floor(button.getBoundingClientRect().bottom) - 8);
    await page.setViewportSize({ width: 900, height });
    await canvas.getByRole("button", { name: /^Follow Revise / }).evaluate((control: HTMLButtonElement) => {
      control.focus({ preventScroll: true });
    });
    expect(await follow.evaluate((control) => control.getBoundingClientRect().bottom > innerHeight)).toBe(true);
    await page.keyboard.press("Shift+Tab");
    const result = await follow.evaluate((button) => {
      const style = getComputedStyle(button);
      const outset = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth);
      const bottom = button.getBoundingClientRect().bottom;
      return { visible: button.matches(":focus-visible"), borderFits: bottom <= innerHeight, ringFits: bottom + outset <= innerHeight };
    });
    expect(await requests(page)).toEqual([]);
    expect(await finish()).toEqual(clean);
    expect(result, "the native scroll reveals the complete outline instead of only the button border")
      .toEqual({ visible: true, borderFits: true, ringFits: true });
  });
});
