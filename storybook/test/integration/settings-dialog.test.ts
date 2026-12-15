import { chromium } from "playwright";
import { expect, inject, it, onTestFinished } from "vitest";
import { serve } from "../../../gates/lib/storybook-serve.ts";

it("publishes the three settings recipes with settled navigation in each open example", async () => {
  const server = await serve(inject("storybook").out);
  onTestFinished(() => server.close());
  const executablePath = process.env.OCELLE_CHROMIUM_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  onTestFinished(() => browser.close());
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const index = await page.request.get(server.origin + "/index.json");
  expect(index.ok()).toBe(true);
  const { entries } = await index.json() as { entries: Record<string, unknown> };
  const known = "recipes-pane-action-footer--primary-only";
  expect(Object.hasOwn(entries, known)).toBe(true);
  const show = async (id: string, theme: string) => {
    const query = new URLSearchParams({ viewMode: "story", id, globals: "theme:" + theme });
    await page.goto(server.origin + "/iframe.html?" + query.toString());
  };
  await show(known, "light");
  await page.getByRole("button", { name: "Continue", exact: true }).waitFor();
  expect(await page.getByRole("button", { name: "Continue", exact: true }).isVisible()).toBe(true);
  const prefix = "recipes-settings-dialog--";
  const ids = Object.keys(entries).filter(id => id.startsWith(prefix));
  expect(new Set(ids)).toEqual(new Set([prefix + "user-opens", prefix + "open-landing", prefix + "open-detail"]));
  for (const theme of ["light", "dark"]) {
    await show(prefix + "user-opens", theme);
    await page.getByRole("button", { name: "Open settings" }).waitFor();
    expect(await page.getByRole("dialog").count()).toBe(0);
    for (const [view, heading, destination] of [
      ["open-landing", "Appearance", "Appearance"],
      ["open-detail", "Appearance / Color scheme", "Color scheme"],
    ] as const) {
      await show(prefix + view, theme);
      const dialog = page.getByRole("dialog", { name: "Settings" });
      await dialog.waitFor();
      expect(await dialog.evaluate(el => el.matches(":modal"))).toBe(true);
      expect(await page.locator("html").getAttribute("data-theme")).toBe(theme);
      expect(await page.locator("ocelle-disclosure").first().locator("details").evaluate(el => el.hasAttribute("open"))).toBe(true);
      expect(await page.getByRole("link", { name: "Color scheme", exact: true }).isVisible()).toBe(true);
      expect(await page.getByRole("heading", { name: heading, exact: true }).isVisible()).toBe(true);
      expect(await page.locator('a[aria-current="page"]').getAttribute("aria-label")).toBe(destination);
    }
    const detail = page.getByRole("region", { name: "Color scheme details" });
    expect(await detail.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  }
  expect(errors).toEqual([]);
}, 60_000);

it("wraps every Color scheme choice at 200% text even when the desktop columns remain side by side", async () => {
  const { out } = inject("storybook");
  const server = await serve(out);
  onTestFinished(() => server.close());
  const executablePath = process.env.OCELLE_CHROMIUM_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  onTestFinished(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 900 } });
  await page.goto(server.origin + "/iframe.html?viewMode=story&id=recipes-settings-dialog--open-detail");
  const heading = page.getByRole("heading", { name: "Appearance / Color scheme" });
  await heading.waitFor();
  expect(await page.getByRole("dialog", { name: "Settings" }).evaluate(el => el.matches(":modal"))).toBe(true);
  const strip = page.locator("ocelle-scroller .region-box");
  const group = page.getByRole("group", { name: "Color scheme choices" });
  await group.waitFor();
  expect(await strip.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await group.press("ArrowRight");
  await expect.poll(() => strip.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await page.evaluate(async () => {
    const largerText = new CSSStyleSheet();
    largerText.replaceSync("html { font-size: 200%; }");
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, largerText];
    await document.fonts.ready;
  });
  const choices = page.locator("ocelle-scroller").getByRole("button");
  expect(await choices.count()).toBe(7);
  for (const width of [1920, 1600, 2560, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator("nav").evaluate(el => {
      const panel = el.nextElementSibling;
      return panel !== null && el.getBoundingClientRect().right <= panel.getBoundingClientRect().left;
    })).toBe(width !== 320);
    expect(await strip.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    await expect.poll(() => group.count()).toBe(0);
    const edges = await strip.evaluate(el => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right };
    });
    await heading.focus();
    await page.keyboard.press("Tab");
    expect(await page.getByRole("button", { name: "Use system colors" }).evaluate(el => el.matches(":focus"))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await page.getByRole("region", { name: "Color scheme details" }).evaluate(el => el.matches(":focus"))).toBe(true);
    for (const choice of await choices.all()) {
      await page.keyboard.press("Tab");
      expect(await choice.evaluate((el, box) => {
        const bounds = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        return el.matches(":focus-visible") && style.outlineStyle !== "none" && ring > 0
          && bounds.left >= box.left + ring && bounds.right + ring <= box.right
          && bounds.left >= ring && bounds.right + ring <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight;
      }, edges)).toBe(true);
      expect(await strip.evaluate(el => el.scrollLeft)).toBe(0);
    }
  }
}, 60_000);
