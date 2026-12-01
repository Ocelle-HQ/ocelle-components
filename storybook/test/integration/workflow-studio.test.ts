import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Locator, Page } from "playwright";
import { expect, inject, it } from "vitest";
import { parseIndex } from "../../../gates/lib/storybook-index.ts";
import { serve } from "../../../gates/lib/storybook-serve.ts";

const authoringStory = "workflow-studio-authoring--journey";
const authoringRecipe = '[data-story="workflow-studio-authoring"]';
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

async function withAuthoring(
  out: string,
  view: View,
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
    const query = new URLSearchParams({ id: authoringStory, viewMode: "story", globals: "theme:light" });
    await page.goto(`${server.origin}/iframe.html?${query}`, { waitUntil: "load" });
    const recipe = page.locator(`#storybook-root article${authoringRecipe}`);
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
  else await control.tap();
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

function narrowTarget(control: Locator) {
  return control.evaluate((element) => {
    const style = getComputedStyle(element);
    const token = style.getPropertyValue("--ocelle-target-min").trim();
    const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const minimum = Number.parseFloat(token) * (token.endsWith("rem") ? rootFont : 1);
    const outlineWidth = Number.parseFloat(style.outlineWidth);
    const outset = Math.max(0, outlineWidth + Number.parseFloat(style.outlineOffset));
    const rect = element.getBoundingClientRect();
    const ring = { left: rect.left - outset, top: rect.top - outset, right: rect.right + outset, bottom: rect.bottom + outset };
    const parentOf = (node: Element): Element | null => {
      const root = node.getRootNode();
      return node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    };
    const clippedBy: string[] = [];
    for (let ancestor = parentOf(element); ancestor !== null; ancestor = parentOf(ancestor)) {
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
      width: rect.width,
      height: rect.height,
      focus: {
        focused: element.matches(":focus-visible"),
        outline: style.outlineStyle !== "none" && outlineWidth > 0 && style.outlineColor !== "rgba(0, 0, 0, 0)",
        insideViewport: ring.left >= -0.5 && ring.top >= -0.5 && ring.right <= innerWidth + 0.5 && ring.bottom <= innerHeight + 0.5,
        clippedBy,
      },
    };
  });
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
