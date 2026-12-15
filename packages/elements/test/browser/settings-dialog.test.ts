import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Locator, Page } from "playwright";
import { build } from "vite";
import { expect, inject, it, onTestFinished } from "vitest";
import { clean, launch, policy, serve, visit } from "./serve.ts";

const built = inject("elementsFixture");
const stories = new URL("../../../../storybook/stories/", import.meta.url);

function hasFocus(control: Locator): Promise<boolean> {
  return control.evaluate(element => element.matches(":focus") && !element.shadowRoot?.activeElement);
}

const recipeSource = new URL("settings-dialog.ts", stories);

async function bundleSettings(directory: string): Promise<string> {
  expect(existsSync(recipeSource), "the settings recipe exists").toBe(true);
  const entry = join(directory, "mount.ts");
  await writeFile(entry, `
      import { renderSettingsDialog } from ${JSON.stringify(fileURLToPath(recipeSource))};
      const categories = Array.from({ length: 18 }, (_, i) => ({
        id: "group-" + i, label: i === 0 ? "Appearance" : "Group " + i,
        sections: [{ id: "colors", label: "Colors", action: "Apply colors", apply() { document.title = "Applied"; },
          choices: Array.from({ length: 10 }, (_, n) => ({ label: "Custom palette " + n, apply() { document.title = "Palette " + n; } })),
          content: Array.from({ length: 12 }, (_, j) => ({ title: "Palette " + j, text: "Sample tone " + j })) }],
      }));
      document.getElementById("recipe-host").append(renderSettingsDialog(categories));
  `);
  const outDir = join(directory, "dist");
  await build({
    root: directory,
    configFile: false,
    logLevel: "error",
    build: { outDir, lib: { entry, formats: ["es"], fileName: () => "settings-dialog.js" } },
  });
  return join(outDir, "settings-dialog.js");
}

// Keep the packaged element aggregate on the fixture server. Only the host assets need routes.
async function withSettings(exercise: (page: Page) => Promise<void>): Promise<void> {
  const server = await serve(built);
  onTestFinished(() => server.close());
  const browser = await launch();
  onTestFinished(() => browser.close());
  const { page, finish } = await visit(browser, server.origin, "settings-dialog.html", [
    "ocelle-elements.js", "settings-dialog.js", "settings-dialog.css",
  ]);
  expect(await page.evaluate(() => customElements.get("ocelle-dialog") !== undefined)).toBe(true);
  await page.setViewportSize({ width: 1200, height: 480 });
  expect(await page.locator("#recipe-host").count()).toBe(1);
  // On the pre-scaffold base the same fixture is served without the host assets.
  if (existsSync(recipeSource)) await installSettings(page, server.origin);
  await exercise(page);
  expect(await finish()).toEqual(clean);
}

it("runs the shared recipe with the built elements under strict CSP and keeps the header fixed while each settings column scrolls", async () => {
  await withSettings(async page => {
    const content = page.locator("ocelle-dialog");
    const category = content.getByRole("link", { name: "Appearance", exact: true });
    expect(await category.isVisible(), "the host category is available").toBe(true);
    expect(existsSync(recipeSource)).toBe(true);
    const modal = page.getByRole("dialog", { name: "Settings" });
    const header = modal.getByRole("heading", { name: "Settings", exact: true });
    const close = modal.getByRole("button", { name: "Close", exact: true });
    const frame = () => Promise.all([modal.boundingBox(), header.boundingBox(), close.boundingBox()]);
    const landing = await frame();
    expect(await header.isVisible()).toBe(true);
    expect(await close.isVisible()).toBe(true);
    expect(await modal.evaluate(panel => {
      const styles = getComputedStyle(panel);
      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("Cannot compare colors");
      const color = (value: string) => {
        context.fillStyle = value;
        return context.fillStyle;
      };
      return {
        sheet: color(styles.backgroundColor) === color(styles.getPropertyValue("--ocelle-color-sheet")),
        backdrop: color(getComputedStyle(panel, "::backdrop").backgroundColor) === color(styles.getPropertyValue("--ocelle-color-overlay")),
      };
    })).toEqual({ sheet: true, backdrop: true });
    expect(await page.locator("ocelle-dialog > nav").evaluate(el => el.assignedSlot?.closest("dialog")?.matches(":modal"))).toBe(true);
    await category.press("Enter");
    expect(await hasFocus(content.getByRole("heading", { name: "Appearance", exact: true }))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await hasFocus(content.getByRole("button", { name: "Colors", exact: true }))).toBe(true);
    await page.keyboard.press("Enter");
    expect(await hasFocus(content.getByRole("heading", { name: "Appearance / Colors" }))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await hasFocus(content.getByRole("button", { name: "Apply colors" }))).toBe(true);
    await page.keyboard.press("Enter");
    expect(await page.title()).toBe("Applied");
    await page.keyboard.press("Tab");
    const detail = content.getByRole("region", { name: "Colors details" });
    expect(await hasFocus(detail)).toBe(true);
    const navigation = content.getByRole("navigation", { name: "Settings categories" });
    const offset = (box: Locator) => box.evaluate((el) => el.scrollTop);
    expect(await offset(navigation)).toBe(0);
    expect(await offset(detail)).toBe(0);
    await page.keyboard.press("PageDown");
    await expect.poll(() => offset(detail)).toBeGreaterThan(0);
    await page.keyboard.press("End");
    await expect.poll(() => detail.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThan(1);
    expect(await detail.evaluate(el => {
      const last = el.querySelector("p:last-of-type")?.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return last !== undefined && last.bottom <= bounds.bottom + 1 && last.top >= bounds.top;
    })).toBe(true);
    expect(await detail.getByText("Sample tone 11").evaluate((el) => el.checkVisibility())).toBe(true);
    expect(await frame()).toEqual(landing);
    expect(await offset(navigation)).toBe(0);
    const end = await offset(detail);
    await category.focus();
    const last = navigation.getByRole("link", { name: "Group 17", exact: true });
    for (let i = 0; i < 80 && !await hasFocus(last); i++) await page.keyboard.press("Tab");
    expect(await hasFocus(last)).toBe(true);
    expect(await offset(navigation)).toBeGreaterThan(0);
    expect(await offset(detail)).toBe(end);
    expect(await frame()).toEqual(landing);
    await close.click();
    await modal.waitFor({ state: "hidden" });
    expect(await modal.isVisible()).toBe(false);
  });
}, 45_000);

async function installSettings(page: Page, origin: string): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "settings-dialog-"));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const script = await bundleSettings(directory);
  const css = fileURLToPath(new URL("settings-dialog.css", stories));
  expect(existsSync(css), "the settings stylesheet exists").toBe(true);
  const stylesheet = origin + "/settings-dialog.css";
  const moduleUrl = origin + "/settings-dialog.js";
  for (const [url, path, contentType] of [
    [stylesheet, css, "text/css"],
    [moduleUrl, script, "text/javascript"],
  ] as const) {
    await page.route(url, route => route.fulfill({ path, contentType, headers: { "Content-Security-Policy": policy } }));
  }
  await page.addStyleTag({ url: stylesheet });
  expect(await page.evaluate(url => Array.from(document.styleSheets).some(sheet => sheet.href === url), stylesheet)).toBe(true);
  await page.addScriptTag({ type: "module", url: moduleUrl });
  await page.getByRole("button", { name: "Open settings" }).click();
  const modal = page.getByRole("dialog", { name: "Settings" });
  expect(await modal.isVisible()).toBe(true);
  expect(await modal.evaluate((el) => el.matches(":modal"))).toBe(true);
}

async function openAppearance(page: Page): Promise<Locator> {
  const appearance = page.getByRole("link", { name: "Appearance", exact: true });
  await appearance.click();
  expect(await hasFocus(page.getByRole("heading", { name: "Appearance", exact: true }))).toBe(true);
  const summary = page.locator("ocelle-disclosure").first().locator("summary");
  expect(await summary.isVisible(), "independent category disclosure").toBe(true);
  return summary;
}

it("separates disclosure, selection and modal keyboard focus under strict CSP", async () => {
  await withSettings(async page => {
    const summary = await openAppearance(page);
    const group = page.locator("ocelle-disclosure").first();
    const details = group.locator("details");
    const child = group.getByRole("link", { name: "Colors" });
    const close = page.getByRole("button", { name: "Close", exact: true });
    const heading = page.getByRole("heading", { name: "Appearance / Colors" });
    expect(await summary.ariaSnapshot()).toContain("Appearance sections");
    expect(await summary.locator("ocelle-icon").isVisible()).toBe(false);
    expect(await details.evaluate(el => el.hasAttribute("open"))).toBe(true);
    await child.click();
    expect(await hasFocus(heading)).toBe(true);
    await summary.click();
    await child.waitFor({ state: "hidden" });
    expect(await details.evaluate(el => el.hasAttribute("open"))).toBe(false);
    expect(await heading.isVisible()).toBe(true);
    expect(await page.locator("nav a[aria-current]").count()).toBe(1);
    expect(await group.locator("a").getAttribute("aria-current")).toBe("page");
    await page.keyboard.press("Tab");
    expect(await hasFocus(page.getByRole("link", { name: "Group 1", exact: true }))).toBe(true);
    await page.keyboard.press("Shift+Tab");
    expect(await hasFocus(summary)).toBe(true);
    await page.keyboard.press("Enter");
    await child.waitFor();
    expect(await details.evaluate(el => el.hasAttribute("open"))).toBe(true);
    expect(await heading.isVisible()).toBe(true);
    await page.keyboard.press("Tab");
    expect(await hasFocus(child)).toBe(true);
    await page.keyboard.press("Enter");
    expect(await hasFocus(heading)).toBe(true);
    await page.keyboard.press("Tab");
    expect(await hasFocus(page.getByRole("button", { name: "Apply colors" }))).toBe(true);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const strip = page.getByRole("group", { name: "Colors choices" });
    expect(await hasFocus(strip)).toBe(true);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => strip.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await close.focus();
    await page.keyboard.press("Shift+Tab");
    expect(await hasFocus(page.getByRole("button", { name: "Custom palette 9" }))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await hasFocus(close)).toBe(true);
    await page.keyboard.press("Escape");
    await close.waitFor({ state: "hidden" });
    const opener = page.getByRole("button", { name: "Open settings" });
    expect(await hasFocus(opener)).toBe(true);
    await page.keyboard.press("Enter");
    await close.click();
    await close.waitFor({ state: "hidden" });
    expect(await hasFocus(opener)).toBe(true);
  });
}, 45_000);

it("uses the disclosure slide only when motion is allowed and keeps focus and selection visible", async () => {
  await withSettings(async page => {
    const summary = await openAppearance(page);
    const details = page.locator("ocelle-disclosure").first().locator("details");
    for (const [theme, forcedColors] of [["light", "none"], ["dark", "none"], ["light", "active"]] as const) {
      await page.emulateMedia({ forcedColors });
      await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
      const current = page.locator("nav a[aria-current]");
      expect(await current.evaluate(el => {
        const styles = getComputedStyle(el);
        return styles.borderInlineStartStyle !== "none" && styles.color !== styles.backgroundColor;
      })).toBe(true);
      await current.focus();
      await page.keyboard.press("Tab");
      expect(await hasFocus(summary)).toBe(true);
      expect(await summary.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe("none");
    }
    const slide = () => details.evaluate(el => getComputedStyle(el, "::details-content").transitionDuration);
    expect(await slide()).toContain("0.2s");
    await summary.click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await slide()).not.toContain("0.2s");
    await summary.click();
    expect(await details.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  });
}, 45_000);

for (const [width, scale] of [[320, 100], [1000, 200], [320, 200]] as const) {
  it(`stacks settings and wraps every focused choice at ${String(width)}px and ${String(scale)}% text`, async () => {
    await withSettings(async page => {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(size => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync("html { font-size: " + String(size) + "%; }");
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      }, scale);
      const summary = await openAppearance(page);
      await summary.click();
      await page.getByRole("button", { name: "Colors", exact: true }).click();
      expect(await hasFocus(page.getByRole("heading", { name: "Appearance / Colors" }))).toBe(true);
      expect(await page.locator("nav").evaluate(el => el.getBoundingClientRect().bottom <= (el.nextElementSibling?.getBoundingClientRect().top ?? -1))).toBe(true);
      const strip = page.locator("ocelle-scroller .region-box");
      await strip.waitFor();
      for (const box of [page.locator("html"), page.getByRole("dialog"), page.locator('[part="body"]'), strip]) {
        expect(await box.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      }
      await page.keyboard.press("Tab");
      expect(await hasFocus(page.getByRole("button", { name: "Apply colors" }))).toBe(true);
      await page.keyboard.press("Tab");
      expect(await hasFocus(page.getByRole("region", { name: "Colors details" }))).toBe(true);
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press("Tab");
        const choice = page.getByRole("button", { name: "Custom palette " + String(i) });
        expect(await hasFocus(choice)).toBe(true);
        expect(await choice.evaluate(el => {
          const box = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          const clearance = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
          return style.outlineStyle !== "none" && box.left >= clearance && box.right + clearance <= innerWidth
            && box.top >= 0 && box.bottom <= innerHeight;
        })).toBe(true);
        expect(await strip.evaluate(el => el.scrollLeft)).toBe(0);
      }
      const close = page.getByRole("button", { name: "Close", exact: true });
      await close.click();
      await close.waitFor({ state: "hidden" });
      expect(await hasFocus(page.getByRole("button", { name: "Open settings" }))).toBe(true);
    });
  }, 45_000);
}
