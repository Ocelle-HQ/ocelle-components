/// <reference types="vite/client" />
import { afterEach, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import "../../../../packages/elements/src/ocelle-dialog.ts";
import "../../../../packages/elements/src/ocelle-button.ts";
import "../../../../packages/elements/src/ocelle-nav-item.ts";

// An empty glob keeps the pre-scaffold replay in the assertion path.
type Recipe = typeof import("../../../stories/settings-dialog.ts");
const settings = import.meta.glob<Recipe>("../../../stories/settings-dialog.ts");

async function openSettings(host: HTMLElement): Promise<void> {
  document.body.append(host);
  await page.getByRole("button", { name: "Open settings" }).click();
  const modal = page.getByRole("dialog", { name: "Settings" });
  await expect.element(modal).toBeVisible();
  expect(modal.element().matches(":modal")).toBe(true);
}

afterEach(() => {
  document.body.replaceChildren();
});

it("routes host labels, content and actions without losing the current destination", async () => {
  const load = settings["../../../stories/settings-dialog.ts"];
  const recipe = await load?.();
  const apply = vi.fn();
  const colors = {
    id: "colors", label: "Colors", action: "Use colors", apply,
    content: [{ title: "Tones", text: "Warm <tones>" }, { title: "Contrast", text: "Strong" }],
  };
  const host = recipe?.renderSettingsDialog([
    { id: "appearance", label: "Appearance", sections: [colors, { ...colors, id: "type", label: "Type" }] },
    { id: "keys", label: "Shortcuts", sections: [{ ...colors, label: "Bindings" }] },
  ]);
  // Before the source exists, observe the same destination in the empty fixture.
  if (host) await openSettings(host);
  const links = () => Array.from(document.querySelectorAll("ocelle-nav-item"), item => item.shadowRoot?.querySelector("a"));
  const current = () => links().filter(link => link?.getAttribute("aria-current") === "page").map(link => link?.getAttribute("href"));
  expect(current()).toEqual(["#appearance"]);
  expect(load, "the settings recipe is available").toBeTypeOf("function");
  expect(recipe?.renderSettingsDialog).toBeTypeOf("function");
  if (!host) throw new Error("Missing settings recipe");
  expect(host.dataset.story).toBe("settings-dialog");
  expect(host.querySelector("nav")?.ariaLabel).toBe("Settings categories");
  const heading = () => host.querySelector("h3");
  expect(heading()?.textContent).toBe("Appearance");
  expect(host.querySelector("ocelle-dialog > nav")?.assignedSlot?.closest("dialog")?.matches(":modal")).toBe(true);
  const shortcuts = page.getByRole("link", { name: "Shortcuts", exact: true });
  await shortcuts.click();
  expect(location.hash).not.toBe("#keys");
  expect(current()).toEqual(["#keys"]);
  expect(heading()?.textContent).toBe("Shortcuts");
  expect(heading()?.tabIndex).toBe(-1);
  expect(heading()?.getAttribute("tabindex")).toBe("-1");
  expect(document.activeElement).toBe(heading());
  await expect.element(page.getByRole("button", { name: "Bindings" })).toBeVisible();
  await page.getByRole("link", { name: "Appearance", exact: true }).click();
  await expect.element(page.getByRole("button", { name: "Type", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Colors", exact: true }).click();
  expect(current()).toEqual(["#appearance/colors"]);
  expect(heading()?.textContent).toBe("Appearance / Colors");
  expect(document.activeElement).toBe(heading());
  const region = page.getByRole("region", { name: "Colors details" });
  expect(region.element().getAttribute("tabindex")).toBe("0");
  expect(Array.from(region.element().querySelectorAll("h4, p"), el => el.textContent)).toEqual(["Tones", "Warm <tones>", "Contrast", "Strong"]);
  expect(apply).not.toHaveBeenCalled();
  await page.getByRole("button", { name: "Use colors" }).click();
  expect(apply).toHaveBeenCalledTimes(1);
  await page.getByRole("link", { name: "Colors", exact: true }).click();
  expect(document.activeElement).toBe(heading());
  expect(current()).toEqual(["#appearance/colors"]);
  await shortcuts.click();
  expect(host.querySelector("h4")).toBeNull();
});
