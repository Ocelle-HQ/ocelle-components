import { describe, expect, it } from "vitest";
import { OcelleTooltip } from "../src/components/organisms/ocelle-tooltip/ocelle-tooltip.ts";
import { inProcessDriver } from "./in-process.ts";
import { defineTooltipStandIns, page, readTooltipComposition, tooltipFixture } from "./scenarios/tooltip.ts";

// A newly defined tag stays defined for this file. Both pending cases prepare their own live assignments before
// the single real button import. The reverse order has its own file context.
defineTooltipStandIns();
const driver = inProcessDriver();
const original = { trigger: { id: "trg" }, tooltip: { id: "tip" }, authors: [{ id: "detail-a" }, { id: "detail-b" }] };
const former = { trigger: { id: "former" }, tooltip: { id: "pending-tip" }, authors: [{ id: "former-a" }, { id: "former-b" }] };
const replacement = { trigger: { id: "replacement" }, tooltip: former.tooltip, authors: [{ id: "next-a" }, { id: "next-b" }] };
const nativeTrigger = { trigger: { id: "native" }, tooltip: { id: "native-tip" }, authors: [{ id: "native-a" }] };

async function prepareUpgrade() {
  const openedWithOnlyTooltip = customElements.get("ocelle-tooltip") === OcelleTooltip && customElements.get("ocelle-button") === undefined;
  await driver.mount(page({
    text: "Keyboard shortcuts",
    trigger: '<ocelle-button id="trg" aria-label="Projects" aria-describedby="detail-a detail-b">Open</ocelle-button>',
    after: '<span id="detail-a">Author instructions</span><span id="detail-b">Author shortcut</span>' +
      '<ocelle-tooltip id="pending-tip" text="Current supplement" describes><ocelle-button id="former" aria-label="Former" aria-describedby="former-a former-b">Old</ocelle-button></ocelle-tooltip>' +
      '<span id="former-a">Former first</span><span id="former-b">Former second</span><div id="retired"></div>' +
      '<ocelle-button id="replacement" aria-label="Replacement" aria-describedby="next-a next-b">New</ocelle-button>' +
      '<span id="next-a">Next first</span><span id="next-b">Next second</span>' +
      '<ocelle-tooltip id="native-tip" text="Native supplement" describes><button id="native" aria-label="Native" aria-describedby="native-a">Native</button></ocelle-tooltip>' +
      '<span id="native-a">Native author</span>',
  }));
  const originalBefore = await readTooltipComposition(driver, original);
  await tooltipFixture(driver, { action: "watchSlot", tooltip: original.tooltip, blockDelivery: false });
  await driver.setAttribute("tip", "describes", "");
  const originalPending = await readTooltipComposition(driver, original);

  const formerPending = await readTooltipComposition(driver, former);
  await tooltipFixture(driver, { action: "move", element: former.trigger, to: { id: "retired" } });
  await tooltipFixture(driver, { action: "move", element: replacement.trigger, to: former.tooltip });
  const replacementPending = await readTooltipComposition(driver, replacement);

  const { OcelleButton } = await import("../src/components/atoms/ocelle-button/ocelle-button.ts");
  await driver.setAttribute("tt", "data-ready", "");
  const registeredButton = customElements.get("ocelle-button") === OcelleButton;
  return { openedWithOnlyTooltip, registeredButton, originalBefore, originalPending, formerPending, replacementPending } as const;
}

// Start in the first selected case. The registry cannot be reset, so all cases share the same upgrade and snapshots.
let upgrade: ReturnType<typeof prepareUpgrade> | undefined;
function sharedUpgrade() {
  upgrade ??= prepareUpgrade();
  return upgrade;
}

describe("ocelle-tooltip defined before ocelle-button", { timeout: 15_000 }, () => {
  it("attaches to the same directly assigned button after real definition and render and restores the author descriptions on unlink", async () => {
    const { openedWithOnlyTooltip, registeredButton, originalBefore, originalPending } = await sharedUpgrade();
    const ready = await readTooltipComposition(driver, original);
    await driver.setAttribute("tip", "describes", null);
    const unlinked = await readTooltipComposition(driver, original);

    expect({ openedWithOnlyTooltip, registeredButton }).toEqual({ openedWithOnlyTooltip: true, registeredButton: true });
    expect(originalBefore).toMatchObject({
      trigger: { connected: true, defined: false },
      raw: "detail-a detail-b",
      mirror: null,
      native: null,
      tooltip: { assigned: [{ identity: originalBefore.trigger.identity }] },
      authors: [{ text: "Author instructions", connected: true }, { text: "Author shortcut", connected: true }],
    });
    expect({
      pending: originalPending,
      ready,
      unlinked,
    }).toMatchObject({
      pending: {
        trigger: originalBefore.trigger,
        raw: "detail-a detail-b",
        mirror: null,
        native: null,
        tooltip: { assigned: [{ identity: originalBefore.trigger.identity }], slotEvents: [] },
        authors: originalBefore.authors,
      },
      ready: {
        trigger: { identity: originalBefore.trigger.identity, connected: true, defined: true },
        raw: null,
        mirror: "detail-a detail-b",
        native: { connected: true, tag: "button", refs: [...originalBefore.authors, ...(ready.tooltip?.managed ?? [])] },
        tooltip: {
          assigned: [{ identity: originalBefore.trigger.identity }],
          managed: [{ text: "Keyboard shortcuts", connected: true, root: originalBefore.trigger.root }],
          bubble: { text: "Keyboard shortcuts" },
          slotEvents: [],
        },
        ax: { role: "button", name: "Projects", description: "Author instructions Author shortcut Keyboard shortcuts" },
      },
      unlinked: {
        trigger: { identity: originalBefore.trigger.identity },
        raw: null,
        mirror: "detail-a detail-b",
        native: { identity: ready.native?.identity, connected: true, refs: originalBefore.authors },
        tooltip: { assigned: [{ identity: originalBefore.trigger.identity }], managed: [], slotEvents: [] },
        ax: { role: "button", name: "Projects", description: "Author instructions Author shortcut" },
      },
    });
  });

  it("refuses obsolete readiness for a replaced pending button and describes only the current direct assignment", async () => {
    const { formerPending, replacementPending } = await sharedUpgrade();
    const retired = await readTooltipComposition(driver, former);
    const current = await readTooltipComposition(driver, replacement);

    expect({ formerPending, replacementPending, retired, current }).toMatchObject({
      formerPending: {
        trigger: { connected: true, defined: false },
        raw: "former-a former-b",
        mirror: null,
        native: null,
        tooltip: { assigned: [{ identity: formerPending.trigger.identity }] },
      },
      replacementPending: {
        trigger: { connected: true, defined: false },
        raw: "next-a next-b",
        mirror: null,
        native: null,
        tooltip: { assigned: [{ identity: replacementPending.trigger.identity }] },
      },
      retired: {
        trigger: { identity: formerPending.trigger.identity, connected: true, defined: true },
        raw: null,
        mirror: "former-a former-b",
        native: { tag: "button", connected: true, refs: formerPending.authors },
        ax: { role: "button", name: "Former", description: "Former first Former second" },
        tooltip: { assigned: [{ identity: replacementPending.trigger.identity }] },
      },
      current: {
        trigger: { identity: replacementPending.trigger.identity, connected: true, defined: true },
        raw: null,
        mirror: "next-a next-b",
        native: { tag: "button", connected: true, refs: [...replacementPending.authors, ...(current.tooltip?.managed ?? [])] },
        ax: { role: "button", name: "Replacement", description: "Next first Next second Current supplement" },
        tooltip: {
          assigned: [{ identity: replacementPending.trigger.identity }],
          managed: [{ text: "Current supplement", connected: true, root: replacementPending.trigger.root }],
        },
      },
    });
    expect(current.trigger.identity).not.toBe(retired.trigger.identity);
  });

  it("retains the native trigger's authored description and exact supplemental node through unlink", async () => {
    await sharedUpgrade();
    const attached = await readTooltipComposition(driver, nativeTrigger);
    await driver.setAttribute("native-tip", "describes", null);
    const unlinked = await readTooltipComposition(driver, nativeTrigger);

    expect({ attached, unlinked }).toMatchObject({
      attached: {
        native: { identity: attached.trigger.identity, tag: "button", refs: [...attached.authors, ...(attached.tooltip?.managed ?? [])] },
        ax: { role: "button", name: "Native", description: "Native author Native supplement" },
        tooltip: { assigned: [{ identity: attached.trigger.identity }], managed: [{ text: "Native supplement", connected: true }] },
      },
      unlinked: {
        raw: "native-a",
        native: { identity: attached.trigger.identity, refs: attached.authors },
        ax: { role: "button", name: "Native", description: "Native author" },
        tooltip: { managed: [] },
      },
    });
  });
});
