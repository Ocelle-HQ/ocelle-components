import { existsSync } from "node:fs";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser, Locator } from "playwright";
import { build } from "vite";
import { expect, inject, it } from "vitest";
import { clean, launch, policy, serve, visit } from "./serve.ts";
import type { Served } from "./serve.ts";

const built = inject("elementsFixture");
const recipeSource = new URL("../../../../storybook/stories/settings-dialog.ts", import.meta.url);
const stylesheetSource = new URL("../../../../storybook/stories/settings-dialog.css", import.meta.url);
const script = "settings-dialog.js";
const stylesheet = "settings-dialog.css";

function hasFocus(control: Locator): Promise<boolean> {
  return control.evaluate((element) => {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return active === element;
  });
}

it("runs the shared recipe with the built elements under strict CSP and keeps the header fixed while each settings column scrolls", async () => {
  expect({ recipe: existsSync(recipeSource), stylesheet: existsSync(stylesheetSource) }, "the settings recipe assets exist").toEqual({
    recipe: true,
    stylesheet: true,
  });

  const temporary = await mkdtemp(join(tmpdir(), "ocelle-settings-csp-"));
  let server: Served | undefined;
  let browser: Browser | undefined;
  try {
    const entry = join(temporary, "mount.ts");
    const staged = join(temporary, "staged");
    // Mount the shared recipe from a same-origin module. The fixture's aggregate supplies the custom elements.
    await writeFile(entry, `

      import { renderSettingsDialog } from ${JSON.stringify(fileURLToPath(recipeSource))};
      const categories = Array.from({ length: 18 }, (_, i) => ({
        id: "group-" + i, label: i === 0 ? "Appearance" : "Group " + i,
        sections: [{ id: "colors", label: "Colors", action: "Apply colors", apply() { document.title = "Applied"; },
          content: Array.from({ length: 12 }, (_, j) => ({ title: "Palette " + j, text: "Sample tone " + j })) }],
      }));
      document.getElementById("recipe-host").append(renderSettingsDialog(categories));
    `);
    await build({
      configFile: false,
      root: temporary,
      logLevel: "error",
      build: { outDir: staged, lib: { entry, formats: ["es"], fileName: () => script } },
    });
    await copyFile(stylesheetSource, join(staged, stylesheet));

    server = await serve(built);
    browser = await launch();
    const { page, finish } = await visit(browser, server.origin, "settings-dialog.html", ["ocelle-elements.js", script, stylesheet]);
    expect(await page.evaluate(() => customElements.get("ocelle-dialog") !== undefined)).toBe(true);

    // The standard fixture server has a fixed file list. Serve the staged assets at their same-origin URLs.
    const scriptUrl = `${server.origin}/${script}`;
    const stylesheetUrl = `${server.origin}/${stylesheet}`;
    await page.route(scriptUrl, (route) => route.fulfill({
      path: join(staged, script),
      contentType: "text/javascript; charset=utf-8",
      headers: { "Content-Security-Policy": policy },
    }));
    await page.route(stylesheetUrl, (route) => route.fulfill({
      path: join(staged, stylesheet),
      contentType: "text/css; charset=utf-8",
      headers: { "Content-Security-Policy": policy },
    }));
    await page.addStyleTag({ url: stylesheetUrl });
    expect(await page.evaluate((url) => Array.from(document.styleSheets).some((sheet) => sheet.href === url), stylesheetUrl)).toBe(true);
    await page.addScriptTag({ type: "module", url: scriptUrl });

    await page.setViewportSize({ width: 1200, height: 480 });
    await page.getByRole("button", { name: "Open settings" }).click();
    const modal = page.getByRole("dialog", { name: "Settings" });
    expect(await modal.isVisible()).toBe(true);
    expect(await modal.evaluate((el) => el.matches(":modal"))).toBe(true);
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
    const content = page.locator("ocelle-dialog");
    const category = content.getByRole("link", { name: "Appearance", exact: true });
    expect(await category.isVisible(), "the host category is available").toBe(true);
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
    expect(await finish()).toEqual(clean);
  } finally {
    await browser?.close();
    await server?.close();
    await rm(temporary, { recursive: true, force: true });
  }
}, 45_000);
