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
