import { afterEach, describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import { OcelleButton } from "../../atoms/ocelle-button/ocelle-button.ts";
import "../ocelle-dialog/ocelle-dialog.ts";
import "../ocelle-drawer/ocelle-drawer.ts";
import { OcelleTooltip } from "./ocelle-tooltip.ts";
import type { TooltipButton } from "../../../shared/tooltip-button.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";
import { eventually, pause } from "../../../../test/scenarios/dialog.ts";
import { defineDialogStandIns, defineTooltipStandIns, interruptedOpenings, page, readTooltipComposition, rest, standIns, start, tabFrom, tip, tooltipButtonInteractions, tooltipFixture, tooltipScenarios } from "../../../../test/scenarios/tooltip.ts";
import type { CompositionElement, TooltipComposition } from "../../../../test/scenarios/tooltip.ts";

// User Story 3's browser scenarios for `ocelle-tooltip`, in process on the element source (008 tasks.md T042): every
// shared body of scenarios/tooltip.ts (contracts/checks.md § Tooltip) on the in-process driver, in the `elements`
// project at 1280 × 800 as a mouse device, with the stand-ins defined in this file's page; `ocelle-dialog` and
// `ocelle-drawer` are imported for the rows inside an open overlay. The same bodies run on the built browser build on
// the strict-CSP fixture in test/browser/tooltip.test.ts; the touch rows run in test/tooltip.touch.test.ts and
// "No Popover API" in test/tooltip-no-popover.test.ts.
defineDialogStandIns();
defineTooltipStandIns();
const driver = inProcessDriver();

// The reset helper ends forced colours and reduced motion (013's `emulateReducedMotion`, which forced colours leave
// alone), so no emulation leaks into the next body; a body that resizes the viewport restores it itself.
afterEach(async () => {
  await commands.emulateForcedColors("none");
  await commands.emulateReducedMotion("no-preference");
});

// Each test is named by its row's full name (tasks.md Rules § Full test names), never by a `$name` interpolation,
// which Vitest shortens to 40 characters.
describe("ocelle-tooltip, in process (US3)", { timeout: 30_000 }, () => {
  for (const { name, run, expected } of tooltipScenarios) {
    it(name, async () => {
      expect(await run(driver)).toEqual(expected);
    });
  }
});

const triggerName = "Open release settings";
const tooltipText = "Changes affect every project";
const iconTitle = "Painted gear symbol";
const peerText = "Neighboring release status";
const authored = "Primary author detail Secondary author detail";
const authoredIds = "author-a author-b";
const descriptionAttribute = "aria-describedby";
const scopeId = "composition-scope";
const buttonId = "composition-trigger";
const tooltipId = "composition-tip";
const authorMarkup = '<span id="author-a" hidden>Primary author detail</span><span id="author-b" hidden>Secondary author detail</span>';
function buttonMarkup(attributes = `aria-label="${triggerName}" aria-describedby="${authoredIds}"`, id = buttonId): string {
  const iconId = id === buttonId ? "composition-icon" : `${id}-icon`;
  const icon = `<svg id="${iconId}" slot="icon" width="16" height="16" viewBox="0 0 16 16"><title>${iconTitle}</title><path d="M2 2h12v12H2z"/></svg>`;
  return `<ocelle-button id="${id}" ${attributes}>${icon}</ocelle-button>`;
}

function tooltipMarkup(content: string, text = tooltipText, describes = true, id = tooltipId): string {
  return `<ocelle-tooltip id="${id}" text="${text}" ${describes ? "describes" : ""}>${content}</ocelle-tooltip>`;
}

function fixture(content: string): string {
  return `<div id="${scopeId}" role="group" aria-label="Release settings fixture"><span>${peerText}</span>${content}</div>${standIns}`;
}

function exactElement(id: string, root?: string): CompositionElement {
  return root === undefined ? { id } : { id, root };
}

const trigger = exactElement(buttonId);
const tooltip = exactElement(tooltipId);
const authors = [exactElement("author-a"), exactElement("author-b")] as const;

function read(target: CompositionElement = trigger, owner: CompositionElement = tooltip, references: readonly CompositionElement[] = authors): Promise<TooltipComposition> {
  return readTooltipComposition(driver, { trigger: target, tooltip: owner, authors: references });
}

function authorState(result: TooltipComposition) {
  return { raw: result.raw, mirror: result.mirror };
}

function relation(result: TooltipComposition) {
  return result.native?.refs.map(({ identity }) => identity);
}

function authoredObjects(result: TooltipComposition) {
  return result.authors.map(({ identity }) => identity);
}

function assignedNode(result: TooltipComposition) {
  const { identity, root, connected, id } = result.trigger;
  return { identity, root, connected, id };
}

function ownedObject(result: TooltipComposition) {
  return result.tooltip?.managed[0];
}

function descriptionIds(result: TooltipComposition): string[] {
  return [result.raw, result.mirror, result.native?.raw].flatMap((value) => value?.split(/\s+/) ?? []).filter(Boolean);
}

function axDescription(result: TooltipComposition) {
  return { role: result.ax?.role, name: result.ax?.name, description: result.ax?.description };
}

function customButton(description: string, name = triggerName) {
  return { role: "button", name, description };
}

function set(target: CompositionElement, name: string, value: string | null): Promise<void> {
  return tooltipFixture(driver, { action: "attribute", element: target, name, value });
}

function move(element: CompositionElement, to: CompositionElement | null): Promise<void> {
  return tooltipFixture(driver, { action: "move", element, to });
}

function hold(name: string, element: CompositionElement): Promise<void> {
  return tooltipFixture(driver, { action: "hold", name, element });
}

function watch(tooltip: CompositionElement, blockDelivery: boolean): Promise<void> {
  return tooltipFixture(driver, { action: "watchSlot", tooltip, blockDelivery });
}

async function hoverButton(): Promise<boolean> {
  await driver.hover(buttonId, { inner: '[part="control"]' });
  return eventually(async () => (await readTooltipComposition(driver, { trigger, tooltip })).tooltip?.bubble.painted === true);
}

describe("ocelle-tooltip and native button description, in process (US1 and US2)", { timeout: 30_000 }, () => {
  for (const { describes, text, description, mode } of [
    { describes: false, text: triggerName, description: authored, mode: "default" },
    { describes: true, text: tooltipText, description: `${authored} ${tooltipText}`, mode: "describes" },
  ]) {
    it(`keeps the exact native name, description and AX subtree before, during and after painted ${mode} help`, async () => {
      await driver.pointer([rest]);
      await driver.mount(fixture(authorMarkup + `<div id="composition-origin">${buttonMarkup()}</div>` + tooltipMarkup("", text, describes)));
      const standalone = await readTooltipComposition(driver, { trigger, authors });
      await move(trigger, tooltip);
      const targets = { trigger, tooltip, authors, icon: exactElement("composition-icon"), subtree: scopeId };
      const hidden = await readTooltipComposition(driver, targets);
      const painted = await hoverButton();
      const shown = await readTooltipComposition(driver, targets);
      await driver.pointer([rest]);
      const dismissed = await readTooltipComposition(driver, targets);

      expect(painted).toBe(true);
      expect(axDescription(standalone)).toEqual(customButton(authored));
      expect(standalone.native?.refs).toEqual(standalone.authors);
      expect(shown.tooltip?.bubble).toEqual({ open: true, painted: true, text });
      expect([hidden.tooltip?.bubble.open, dismissed.tooltip?.bubble.open]).toEqual([false, false]);
      expect(shown.icon).toMatchObject({ title: iconTitle, painted: true, connected: true });
      expect([hidden, shown, dismissed].map(axDescription)).toEqual(Array.from({ length: 3 }, () => customButton(description)));
      expect([hidden, shown, dismissed].map(({ native }) => native?.identity)).toEqual(Array.from({ length: 3 }, () => standalone.native?.identity));
      expect([hidden, shown, dismissed].map(authorState)).toEqual(Array.from({ length: 3 }, () => ({ raw: null, mirror: authoredIds })));
      const expectedRefs = describes ? [...standalone.authors, ownedObject(hidden)] : standalone.authors;
      expect([hidden, shown, dismissed].map(({ native }) => native?.refs)).toEqual(Array.from({ length: 3 }, () => expectedRefs));
      const managed = describes ? [{ text, root: shown.trigger.root, connected: true }] : [];
      expect([hidden, shown, dismissed].map(({ tooltip }) => tooltip?.managed.map(({ text, root, connected }) => ({ text, root, connected })))).toEqual([managed, managed, managed]);
      const tree = shown.subtree ?? [];
      expect(tree).toEqual(expect.arrayContaining([expect.objectContaining({ role: "StaticText", name: peerText })]));
      expect(tree.filter(({ role, name }) => role === "button" && name === triggerName)).toHaveLength(1);
      expect(tree.filter(({ role }) => role === "tooltip")).toEqual([]);
      expect(tree.filter(({ name }) => name.includes(text)).map(({ role, name }) => ({ role, name }))).toEqual(describes ? [] : [{ role: "button", name: triggerName }]);
    });
  }

  it("replaces authored references while painted, preserves raw removal and honors explicit clearing", async () => {
    await driver.pointer([rest]);
    const replacements = [exactElement("author-c"), exactElement("author-d")];
    await driver.mount(fixture(authorMarkup + '<span id="author-c" hidden>Third author detail</span><span id="author-d" hidden>Fourth author detail</span>' + tooltipMarkup(buttonMarkup())));
    const painted = await hoverButton();
    const initial = await read();
    const replacementIds = "author-d author-c";
    await set(trigger, descriptionAttribute, replacementIds);
    const rewritten = await read(trigger, tooltip, replacements);
    await set(trigger, descriptionAttribute, null);
    const rawRemoved = await read(trigger, tooltip, replacements);
    await set(trigger, descriptionAttribute, "");
    const cleared = await read(trigger, tooltip, []);
    await driver.pointer([rest]);
    const dismissed = await read(trigger, tooltip, []);

    expect(painted).toBe(true);
    expect(initial.native?.refs).toEqual([...initial.authors, ownedObject(initial)]);
    expect(ownedObject(initial)).toMatchObject({ connected: true, text: tooltipText, root: initial.trigger.root });
    expect([rewritten, rawRemoved, cleared, dismissed].map(({ trigger, native, tooltip }) => [trigger, native?.identity, tooltip?.assigned])).toEqual(
      Array.from({ length: 4 }, () => [initial.trigger, initial.native?.identity, [assignedNode(initial)]]),
    );
    expect([initial, rewritten, rawRemoved, cleared].map(({ tooltip }) => tooltip?.bubble.painted)).toEqual([true, true, true, true]);
    expect(dismissed.tooltip?.bubble.painted).toBe(false);
    expect([rewritten.native?.refs, rawRemoved.native?.refs]).toEqual(
      Array.from({ length: 2 }, () => [...rewritten.authors.toReversed(), ownedObject(initial)]),
    );
    expect([cleared.native?.refs, dismissed.native?.refs]).toEqual([[ownedObject(initial)], [ownedObject(initial)]]);
    expect([rewritten, rawRemoved, cleared, dismissed].map(ownedObject)).toEqual(Array.from({ length: 4 }, () => ownedObject(initial)));
    expect([rewritten, rawRemoved, cleared, dismissed].map(authorState)).toEqual([
      { raw: null, mirror: replacementIds }, { raw: null, mirror: replacementIds }, { raw: null, mirror: null }, { raw: null, mirror: null },
    ]);
    expect([rewritten, rawRemoved, cleared, dismissed].map(axDescription)).toEqual([
      customButton(`Fourth author detail Third author detail ${tooltipText}`), customButton(`Fourth author detail Third author detail ${tooltipText}`),
      customButton(tooltipText), customButton(tooltipText),
    ]);
  });

  it("keeps distinct equal-text author objects through replacement, tooltip text change and unlink", async () => {
    const identical = '<span id="author-a" hidden>Shared author words</span><span id="author-b" hidden>Shared author words</span>';
    const newHelp = "Updated release help";
    const origin = exactElement("composition-origin");
    await driver.mount(fixture(`<div id="author-container">${identical}</div><div id="composition-origin">${buttonMarkup()}</div>` + tooltipMarkup("")));
    const standalone = await read();
    await move(trigger, tooltip);
    const attached = await read();
    await hold("original-first-author", authors[0]);
    await tooltipFixture(driver, { action: "children", element: exactElement("author-container"), markup: identical });
    await set(trigger, descriptionAttribute, authoredIds);
    const replacement = await read();
    const oldAuthor = await read(trigger, tooltip, [{ held: "original-first-author" }]);
    await set(tooltip, "text", newHelp);
    const updated = await read();
    await set(tooltip, "text", "");
    const empty = await read();
    await set(tooltip, "text", tooltipText);
    const restored = await read();
    await set(tooltip, "describes", null);
    const disabled = await read();
    await move(trigger, origin);
    const released = await read();

    expect(standalone.ax?.description).toMatch(/^Shared author words(?: Shared author words)?$/);
    expect(new Set(authoredObjects(standalone)).size).toBe(2);
    expect(standalone.native?.refs).toEqual(standalone.authors);
    expect(relation(attached)).toEqual([...authoredObjects(standalone), ownedObject(attached)?.identity]);
    expect(ownedObject(attached)).toMatchObject({ text: tooltipText, connected: true });
    expect(attached.ax?.description).toBe(`${standalone.ax?.description ?? ""} ${tooltipText}`);
    expect(oldAuthor.authors.map(({ identity, id, connected }) => ({ identity, id, connected }))).toEqual([
      { identity: standalone.authors[0]?.identity, id: "author-a", connected: false },
    ]);
    expect(oldAuthor.authors[0]?.root).not.toBe(standalone.authors[0]?.root);
    expect(replacement.authors.map(({ id, text }) => ({ id, text }))).toEqual(standalone.authors.map(({ id, text }) => ({ id, text })));
    expect(authoredObjects(replacement)).not.toEqual(authoredObjects(standalone));
    expect(replacement.native?.refs).toEqual([...replacement.authors, ownedObject(attached)]);
    expect(updated.native?.refs).toEqual([...replacement.authors, ownedObject(updated)]);
    expect(ownedObject(updated)).toEqual({ ...ownedObject(attached), text: newHelp });
    expect(updated.ax?.description).toBe(`${standalone.ax?.description ?? ""} ${newHelp}`);
    expect(relation(restored)).toEqual([...authoredObjects(replacement), ownedObject(restored)?.identity]);
    expect(ownedObject(restored)).toMatchObject({ text: tooltipText, connected: true });
    for (const detached of [empty, disabled, released]) {
      expect(detached.native?.refs).toEqual(replacement.authors);
      expect(detached.tooltip?.managed).toEqual([]);
      expect(axDescription(detached)).toEqual(axDescription(standalone));
      expect(authorState(detached)).toEqual({ raw: null, mirror: authoredIds });
      expect(descriptionIds(detached)).not.toContain(ownedObject(attached)?.id);
    }
  });

  const authorTitle = "Native title detail";
  for (const { label, markup, name, baseDescription, declaredIds, fallback } of [
    { label: "title as description", markup: buttonMarkup(`aria-label="${triggerName}" title="${authorTitle}"`), name: triggerName, baseDescription: authorTitle, declaredIds: null, fallback: true },
    { label: "author ID precedence over title", markup: buttonMarkup(`aria-label="${triggerName}" title="${authorTitle}" aria-describedby="${authoredIds}"`), name: triggerName, baseDescription: authored, declaredIds: authoredIds, fallback: false },
    { label: "title as name", markup: `<ocelle-button id="${buttonId}" title="${authorTitle}" aria-describedby="${authoredIds}"></ocelle-button>`, name: authorTitle, baseDescription: authored, declaredIds: authoredIds, fallback: false },
    { label: "title with no authored description", markup: `<ocelle-button id="${buttonId}" title="${authorTitle}"></ocelle-button>`, name: authorTitle, baseDescription: "", declaredIds: null, fallback: false },
  ]) {
    it(`preserves ${label} before, during and after the exact tooltip contribution`, async () => {
      await driver.pointer([rest]);
      await driver.mount(fixture(authorMarkup + `<div id="composition-origin">${markup}</div>` + tooltipMarkup("")));
      const references = declaredIds === null ? [] : authors;
      const origin = exactElement("composition-origin");
      const baseline = await read(trigger, tooltip, references);
      await move(trigger, tooltip);
      const attached = await read(trigger, tooltip, references);
      const painted = await hoverButton();
      const shown = await read(trigger, tooltip, references);
      await driver.pointer([rest]);
      const dismissed = await read(trigger, tooltip, references);
      await move(trigger, origin);
      const released = await read(trigger, tooltip, references);
      const extended = baseDescription === "" ? tooltipText : `${baseDescription} ${tooltipText}`;
      expect(painted).toBe(true);
      expect(shown.tooltip?.bubble).toEqual({ open: true, painted: true, text: tooltipText });
      expect(dismissed.tooltip?.bubble.painted).toBe(false);
      expect([baseline, attached, shown, dismissed, released].map(axDescription)).toEqual([
        customButton(baseDescription, name), customButton(extended, name), customButton(extended, name),
        customButton(extended, name), customButton(baseDescription, name),
      ]);
      expect([baseline, attached, shown, dismissed, released].map(({ native }) => native?.title)).toEqual(Array.from({ length: 5 }, () => authorTitle));
      expect([baseline, attached, shown, dismissed, released].map(authorState)).toEqual(Array.from({ length: 5 }, () => ({ raw: null, mirror: declaredIds })));
      expect([baseline.native?.refs, released.native?.refs]).toEqual([baseline.authors, baseline.authors]);
      const privateTitle = fallback ? attached.native?.refs[0] : undefined;
      const anchor = privateTitle === undefined ? null : { text: privateTitle.text, connected: privateTitle.connected };
      expect(anchor).toEqual(fallback ? { text: authorTitle, connected: true } : null);
      const order = fallback ? [privateTitle, ownedObject(attached)] : [...baseline.authors, ownedObject(attached)];
      expect(ownedObject(attached)).toMatchObject({ connected: true, text: tooltipText, root: attached.trigger.root });
      expect([attached.native?.refs, shown.native?.refs, dismissed.native?.refs]).toEqual([order, order, order]);
      expect([attached, shown, dismissed].map(ownedObject)).toEqual(Array.from({ length: 3 }, () => ownedObject(attached)));
      expect(released.tooltip?.managed).toEqual([]);
      expect(descriptionIds(released)).not.toContain(ownedObject(attached)?.id);
    });
  }

  it("unlinks a detached trigger, describes its replacement and transfers that replacement to a new owner", async () => {
    const nextTooltip = exactElement("composition-next-tip");
    const replacement = exactElement("composition-replacement");
    const nextText = "A different owner offers this help";
    await driver.mount(fixture(authorMarkup + `<div id="composition-outside">${buttonMarkup(undefined, "composition-replacement")}</div>`
      + tooltipMarkup(buttonMarkup()) + tooltipMarkup("", nextText, true, "composition-next-tip")));
    const initial = await read();
    await hold("detached-trigger", trigger);
    await watch(tooltip, false);
    await move({ held: "detached-trigger" }, null);
    const detached = await read({ held: "detached-trigger" });
    await move({ held: "detached-trigger" }, exactElement("composition-outside"));
    const reconnected = await read({ held: "detached-trigger" });
    await move({ held: "detached-trigger" }, tooltip);
    const reassigned = await read({ held: "detached-trigger" });
    const outgoing = document.getElementById(buttonId);
    const incoming = document.getElementById("composition-replacement");
    if (outgoing === null || incoming === null) throw new Error("missing real outgoing or incoming trigger fixture");
    outgoing.replaceWith(incoming);
    await driver.setAttribute("tt", "data-wait", "");
    const replaced = await read({ held: "detached-trigger" });
    const replacementRead = await read(replacement);
    await move(replacement, nextTooltip);
    const transferred = await read(replacement, nextTooltip);
    const previousOwner = await read(replacement, tooltip);

    expect(initial.native?.refs).toEqual([...initial.authors, ownedObject(initial)]);
    expect(ownedObject(initial)).toMatchObject({ connected: true, text: tooltipText });
    expect(detached.trigger).toMatchObject({ identity: initial.trigger.identity, connected: false });
    expect(detached.ax).toBeNull();
    expect(detached.native?.refs.map(({ identity }) => identity)).not.toContain(ownedObject(initial)?.identity);
    expect(detached.tooltip?.slotEvents).toEqual([expect.objectContaining({ trusted: true, blocked: false, assigned: [] })]);
    expect(reconnected.trigger).toEqual(initial.trigger);
    expect(reconnected.native?.identity).toBe(initial.native?.identity);
    expect(reconnected.native?.refs).toEqual(initial.authors);
    expect(axDescription(reconnected)).toEqual(customButton(authored));
    expect(reconnected.tooltip?.managed).toEqual([]);
    expect(descriptionIds(reconnected)).not.toContain(ownedObject(initial)?.id);
    expect(reassigned.native?.refs).toEqual([...initial.authors, ownedObject(reassigned)]);
    expect(ownedObject(reassigned)).toMatchObject({ connected: true, text: tooltipText });
    expect(replaced.trigger).toMatchObject({ identity: initial.trigger.identity, connected: false });
    expect(relation(replaced)).not.toContain(ownedObject(reassigned)?.identity);
    expect(replacementRead.trigger.identity).not.toBe(initial.trigger.identity);
    expect(replacementRead.native?.refs).toEqual([...initial.authors, ownedObject(replacementRead)]);
    expect(replacementRead.tooltip?.assigned).toEqual([assignedNode(replacementRead)]);
    expect(axDescription(replacementRead)).toEqual(customButton(`${authored} ${tooltipText}`));
    expect(transferred.trigger).toEqual(replacementRead.trigger);
    expect(transferred.native?.identity).toBe(replacementRead.native?.identity);
    expect(transferred.native?.refs).toEqual([...initial.authors, ownedObject(transferred)]);
    expect(ownedObject(transferred)).toMatchObject({ text: nextText, connected: true });
    expect(ownedObject(transferred)?.identity).not.toBe(ownedObject(replacementRead)?.identity);
    expect(axDescription(transferred)).toEqual(customButton(`${authored} ${nextText}`));
    expect(previousOwner.tooltip?.managed).toEqual([]);
    expect(descriptionIds(transferred)).not.toContain(ownedObject(replacementRead)?.id);
    expect([reconnected, replacementRead, transferred].map(authorState)).toEqual(Array.from({ length: 3 }, () => ({ raw: null, mirror: authoredIds })));
  });

  it("restores the same first button before slot delivery without hiding painted help", async () => {
    await driver.pointer([rest]);
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())));
    expect(await hoverButton()).toBe(true);
    const before = await read();
    expect(before.native?.refs).toEqual([...before.authors, ownedObject(before)]);
    expect(axDescription(before)).toEqual(customButton(`${authored} ${tooltipText}`));
    await watch(tooltip, false);
    try {
      const text = "Applies only to this project";
      await tooltipFixture(driver, { action: "returnBeforeSlot", tooltip, text });
      const returned = await read();
      const assigned = [assignedNode(before)];
      expect(returned.tooltip?.slotEvents).toEqual([{ trusted: true, blocked: false, assigned }]);
      expect(returned.tooltip?.bubble).toEqual({ open: true, painted: true, text });
      expect(returned.trigger).toEqual(before.trigger);
      expect(returned.native?.identity).toBe(before.native?.identity);
      expect(returned.tooltip?.managed).toMatchObject([{ connected: true, text, root: before.trigger.root }]);
      expect(ownedObject(returned)?.identity).not.toBe(ownedObject(before)?.identity);
      expect(returned.native?.refs).toEqual([...before.authors, ownedObject(returned)]);
      expect(authorState(returned)).toEqual({ raw: null, mirror: authoredIds });
      expect(axDescription(returned)).toEqual(customButton(`${authored} ${text}`));

      await set(trigger, "href", "/release-settings");
      const link = await read();
      await set(trigger, "href", null);
      const restored = await read();
      expect(link.native?.refs).toEqual(before.authors);
      expect(link.tooltip?.managed).toEqual([]);
      expect(restored.tooltip?.slotEvents).toEqual(returned.tooltip?.slotEvents);
      expect(restored.native?.refs).toEqual([...before.authors, ownedObject(restored)]);
      expect(axDescription(restored)).toEqual(customButton(`${authored} ${text}`));
    } finally {
      await tooltipFixture(driver, { action: "unwatchSlot", tooltip });
      await driver.pointer([rest]);
    }
  });

  for (const [kind, markup] of [["native", `<button id="${buttonId}">Projects</button>`], ["ocelle-button", buttonMarkup()]] as const) {
    it(`keeps the existing ${kind} description text node when only a later assignment changes`, async () => {
      await driver.mount(fixture(authorMarkup + tooltipMarkup(markup + '<span id="later"></span>')));
      const owner = document.getElementById(tooltipId);
      const span = owner?.querySelector('span[slot="description"]');
      const originalText = span?.firstChild;
      expect(originalText).toBeInstanceOf(Text);
      await watch(tooltip, false);
      await set(exactElement("later"), "slot", "other");
      const current = await read();
      expect(current.tooltip?.slotEvents).toEqual([{ trusted: true, blocked: false, assigned: [assignedNode(current)] }]);
      expect(owner?.querySelector('span[slot="description"]')?.firstChild).toBe(originalText);
    });
  }

  it("releases the old button on a reached refresh while another live direct trigger is first", async () => {
    const nextId = "composition-first-replacement";
    const nextTrigger = exactElement(nextId);
    const waitingId = "composition-waiting-trigger";
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())
      + `<div id="${waitingId}">${buttonMarkup(undefined, nextId)}</div>`));
    const waitingHost = document.getElementById(waitingId);
    const owner = document.getElementById(tooltipId);
    const next = document.getElementById(nextId);
    if (waitingHost === null || owner === null || next === null) {
      throw new Error("Missing mounted trigger replacement witnesses");
    }

    const attached = await read();
    const waiting = await read(nextTrigger);
    const previousDescription = ownedObject(attached);
    expect(attached.native?.refs).toEqual([...attached.authors, previousDescription]);
    expect(waiting.native?.refs).toEqual(waiting.authors);

    await watch(tooltip, true);
    try {
      owner.prepend(next);
      await driver.setAttribute("tt", "data-wait", "");
      const pending = await read();
      const assigned = [assignedNode(waiting), assignedNode(attached)];
      expect(pending.tooltip?.slotEvents).toEqual([{ trusted: true, blocked: true, assigned }]);
      expect(pending.tooltip?.assigned).toEqual(assigned);
      expect(pending.trigger).toEqual(attached.trigger);
      expect(pending.trigger.root).toBe(pending.tooltip?.root);
      expect(pending.native?.refs).toEqual(attached.native?.refs);

      const refreshedText = "The tooltip checked the live direct trigger";
      await set(tooltip, "text", refreshedText);
      const refreshed = await read();
      expect(refreshed.tooltip?.bubble.text).toBe(refreshedText);
      expect(refreshed.tooltip?.slotEvents).toEqual(pending.tooltip?.slotEvents);
      expect(refreshed.tooltip?.managed).toEqual([]);
      expect(refreshed.native?.identity).toBe(attached.native?.identity);
      expect(refreshed.native?.refs).toEqual(attached.authors);
      expect(axDescription(refreshed)).toEqual(customButton(authored));
    } finally {
      await tooltipFixture(driver, { action: "unwatchSlot", tooltip });
    }

    waitingHost.append(next);
    await driver.setAttribute("tt", "data-wait", "");
    await set(tooltip, "text", tooltipText);
    const reattached = await read();
    const reattachedDescription = ownedObject(reattached);
    expect(reattached.native?.refs).toEqual([...attached.authors, reattachedDescription]);

    await watch(tooltip, false);
    owner.prepend(next);
    await driver.setAttribute("tt", "data-wait", "");
    const former = await read();
    const replacement = await read(nextTrigger);
    const nextDescription = ownedObject(replacement);
    expect(former.tooltip?.slotEvents).toEqual([{
      trusted: true, blocked: false, assigned: [assignedNode(waiting), assignedNode(attached)],
    }]);
    expect(former.native?.identity).toBe(attached.native?.identity);
    expect(former.native?.refs).toEqual(attached.authors);
    expect(nextDescription).toMatchObject({ connected: true, text: tooltipText });
    expect(nextDescription?.identity).not.toBe(reattachedDescription?.identity);
    expect(replacement.native?.refs).toEqual([...waiting.authors, nextDescription]);
    expect(axDescription(replacement)).toEqual(customButton(`${authored} ${tooltipText}`));
  });

  it("keeps the native trigger description node while its host ID relationship moves to another native button", async () => {
    const nativeFirst = "native-first-description-target";
    const nativeNext = "native-next-description-target";
    const nativeTriggers = `<button id="${nativeFirst}" aria-describedby="author-a">First native trigger</button>`
      + `<button id="${nativeNext}" aria-describedby="author-b">Next native trigger</button>`;
    await driver.mount(fixture(authorMarkup + tooltipMarkup(nativeTriggers)));
    const owner = document.getElementById(tooltipId);
    const first = document.getElementById(nativeFirst);
    const next = document.getElementById(nativeNext);
    const managedSelector = ':scope > span[slot="description"]';
    const managed = owner?.querySelector(managedSelector) ?? null;
    if (owner === null || first === null || next === null || managed === null) {
      throw new Error("Missing mounted native tooltip and its description");
    }
    expect(first.getAttribute(descriptionAttribute)).toBe(`author-a ${managed.id}`);
    expect(next.getAttribute(descriptionAttribute)).toBe("author-b");

    owner.prepend(next);
    await driver.setAttribute("tt", "data-wait", "");
    expect(owner.querySelector(managedSelector)).toBe(managed);
    expect(first.getAttribute(descriptionAttribute)).toBe("author-a");
    expect(next.getAttribute(descriptionAttribute)).toBe(`author-b ${managed.id}`);
    expect(await driver.ax(nativeNext)).toEqual([{
      role: "button", name: "Next native trigger", description: `Secondary author detail ${tooltipText}`,
    }]);
  });

  it("keeps the exact new owner's supplement when an old owner cleans up after transfer", async () => {
    const newOwner = exactElement("composition-next-tip");
    const nextText = "Matching text from two owners";
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup(), nextText) + tooltipMarkup("", nextText, true, "composition-next-tip")));
    const original = await read();
    expect(original.native?.refs).toEqual([...original.authors, ownedObject(original)]);
    expect(authorState(original)).toEqual({ raw: null, mirror: authoredIds });
    await hold("late-old-owner", tooltip);
    await watch(tooltip, true);
    try {
      await move(trigger, newOwner);
      const oldBefore = await read(trigger, tooltip);
      const newBefore = await read(trigger, newOwner);
      await move({ held: "late-old-owner" }, null);
      const oldAfter = await read(trigger, { held: "late-old-owner" });
      const newAfter = await read(trigger, newOwner);

      expect(oldBefore.tooltip?.slotEvents).toEqual([expect.objectContaining({ trusted: true, blocked: true, assigned: [] })]);
      expect(oldBefore.tooltip?.managed, "the old owner's exact managed node must remain attached until disconnection").toEqual([ownedObject(original)]);
      expect(oldBefore.tooltip?.connected).toBe(true);
      expect(newBefore.tooltip?.assigned).toEqual([assignedNode(original)]);
      expect(ownedObject(newBefore)).toMatchObject({ text: nextText, connected: true });
      expect(ownedObject(newBefore)?.identity).not.toBe(ownedObject(original)?.identity);
      expect(newBefore.native?.refs).toEqual([...original.authors, ownedObject(newBefore)]);
      expect(oldAfter.tooltip?.connected).toBe(false);
      expect(oldAfter.tooltip?.managed).toEqual([]);
      expect(newAfter.trigger).toEqual(original.trigger);
      expect(newAfter.native?.identity).toBe(original.native?.identity);
      expect(newAfter.native?.refs).toEqual([...original.authors, ownedObject(newBefore)]);
      expect(ownedObject(newAfter)).toEqual(ownedObject(newBefore));
      expect(axDescription(newAfter)).toEqual(customButton(`${authored} ${nextText}`));
      expect(authorState(newAfter)).toEqual({ raw: null, mirror: authoredIds });
      expect(descriptionIds(newAfter)).not.toContain(ownedObject(original)?.id);
    } finally {
      await tooltipFixture(driver, { action: "unwatchSlot", tooltip: { held: "late-old-owner" } });
    }
  });

  for (const mode of ["open", "closed"] as const) {
    it(`links the exact author objects and supplement in a real ${mode} authored shadow root and unlinks cleanly`, async () => {
      const shadowHost = exactElement("composition-author-root");
      const root = "authored";
      const rootedButton = exactElement(buttonId, root);
      const rootedTooltip = exactElement(tooltipId, root);
      const rootedAuthors = [exactElement("author-a", root), exactElement("author-b", root)];
      const origin = exactElement("composition-root-origin", root);
      const decoy = exactElement("author-a");
      await driver.mount(fixture('<span id="author-a" hidden>Document decoy detail</span><div id="composition-author-root"></div>'));
      await tooltipFixture(driver, {
        action: "root", host: shadowHost, name: root, mode,
        markup: authorMarkup + `<div id="composition-root-origin">${buttonMarkup()}</div>` + tooltipMarkup(""),
      });
      const baseline = await read(rootedButton, rootedTooltip, [...rootedAuthors, decoy]);
      await move(rootedButton, rootedTooltip);
      const attached = await read(rootedButton, rootedTooltip, rootedAuthors);
      await set(rootedTooltip, "describes", null);
      const unlinked = await read(rootedButton, rootedTooltip, rootedAuthors);
      await hold("rooted-trigger", rootedButton);
      await move({ held: "rooted-trigger" }, null);
      const removed = await read({ held: "rooted-trigger" }, rootedTooltip, rootedAuthors);
      await move({ held: "rooted-trigger" }, origin);
      const reunited = await read(rootedButton, rootedTooltip, rootedAuthors);

      expect(baseline.native?.refs).toEqual(baseline.authors.slice(0, 2));
      expect(baseline.authors[2]).toMatchObject({ id: "author-a", text: "Document decoy detail", connected: true });
      expect(baseline.authors[2]?.root).not.toBe(baseline.trigger.root);
      expect(baseline.native?.root).not.toBe(baseline.trigger.root);
      expect(attached.trigger).toEqual(baseline.trigger);
      expect(attached.tooltip?.assigned).toEqual([assignedNode(baseline)]);
      expect(attached.tooltip?.root).toBe(baseline.trigger.root);
      expect(attached.authors).toEqual(baseline.authors.slice(0, 2));
      expect(attached.authors.map(({ root, connected }) => ({ root, connected }))).toEqual([
        { root: baseline.trigger.root, connected: true }, { root: baseline.trigger.root, connected: true },
      ]);
      expect(ownedObject(attached)).toMatchObject({ root: baseline.trigger.root, connected: true, text: tooltipText });
      expect(attached.native?.refs).toEqual([...baseline.authors.slice(0, 2), ownedObject(attached)]);
      expect(axDescription(attached)).toEqual(customButton(`${authored} ${tooltipText}`));
      expect(removed.trigger).toMatchObject({ identity: baseline.trigger.identity, connected: false });
      expect(removed.ax).toBeNull();
      for (const result of [unlinked, reunited]) {
        expect(result.trigger).toEqual(baseline.trigger);
        expect(result.native?.identity).toBe(baseline.native?.identity);
        expect(result.native?.refs).toEqual(baseline.authors.slice(0, 2));
        expect(result.tooltip?.managed).toEqual([]);
        expect(axDescription(result)).toEqual(customButton(authored));
        expect(descriptionIds(result)).not.toContain(ownedObject(attached)?.id);
      }
      expect([baseline, attached, unlinked, reunited].map(authorState)).toEqual(Array.from({ length: 4 }, () => ({ raw: null, mirror: authoredIds })));
    });
  }

  it("refuses the exact old supplement when a reached old-owner refresh follows a move to another authored root", async () => {
    const movedRoot = "destination";
    const oldTooltipHost = exactElement(tooltipId, "source");
    const oldButton = exactElement(buttonId, "source");
    const nextButton = exactElement(buttonId, movedRoot);
    const nextAuthors = [exactElement("author-a", movedRoot), exactElement("author-b", movedRoot)];
    const oldRefresh = "The old owner refreshed its actual text";
    await driver.mount(fixture('<div id="source-root"></div><div id="destination-root"></div>'));
    await tooltipFixture(driver, {
      action: "root", host: exactElement("source-root"), name: "source", mode: "open", markup: authorMarkup + tooltipMarkup(buttonMarkup()),
    });
    await tooltipFixture(driver, {
      action: "root", host: exactElement("destination-root"), name: movedRoot, mode: "open",
      markup: '<span id="author-a" hidden>Destination first detail</span><span id="author-b" hidden>Destination second detail</span><div id="destination"></div>',
    });
    const sourceAuthors = [exactElement("author-a", "source"), exactElement("author-b", "source")];
    const original = await read(oldButton, oldTooltipHost, sourceAuthors);
    expect(original.native?.refs).toEqual([...original.authors, ownedObject(original)]);
    expect(axDescription(original)).toEqual(customButton(`${authored} ${tooltipText}`));
    expect(ownedObject(original)).toMatchObject({ connected: true, root: original.trigger.root, text: tooltipText });
    await watch(oldTooltipHost, true);
    try {
      await move(oldButton, exactElement("destination", movedRoot));
      const relocated = await read(nextButton, oldTooltipHost, nextAuthors);
      await set(oldTooltipHost, "text", oldRefresh);
      const refreshed = await read(nextButton, oldTooltipHost, nextAuthors);

      expect(relocated.tooltip?.slotEvents).toEqual([expect.objectContaining({ trusted: true, blocked: true, assigned: [] })]);
      expect(refreshed.tooltip?.slotEvents).toEqual(relocated.tooltip?.slotEvents);
      expect(refreshed.tooltip?.assigned).toEqual([]);
      expect(refreshed.tooltip?.bubble.text).toBe(oldRefresh);
      expect(refreshed.tooltip).toMatchObject({ identity: original.tooltip?.identity, root: original.trigger.root, connected: true });
      expect(refreshed.trigger).toEqual(relocated.trigger);
      expect(refreshed.trigger.identity).toBe(original.trigger.identity);
      expect(refreshed.trigger.root).not.toBe(original.trigger.root);
      expect(refreshed.native?.identity).toBe(original.native?.identity);
      expect(refreshed.authors.map(({ root, connected }) => ({ root, connected }))).toEqual([
        { root: refreshed.trigger.root, connected: true }, { root: refreshed.trigger.root, connected: true },
      ]);
      expect(authoredObjects(refreshed)).not.toEqual(authoredObjects(original));
      expect(refreshed.native?.refs).toEqual(refreshed.authors);
      expect(axDescription(refreshed)).toEqual(customButton("Destination first detail Destination second detail"));
      expect(descriptionIds(refreshed)).not.toContain(ownedObject(original)?.id);
      expect(authorState(refreshed)).toEqual({ raw: null, mirror: authoredIds });
      expect(refreshed.tooltip, "the connected old tooltip has no managed supplement after refreshing the moved trigger")
        .toMatchObject({ identity: original.tooltip?.identity, root: original.trigger.root, connected: true, managed: [] });
    } finally {
      await tooltipFixture(driver, { action: "unwatchSlot", tooltip: oldTooltipHost });
    }
  });

  it("keeps author-only anchor state and restores description on a new inner button without another slot event", async () => {
    const href = "/release-settings";
    const origin = exactElement("composition-origin");
    await driver.mount(fixture(authorMarkup + `<div id="composition-origin">${buttonMarkup(`aria-label="${triggerName}" aria-describedby="${authoredIds}" href="${href}"`)}</div>` + tooltipMarkup("")));
    const linkAlone = await read();
    await set(trigger, "href", null);
    await move(trigger, tooltip);
    const original = await read();
    await watch(tooltip, false);
    try {
      await set(trigger, "href", href);
      const linked = await read();
      await set(trigger, "href", null);
      const restored = await read();
      await move(trigger, origin);
      const released = await read();

      expect(linkAlone.native).toMatchObject({ tag: "a", href, refs: linkAlone.authors });
      expect(axDescription(linkAlone)).toEqual({ role: "link", name: triggerName, description: authored });
      expect(original.native).toMatchObject({ tag: "button", href: null, refs: [...linkAlone.authors, ownedObject(original)] });
      expect(axDescription(original)).toEqual(customButton(`${authored} ${tooltipText}`));
      expect(ownedObject(original)).toMatchObject({ connected: true, root: original.trigger.root, text: tooltipText });
      expect(linked.native).toMatchObject({ tag: "a", href, refs: linkAlone.authors });
      expect(axDescription(linked)).toEqual(axDescription(linkAlone));
      expect(descriptionIds(linked)).not.toContain(ownedObject(original)?.id);
      expect(restored.native).toMatchObject({ tag: "button", href: null, refs: [...linkAlone.authors, ownedObject(restored)] });
      expect(new Set([original.native?.identity, linked.native?.identity, restored.native?.identity]).size).toBe(3);
      expect(ownedObject(restored)).toMatchObject({ connected: true, root: original.trigger.root, text: tooltipText });
      expect(axDescription(restored)).toEqual(customButton(`${authored} ${tooltipText}`));
      expect([linked.trigger, restored.trigger, released.trigger]).toEqual([original.trigger, original.trigger, original.trigger]);
      expect([linked.tooltip?.assigned, restored.tooltip?.assigned]).toEqual([[assignedNode(original)], [assignedNode(original)]]);
      expect([linked.tooltip?.slotEvents, restored.tooltip?.slotEvents]).toEqual([[], []]);
      expect([original, linked, restored, released].map(authorState)).toEqual(Array.from({ length: 4 }, () => ({ raw: null, mirror: authoredIds })));
      expect(released.native?.identity).toBe(restored.native?.identity);
      expect(released.native?.refs).toEqual(linkAlone.authors);
      expect(axDescription(released)).toEqual(customButton(authored));
      expect(released.tooltip?.managed).toEqual([]);
      expect(descriptionIds(released)).not.toContain(ownedObject(restored)?.id);
    } finally {
      await tooltipFixture(driver, { action: "unwatchSlot", tooltip });
    }
  });

  it("repairs removal of the exact button description span", async () => {
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())));
    const before = await read();
    const supplement = ownedObject(before);
    expect(supplement).toMatchObject({ connected: true, root: before.trigger.root, text: tooltipText });
    expect(await tip(driver, { op: "removeSpans", id: tooltipId })).toBe(1);
    const repaired = await read();

    expect(repaired.tooltip?.managed).toEqual([supplement]);
    expect(repaired.native?.identity).toBe(before.native?.identity);
    expect(repaired.native?.refs).toEqual([...before.authors, supplement]);
    expect(axDescription(repaired)).toEqual(customButton(`${authored} ${tooltipText}`));
    expect(authorState(repaired)).toEqual({ raw: null, mirror: authoredIds });
  });
});

async function mountButtonDescriptionCapability() {
  const firstDescription = '<span id="capability-first" slot="description" hidden>First help text</span>';
  const secondDescription = '<span id="capability-second" slot="description" hidden>Second help text</span>';
  const foreignOwner = tooltipMarkup("", tooltipText, false, "capability-foreign");
  const ownerMarkup = tooltipMarkup(buttonMarkup() + firstDescription + secondDescription, tooltipText, false);
  await driver.mount(fixture(authorMarkup + ownerMarkup + foreignOwner));

  const button = document.getElementById(buttonId);
  const owner = document.getElementById(tooltipId);
  const foreign = document.getElementById("capability-foreign");
  const first = document.getElementById("capability-first");
  const second = document.getElementById("capability-second");
  const authorElements = authoredIds.split(" ").map((id) => document.getElementById(id));
  if (!(button instanceof OcelleButton) || owner === null || foreign === null || first === null || second === null
    || authorElements.some((element) => element === null)) {
    throw new Error("Missing mounted button description witnesses");
  }

  // Read the same realm-local capability that the tooltip reads, without adding a runtime module import to older replays.
  const readiness = Reflect.get(button, Symbol.for("ocelle.tooltip.button")) as { capability?: TooltipButton } | undefined;
  const capability = readiness?.capability;
  const native = capability?.control;
  expect(native instanceof HTMLButtonElement, "the connected button publishes its actual native control").toBe(true);
  if (capability === undefined || !(native instanceof HTMLButtonElement)) return;

  expect(button.isUpdatePending).toBe(false);
  expectDescriptionReferences(native, authorElements);
  return { button, owner, foreign, first, second, capability, native, authorElements };
}

function expectDescriptionReferences(native: HTMLButtonElement, expected: readonly (Element | null)[]): void {
  const actual = native.ariaDescribedByElements;
  expect(actual).toHaveLength(expected.length);
  for (const [index, reference] of expected.entries()) expect(actual?.[index]).toBe(reference);
}

describe("button readiness handoff in process", () => {
  it("notifies on changed capability, native control or authored root and stops a released observer", async () => {
    // The original phase predates the handoff module. Leave its absence observable as an assertion.
    const modules = import.meta.glob<typeof import("../../../shared/tooltip-button.ts")>("../../../shared/tooltip-button.ts", { eager: true });
    const handoff = modules["../../../shared/tooltip-button.ts"];
    expect(handoff, "the button and tooltip share a readiness handoff").toBeDefined();
    if (handoff === undefined) return;

    await driver.mount(fixture('<div id="handoff-origin"></div><div id="handoff-destination"></div>'));
    const origin = document.getElementById("handoff-origin");
    const destination = document.getElementById("handoff-destination");
    if (origin === null || destination === null) throw new Error("Missing mounted readiness hosts");

    const sourceRoot = origin.attachShadow({ mode: "closed" });
    const destinationRoot = destination.attachShadow({ mode: "closed" });
    const target = document.createElement("div");
    const nativeRoot = target.attachShadow({ mode: "closed" });
    const button = document.createElement("button");
    const link = document.createElement("a");
    link.href = "#release";
    nativeRoot.append(button);
    sourceRoot.append(target);

    let control: HTMLButtonElement | HTMLAnchorElement = button;
    const capability: TooltipButton = {
      get control() { return control; },
      describe: () => undefined,
      undescribe: () => undefined,
    };
    const notifications: [TooltipButton | undefined, TooltipButton["control"] | undefined, Node][] = [];
    let releasedNotifications = 0;
    handoff.watchTooltipButton(target, () => {
      const current = handoff.tooltipButton(target);
      notifications.push([current, current?.control, target.getRootNode()]);
    });
    const release = handoff.watchTooltipButton(target, () => { releasedNotifications += 1; });

    function expectLastNotification(published: TooltipButton, native: Element, root: ShadowRoot): void {
      const latest = notifications.at(-1);
      expect(latest?.[0]).toBe(published);
      expect(latest?.[1]).toBe(native);
      expect(latest?.[2]).toBe(root);
    }

    handoff.publishTooltipButton(target, capability);
    handoff.publishTooltipButton(target, capability);
    expect(notifications, "unchanged readiness does not notify twice").toHaveLength(1);
    expectLastNotification(capability, button, sourceRoot);
    expect(releasedNotifications).toBe(1);

    button.replaceWith(link);
    control = link;
    handoff.publishTooltipButton(target, capability);
    expect(notifications, "the same capability publishes its replacement control").toHaveLength(2);
    expectLastNotification(capability, link, sourceRoot);

    destinationRoot.append(target);
    handoff.publishTooltipButton(target, capability);
    expect(notifications, "the same control publishes its new authored root").toHaveLength(3);
    expectLastNotification(capability, link, destinationRoot);

    release();
    const replacement = { ...capability };
    handoff.publishTooltipButton(target, replacement);
    expect(notifications, "the remaining observer sees a replacement capability").toHaveLength(4);
    expectLastNotification(replacement, link, destinationRoot);
    expect(handoff.tooltipButton(target)).toBe(replacement);
    expect(releasedNotifications, "the released observer receives no later notification").toBe(3);
  });
});

describe("button-owned tooltip description capability in process", () => {
  it("refuses an invalid owner, skips an identical offer, and replaces the exact managed node", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, foreign, first, second, capability, native, authorElements } = mounted;

    capability.describe(foreign, first);
    expect(button.isUpdatePending, "a foreign offer must be refused before render can revalidate it").toBe(false);
    expectDescriptionReferences(native, authorElements);

    capability.describe(owner, first);
    expect(button.isUpdatePending, "the first valid offer schedules a native description update").toBe(true);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);

    capability.describe(owner, first);
    expect(button.isUpdatePending, "the same owner and node must not schedule an update").toBe(false);
    expectDescriptionReferences(native, [...authorElements, first]);

    capability.describe(owner, second);
    expect(button.isUpdatePending, "the same owner's different node schedules an update").toBe(true);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, second]);
  });

  it("requires a connected button and a nonempty description under its own tooltip", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, foreign, first, capability, native, authorElements } = mounted;
    foreign.append(first);
    capability.describe(owner, first);
    expect(button.isUpdatePending, "a sibling tooltip owns the node").toBe(false);
    capability.describe(foreign, first);
    expect(button.isUpdatePending, "the sibling tooltip does not own the button").toBe(false);

    owner.append(first);
    first.slot = "unrelated";
    capability.describe(owner, first);
    expect(button.isUpdatePending, "the node is in the wrong slot").toBe(false);
    first.slot = "description";
    first.textContent = "";
    capability.describe(owner, first);
    expect(button.isUpdatePending, "the description is empty").toBe(false);
    first.textContent = "Restored help";

    owner.remove();
    expect(native.isConnected).toBe(false);
    expect(capability.control).toBeNull();
    capability.describe(owner, first);
    expect(button.isUpdatePending, "the owner and trigger are detached together").toBe(false);

    const wrapper = document.createElement("div");
    document.body.append(wrapper);
    try {
      wrapper.append(button, first);
      await button.updateComplete;
      capability.describe(wrapper, first);
      expect(button.isUpdatePending, "the shared parent is not a tooltip").toBe(false);
      expectDescriptionReferences(native, authorElements);
    } finally {
      wrapper.remove();
    }
  });

  it("refuses an offer to a rendered link before it can request an update", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, first, capability } = mounted;
    button.href = "/settings";
    await button.updateComplete;
    expect(await eventually(() => Promise.resolve(!button.isUpdatePending))).toBe(true);
    expect(capability.control).toBeInstanceOf(HTMLAnchorElement);
    capability.describe(owner, first);
    expect(button.isUpdatePending).toBe(false);
  });

  it("drops an offer invalidated before render and waits for another offer after repair", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, first, capability, native, authorElements } = mounted;
    capability.describe(owner, first);
    first.slot = "unrelated";
    await button.updateComplete;
    expectDescriptionReferences(native, authorElements);

    first.slot = "description";
    button.setAttribute("aria-pressed", "true");
    await button.updateComplete;
    expectDescriptionReferences(native, authorElements);
    capability.describe(owner, first);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);

    button.setAttribute(descriptionAttribute, `capability-first ${authoredIds}`);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);
    expect(button.getAttribute("data-ocelle-moved-aria-describedby")).toBe(`capability-first ${authoredIds}`);
  });

  it("keeps one hidden title reference while named and removes it when author descriptions take precedence", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, first, capability, native, authorElements } = mounted;
    button.setAttribute(descriptionAttribute, "");
    button.setAttribute("aria-label", "");
    button.setAttribute("aria-labelledby", "author-a");
    button.setAttribute("title", "Details");
    capability.describe(owner, first);
    await button.updateComplete;
    const title = native.ariaDescribedByElements?.[0];
    if (!(title instanceof HTMLSpanElement)) throw new Error("Missing title fallback");
    expectDescriptionReferences(native, [title, first]);
    expect(title.hidden).toBe(true);
    expect(title.textContent).toBe("Details");
    expect(title.parentElement).toBe(native);

    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(native, { subtree: true, childList: true });
    try {
      button.setAttribute("aria-pressed", "true");
      await button.updateComplete;
      expect([...changes, ...observer.takeRecords()]).toEqual([]);
    } finally {
      observer.disconnect();
    }

    button.setAttribute("title", "Updated details");
    await button.updateComplete;
    expect(title.textContent).toBe("Updated details");
    expectDescriptionReferences(native, [title, first]);
    button.setAttribute("aria-labelledby", "");
    await button.updateComplete;
    expectDescriptionReferences(native, [first]);
    expect(title.isConnected).toBe(false);

    button.append("Show details");
    expect(await eventually(() => Promise.resolve(title.isConnected))).toBe(true);
    expectDescriptionReferences(native, [title, first]);
    button.setAttribute(descriptionAttribute, authoredIds);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);
    expect(title.isConnected).toBe(false);

    button.setAttribute(descriptionAttribute, "");
    await button.updateComplete;
    expectDescriptionReferences(native, [title, first]);
    capability.undescribe(owner, first);
    await button.updateComplete;
    expect(title.isConnected).toBe(false);
    expect(native.ariaDescribedByElements).toBeNull();
    expect(native.title).toBe("Updated details");
  });

  it("accepts the same node from its new owner before the next button render", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, foreign, first, capability, native, authorElements } = mounted;
    capability.describe(owner, first);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);

    foreign.append(button, first);
    capability.describe(foreign, first);
    capability.undescribe(owner, first);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);
    capability.undescribe(foreign, first);
    expect(button.isUpdatePending, "the new owner can still release the transferred node").toBe(true);
    await button.updateComplete;
    expectDescriptionReferences(native, authorElements);
  });

  it("refuses stale cleanup and refreshes the native references on an exact release", async () => {
    const mounted = await mountButtonDescriptionCapability();
    if (mounted === undefined) return;
    const { button, owner, foreign, first, second, capability, native, authorElements } = mounted;
    capability.describe(owner, first);
    await button.updateComplete;
    expectDescriptionReferences(native, [...authorElements, first]);

    capability.undescribe(foreign, first);
    expect(button.isUpdatePending, "the wrong owner must not schedule a release").toBe(false);
    expectDescriptionReferences(native, [...authorElements, first]);

    capability.undescribe(owner, second);
    expect(button.isUpdatePending, "the wrong node must not schedule a release").toBe(false);
    expectDescriptionReferences(native, [...authorElements, first]);

    capability.undescribe(owner, first);
    expect(button.isUpdatePending, "releasing the exact pair must schedule a native update").toBe(true);
    await button.updateComplete;
    expectDescriptionReferences(native, authorElements);
  });
});


describe("ocelle-tooltip managed description refresh and release", () => {
  async function mountManagedDescription() {
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())));
    const before = await read();
    const button = document.getElementById(buttonId);
    const owner = document.getElementById(tooltipId);
    const span = owner?.querySelector<HTMLSpanElement>('span[slot="description"]');
    if (!(button instanceof OcelleButton) || !(owner instanceof OcelleTooltip) || span == null) {
      throw new Error("Missing the live button and exact managed description");
    }
    expect(span.parentElement).toBe(owner);
    expect(span.getRootNode()).toBe(button.getRootNode());
    expect(span.hidden).toBe(true);
    expect(axDescription(before)).toEqual(customButton(`${authored} ${tooltipText}`));
    return { before, button, owner, span };
  }

  it("refreshes the mounted description without moving its exact node past author content", async () => {
    const { before, owner, span } = await mountManagedDescription();
    const author = document.createElement("span");
    author.slot = "description";
    author.hidden = true;
    author.textContent = "An unrelated authored slot child";
    owner.append(author);
    expect(span.nextElementSibling).toBe(author);

    const childChanges: MutationRecord[] = [];
    const observation = new MutationObserver((records) => childChanges.push(...records));
    observation.observe(owner, { childList: true });
    try {
      const updatedText = "Changes affect only this project";
      owner.text = updatedText;
      await owner.updateComplete;
      const after = await read();
      childChanges.push(...observation.takeRecords());

      expect(span.nextElementSibling, "refresh keeps the existing description position").toBe(author);
      expect(childChanges.some(({ addedNodes, removedNodes }) => [...addedNodes, ...removedNodes].includes(span))).toBe(false);
      expect(owner.querySelector('span[slot="description"]')).toBe(span);
      expect(span.textContent).toBe(updatedText);
      expect(after.native?.identity).toBe(before.native?.identity);
      expect(after.tooltip?.assigned).toEqual([assignedNode(before)]);
      expect(relation(after)).toEqual(relation(before));
      expect(axDescription(after)).toEqual(customButton(`${authored} ${updatedText}`));
      expect(authorState(after)).toEqual({ raw: null, mirror: authoredIds });
    } finally {
      observation.disconnect();
    }
  });

  it("keeps a released description unlinked when its exact node becomes eligible again", async () => {
    const { before, button, owner, span } = await mountManagedDescription();
    owner.describes = false;
    await owner.updateComplete;
    await button.updateComplete;
    expect(span.isConnected).toBe(false);
    const released = await read();
    expect(relation(released)).toEqual(authoredObjects(before));
    expect(axDescription(released)).toEqual(customButton(authored));

    // The host can keep the removed object. Put it back in the same authored tree without enabling describes.
    owner.append(span);
    button.setAttribute("aria-pressed", "true");
    await button.updateComplete;
    const updated = await read();

    expect(owner.describes).toBe(false);
    expect(span.parentElement).toBe(owner);
    expect(span.getRootNode()).toBe(button.getRootNode());
    expect(span.textContent).toBe(tooltipText);
    expect(button.shadowRoot?.querySelector('[part="control"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(updated.native?.identity).toBe(before.native?.identity);
    expect(updated.tooltip?.assigned).toEqual([assignedNode(before)]);
    expect(relation(updated), "a released node is not offered again on the same live control").toEqual(authoredObjects(before));
    expect(axDescription(updated)).toEqual(customButton(authored));
    expect(authorState(updated)).toEqual({ raw: null, mirror: authoredIds });
    expect(descriptionIds(updated)).not.toContain(span.id);
  });
});

describe("ocelle-tooltip live ownership guards", () => {
  const bridges = import.meta.glob<typeof import("../../../shared/tooltip-button.ts")>("../../../shared/tooltip-button.ts", { eager: true });
  const handoff = bridges["../../../shared/tooltip-button.ts"];

  function readiness(button: OcelleButton) {
    return Reflect.get(button, Symbol.for("ocelle.tooltip.button")) as
      { callbacks: Set<() => void>; capability: TooltipButton } | undefined;
  }

  it("requires the exact live span in the original authored root after writing its text", () => {
    const modules = import.meta.glob<typeof import("../../../shared/tooltip-description.ts")>("../../../shared/tooltip-description.ts", { eager: true });
    const validation = modules["../../../shared/tooltip-description.ts"];
    expect(validation).toBeDefined();
    if (validation === undefined) return;

    const container = document.createElement("div");
    const root = container.attachShadow({ mode: "closed" });
    const owner = document.createElement("ocelle-tooltip");
    const span = document.createElement("span");
    span.slot = "description";
    span.textContent = tooltipText;
    owner.append(span);
    root.append(owner);
    const valid = () => validation.ownsDescription(owner, root, span, span);
    expect(valid(), "the entire author tree is detached").toBe(false);
    document.body.append(container);
    try {
      expect(valid()).toBe(true);
      const replacement = span.cloneNode(true) as HTMLSpanElement;
      owner.append(replacement);
      expect(validation.ownsDescription(owner, root, replacement, span), "the owner now retains a different node").toBe(false);
      root.append(span);
      expect(valid(), "a sibling is in the right root but has the wrong parent").toBe(false);
      owner.append(span);
      container.append(owner);
      expect(valid(), "the pair moved together to the document").toBe(false);
      root.append(owner);
      span.slot = "other";
      expect(valid()).toBe(false);
      span.slot = "description";
      span.textContent = "";
      expect(valid()).toBe(false);
      span.textContent = tooltipText;
      expect(valid()).toBe(true);
    } finally {
      container.remove();
    }
  });

  it("ignores a released observer for the same trigger and removes a mis-slotted span on live refresh", async () => {
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())));
    const before = await read();
    const button = document.getElementById(buttonId);
    const owner = document.getElementById(tooltipId);
    if (!(button instanceof OcelleButton) || !(owner instanceof OcelleTooltip)) throw new Error("Missing mounted trigger or tooltip");
    const state = readiness(button);
    expect(state, "the connected trigger has a readiness handoff").toBeDefined();
    if (state === undefined) return;

    // Publication snapshots observers. A release can occur before a snapshotted callback runs.
    const [released] = [...state.callbacks];
    expect(released).toBeTypeOf("function");
    owner.describes = false;
    await owner.updateComplete;
    await button.updateComplete;
    expect(state.callbacks.size).toBe(0);
    owner.describes = true;
    await owner.updateComplete;
    await button.updateComplete;
    const span = owner.querySelector<HTMLSpanElement>('span[slot="description"]');
    if (span === null || released === undefined) throw new Error("Missing restored description or original observer");
    expect(state.callbacks.has(released)).toBe(false);
    expect(state.callbacks.size).toBe(1);
    expect(span.id).not.toBe(ownedObject(before)?.id);
    const native = state.capability.control;
    if (!(native instanceof HTMLButtonElement)) throw new Error("Missing restored native control");
    const references = authoredIds.split(" ").map((id) => document.getElementById(id));
    expectDescriptionReferences(native, [...references, span]);

    span.slot = "unrelated";
    released();
    expect(span.parentElement, "an obsolete notification cannot release the current span").toBe(owner);
    expectDescriptionReferences(native, [...references, span]);

    owner.text = "Updated project details";
    await owner.updateComplete;
    await button.updateComplete;
    expect(span.isConnected, "a live refresh removes the exact mis-slotted object").toBe(false);
    expect(state.callbacks.size).toBe(0);
    expectDescriptionReferences(native, references);
    expect(axDescription(await read())).toEqual(customButton(authored));
  });

  it("stops repairing a released span while the assigned button awaits readiness", async () => {
    expect(handoff).toBeDefined();
    if (handoff === undefined) return;

    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())));
    const button = document.getElementById(buttonId);
    const owner = document.getElementById(tooltipId);
    if (!(button instanceof OcelleButton) || !(owner instanceof OcelleTooltip)) throw new Error("Missing mounted trigger or tooltip");
    const original = handoff.tooltipButton(button);
    const span = owner.querySelector<HTMLSpanElement>('span[slot="description"]');
    if (!(original?.control instanceof HTMLButtonElement) || span === null) throw new Error("Missing native description");
    const native = original.control;
    const references = authoredIds.split(" ").map((id) => document.getElementById(id));
    expectDescriptionReferences(native, [...references, span]);

    // Settle the actual release before staging a pending render, so its update cannot publish readiness early.
    original.undescribe(owner, span);
    await button.updateComplete;
    expectDescriptionReferences(native, references);
    const pending = { ...original, control: null as HTMLButtonElement | null };
    handoff.publishTooltipButton(button, pending);
    await button.updateComplete;
    expect(span.isConnected).toBe(false);
    expect(owner.querySelector('span[slot="description"]')).toBeNull();

    // The control is available but its readiness notification has not run. Comments cannot change slot assignment.
    pending.control = native;
    owner.append(document.createComment("Unrelated author edit"));
    const waiting = await read();
    expect(owner.querySelector('span[slot="description"]'), "a released observer cannot repair the span").toBeNull();
    expect(axDescription(waiting)).toEqual(customButton(authored));
    expectDescriptionReferences(native, references);

    handoff.publishTooltipButton(button, pending);
    await button.updateComplete;
    const restored = owner.querySelector<HTMLSpanElement>('span[slot="description"]');
    expect(restored).not.toBeNull();
    expect(restored).not.toBe(span);
    expectDescriptionReferences(native, [...references, restored]);
    expect(axDescription(await read())).toEqual(customButton(`${authored} ${tooltipText}`));
  });

  it("releases only a replaced capability when the native button and exact span stay the same", async () => {
    expect(handoff).toBeDefined();
    if (handoff === undefined) return;

    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup())));
    const button = document.getElementById(buttonId);
    const owner = document.getElementById(tooltipId);
    if (!(button instanceof OcelleButton) || !(owner instanceof OcelleTooltip)) throw new Error("Missing mounted trigger or tooltip");
    const state = readiness(button);
    const span = owner.querySelector<HTMLSpanElement>('span[slot="description"]');
    const native = state?.capability.control;
    if (state === undefined || span === null || !(native instanceof HTMLButtonElement)) throw new Error("Missing native description");
    const references = [...authoredIds.split(" ").map((id) => document.getElementById(id)), span];
    expectDescriptionReferences(native, references);
    const [refresh] = state.callbacks;
    if (refresh === undefined) throw new Error("Missing active subscription");
    refresh();
    expect(button.isUpdatePending, "refreshing the same capability retains its exact contribution").toBe(false);

    // Re-offering the same pair alone is a no-op. Only a release of the original pair schedules the first update.
    handoff.publishTooltipButton(button, { ...state.capability });
    expect(button.isUpdatePending, "a different capability releases the previous pair").toBe(true);
    await button.updateComplete;
    expect(owner.querySelector('span[slot="description"]')).toBe(span);
    expectDescriptionReferences(native, references);
    expect(axDescription(await read())).toEqual(customButton(`${authored} ${tooltipText}`));
  });

  it("releases a button description when readiness points into another live button shadow and accepts the original again", async () => {
    expect(handoff).toBeDefined();
    if (handoff === undefined) return;

    const otherId = "other-control-host";
    await driver.mount(fixture(authorMarkup + tooltipMarkup(buttonMarkup()) + buttonMarkup('aria-label="Other action"', otherId)));
    const button = document.getElementById(buttonId);
    const other = document.getElementById(otherId);
    const owner = document.getElementById(tooltipId);
    if (!(button instanceof OcelleButton) || !(other instanceof OcelleButton) || !(owner instanceof OcelleTooltip)) {
      throw new Error("Missing mounted buttons or tooltip");
    }
    const original = handoff.tooltipButton(button);
    const foreign = handoff.tooltipButton(other);
    const span = owner.querySelector<HTMLSpanElement>('span[slot="description"]');
    if (!(original?.control instanceof HTMLButtonElement) || !(foreign?.control instanceof HTMLButtonElement) || span === null) {
      throw new Error("Missing native button descriptions");
    }
    const native = original.control;
    const references = authoredIds.split(" ").map((id) => document.getElementById(id));
    expect(foreign.control.isConnected).toBe(true);
    expect(foreign.control.getRootNode()).toBe(other.shadowRoot);
    expectDescriptionReferences(native, [...references, span]);
    expect(button.isUpdatePending).toBe(false);

    handoff.publishTooltipButton(button, foreign);
    expect(span.isConnected, "a connected foreign control cannot keep the managed description").toBe(false);
    expect(button.isUpdatePending, "the previous capability releases its exact contribution").toBe(true);
    expect(other.isUpdatePending).toBe(false);
    expect(owner.querySelector('span[slot="description"]')).toBeNull();

    handoff.publishTooltipButton(button, original);
    await button.updateComplete;
    const restored = owner.querySelector<HTMLSpanElement>('span[slot="description"]');
    expect(restored).not.toBeNull();
    expect(restored).not.toBe(span);
    expectDescriptionReferences(native, [...references, restored]);
    expect(axDescription(await read())).toEqual(customButton(`${authored} ${tooltipText}`));
  });
});

describe("ocelle-tooltip button interactions, in process (US3)", { timeout: 30_000 }, () => {
  it("keeps the shown owner's Escape when a trusted pointerover reaches a detached tooltip", async () => {
    const after = '<ocelle-tooltip id="late" text="Files"><button id="files">Files</button></ocelle-tooltip>';
    await start(driver, page({ after }), "#files { --ocelle-tooltip-delay: 0ms; }");
    const late = document.getElementById("late");
    const files = document.getElementById("files");
    const slot = late?.shadowRoot?.querySelector<HTMLSlotElement>("slot:not([name])");
    const refused = late?.shadowRoot?.querySelector<HTMLElement>('[part="bubble"]');
    const current = document.getElementById("tip")?.shadowRoot?.querySelector<HTMLElement>('[part="bubble"]');
    if (!(late instanceof OcelleTooltip) || !(files instanceof HTMLButtonElement) || !slot || !refused || !current) {
      throw new Error("Missing mounted tooltip or native trigger");
    }
    const transitions: string[] = [];
    current.addEventListener("beforetoggle", (event) => { transitions.push(`current ${event.newState}`); });
    refused.addEventListener("beforetoggle", (event) => { transitions.push(`late ${event.newState}`); });
    const owner = () => readTooltipComposition(driver, { trigger: { id: "trg" }, tooltip: { id: "tip" } });
    await tabFrom(driver);
    const shown = await owner();
    expect(shown.native?.focused).toBe(true);
    expect(shown.tooltip?.bubble.painted).toBe(true);
    expect(transitions).toEqual(["current open"]);

    // The browser fixes the dispatch path before the target listener disconnects the still-assigned pair.
    const arrivals: boolean[] = [];
    files.addEventListener("pointerover", () => { late.remove(); }, { once: true });
    late.addEventListener("pointerover", (event) => {
      arrivals.push(event.isTrusted && event.target === files && !late.isConnected && !files.isConnected);
    });
    // A disconnected showPopover throws InvalidStateError before it can emit beforetoggle.
    const errors: string[] = [];
    const recordError = (event: ErrorEvent) => { errors.push(event.message); };
    window.addEventListener("error", recordError);
    try {
      await driver.inputHover("files");
    } finally {
      window.removeEventListener("error", recordError);
    }
    expect(arrivals).toEqual([true]);
    expect(slot.assignedElements()[0]).toBe(files);
    expect(errors, "late delivery must not attempt to open a disconnected popover").toEqual([]);
    expect(transitions, "late delivery must not evict the current owner").toEqual(["current open"]);
    expect((await owner()).tooltip?.bubble.painted).toBe(true);

    await tip(driver, { op: "keys" });
    await driver.inputPress("Escape");
    expect(await tip(driver, { op: "keylog" })).toEqual([]);
    expect(transitions).toEqual(["current open", "current closed"]);
    const dismissed = await owner();
    expect(dismissed.tooltip?.bubble.open).toBe(false);
    expect(dismissed.native?.focused).toBe(true);
  });

  it("keeps keyboard-open help painted when trusted hover reaches the same button's deadline", async () => {
    await start(driver, `<button id="before">Before</button><div id="stage">${tooltipMarkup(buttonMarkup())}</div>${authorMarkup}${standIns}`);
    await tip(driver, { op: "composition", command: { action: "observeHelp", trigger, tooltip, disable: null } });
    const sample = () => tip(driver, { op: "composition", command: { action: "readHelp" } });
    await tabFrom(driver);
    const shown = { sameTarget: true, focused: true, focuses: 1, open: true, visible: true, toggles: ["open"] };
    expect(await sample()).toMatchObject({ ...shown, entries: 0, delay: 300 });

    await driver.inputHover(buttonId, '[part="control"]');
    await pause(450);
    expect(await sample()).toMatchObject({ ...shown, entries: 1, hovered: true });

    await driver.inputPress("Escape");
    expect(await sample()).toMatchObject({
      sameTarget: true, focused: true, open: false, visible: false, toggles: ["open", "closed"], escapes: 1, delivered: 0,
    });
  });

  for (const { name, run, expected } of tooltipButtonInteractions) {
    it(name, async () => {
      expect(await run(driver)).toEqual(expected);
    });
  }
  for (const { name, run, expected } of interruptedOpenings) {
    it(name, async () => {
      expect(await run(driver)).toEqual(expected);
    });
  }
});
