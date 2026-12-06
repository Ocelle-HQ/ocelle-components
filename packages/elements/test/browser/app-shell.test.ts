import { inflateSync } from "node:zlib";
import { expect, inject, it } from "vitest";
import { decodePng } from "../pixels.ts";
import { fixtureDriver } from "./driver.ts";
import { clean, launch, serve, visit } from "./serve.ts";

const built = inject("elementsFixture");

it("resizes the built shell, dismisses its real drawer, and transfers skip focus under strict CSP", async () => {
  const server = await serve(built);
  const browser = await launch();
  try {
    const fixture = await visit(browser, server.origin, "app-shell.html", ["ocelle-elements.js", "app-shell.css", "app-shell.js"]);
    const { page } = fixture;
    const focused = () => page.evaluate(() => {
      let element = document.activeElement;
      while (element?.shadowRoot?.activeElement != null) element = element.shadowRoot.activeElement;
      return element?.getAttribute("part") ?? element?.id;
    });
    const tier = () => page.evaluate(() => document.querySelector("ocelle-app-shell")?.tier);
    await expect.poll(tier).toBe("expanded");
    await page.getByRole("button", { name: "Narrow frame" }).click();
    await expect.poll(tier).toBe("narrow");
    expect(page.viewportSize()?.width).toBe(1280);
    const menu = page.getByRole("button", { name: "Show navigation" });
    await menu.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog", { name: "Projects navigation" });
    await drawer.waitFor({ state: "visible" });
    expect(await page.getByRole("link", { name: "Project plan" }).isVisible()).toBe(true);
    await expect.poll(focused).toBe("plan");
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden" });
    await expect.poll(focused).toBe("menu-button");
    await page.keyboard.press("Shift+Tab");
    expect(await focused()).toBe("control");
    await page.keyboard.press("Enter");
    const skipTarget = await focused();
    await page.keyboard.press("Tab");
    expect({ skipTarget, next: await focused(), recorded: await fixture.finish() }).toEqual({
      skipTarget: "main",
      next: "main-action",
      recorded: clean,
    });
  } finally {
    await Promise.all([browser.close(), server.close()]);
  }
}, 120_000);

it.each(["light", "dark", "forced colours"] as const)("preserves the app pane separator without a lower top-bar divider in %s", async (mode) => {
  const server = await serve(built);
  const browser = await launch();
  try {
    const fixture = await visit(browser, server.origin, "app-shell.html", ["ocelle-elements.js", "app-shell.css", "app-shell.js"]);
    const { page } = fixture;
    const driver = fixtureDriver(page, fixture.log);
    await driver.theme(mode === "dark" ? "dark" : "light");
    await driver.forcedColors(mode === "forced colours" ? "active" : "none");

    const bar = page.locator("#shell").locator("ocelle-top-bar").locator('[part="bar"]');
    const pane = page.getByRole("main");
    const sidebar = page.getByRole("navigation", { name: "Workspace" });
    const [barBounds, paneBounds, sidebarBounds] = await Promise.all([bar.boundingBox(), pane.boundingBox(), sidebar.boundingBox()]);
    if (barBounds === null || paneBounds === null || sidebarBounds === null) throw new Error("Expected the expanded shell and its two panes to be visible");
    expect(barBounds.width).toBeGreaterThan(0);
    expect(barBounds.height).toBeGreaterThan(0);
    expect(paneBounds.x).toBeCloseTo(sidebarBounds.x + sidebarBounds.width);
    expect(paneBounds.y).toBeCloseTo(sidebarBounds.y);
    expect(paneBounds.y).toBeCloseTo(barBounds.y + barBounds.height);

    const paneRule = await pane.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        colour: style.borderInlineStartColor,
        width: Number.parseFloat(style.borderInlineStartWidth),
        topInset: Number.parseFloat(style.paddingBlockStart),
      };
    });
    const colour = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(paneRule.colour);
    if (colour === null) throw new Error(`Expected an RGB shell pane rule, got ${paneRule.colour}`);
    const screenshot = { caret: "initial", animations: "allow", scale: "css" } as const;
    const paneImage = await decodePng(await pane.screenshot(screenshot), (data) => Promise.resolve(inflateSync(data)));
    const row = Math.floor(paneRule.topInset / 2);
    const adjacent = Math.ceil(paneRule.width);
    expect(paneRule.width).toBeGreaterThan(0);
    expect(paneImage.width).toBeGreaterThan(adjacent);
    expect(paneImage.height).toBeGreaterThan(row);
    const panePixels = Uint8Array.from(paneImage.data);
    const boundary = row * paneImage.width * 4;
    const rulePixel = Array.from(panePixels.subarray(boundary, boundary + 3));
    const panePixel = Array.from(panePixels.subarray(boundary + adjacent * 4, boundary + adjacent * 4 + 3));
    expect(rulePixel, "the app-owned separator is painted at the pane boundary").toEqual(colour.slice(1).map(Number));
    expect(panePixel, "the app-owned separator is visible against the pane").not.toEqual(rulePixel);

    const barImage = await decodePng(await bar.screenshot(screenshot), (data) => Promise.resolve(inflateSync(data)));
    const rowBytes = barImage.width * 4;
    const barPixels = Uint8Array.from(barImage.data);
    const lowerEdge = barPixels.subarray(barPixels.length - rowBytes);
    const hasDividerPixels = lowerEdge.some((channel, at) => channel !== barPixels[at]);
    expect(await fixture.finish()).toEqual(clean);
    expect(hasDividerPixels, "the built top bar paints zero lower-divider pixels").toBe(false);
  } finally {
    await Promise.all([browser.close(), server.close()]);
  }
}, 120_000);

it("projects one accessible brand badge and operates the built narrow shell under strict CSP", async () => {
  const server = await serve(built);
  const browser = await launch();
  try {
    const fixture = await visit(browser, server.origin, "app-shell.html", ["ocelle-elements.js", "app-shell.css", "app-shell.js"]);
    const { page } = fixture;
    await page.setViewportSize({ width: 320, height: 800 });
    await page.getByRole("button", { name: "Show accessory specimen" }).click();
    const shell = page.locator("#accessory-shell");
    await expect.poll(() => page.evaluate(() => document.querySelector("ocelle-app-shell")?.tier)).toBe("narrow");
    expect(await page.evaluate(() => window.innerWidth)).toBe(320);

    const menu = shell.getByRole("button", { name: "Show navigation", exact: true });
    const settings = shell.getByRole("button", { name: "Settings", exact: true });
    const settingsHost = shell.locator("#settings");
    const drawer = shell.getByRole("dialog", { name: "Projects navigation", exact: true });
    const beforeShell = page.getByRole("button", { name: "Before shell", exact: true });
    expect(await beforeShell.evaluate((element) => element.matches(":focus"))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await menu.evaluate((element) => element.matches(":focus"))).toBe(true);
    await page.keyboard.press("Enter");
    await drawer.waitFor({ state: "visible" });
    const plan = page.getByRole("link", { name: "Project plan", exact: true });
    await plan.waitFor({ state: "visible" });
    expect(await plan.evaluate((element) => element.matches(":focus"))).toBe(true);
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden" });
    await expect.poll(() => menu.evaluate((element) => element.matches(":focus"))).toBe(true);
    expect(await settingsHost.getAttribute("data-activations")).toBe("[]");
    expect(await settingsHost.getAttribute("data-host-activations")).toBe("0");
    await page.keyboard.press("Tab");
    expect(await settings.evaluate((element) => element.matches(":focus"))).toBe(true);
    await page.keyboard.press("Enter");
    expect(await settingsHost.getAttribute("data-activations")).toBe('[{"trusted":true,"detail":0}]');
    expect(await settingsHost.getAttribute("data-host-activations")).toBe("1");

    const badge = await shell.evaluate((host) => {
      const ownedBadge = host.querySelector("#brand-badge");
      const bar = host.shadowRoot?.querySelector("ocelle-top-bar");
      const slot = bar?.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="brand-accessory"]');
      const assigned = slot?.assignedElements({ flatten: true });
      const bounds = ownedBadge?.getBoundingClientRect();
      return {
        projectedOnce: assigned?.length === 1 && assigned[0] === ownedBadge,
        rendered: bounds !== undefined && bounds.width > 0 && bounds.height > 0 && bounds.left >= 0 && bounds.right <= innerWidth,
      };
    });
    const accessible = (await fixtureDriver(page, fixture.log).axSubtree("accessory-shell")).filter((node) => node.role === "StaticText").map((node) => node.name);
    expect(accessible.filter((line) => line === "International Infrastructure Project Management Console")).toHaveLength(1);
    expect(await fixture.finish()).toEqual(clean);
    expect({
      ...badge,
      accessibleCount: accessible.filter((line) => line === "Beta").length,
    }, "the built narrow shell renders and exposes one projected brand badge").toEqual({
      projectedOnce: true,
      rendered: true,
      accessibleCount: 1,
    });
  } finally {
    await Promise.all([browser.close(), server.close()]);
  }
}, 120_000);
