import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, CDPSession, Locator, Page } from "playwright";
import { expect, inject, it } from "vitest";
import { parseIndex } from "../../../gates/lib/storybook-index.ts";
import { serve } from "../../../gates/lib/storybook-serve.ts";

const authoringStory = "workflow-studio-authoring--journey";
const authoringRecipe = '[data-story="workflow-studio-authoring"]';
const runStory = "workflow-studio-run-inspection--journey";
const runRecipe = '[data-story="workflow-studio-run-inspection"]';
const reviewId = "security-review-1";
const reviewerName = "Avery Example";
const wide = 1440;
const narrow = 320;

interface View {
  readonly width: number;
  readonly forcedColors: "none" | "active";
  readonly reducedMotion: "no-preference" | "reduce";
}

interface FixtureAudit {
  readonly inlineMarkup: string[];
  readonly outside: string[];
}

function builtStoryIds(out: string): string[] {
  return parseIndex(readFileSync(join(out, "index.json"), "utf8")).map(({ id }) => id);
}

async function withStudio(
  out: string,
  view: View,
  story: { readonly id: string; readonly selector: string },
  run: (page: Page, recipe: Locator) => Promise<void>,
): Promise<FixtureAudit> {
  const server = await serve(out);
  let browser: Browser | undefined;
  try {
    const executablePath = process.env.OCELLE_CHROMIUM_PATH;
    browser = await chromium.launch(executablePath === undefined || executablePath === "" ? {} : { executablePath });
    const page = await browser.newPage({
      viewport: { width: view.width, height: 900 },
      forcedColors: view.forcedColors,
      reducedMotion: view.reducedMotion,
      hasTouch: true,
    });
    const outside: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).origin !== server.origin) outside.push(request.url());
    });
    const query = new URLSearchParams({ id: story.id, viewMode: "story", globals: "theme:light" });
    await page.goto(`${server.origin}/iframe.html?${query}`, { waitUntil: "load" });
    const recipe = page.locator(`#storybook-root article${story.selector}`);
    await recipe.waitFor({ state: "visible" });
    await recipe.evaluate(async (article) => {
      await Promise.all([
        article.querySelector("ocelle-list-detail")?.updateComplete,
        article.querySelector("ocelle-workflow-canvas")?.updateComplete,
        ...[...article.querySelectorAll("ocelle-button")].map((button) => button.updateComplete),
        document.fonts.ready,
      ]);
    });
    await run(page, recipe);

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
    return { inlineMarkup, outside };
  } finally {
    await browser?.close();
    await server.close();
  }
}

function withAuthoring(out: string, view: View, run: (page: Page, recipe: Locator) => Promise<void>): Promise<FixtureAudit> {
  return withStudio(out, view, { id: authoringStory, selector: authoringRecipe }, run);
}

function button(recipe: Locator, name: string): Locator {
  return recipe.getByRole("button", { name, exact: true });
}

function deepFocus(control: Locator): Promise<boolean> {
  return control.evaluate((element) => {
    let active = document.activeElement;
    let nested = active?.shadowRoot?.activeElement;
    while (nested !== null && nested !== undefined) {
      active = nested;
      nested = active.shadowRoot?.activeElement;
    }
    return active === element;
  });
}

async function tabTo(page: Page, control: Locator): Promise<boolean> {
  for (let count = 0; count < 48 && !await deepFocus(control); count += 1) {
    await page.keyboard.press("Tab");
  }
  return deepFocus(control);
}

async function activate(
  recipe: Locator,
  control: Locator,
  gesture: "keyboard" | "touch",
  cdp?: CDPSession,
  hitLayer?: Locator,
): Promise<string | null> {
  await recipe.evaluate((article) => { delete article.dataset.observedActivation; });
  const article = await recipe.elementHandle();
  await control.evaluate((native, root) => {
    native.addEventListener("click", (event) => {
      const pointer = event instanceof PointerEvent ? event.pointerType : "";
      const keyboard = event instanceof MouseEvent && event.detail === 0;
      const kind = pointer === "touch" ? "touch" : keyboard ? "keyboard" : "pointer";
      root.dataset.observedActivation = event.isTrusted ? kind : "synthetic";
    }, { capture: true, once: true });
  }, article);
  if (gesture === "keyboard") await control.press("Enter");
  else if (cdp === undefined) await control.tap();
  else {
    await control.scrollIntoViewIfNeeded();
    const target = await control.boundingBox();
    if (target === null) throw new Error("The native touch target did not have a painted box");
    let point = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
    if (hitLayer !== undefined) {
      const layer = await hitLayer.boundingBox();
      if (layer === null) throw new Error("The whole-row touch target did not have a painted box");
      point = { x: layer.x + layer.width / 2, y: layer.y + 3 };
      if (point.y >= target.y || point.y >= layer.y + layer.height) {
        throw new Error("The touch point must be inside the hit layer and above the native content box");
      }
      const hitsLayer = await hitLayer.evaluate((layerElement, { x, y }) => {
        let hit = document.elementFromPoint(x, y);
        while (hit !== null && hit.shadowRoot !== null) {
          const inner = hit.shadowRoot.elementFromPoint(x, y);
          if (inner === hit) break;
          hit = inner;
        }
        return hit === layerElement;
      }, point);
      if (!hitsLayer) throw new Error("The row hit layer must receive the edge tap before browser touch adjustment");
    }
    const touchPoints = [point];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  return recipe.getAttribute("data-observed-activation");
}

async function selection(recipe: Locator): Promise<{ selected: string | null; reviewCount: number }> {
  return recipe.evaluate((article, id) => {
    const canvas = article.querySelector("ocelle-workflow-canvas");
    if (canvas === null) throw new Error("The authoring fixture did not mount its canvas");
    return {
      selected: canvas.selectedNodeId,
      reviewCount: canvas.graph.nodes.filter((node) => node.id === id).length,
    };
  }, reviewId);
}

function narrowTarget(control: Locator, outlineWithin = "") {
  return control.evaluate((element, selector) => {
    const outlined = selector === "" ? element : element.querySelector(selector);
    if (outlined === null) throw new Error("The focused control did not render its outline layer");
    const style = getComputedStyle(outlined);
    const token = getComputedStyle(element).getPropertyValue("--ocelle-target-min").trim();
    const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const minimum = Number.parseFloat(token) * (token.endsWith("rem") ? rootFont : 1);
    const outlineWidth = Number.parseFloat(style.outlineWidth);
    const outset = Math.max(0, outlineWidth + Number.parseFloat(style.outlineOffset));
    const layer = outlined.getBoundingClientRect();
    const ring = { left: layer.left - outset, top: layer.top - outset, right: layer.right + outset, bottom: layer.bottom + outset };
    const parentOf = (node: Element): Element | null => {
      const root = node.getRootNode();
      return node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    };
    const clippedBy: string[] = [];
    for (let ancestor = parentOf(outlined); ancestor !== null; ancestor = parentOf(ancestor)) {
      const parentStyle = getComputedStyle(ancestor);
      const box = ancestor.getBoundingClientRect();
      const left = box.left + ancestor.clientLeft;
      const top = box.top + ancestor.clientTop;
      const clippedX = ring.left < left - 0.5 || ring.right > left + ancestor.clientWidth + 0.5;
      const clippedY = ring.top < top - 0.5 || ring.bottom > top + ancestor.clientHeight + 0.5;
      if ((parentStyle.overflowX !== "visible" && clippedX) || (parentStyle.overflowY !== "visible" && clippedY)) {
        clippedBy.push(ancestor.localName);
      }
    }
    return {
      minimum,
      width: layer.width,
      height: layer.height,
      focus: {
        focused: element.matches(":focus-visible"),
        outline: style.outlineStyle !== "none" && outlineWidth > 0 && style.outlineColor !== "rgba(0, 0, 0, 0)",
        insideViewport: ring.left >= -0.5 && ring.top >= -0.5 && ring.right <= innerWidth + 0.5 && ring.bottom <= innerHeight + 0.5,
        clippedBy,
      },
    };
  }, outlineWithin);
}

function layoutOf(recipe: Locator): Locator {
  return recipe.locator("ocelle-list-detail");
}

function layoutState(recipe: Locator): Promise<{ narrow: boolean; detailOpen: boolean }> {
  return recipe.evaluate((article) => {
    const layout = article.querySelector("ocelle-list-detail");
    if (layout === null) throw new Error("The authoring fixture did not mount list-detail");
    return { narrow: layout.narrow, detailOpen: layout.detailOpen };
  });
}

function reviewerField(drawer: Locator): Locator {
  return drawer.getByRole("combobox", { name: "Accountable reviewer", exact: true });
}

function reviewerDialog(drawer: Locator): Locator {
  return drawer.getByRole("dialog", { name: "Reviewer inspector", exact: true });
}

function isInOpenDialog(reviewer: Locator): Promise<boolean> {
  return reviewer.evaluate((field) => {
    let node: Element | null = field;
    while (node !== null) {
      if (node instanceof HTMLDialogElement) return node.open;
      const root = node.getRootNode();
      node = node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    }
    return false;
  });
}

it("adds and binds the real step by keyboard when a wide viewport contains a narrow recipe", async () => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${authoringStory}`).toContain(authoringStory);

  const audit = await withAuthoring(out, { width: wide, forcedColors: "none", reducedMotion: "no-preference" }, async (page, recipe) => {
    expect(await selection(recipe)).toEqual({ selected: null, reviewCount: 0 });
    expect(await activate(recipe, button(recipe, "Add step"), "keyboard"), "the keyboard gesture reaches Add step").toBe("keyboard");
    expect(await activate(recipe, button(recipe, "Add Security review"), "keyboard"), "the keyboard gesture reaches the palette entry").toBe("keyboard");
    await expect.poll(() => selection(recipe)).toEqual({ selected: reviewId, reviewCount: 1 });
    expect((await layoutState(recipe)).narrow).toBe(false);

    await page.evaluate((selector) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`${selector} { inline-size: calc(var(--ocelle-list-detail-collapse) - var(--ocelle-space-4)); }`);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }, authoringRecipe);
    expect(await page.evaluate(() => innerWidth)).toBe(wide);
    const measured = await layoutOf(recipe).evaluate((layout) => {
      const token = getComputedStyle(layout).getPropertyValue("--ocelle-list-detail-collapse").trim();
      const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      return {
        width: layout.getBoundingClientRect().width,
        threshold: Number.parseFloat(token) * (token.endsWith("rem") ? rootFont : 1),
      };
    });
    expect(measured.width, "the recipe container is below the collapse token").toBeLessThan(measured.threshold);
    await expect.poll(async () => (await layoutState(recipe)).narrow).toBe(true);
    const finding = button(recipe, "Missing reviewer for Security review");
    expect(await activate(recipe, finding, "keyboard"), "the keyboard gesture reaches the rendered finding").toBe("keyboard");

    const drawer = recipe.locator("ocelle-drawer");
    await reviewerDialog(drawer).waitFor({ state: "visible" });
    const reviewer = reviewerField(drawer);
    await expect.poll(() => reviewer.isVisible()).toBe(true);
    expect(await isInOpenDialog(reviewer), "the visible reviewer is slotted into the open native dialog").toBe(true);
    await expect.poll(() => deepFocus(reviewer)).toBe(true);
    expect(await reviewer.isEnabled()).toBe(true);
    expect(await reviewer.inputValue()).toBe("");
    expect(await reviewer.locator("option:checked").textContent()).toBe("Unassigned");
    expect(await selection(recipe)).toEqual({ selected: reviewId, reviewCount: 1 });
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => reviewer.inputValue()).toBe(reviewerName);
    await expect.poll(() => recipe.locator("[data-reviewer-status]").textContent()).toContain("Reviewer assigned");
    await expect.poll(() => finding.count()).toBe(0);
  });
  expect(audit.inlineMarkup, "the rendered recipe uses no inline scripts, styles or event handlers").toEqual([]);
  expect(audit.outside, "all requests from navigation through interaction remain on the Storybook origin").toEqual([]);
}, 60_000);

it.each(["none", "active"] as const)("uses real tap targets and restores focus from a hidden opener at 320px with forced colours %s", async (forcedColors) => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${authoringStory}`).toContain(authoringStory);

  const audit = await withAuthoring(out, { width: narrow, forcedColors, reducedMotion: "reduce" }, async (page, recipe) => {
    expect(await page.evaluate(() => ({
      width: innerWidth,
      colours: matchMedia("(forced-colors: active)").matches,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    }))).toEqual({ width: narrow, colours: forcedColors === "active", reduced: true });
    await expect.poll(async () => (await layoutState(recipe)).narrow).toBe(true);

    const add = button(recipe, "Add step");
    expect(await tabTo(page, add), "Add step is reachable by Tab").toBe(true);
    const addTarget = await narrowTarget(add);
    expect(await activate(recipe, add, "keyboard"), "the keyboard gesture reaches Add step").toBe("keyboard");
    expect(await activate(recipe, button(recipe, "Add Security review"), "touch"), "a real tap reaches the palette entry").toBe("touch");
    await expect.poll(() => selection(recipe)).toEqual({ selected: reviewId, reviewCount: 1 });

    const finding = button(recipe, "Missing reviewer for Security review");
    expect(await tabTo(page, finding), "the finding is reachable by Tab").toBe(true);
    const findingTarget = await narrowTarget(finding);
    const remove = button(recipe, "Remove Security review");
    expect(await tabTo(page, remove), "Remove Security review is reachable by Tab").toBe(true);
    const removeTarget = await narrowTarget(remove);
    for (const [name, target] of [
      ["Add step", addTarget], ["the finding", findingTarget], ["Remove Security review", removeTarget],
    ] as const) {
      expect(target.minimum, "the published minimum target token resolves to a positive length").toBeGreaterThan(0);
      expect(target.width, `${name} meets the target token on the inline axis`).toBeGreaterThanOrEqual(target.minimum);
      expect(target.height, `${name} meets the target token on the block axis`).toBeGreaterThanOrEqual(target.minimum);
      expect(target.focus, `${name} has a painted keyboard outline clear of the viewport and composed clipping ancestors`).toEqual({
        focused: true, outline: true, insideViewport: true, clippedBy: [],
      });
    }
    const opener = await finding.elementHandle();
    expect(await activate(recipe, finding, "touch"), "a real tap reaches the rendered finding").toBe("touch");
    const drawer = recipe.locator("ocelle-drawer");
    const dialog = reviewerDialog(drawer);
    await dialog.waitFor({ state: "visible" });
    const reviewer = reviewerField(drawer);
    await expect.poll(() => reviewer.isVisible()).toBe(true);
    expect(await isInOpenDialog(reviewer), "the visible reviewer is slotted into the open native dialog").toBe(true);
    await expect.poll(() => deepFocus(reviewer)).toBe(true);
    expect(await selection(recipe)).toEqual({ selected: reviewId, reviewCount: 1 });

    await recipe.evaluate((article) => {
      article.addEventListener("ocelle-drawer-close", (event) => {
        if (!(event instanceof CustomEvent) || !(event.target instanceof HTMLElement) || event.target.localName !== "ocelle-drawer") return;
        const detail: unknown = event.detail;
        article.dataset.observedDrawerClose = JSON.stringify(detail);
      }, { once: true });
    });
    await recipe.evaluate(async (article) => {
      const layout = article.querySelector("ocelle-list-detail");
      if (layout === null) throw new Error("The authoring fixture did not mount list-detail");
      layout.detailOpen = false;
      await layout.updateComplete;
    });
    expect(await opener.evaluate((control) => ({
      connected: control.isConnected,
      visible: control.getClientRects().length > 0,
    })), "the actual drawer opener stays mounted while its composed pane hides it").toEqual({ connected: true, visible: false });

    await page.keyboard.press("Escape");
    await expect.poll(() => recipe.getAttribute("data-observed-drawer-close")).toBe('{"reason":"escape"}');
    await dialog.waitFor({ state: "hidden" });
    expect(await layoutState(recipe)).toEqual({ narrow: true, detailOpen: false });
    const step = recipe.getByRole("combobox", { name: "Select workflow step", exact: true });
    expect(await step.isEnabled()).toBe(true);
    expect(await step.isVisible()).toBe(true);
    await expect.poll(() => deepFocus(step), { message: "closing settles focus on the operable Step fallback" }).toBe(true);
    expect(await selection(recipe)).toEqual({ selected: reviewId, reviewCount: 1 });

    expect(await activate(recipe, button(recipe, "Back to workflow"), "touch"), "a real tap reopens the workflow pane").toBe("touch");
    await expect.poll(() => layoutState(recipe)).toEqual({ narrow: true, detailOpen: true });
    expect(await tabTo(page, remove), "the reopened Remove Security review action can take focus").toBe(true);
    const canvas = recipe.locator("ocelle-workflow-canvas");
    const readGraph = () => canvas.evaluate((element: HTMLElementTagNameMap["ocelle-workflow-canvas"]) => ({ graph: element.graph, layout: element.layout }));
    const before = await readGraph();
    expect(await activate(recipe, remove, "touch"), "a real tap reaches Remove Security review").toBe("touch");
    await expect.poll(() => selection(recipe)).toEqual({ selected: "publish-decision", reviewCount: 0 });
    expect(await readGraph(), "removal preserves every unrelated node, connection and position").toEqual({
      graph: {
        nodes: before.graph.nodes.filter(({ id }) => id !== reviewId),
        connections: before.graph.connections.filter(({ sourceId, destinationId }) => sourceId !== reviewId && destinationId !== reviewId),
      },
      layout: before.layout.filter(({ nodeId }) => nodeId !== reviewId),
    });
    await expect.poll(() => deepFocus(button(recipe, "Select Publish decision")), { message: "removal settles focus on the surviving Publish decision action" }).toBe(true);
  });
  expect(audit.inlineMarkup, "the rendered recipe uses no inline scripts, styles or event handlers").toEqual([]);
  expect(audit.outside, "all requests from navigation through interaction remain on the Storybook origin").toEqual([]);
}, 60_000);

const planningStep = "planning-interview";
const revisionStep = "plan-revision-review";

function runCanvas(recipe: Locator): Locator {
  return recipe.locator('ocelle-workflow-canvas[aria-label="Run workflow"]');
}

function runDialog(recipe: Locator): Locator {
  return recipe.getByRole("dialog", { name: "Planning interview", exact: true });
}

function runForm(recipe: Locator): Locator {
  return recipe.locator("form[data-interview-form]");
}

function runAnswer(recipe: Locator): Locator {
  return runForm(recipe).getByRole("textbox", { name: "Interview answer", exact: true });
}

function runCanvasState(canvas: Locator) {
  return canvas.evaluate((element: HTMLElementTagNameMap["ocelle-workflow-canvas"]) => ({
    mode: element.mode,
    selected: element.selectedNodeId,
    viewport: element.viewport,
    graph: element.graph,
    layout: element.layout,
  }));
}

function observeRunRequests(canvas: Locator) {
  return canvas.evaluateHandle((node) => {
    const requests: { type: string; detail: unknown }[] = [];
    for (const type of [
      "ocelle-workflow-node-select", "ocelle-workflow-canvas-viewport-request",
      "ocelle-workflow-canvas-position-request", "ocelle-workflow-canvas-connection-request",
    ]) {
      node.addEventListener(type, (event) => {
        if (!(event instanceof CustomEvent)) return;
        const detail: unknown = event.detail;
        requests.push({ type, detail });
      }, { capture: true });
    }
    return requests;
  });
}

async function dragBetweenSteps(page: Page, source: Locator, destination: Locator): Promise<void> {
  await source.evaluate((control) => {
    control.addEventListener("pointerdown", (event) => { control.setAttribute("data-observed-drag-start", String(event.isTrusted)); }, { once: true });
  });
  await destination.evaluate((control) => {
    control.addEventListener("pointerup", (event) => { control.setAttribute("data-observed-drag-end", String(event.isTrusted)); }, { once: true });
  });
  await source.scrollIntoViewIfNeeded();
  await destination.scrollIntoViewIfNeeded();
  const start = await source.boundingBox();
  const end = await destination.boundingBox();
  if (start === null || end === null) throw new Error("Both named endpoints must have rendered bounds");
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 });
  await page.mouse.up();
  expect(await source.getAttribute("data-observed-drag-start"), "the attempted edit reaches the native source").toBe("true");
  expect(await destination.getAttribute("data-observed-drag-end"), "the attempted edit reaches the native destination").toBe("true");
}

async function saveRunAnswer(recipe: Locator, value: string, cdp?: CDPSession): Promise<void> {
  await recipe.evaluate((article) => {
    const form = article.querySelector<HTMLFormElement>("form[data-interview-form]");
    if (form === null) throw new Error("The run fixture must supply a native interview form");
    delete article.dataset.observedRunSubmission;
    form.addEventListener("submit", () => {
      const answer = new FormData(form).get("answer");
      if (typeof answer === "string") article.dataset.observedRunSubmission = answer;
    }, { capture: true, once: true });
  });
  const gesture = cdp === undefined ? "keyboard" : "touch";
  const save = button(runForm(recipe), "Save answer");
  expect(await isInOpenDialog(save), "the Save answer button is slotted into the open native modal").toBe(true);
  expect(await activate(recipe, save, gesture, cdp), "the gesture reaches the native Save answer button").toBe(gesture);
  await expect.poll(() => recipe.getAttribute("data-observed-run-submission"), { message: "the real submit event carries the exact FormData answer" }).toBe(value);
}

async function expectRetainedAnswer(answer: Locator, previous: Awaited<ReturnType<Locator["elementHandle"]>>, value: string): Promise<void> {
  await expect.poll(() => answer.getAttribute("aria-invalid")).toBe("true");
  expect(await answer.evaluate((field, original) => field === original, previous), "the host preserves the original editing control").toBe(true);
  expect(await answer.inputValue(), "the rejected draft is retained exactly").toBe(value);
  expect(await answer.isEditable()).toBe(true);
  const error = await answer.evaluate((field) => {
    const root = field.getRootNode();
    if (!(root instanceof ShadowRoot)) throw new Error("The native answer must be supplied by the form textarea");
    const refs = field.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
    const linked = root.querySelector('[part="error"]');
    return linked instanceof HTMLElement && refs.includes(linked.id) && linked.getClientRects().length > 0
      ? linked.textContent.trim() : "";
  });
  expect(error, "an announced error is visible and referenced by the native textarea").not.toBe("");
}

async function observeRunClose(recipe: Locator): Promise<void> {
  await recipe.evaluate((article) => {
    delete article.dataset.observedRunClose;
    article.addEventListener("ocelle-dialog-close", (event) => {
      if (!(event instanceof CustomEvent) || !(event.target instanceof HTMLElement) || event.target.localName !== "ocelle-dialog") return;
      const detail = event.detail as { readonly reason: string };
      article.dataset.observedRunClose = detail.reason;
    }, { once: true });
  });
}

async function expectRunTimeline(recipe: Locator, answer: string): Promise<void> {
  const timeline = recipe.getByRole("list", { name: "Run timeline", exact: true });
  const events = timeline.getByRole("listitem");
  await expect.poll(() => events.count(), { message: "one accepted answer precedes one named review" }).toBe(2);
  const recorded = events.nth(0);
  const review = events.nth(1);
  expect(await recorded.isVisible()).toBe(true);
  expect(await review.isVisible()).toBe(true);
  const [recordedText, reviewText] = await events.evaluateAll((items) => items.map((item) => {
    const assigned = item.querySelector("slot")?.assignedElements()[0];
    if (!(assigned instanceof HTMLElement) || assigned.getClientRects().length === 0) {
      throw new Error("Each accessible timeline item must display its assigned run event");
    }
    return assigned.innerText;
  }));
  if (recordedText === undefined || reviewText === undefined) throw new Error("The timeline must contain both rendered run events");
  expect(recordedText).toContain("Mira Example");
  expect(recordedText).toMatch(/data owner/i);
  expect(recordedText).toContain("Answer recorded");
  expect(recordedText.replace(/\s+/g, " ")).toContain(answer.replace(/\s+/g, " "));
  expect(recordedText).not.toContain("Rowan Example");
  expect(reviewText).toContain("Rowan Example");
  expect(reviewText).toMatch(/engineering lead/i);
  expect(reviewText).toContain("Plan revision reviewed");
  expect(reviewText).toContain("PLAN-007");
  expect(reviewText).not.toContain(answer);
  expect(reviewText).not.toContain("Mira Example");
}

function expectUnclippedRunTarget(target: Awaited<ReturnType<typeof narrowTarget>>, name: string): void {
  expect(target.minimum, "the published minimum target token resolves to a positive length").toBeGreaterThan(0);
  expect(target.width, `${name} meets the target token on the inline axis`).toBeGreaterThanOrEqual(target.minimum);
  expect(target.height, `${name} meets the target token on the block axis`).toBeGreaterThanOrEqual(target.minimum);
  expect(target.focus, `${name} has a painted keyboard outline clear of the viewport and clipping ancestors`).toEqual({
    focused: true, outline: true, insideViewport: true, clippedBy: [],
  });
}

it("inspects the built run and retries the one-line answer with the keyboard", async () => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${runStory}`).toContain(runStory);

  const audit = await withStudio(out, { width: wide, forcedColors: "none", reducedMotion: "no-preference" }, { id: runStory, selector: runRecipe }, async (page, recipe) => {
    const canvas = runCanvas(recipe);
    const planning = button(canvas, "Planning interview");
    const revision = button(canvas, "Plan revision review");
    const before = await runCanvasState(canvas);
    expect(before.mode).toBe("read-only");
    expect(before.selected).toBe(planningStep);
    const requests = await observeRunRequests(canvas);
    expect(await tabTo(page, planning), "the current graph action is reachable by Tab").toBe(true);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => deepFocus(revision)).toBe(true);
    expect(await activate(recipe, revision, "keyboard"), "Enter reaches the native revision action").toBe("keyboard");
    await expect.poll(async () => (await runCanvasState(canvas)).selected).toBe(revisionStep);
    expect(await canvas.getByText("Pending", { exact: true }).isVisible(), "the selected graph's recorded review status is visible").toBe(true);

    expect(await activate(recipe, canvas.locator("summary"), "keyboard"), "Enter opens the native Canvas controls disclosure").toBe("keyboard");
    const pan = button(canvas, "Pan right");
    expect(await activate(recipe, pan, "keyboard"), "Enter reaches the actual viewport command").toBe("keyboard");
    const moved = { ...before.viewport, x: before.viewport.x + 64 };
    await expect.poll(async () => (await runCanvasState(canvas)).viewport).toEqual(moved);
    const navigation = [
      { type: "ocelle-workflow-node-select", detail: { nodeId: revisionStep } },
      { type: "ocelle-workflow-canvas-viewport-request", detail: { viewport: moved } },
    ];
    expect(await requests.jsonValue()).toEqual(navigation);
    await dragBetweenSteps(page, planning, revision);
    expect(await requests.jsonValue(), "delivered inspection gestures add no workflow edit requests").toEqual(navigation);
    expect(await runCanvasState(canvas)).toEqual({ ...before, selected: revisionStep, viewport: moved });

    expect(await activate(recipe, planning, "keyboard"), "Enter returns to the planning interview step").toBe("keyboard");
    await expect.poll(async () => (await runCanvasState(canvas)).selected).toBe(planningStep);
    const opener = button(recipe, "Open planning interview");
    expect(await tabTo(page, opener), "the run's interview action is reachable by Tab").toBe(true);
    expect(await activate(recipe, opener, "keyboard")).toBe("keyboard");
    const dialog = runDialog(recipe);
    await dialog.waitFor({ state: "visible" });
    const answer = runAnswer(recipe);
    await expect.poll(() => deepFocus(answer)).toBe(true);
    expect(await isInOpenDialog(answer)).toBe(true);
    const original = await answer.elementHandle();
    await page.keyboard.insertText("one hour");
    await saveRunAnswer(recipe, "one hour");
    await expectRetainedAnswer(answer, original, "one hour");
    expect(await recipe.locator("[data-run-timeline] ocelle-timeline-event").count(), "a refused answer leaves accepted history empty").toBe(0);

    await observeRunClose(recipe);
    expect(await activate(recipe, button(dialog, "Close"), "keyboard")).toBe("keyboard");
    await expect.poll(() => recipe.getAttribute("data-observed-run-close")).toBe("close-button");
    await dialog.waitFor({ state: "hidden" });
    await expect.poll(() => deepFocus(opener), { message: "public dismissal returns focus to the actual visible opener" }).toBe(true);

    expect(await activate(recipe, opener, "keyboard")).toBe("keyboard");
    await dialog.waitFor({ state: "visible" });
    expect(await answer.inputValue()).toBe("one hour");
    await saveRunAnswer(recipe, "one hour");
    await observeRunClose(recipe);
    await page.keyboard.press("Escape");
    await expect.poll(() => recipe.getAttribute("data-observed-run-close")).toBe("escape");
    await dialog.waitFor({ state: "hidden" });
    await expectRunTimeline(recipe, "one hour");
  });
  expect(audit.inlineMarkup, "the rendered run uses no inline scripts, styles or event handlers").toEqual([]);
  expect(audit.outside, "all requests from navigation through run inspection stay on the Storybook origin").toEqual([]);
}, 60_000);

it.each(["none", "active"] as const)("retains a multiline built run draft through the narrow pane with forced colours %s", async (forcedColors) => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${runStory}`).toContain(runStory);

  const audit = await withStudio(out, { width: narrow, forcedColors, reducedMotion: "reduce" }, { id: runStory, selector: runRecipe }, async (page, recipe) => {
    expect(await page.evaluate(() => ({
      width: innerWidth,
      colours: matchMedia("(forced-colors: active)").matches,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    }))).toEqual({ width: narrow, colours: forcedColors === "active", reduced: true });
    await expect.poll(() => layoutState(recipe)).toEqual({ narrow: true, detailOpen: true });

    const cdp = await page.context().newCDPSession(page);
    const opener = button(recipe, "Open planning interview");
    expect(await tabTo(page, opener), "the narrow interview opener is reachable by Tab").toBe(true);
    expectUnclippedRunTarget(await narrowTarget(opener), "Open planning interview");
    const openerNode = await opener.elementHandle();
    expect(await activate(recipe, opener, "touch", cdp), "a CDP tap reaches the real narrow interview opener").toBe("touch");
    const dialog = runDialog(recipe);
    await dialog.waitFor({ state: "visible" });
    const answer = runAnswer(recipe);
    await expect.poll(() => deepFocus(answer)).toBe(true);
    expect(await isInOpenDialog(answer)).toBe(true);
    const original = await answer.elementHandle();
    const draft = "one hour\nfor the initial review";
    await page.keyboard.insertText("one hour");
    await page.keyboard.press("Enter");
    await page.keyboard.insertText("for the initial review");
    expect(await answer.inputValue()).toBe(draft);
    const save = button(runForm(recipe), "Save answer");
    expect(await tabTo(page, save), "the narrow save action is reachable by Tab inside the modal").toBe(true);
    expectUnclippedRunTarget(await narrowTarget(save), "Save answer");
    await saveRunAnswer(recipe, draft, cdp);
    await expectRetainedAnswer(answer, original, draft);
    expect(await recipe.locator("[data-run-timeline] ocelle-timeline-event").count(), "a refused draft leaves accepted history empty").toBe(0);

    await observeRunClose(recipe);
    await layoutOf(recipe).evaluate(async (layout: HTMLElementTagNameMap["ocelle-list-detail"]) => {
      layout.detailOpen = false;
      await layout.updateComplete;
    });
    expect(await openerNode.evaluate((control) => ({
      connected: control.isConnected,
      visible: control.getClientRects().length > 0,
    })), "the actual opener remains connected while the narrow pane hides it").toEqual({ connected: true, visible: false });
    await page.keyboard.press("Escape");
    await expect.poll(() => recipe.getAttribute("data-observed-run-close")).toBe("escape");
    await dialog.waitFor({ state: "hidden" });
    expect(await layoutState(recipe)).toEqual({ narrow: true, detailOpen: false });
    const step = recipe.getByRole("combobox", { name: "Select workflow step", exact: true });
    expect(await step.isEnabled()).toBe(true);
    expect(await step.isVisible()).toBe(true);
    await expect.poll(() => deepFocus(step), { message: "closing settles focus on the operable Step fallback" }).toBe(true);

    const restore = button(recipe, "Select Planning interview");
    expect(await activate(recipe, restore, "touch", cdp), "a CDP tap on the rendered run step restores detail").toBe("touch");
    await expect.poll(() => layoutState(recipe)).toEqual({ narrow: true, detailOpen: true });
    expect((await runCanvasState(runCanvas(recipe))).selected).toBe(planningStep);
    expect(await activate(recipe, opener, "touch", cdp)).toBe("touch");
    await dialog.waitFor({ state: "visible" });
    expect(await answer.inputValue(), "the exact multiline draft survives the pane transition").toBe(draft);
    await expect.poll(() => deepFocus(answer)).toBe(true);
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText("one hour");
    await page.keyboard.press("Enter");
    await page.keyboard.insertText("for the follow-up review");
    const edited = "one hour\nfor the follow-up review";
    await saveRunAnswer(recipe, edited, cdp);
    await observeRunClose(recipe);
    await page.keyboard.press("Escape");
    await expect.poll(() => recipe.getAttribute("data-observed-run-close")).toBe("escape");
    await dialog.waitFor({ state: "hidden" });
    await expectRunTimeline(recipe, edited);
  });
  expect(audit.inlineMarkup, "the rendered narrow run uses no inline scripts, styles or event handlers").toEqual([]);
  expect(audit.outside, "all requests during the narrow run stay on the Storybook origin").toEqual([]);
}, 60_000);

const catalogStory = "workflow-studio-catalog-upgrades--journey";
const catalogRecipe = '[data-story="workflow-studio-catalog-upgrades"]';
const currentCatalogDigest = "sha256:" + "0123456789abcdef".repeat(4);
const offeredCatalogDigest = "sha256:" + "fedcba9876543210".repeat(4);
const defaultCatalogReviewer = "Rowan Example";

function catalogDialog(recipe: Locator): Locator {
  return recipe.getByRole("dialog", { name: "Compare Security review versions", exact: true });
}

function catalogInstances(recipe: Locator): Promise<(string | null)[]> {
  return recipe.locator("[data-select-instance]").evaluateAll((actions) => actions.map((action) => action.getAttribute("data-select-instance")));
}

async function expectCatalogVersion(digestControl: Locator, version: string, digest: string): Promise<void> {
  const code = digestControl.locator('[part~="code"]');
  await expect.poll(() => code.textContent()).toBe(digest);
  expect(await code.isVisible(), "the version digest is visibly rendered in the code block").toBe(true);
  expect(await digestControl.locator("..").getByText(version, { exact: true }).isVisible(), "the version is visible alongside its digest").toBe(true);
}

async function expectCatalogOffer(recipe: Locator): Promise<void> {
  const comparison = recipe.locator("ocelle-dialog[data-upgrade-comparison]");
  const groups = await comparison.locator("[data-pinned-digest], [data-offered-digest]").evaluateAll((digests) =>
    digests.map((digest) => digest.parentElement?.querySelector("h3")?.textContent)
  );
  expect(groups, "the current version precedes the offered version in the rendered comparison").toEqual(["Previous", "New"]);
  await expectCatalogVersion(comparison.locator("[data-pinned-digest]"), "1.0.0", currentCatalogDigest);
  await expectCatalogVersion(comparison.locator("[data-offered-digest]"), "1.1.0", offeredCatalogDigest);
  expect(await comparison.locator("[data-upgrade-capabilities]").getByText("metrics:write", { exact: true }).isVisible(),
    "the offer shows the added outbound capability").toBe(true);
}

async function observeCatalogClose(recipe: Locator): Promise<void> {
  await recipe.evaluate((article) => {
    delete article.dataset.observedCatalogClose;
    article.addEventListener("ocelle-dialog-close", (event) => {
      if (!(event instanceof CustomEvent) || !(event.target instanceof HTMLElement) || !event.target.matches("ocelle-dialog[data-upgrade-comparison]")) return;
      const { reason } = event.detail as { readonly reason: string };
      article.dataset.observedCatalogClose = reason;
    }, { once: true });
  });
}

async function showCatalogList(recipe: Locator): Promise<void> {
  await layoutOf(recipe).evaluate(async (layout: HTMLElementTagNameMap["ocelle-list-detail"]) => {
    layout.detailOpen = false;
    await layout.updateComplete;
  });
}

it("uses the built catalog by keyboard to compare, dismiss and explicitly upgrade only one placed instance", async () => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${catalogStory}`).toContain(catalogStory);

  const audit = await withStudio(out, { width: wide, forcedColors: "none", reducedMotion: "no-preference" }, { id: catalogStory, selector: catalogRecipe }, async (page, recipe) => {
    const add = button(recipe, "Add Security review");
    await add.waitFor({ state: "visible" });
    expect(await catalogInstances(recipe)).toEqual([]);
    expect(await tabTo(page, add), "the catalog entry is reachable by Tab").toBe(true);
    expect(await activate(recipe, add, "keyboard"), "Enter reaches the first placement control").toBe("keyboard");
    await expect.poll(() => catalogInstances(recipe)).toEqual(["security-review-1"]);
    expect(await activate(recipe, add, "keyboard"), "Enter reaches the same entry for a second placement").toBe("keyboard");
    await expect.poll(() => catalogInstances(recipe)).toEqual(["security-review-1", "security-review-2"]);

    const first = button(recipe, "Select Security review 1");
    const second = button(recipe, "Select Security review 2");
    const reviewer = recipe.getByRole("combobox", { name: "Accountable reviewer", exact: true });
    const pin = recipe.locator("[data-current-digest]");
    expect(await activate(recipe, first, "keyboard"), "Enter selects the first rendered instance").toBe("keyboard");
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    await reviewer.waitFor({ state: "visible" });
    expect(await reviewer.inputValue()).toBe(defaultCatalogReviewer);
    expect(await tabTo(page, reviewer), "Tab reaches the first instance's native reviewer field").toBe(true);
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => reviewer.inputValue()).toBe(reviewerName);

    expect(await activate(recipe, second, "keyboard"), "Enter selects the second rendered instance").toBe("keyboard");
    await expect.poll(() => reviewer.inputValue()).toBe(defaultCatalogReviewer);
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    expect(await activate(recipe, first, "keyboard")).toBe("keyboard");
    await expect.poll(() => reviewer.inputValue()).toBe(reviewerName);

    const opener = button(recipe, "Compare available version");
    expect(await tabTo(page, opener), "Tab reaches the comparison opener").toBe(true);
    expect(await activate(recipe, opener, "keyboard"), "Enter reaches the native comparison opener").toBe("keyboard");
    const dialog = catalogDialog(recipe);
    await dialog.waitFor({ state: "visible" });
    await expectCatalogOffer(recipe);
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    await observeCatalogClose(recipe);
    expect(await activate(recipe, button(dialog, "Close"), "keyboard"), "Enter reaches the native dismissal action").toBe("keyboard");
    await expect.poll(() => recipe.getAttribute("data-observed-catalog-close")).toBe("close-button");
    await dialog.waitFor({ state: "hidden" });
    await expect.poll(() => deepFocus(opener), { message: "dismissal restores focus to the visible comparison opener" }).toBe(true);
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    expect(await activate(recipe, second, "keyboard")).toBe("keyboard");
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    expect(await activate(recipe, first, "keyboard")).toBe("keyboard");

    expect(await activate(recipe, opener, "keyboard")).toBe("keyboard");
    await dialog.waitFor({ state: "visible" });
    const accept = button(recipe, "Accept upgrade");
    expect(await tabTo(page, accept), "Tab reaches the actual Accept action in the open dialog").toBe(true);
    expect(await isInOpenDialog(accept)).toBe(true);
    expect(await activate(recipe, accept, "keyboard"), "Enter reaches the explicit Accept action").toBe("keyboard");
    await expectCatalogVersion(pin, "1.1.0", offeredCatalogDigest);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    expect(await reviewer.inputValue()).toBe(reviewerName);
    expect(await activate(recipe, second, "keyboard")).toBe("keyboard");
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    await expect.poll(() => reviewer.inputValue()).toBe(defaultCatalogReviewer);
    expect(await activate(recipe, first, "keyboard")).toBe("keyboard");
    await expectCatalogVersion(pin, "1.1.0", offeredCatalogDigest);
    await expect.poll(() => reviewer.inputValue()).toBe(reviewerName);
  });
  expect(audit.inlineMarkup, "the rendered catalog uses no inline scripts, styles or event handlers").toEqual([]);
  expect(audit.outside, "all requests from navigation through the catalog journey stay on the Storybook origin").toEqual([]);
}, 60_000);

it.each(["none", "active"] as const)("reaches real catalog tap targets and the hidden-opener fallback at 320px with forced colours %s", async (forcedColors) => {
  const { out } = inject("storybook");
  expect(builtStoryIds(out), `built Storybook index contains ${catalogStory}`).toContain(catalogStory);

  const audit = await withStudio(out, { width: narrow, forcedColors, reducedMotion: "reduce" }, { id: catalogStory, selector: catalogRecipe }, async (page, recipe) => {
    expect(await page.evaluate(() => ({
      width: innerWidth,
      colours: matchMedia("(forced-colors: active)").matches,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    }))).toEqual({ width: narrow, colours: forcedColors === "active", reduced: true });

    const cdp = await page.context().newCDPSession(page);
    const add = button(recipe, "Add Security review");
    await add.waitFor({ state: "visible" });
    expect(await tabTo(page, add), "Tab reaches the compact Add action").toBe(true);
    expectUnclippedRunTarget(await narrowTarget(add, ".hit"), "Add Security review");
    expect(await activate(recipe, add, "touch", cdp, add.locator(".hit")), "a CDP tap on the outer row edge reaches the real placement control").toBe("touch");
    await expect.poll(() => catalogInstances(recipe)).toEqual(["security-review-1"]);
    await showCatalogList(recipe);

    const first = button(recipe, "Select Security review 1");
    await first.waitFor({ state: "visible" });
    expect(await activate(recipe, first, "touch", cdp), "a CDP tap reaches the actual instance selection action").toBe("touch");
    const opener = button(recipe, "Compare available version");
    await opener.waitFor({ state: "visible" });
    expect((await layoutState(recipe)).detailOpen).toBe(true);
    expect(await first.isVisible(), "the rendered compact detail route hides the list action").toBe(false);
    await page.keyboard.press("Tab");
    expect(await tabTo(page, opener), "Tab reaches the narrow comparison opener").toBe(true);
    expectUnclippedRunTarget(await narrowTarget(opener), "Compare available version");

    const openerNode = await opener.elementHandle();
    expect(await activate(recipe, opener, "touch", cdp), "a CDP tap reaches the actual narrow comparison opener").toBe("touch");
    const dialog = catalogDialog(recipe);
    await dialog.waitFor({ state: "visible" });
    const accept = button(recipe, "Accept upgrade");
    await page.keyboard.press("Tab");
    expect(await tabTo(page, accept), "Tab reaches the narrow Accept action inside the dialog").toBe(true);
    expect(await isInOpenDialog(accept)).toBe(true);
    expectUnclippedRunTarget(await narrowTarget(accept), "Accept upgrade");

    await observeCatalogClose(recipe);
    await showCatalogList(recipe);
    expect(await openerNode.evaluate((control) => ({
      connected: control.isConnected,
      visible: control.getClientRects().length > 0,
    })), "the same opener remains connected while the compact pane hides it").toEqual({ connected: true, visible: false });
    await page.keyboard.press("Escape");
    await expect.poll(() => recipe.getAttribute("data-observed-catalog-close")).toBe("escape");
    await dialog.waitFor({ state: "hidden" });
    expect((await layoutState(recipe)).detailOpen).toBe(false);
    expect(await first.isEnabled()).toBe(true);
    expect(await first.isVisible()).toBe(true);
    await expect.poll(() => deepFocus(first), { message: "closing settles focus on the operable selected-instance fallback" }).toBe(true);

    expect(await activate(recipe, first, "touch", cdp), "a CDP tap on the focused instance reopens its details").toBe("touch");
    const pin = recipe.locator("[data-current-digest]");
    await expectCatalogVersion(pin, "1.0.0", currentCatalogDigest);
    expect(await activate(recipe, opener, "touch", cdp)).toBe("touch");
    await dialog.waitFor({ state: "visible" });
    expect(await activate(recipe, accept, "touch", cdp), "a CDP tap reaches the actual Accept action").toBe("touch");
    await expectCatalogVersion(pin, "1.1.0", offeredCatalogDigest);
  });
  expect(audit.inlineMarkup, "the rendered compact catalog uses no inline scripts, styles or event handlers").toEqual([]);
  expect(audit.outside, "all requests during the compact catalog journey stay on the Storybook origin").toEqual([]);
}, 60_000);
