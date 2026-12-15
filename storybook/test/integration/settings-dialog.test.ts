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
