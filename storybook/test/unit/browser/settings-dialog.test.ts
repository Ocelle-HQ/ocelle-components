/// <reference types="vite/client" />
import { afterEach, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import "../../../../packages/elements/src/components/organisms/ocelle-dialog/index.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-button/index.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-nav-item/index.ts";
import "../../../../packages/elements/src/components/atoms/ocelle-disclosure/index.ts";
import "../../../../packages/elements/src/components/organisms/ocelle-scroller/index.ts";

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

it("keeps disclosure state separate from destinations and routes host choices", async () => {
  const load = settings["../../../stories/settings-dialog.ts"];
  if (!load) throw new Error("Missing settings recipe");
  const { renderSettingsDialog } = await load();
  const select = vi.fn();
  const colors = {
    id: "palette", label: "Palette", action: "Reset", apply: vi.fn(),
    content: [{ title: "Contrast", text: "Balanced" }],
    choices: [{ label: "Warm", apply: select }, { label: "Cool", apply: vi.fn() }],
  };
  const host = renderSettingsDialog([
    { id: "appearance", label: "Appearance", sections: [colors] },
    { id: "keys", label: "Shortcuts", sections: [colors] },
  ]);
  await openSettings(host);
  expect(host.querySelector("h3")?.textContent).toBe("Appearance");
  const disclosures = host.querySelectorAll("ocelle-disclosure");
  expect(disclosures.length).toBe(2);
  const group = disclosures.item(0);
  expect(group.open).toBe(true);
  expect(disclosures.item(1).open).toBe(false);
  expect(group.querySelector('[slot="summary"]')?.textContent).toBe("Appearance sections");
  expect(group.querySelector('[slot="icon"]')?.childNodes.length).toBe(0);
  const child = group.querySelector("ocelle-nav-item");
  const anchor = child?.shadowRoot?.querySelector("a");
  if (!anchor) throw new Error("Missing Palette link");
  await page.getByRole("link", { name: "Palette", exact: true }).click();
  expect(host.querySelector("h3")?.textContent).toBe("Appearance / Palette");
  anchor.focus();
  group.open = false;
  await group.updateComplete;
  expect(group.shadowRoot?.activeElement?.localName).toBe("summary");
  expect(anchor.getAttribute("aria-current")).toBe("page");
  expect(host.querySelector("h3")?.textContent).toBe("Appearance / Palette");
  const scroller = host.querySelector("ocelle-scroller");
  expect(scroller?.label).toBe("Palette choices");
  expect(scroller?.parentElement?.className).toBe("settings-choices");
  expect(scroller?.firstElementChild?.localName).toBe("div");
  expect(scroller?.querySelectorAll("ocelle-button").length).toBe(2);
  await page.getByRole("button", { name: "Warm" }).click();
  expect(select).toHaveBeenCalledTimes(1);
  expect(colors.choices[1]?.apply).not.toHaveBeenCalled();
});
