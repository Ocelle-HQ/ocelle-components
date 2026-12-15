import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Locator, Page } from "playwright";
import { expect, inject, it } from "vitest";
import { parseIndex } from "../../../gates/lib/storybook-index.ts";
import { serve } from "../../../gates/lib/storybook-serve.ts";

const storyId = "workflow-studio-software-delivery--journey";
const root = '#storybook-root article[data-story="workflow-canvas-software-delivery"]';
const feature = "feature-request";
const revision = "revise-plan";
const positionEvent = "ocelle-workflow-canvas-position-request";
const connectionEvent = "ocelle-workflow-canvas-connection-request";
const viewportEvent = "ocelle-workflow-canvas-viewport-request";
const selectionEvent = "ocelle-workflow-node-select";

const desktop = { width: 1440, theme: "light", forcedColors: "none", reducedMotion: "no-preference" } as const;
const narrow = { width: 320, theme: "dark", forcedColors: "active", reducedMotion: "reduce" } as const;

function builtStoryIds(out: string): string[] {
  return parseIndex(readFileSync(join(out, "index.json"), "utf8")).map(({ id }) => id);
}

async function withPreview(
  out: string,
  view: typeof desktop | typeof narrow,
  run: (page: Page, recipe: Locator) => Promise<void>,
) {
  const server = await serve(out);
  let browser: Browser | undefined;
  try {
    const executablePath = process.env.OCELLE_CHROMIUM_PATH;
    browser = await chromium.launch(executablePath === undefined || executablePath === "" ? {} : { executablePath });
    const page = await browser.newPage({
      viewport: { width: view.width, height: 900 }, forcedColors: view.forcedColors,
      reducedMotion: view.reducedMotion, hasTouch: true,
    });
    const outside: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).origin !== server.origin) outside.push(request.url());
    });
    const query = new URLSearchParams({ id: storyId, viewMode: "story", globals: `theme:${view.theme}` });
    await page.goto(`${server.origin}/iframe.html?${query}`, { waitUntil: "load" });
    const recipe = page.locator(root);
    await recipe.waitFor({ state: "visible" });
    await recipe.evaluate(async (article) => {
      await Promise.all([article.querySelector("ocelle-workflow-canvas")?.updateComplete, document.fonts.ready]);
    });
    await run(page, recipe);
    // The recipe must be compatible with the packaged CSP, while the Storybook shell is tested separately.
    const inlineMarkup = await recipe.evaluate((article) => {
      const forbidden: string[] = [];
      function visit(node: Element): void {
        if (node.matches("script:not([src]), style")) forbidden.push(node.localName);
        forbidden.push(...node.getAttributeNames().filter((name) => name === "style" || name.startsWith("on")));
        for (const child of node.children) visit(child);
        for (const child of node.shadowRoot?.children ?? []) visit(child);
      }
      visit(article);
      return forbidden;
    });
    return { outside, inlineMarkup };
  } finally {
    await browser?.close();
    await server.close();
  }
}

function canvasState(recipe: Locator) {
  return recipe.evaluate((article) => {
    const canvas = article.querySelector("ocelle-workflow-canvas");
    if (canvas === null) throw new Error("The standalone Software delivery recipe must mount its canvas");
    return { graph: canvas.graph, layout: canvas.layout, mode: canvas.mode, viewport: canvas.viewport, selection: canvas.selectedNodeId };
  });
}

function recordRequests(recipe: Locator) {
  return recipe.evaluate((article, eventNames) => {
    const received: { type: string; detail: unknown }[] = [];
    for (const type of eventNames) {
      article.addEventListener(type, (event) => {
        if (event instanceof CustomEvent) received.push({ type, detail: event.detail as unknown });
        article.dataset.canvasRequests = JSON.stringify(received);
      });
    }
  }, [positionEvent, connectionEvent, viewportEvent, selectionEvent]);
}

async function requests(recipe: Locator): Promise<unknown> {
  return JSON.parse(await recipe.getAttribute("data-canvas-requests") ?? "[]") as unknown;
}

interface MoveRequest {
  readonly type: string;
  readonly detail: { readonly nodeId: string; readonly position: { readonly x: number; readonly y: number } };
}

async function drag(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (box === null) throw new Error("The authoring move handle must have rendered bounds");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 24, y + 12, { steps: 4 });
  await page.mouse.up();
}

it("registers the standalone Software delivery Journey in the built Storybook index", () => {
  expect(builtStoryIds(inject("storybook").out), `built Storybook index contains ${storyId}`).toContain(storyId);
});

it("keeps the whole Complete card inside the initial desktop authoring map", async () => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${storyId}`).toContain(storyId);
  await withPreview(out, desktop, async (page, recipe) => {
    expect(await page.evaluate(() => innerWidth)).toBe(desktop.width);
    expect((await canvasState(recipe)).mode).toBe("author");
    const bounds = await recipe.evaluate(async (article) => {
      const shadow = article.querySelector("ocelle-workflow-canvas")?.shadowRoot;
      const map = shadow?.querySelector("svg.map");
      const complete = [...shadow?.querySelectorAll("ocelle-workflow-node") ?? []].find(({ nodeId }) => nodeId === "complete");
      if (map == null || complete === undefined) throw new Error("The initial map must render the Complete card");
      await complete.updateComplete;
      const rect = ({ width, height, left, right, top, bottom }: DOMRect) => ({ width, height, left, right, top, bottom });
      return { presentation: complete.presentation, card: rect(complete.getBoundingClientRect()), area: rect(map.getBoundingClientRect()) };
    });
    expect(bounds.presentation).toBe("compact");
    const { card, area: map } = bounds;
    expect(card.width).toBeGreaterThan(0);
    expect(card.height).toBeGreaterThan(0);
    expect(card.left, "the Complete card starts inside the initial map").toBeGreaterThanOrEqual(map.left);
    expect(card.right, "the Complete card ends inside the initial map horizontally").toBeLessThanOrEqual(map.right);
    expect(card.top, "the Complete card starts below the initial map's top edge").toBeGreaterThanOrEqual(map.top);
    expect(card.bottom, "the Complete card is fully visible above the initial map's bottom edge").toBeLessThanOrEqual(map.bottom);
  });
}, 60_000);

it("fits real compact branches and applies only accepted pointer moves in the built authoring preview", async () => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${storyId}`).toContain(storyId);
  const audit = await withPreview(out, desktop, async (page, recipe) => {
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
    const canvas = recipe.locator("ocelle-workflow-canvas");
    expect(await canvas.count(), "the recipe mounts one canvas").toBe(1);
    await recipe.getByRole("button", { name: "Author", exact: true }).click();
    await expect.poll(async () => (await canvasState(recipe)).mode).toBe("author");
    await expect.poll(() => canvas.locator('ocelle-workflow-node[presentation="compact"]').count()).toBe(6);
    const dock = canvas.getByRole("group", { name: "Zoom and fit", exact: true });
    const fit = dock.getByRole("button", { name: "Fit", exact: true });
    await expect.poll(() => fit.isEnabled()).toBe(true);
    await fit.press("Enter");
    expect(await fit.evaluate((button) => button.matches(":focus-visible")), "Fit retains keyboard focus after host acceptance").toBe(true);
    await expect.poll(() => canvas.locator(".edge-arrow").count(), { message: "each of the six fitted routes ends in an arrow" }).toBe(6);
    expect(await canvas.locator(".edge").count()).toBe(6);
    const routes = () => canvas.locator(".edge").evaluateAll((paths) => paths.map((path) => path.getAttribute("d")));
    const originalRoutes = await routes();
    const branchNames = canvas.getByRole("list", { name: "Outcome connections" });
    expect(await branchNames.getByRole("button", { name: /via Approved$/ }).count(), "an Approved branch is named").toBe(1);
    expect(await branchNames.getByRole("button", { name: /via Changes requested$/ }).count(), "a Changes requested branch is named").toBe(1);

    const edits = recipe.getByRole("checkbox", { name: "Apply edits", exact: true });
    await edits.uncheck();
    const handle = canvas.locator(`.move-handle[data-node-id="${feature}"][data-ready]`);
    await handle.waitFor({ state: "visible" });
    const before = await canvasState(recipe);
    const start = before.layout.find(({ nodeId }) => nodeId === feature);
    if (start === undefined) throw new Error("The feature request must have a graph position");
    const moved = { x: start.x + 24 / before.viewport.scale, y: start.y + 12 / before.viewport.scale };
    await recordRequests(recipe);
    await drag(page, handle);
    const coordinate: unknown = expect.any(Number);
    const request = { type: positionEvent, detail: { nodeId: feature, position: { x: coordinate, y: coordinate } } };
    expect(await requests(recipe), "the rejected drag still reaches the host with one position request").toEqual([request]);
    expect(await canvasState(recipe), "the host rejection retains graph state, viewport and selection").toEqual(before);
    await expect.poll(routes, { message: "the rejected gesture restores the painted routes" }).toEqual(originalRoutes);

    await edits.check();
    await drag(page, handle);
    const observed = await requests(recipe) as readonly MoveRequest[];
    expect(observed, "both pointer drags emit one request apiece").toEqual([request, request]);
    for (const { detail: { position } } of observed) {
      expect(position.x, "the requested inline movement is measured in graph coordinates").toBeCloseTo(moved.x, 1);
      expect(position.y, "the requested block movement is measured in graph coordinates").toBeCloseTo(moved.y, 1);
    }
    const accepted = observed.at(-1)?.detail.position;
    await expect.poll(async () => (await canvasState(recipe)).layout).toEqual(before.layout.map((entry) =>
      entry.nodeId === feature ? { nodeId: feature, ...accepted } : entry));
    await expect.poll(routes, { message: "the accepted move redraws a route in the mounted preview" }).not.toEqual(originalRoutes);
  });
  expect(audit.inlineMarkup).toEqual([]);
  expect(audit.outside).toEqual([]);
}, 60_000);

it("reveals a masked branch by keyboard and selects by touch at narrow width in the built inspection preview", async () => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${storyId}`).toContain(storyId);
  const audit = await withPreview(out, narrow, async (page, recipe) => {
    expect(await page.evaluate(() => ({
      width: innerWidth, theme: document.documentElement.dataset.theme,
      forcedColors: matchMedia("(forced-colors: active)").matches,
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    }))).toEqual({ width: 320, theme: "dark", forcedColors: true, reducedMotion: true });
    const canvas = recipe.locator("ocelle-workflow-canvas");
    await recordRequests(recipe);
    await recipe.getByRole("button", { name: "Inspect", exact: true }).click();
    await expect.poll(async () => (await canvasState(recipe)).mode).toBe("read-only");
    expect(await canvas.locator(".move-handle, .outcome-handle").count()).toBe(0);
    const dock = canvas.getByRole("group", { name: "Zoom and fit", exact: true });
    expect(await dock.getByRole("button", { name: "Zoom out", exact: true }).isVisible()).toBe(true);
    expect(await dock.getByRole("button", { name: "Fit", exact: true }).isVisible()).toBe(true);
    expect(await dock.getByRole("button", { name: "Zoom in", exact: true }).isVisible()).toBe(true);

    const before = await canvasState(recipe);
    expect(before.selection, "the revision is not already selected").not.toBe(revision);
    const label = before.graph.nodes.find(({ id }) => id === revision)?.label;
    if (label === undefined) throw new Error("The revision branch must have a named destination");
    const follow = canvas.getByRole("button", { name: /via Changes requested$/ });
    await expect.poll(() => follow.isEnabled()).toBe(true);
    // Supply an off-map viewport through the public host input to exercise a provably masked branch.
    const masked = await recipe.evaluate(async (article) => {
      const element = article.querySelector("ocelle-workflow-canvas");
      if (element === null) throw new Error("The inspection recipe must mount its canvas");
      element.viewport = { ...element.viewport, x: -10_000 };
      await element.updateComplete;
      return element.viewport;
    });
    const destination = canvas.getByRole("button", { name: label, exact: true });
    await expect.poll(() => destination.count(), { message: "clipping removes the on-map button from the accessible choices" }).toBe(0);
    await follow.press("Enter");
    await expect.poll(() => destination.evaluate((button) => button.matches(":focus-visible")),
      { message: "the named branch restores the visible native keyboard target" }).toBe(true);
    const afterReveal = await canvasState(recipe);
    expect(afterReveal.viewport).not.toEqual(masked);
    expect(afterReveal.selection, "following a branch moves focus without selecting it").toBe(before.selection);
    const revealRequest = { type: viewportEvent, detail: { viewport: afterReveal.viewport } };
    expect(await requests(recipe)).toEqual([revealRequest]);

    await destination.tap();
    await expect.poll(async () => (await canvasState(recipe)).selection).toBe(revision);
    expect(await destination.getAttribute("aria-pressed")).toBe("true");
    expect(await requests(recipe), "inspection emits exactly the viewport and selection requests, without either edit request")
      .toEqual([revealRequest, { type: selectionEvent, detail: { nodeId: revision } }]);
    const afterSelection = await canvasState(recipe);
    expect(afterSelection.graph).toEqual(before.graph);
    expect(afterSelection.layout).toEqual(before.layout);
  });
  expect(audit.inlineMarkup).toEqual([]);
  expect(audit.outside).toEqual([]);
}, 60_000);
