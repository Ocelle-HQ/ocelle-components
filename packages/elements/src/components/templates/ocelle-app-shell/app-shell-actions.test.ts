import { describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import "./ocelle-app-shell.ts";
import { deepActive } from "../../../shared/focusable.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";

const driver = inProcessDriver();

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Missing shell action fixture node");
  return value;
}

function actionsVisible(shell: HTMLElementTagNameMap["ocelle-app-shell"]): boolean {
  const actions = shell.shadowRoot?.querySelector("ocelle-top-bar")?.shadowRoot?.querySelector<HTMLElement>('[part="actions"]');
  return actions?.hidden === false;
}

describe("ocelle-app-shell top-bar actions", () => {
  it("ignores comments, whitespace and inactive children in nested action wrappers", async () => {
    await driver.mount('<ocelle-app-shell><div slot="actions"><section id="group"><!-- placeholder --><button hidden>Hidden</button><template>Template</template><script type="application/json">"Data"</script></section></div></ocelle-app-shell>');
    const shell = required(document.querySelector("ocelle-app-shell"));
    const group = required(document.getElementById("group"));
    expect(actionsVisible(shell)).toBe(false);

    const text = document.createTextNode(" \t\n ");
    group.append(text);
    expect(actionsVisible(shell)).toBe(false);
    text.data = " Ready ";
    await expect.poll(() => actionsVisible(shell)).toBe(true);
    text.data = " \t ";
    await expect.poll(() => actionsVisible(shell)).toBe(false);
  });

  it("projects and activates a bare icon action with an accessible name and no text", async () => {
    await driver.mount('<ocelle-app-shell id="shell"><button slot="actions" aria-label="Build" id="build"></button><button id="main">Main action</button></ocelle-app-shell>');
    const shell = required(document.querySelector("ocelle-app-shell"));
    const build = required(document.getElementById("build"));
    let activations = 0;
    build.addEventListener("click", () => { activations += 1; });
    expect(actionsVisible(shell)).toBe(true);
    await commands.press("Tab");
    expect(deepActive()).toBe(build);
    await commands.press("Enter");
    expect(activations).toBe(1);
    build.hidden = true;
    await expect.poll(() => actionsVisible(shell)).toBe(false);
  });

  it("keeps a genuinely empty action wrapper out of the top bar", async () => {
    await driver.mount('<ocelle-app-shell><div slot="actions"><span></span></div></ocelle-app-shell>');
    const shell = required(document.querySelector("ocelle-app-shell"));
    expect(actionsVisible(shell)).toBe(false);
  });
});

describe("app shell projected brand accessory", () => {
  it.each([1280, 320])("projects one badge and restores the empty top bar at %i CSS px", async (width) => {
    const product = "Eine sehr lange Übersetzung des Produktnamens";
    await driver.viewport(width, 800);
    try {
      await driver.mount(`<ocelle-app-shell id="shell" layout="project" product-name="${product}">
        <a slot="sidebar" href="#work">Work</a>
        <button slot="actions" type="button">Settings</button>
      </ocelle-app-shell>`);
      const host = required(document.querySelector("ocelle-app-shell"));
      const top = required(host.shadowRoot?.querySelector("ocelle-top-bar"));
      const brand = required(top.shadowRoot?.querySelector('[part="brand"]'));
      const actions = required(top.shadowRoot?.querySelector('[part="actions"]'));
      const layout = () => [brand.getBoundingClientRect().width, actions.getBoundingClientRect().x];
      const emptyLayout = layout();
      const empty = await driver.ariaSnapshot("shell", "ocelle-top-bar");
      expect(empty).toContain(product);
      expect(empty).not.toContain("Beta");

      const badge = document.createElement("span");
      badge.slot = "brand-accessory";
      badge.textContent = "Beta";
      host.append(badge);
      await new Promise<void>((done) => requestAnimationFrame(() => { done(); }));
      const bounds = badge.getBoundingClientRect();
      expect(bounds.width, "the shell forwards the badge into its rendered top bar").toBeGreaterThan(0);
      expect(bounds.height).toBeGreaterThan(0);
      expect(bounds.right).toBeLessThanOrEqual(brand.getBoundingClientRect().right);
      const populated = await driver.ariaSnapshot("shell", "ocelle-top-bar");
      expect(populated).toContain(product);
      expect(populated.match(/\bBeta\b/g)).toHaveLength(1);
      expect(document.documentElement.clientWidth).toBe(width);
      expect(document.documentElement.scrollWidth).toBe(width);

      badge.remove();
      await new Promise<void>((done) => requestAnimationFrame(() => { done(); }));
      expect(layout()).toEqual(emptyLayout);
      expect(await driver.ariaSnapshot("shell", "ocelle-top-bar")).toBe(empty);
    } finally {
      await driver.viewport(1280, 800);
    }
  });

  it("shows a populated badge beside the product when another assigned accessory is empty", async () => {
    await driver.mount(`<ocelle-app-shell id="shell" product-name="Kitty Dashboard">
      <span slot="brand-accessory"></span><span id="badge" slot="brand-accessory">Beta</span>
    </ocelle-app-shell>`);

    const badge = required(document.getElementById("badge"));
    expect(badge.getBoundingClientRect().width, "the populated accessory is visible beside an empty assignment").toBeGreaterThan(0);
    const tree = await driver.ariaSnapshot("shell", "ocelle-top-bar");
    expect(tree).toContain("Kitty Dashboard");
    expect(tree.match(/\bBeta\b/g)).toHaveLength(1);
  });
});
