import { describe, expect, it } from "vitest";
import { OcelleButton } from "../src/components/atoms/ocelle-button/ocelle-button.ts";
import { inProcessDriver } from "./in-process.ts";
import { defineTooltipStandIns, page, readTooltipComposition } from "./scenarios/tooltip.ts";

// This file gets a separate browser registry. The real button renders before the tooltip module is loaded.
defineTooltipStandIns();
const driver = inProcessDriver();
const options = { trigger: { id: "trg" }, tooltip: { id: "tip" }, authors: [{ id: "first" }, { id: "second" }] };

describe("ocelle-button defined before ocelle-tooltip", { timeout: 15_000 }, () => {
  it("finds the already rendered assigned native button, appends the exact supplement and restores author-only descriptions", async () => {
    const openedWithOnlyButton = customElements.get("ocelle-button") === OcelleButton && customElements.get("ocelle-tooltip") === undefined;
    await driver.mount(page({
      text: "Tooltip addition",
      attrs: " describes",
      trigger: '<ocelle-button id="trg" aria-label="Workflows" aria-describedby="first second">Open</ocelle-button>',
      after: '<span id="first">Author first</span><span id="second">Author second</span>',
    }));
    const before = await readTooltipComposition(driver, options);

    const { OcelleTooltip } = await import("../src/components/organisms/ocelle-tooltip/ocelle-tooltip.ts");
    await driver.setAttribute("tt", "data-ready", "");
    const registeredTooltip = customElements.get("ocelle-tooltip") === OcelleTooltip;
    const attached = await readTooltipComposition(driver, options);
    await driver.setAttribute("tip", "describes", null);
    const unlinked = await readTooltipComposition(driver, options);

    expect({ openedWithOnlyButton, registeredTooltip }).toEqual({ openedWithOnlyButton: true, registeredTooltip: true });
    expect(before).toMatchObject({
      trigger: { connected: true, defined: true },
      raw: null,
      mirror: "first second",
      native: { tag: "button", connected: true, refs: before.authors },
      authors: [{ text: "Author first", connected: true }, { text: "Author second", connected: true }],
      ax: { role: "button", name: "Workflows", description: "Author first Author second" },
      tooltip: { defined: false, managed: [] },
    });
    expect({ attached, unlinked }).toMatchObject({
      attached: {
        trigger: before.trigger,
        raw: null,
        mirror: "first second",
        native: { identity: before.native?.identity, connected: true, refs: [...before.authors, ...(attached.tooltip?.managed ?? [])] },
        ax: { role: "button", name: "Workflows", description: "Author first Author second Tooltip addition" },
        tooltip: {
          identity: before.tooltip?.identity,
          defined: true,
          assigned: [{ identity: before.trigger.identity }],
          managed: [{ text: "Tooltip addition", connected: true, root: before.trigger.root }],
        },
      },
      unlinked: {
        trigger: before.trigger,
        raw: null,
        mirror: "first second",
        native: { identity: before.native?.identity, connected: true, refs: before.authors },
        ax: { role: "button", name: "Workflows", description: "Author first Author second" },
        tooltip: { identity: before.tooltip?.identity, assigned: [{ identity: before.trigger.identity }], managed: [] },
      },
    });
  });
});
