import { afterEach, describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import "../src/components/atoms/ocelle-button/ocelle-button.ts";
import { driver, focused, menu, mount, open, panel, rail, required, sidebar } from "./app-shell-drawer-fixture.ts";

afterEach(async () => {
  await driver.viewport(1280, 800);
  await commands.emulateForcedColors("none");
  await commands.emulateReducedMotion("no-preference");
});

describe("app shell narrow reflow", () => {
  it.each(["mission", "project", "personal"])("fits and operates by keyboard at 320px in %s layout", async (layout) => {
    await driver.viewport(320, 800);
    await commands.emulateForcedColors("active");
    await commands.emulateReducedMotion("reduce");
    const shell = await mount(layout, rail + sidebar.replace("Arbeitsbereich", "Arbeitsbereichsorganisation und Projekteinstellungen"), 320);
    const trigger = required(menu(shell));
    const style = getComputedStyle(trigger);
    const minimum = Number.parseFloat(style.minInlineSize);
    const hit = trigger.getBoundingClientRect();
    expect(minimum).toBeGreaterThanOrEqual(24);
    expect(hit.width).toBeGreaterThanOrEqual(minimum);
    expect(hit.height).toBeGreaterThanOrEqual(minimum);
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    await open(shell);
    expect(panel(shell)?.getAnimations()).toHaveLength(0);
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    const destination = required(document.getElementById(layout === "mission" ? "account" : "work"));
    await focused(destination);
    expect(destination.matches(":focus-visible")).toBe(true);
    await commands.press("Escape");
    await expect.poll(() => panel(shell)?.open).toBe(false);
    await focused(trigger);
    const main = required(document.getElementById("content"));
    await commands.press("Tab");
    await commands.press("Tab");
    await focused(main);
  });

  it("keeps main available and omits the trigger and modal when navigation is absent", async () => {
    await driver.viewport(320, 800);
    const shell = await mount("project", rail, 320);
    expect(menu(shell)).toBeNull();
    expect(panel(shell)?.open ?? false).toBe(false);
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    required(document.getElementById("content")).focus();
    await focused(document.getElementById("content"));
  });
});

async function expectCompleteFocusPaint(
  control: HTMLElement,
  before: Awaited<ReturnType<typeof driver.pixels>>,
  name: string,
): Promise<void> {
  expect(control.matches(":focus-visible")).toBe(true);
  const frame = required(document.getElementById("focus-frame")).getBoundingClientRect();
  const bounds = control.getBoundingClientRect();
  const style = getComputedStyle(control);
  const offset = Number.parseFloat(style.outlineOffset);
  const width = Number.parseFloat(style.outlineWidth);
  expect(style.outlineStyle).toBe("solid");
  expect(width).toBeGreaterThan(0);

  const after = await driver.pixels("focus-frame");
  expect([after.width, after.height]).toEqual([before.width, before.height]);
  const sx = after.width / frame.width;
  const sy = after.height / frame.height;
  const left = bounds.left - frame.left - offset;
  const top = bounds.top - frame.top - offset;
  const right = bounds.right - frame.left + offset;
  const bottom = bounds.bottom - frame.top + offset;
  expect(Math.min(left - width, top - width)).toBeGreaterThanOrEqual(0);
  expect(right + width).toBeLessThanOrEqual(frame.width);
  expect(bottom + width).toBeLessThanOrEqual(frame.height);

  const changed = (x: number, y: number) => {
    const index = (y * after.width + x) * 4;
    return [0, 1, 2].some((channel) => after.data[index + channel] !== before.data[index + channel]);
  };
  const extent = (from: number, to: number) => Array.from(
    { length: Math.floor(to) - Math.ceil(from) + 1 },
    (_, index) => Math.ceil(from) + index,
  );
  // Sample the central straight section of each edge, excluding the rounded corners.
  const scan = (from: number, to: number, scale: number) => {
    const inset = (to - from) / 4;
    return extent((from + inset) * scale, (to - inset) * scale);
  };
  for (const [edge, outer, inner] of [["top", top - width, top], ["bottom", bottom, bottom + width]] as const) {
    const rows = extent(outer * sy, inner * sy);
    expect(scan(left, right, sx).every((x) => rows.some((y) => changed(x, y))), `${name} paints its ${edge} focus edge`).toBe(true);
  }
  for (const [edge, outer, inner] of [["left", left - width, left], ["right", right, right + width]] as const) {
    const columns = extent(outer * sx, inner * sx);
    expect(scan(top, bottom, sy).every((y) => columns.some((x) => changed(x, y))), `${name} paints its ${edge} focus edge`).toBe(true);
  }
}

it.each(["none", "active"] as const)("keeps the badged shell menu and Settings operable with complete keyboard focus paint in forced-colors %s", async (forcedColors) => {
  const product = "Eine sehr lange Übersetzung des Produktnamens";
  await driver.viewport(320, 800);
  await commands.emulateForcedColors(forcedColors);
  await commands.emulateReducedMotion("reduce");
  // Include space above the shell in the screenshot for the Settings button's outset outline.
  await driver.mount(`<div id="focus-frame" style="padding-block-start: var(--ocelle-space-2)"><ocelle-app-shell id="shell" layout="project" product-name="${product}">
    ${rail}${sidebar}<span id="badge" slot="brand-accessory">Beta</span>
    <ocelle-button id="settings" slot="actions" ground="chrome">Settings</ocelle-button>
    <button id="content">Content</button>
  </ocelle-app-shell></div>`);
  const shell = required(document.querySelector("ocelle-app-shell"));
  const trigger = required(menu(shell));
  const settings = required(document.querySelector("ocelle-button"));
  const control = required(settings.shadowRoot?.querySelector<HTMLElement>('[part="control"]'));
  const box = document.documentElement;
  expect(box.clientWidth).toBe(320);
  expect(box.scrollWidth).toBe(320);

  const gauge = document.createElement("span");
  gauge.style.inlineSize = "var(--ocelle-target-min)";
  gauge.style.display = "block";
  const frame = required(document.getElementById("focus-frame"));
  frame.append(gauge);
  const minimum = gauge.getBoundingClientRect().width;
  gauge.remove();
  expect(minimum).toBeGreaterThanOrEqual(24);
  for (const target of [trigger, control]) {
    const bounds = target.getBoundingClientRect();
    expect(bounds.width).toBeGreaterThanOrEqual(minimum);
    expect(bounds.height).toBeGreaterThanOrEqual(minimum);
  }

  const tabs: boolean[] = [];
  function recordTab(event: KeyboardEvent): void {
    if (event.key === "Tab") tabs.push(event.isTrusted);
  }
  async function tab(): Promise<void> {
    document.addEventListener("keydown", recordTab, { once: true });
    try {
      await commands.press("Tab");
    } finally {
      document.removeEventListener("keydown", recordTab);
    }
  }
  const activations: boolean[] = [];
  control.addEventListener("click", (event) => activations.push(event.isTrusted));
  const before = await driver.pixels("focus-frame");
  await tab();
  await focused(trigger);
  await expectCompleteFocusPaint(trigger, before, "Menu");
  await commands.press("Enter");
  await expect.poll(() => panel(shell)?.matches(":modal")).toBe(true);
  await focused(document.getElementById("work"));
  await commands.press("Escape");
  await expect.poll(() => panel(shell)?.open).toBe(false);
  await focused(trigger);
  await tab();
  await focused(control);
  await expectCompleteFocusPaint(control, before, "Settings");
  await commands.press("Enter");
  expect(activations).toEqual([true]);
  expect(tabs).toEqual([true, true]);

  const tree = await driver.ariaSnapshot("shell", "ocelle-top-bar");
  expect(tree).toContain(product);
  expect(tree).toContain("Open navigation");
  expect(tree).toContain("Settings");
  expect(required(document.getElementById("badge")).getBoundingClientRect().width, "the populated narrow shell paints its badge").toBeGreaterThan(0);
  expect(tree.match(/\bBeta\b/g)).toHaveLength(1);
  expect(box.scrollWidth).toBe(320);
});
