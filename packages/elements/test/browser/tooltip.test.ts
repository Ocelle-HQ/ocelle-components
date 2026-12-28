import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser, Page } from "playwright";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import type { Driver } from "../scenarios/driver.ts";
import {
  defineDialogStandIns, defineTooltipStandIns, interruptedOpenings, readTooltipComposition, rest, standIns, start, tabFrom, tooltipButtonInteractions, tooltipFixture, tooltipScenarios,
} from "../scenarios/tooltip.ts";
import type { CompositionElement, TooltipComposition } from "../scenarios/tooltip.ts";
import { fixtureDriver } from "./driver.ts";
import { clean, launch, policy, serve, visit } from "./serve.ts";
import type { Recorded, Served, Visit } from "./serve.ts";

// User Story 3's browser scenarios for `ocelle-tooltip` on the strict-CSP fixture with the built browser build (008
// tasks.md T042): every shared body of scenarios/tooltip.ts (contracts/checks.md § Tooltip), each on a fresh page
// `tooltip.html`, which links the test delay stylesheet (300 ms, R-15), with the stand-ins defined in the page through
// the DevTools protocol, which the page's policy does not govern. Every test asserts the recorders beside the body's
// outcome: zero CSP violations, only allowed requests, no failed request and no console message or uncaught error.
// Each test is named by its row's full name (tasks.md Rules § Full test names).
const built = inject("elementsFixture");
let served: Served | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  served = await serve(built);
  browser = await launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await served?.close();
});

function started(): { readonly browser: Browser; readonly origin: string } {
  if (browser === undefined || served === undefined) throw new Error("the suite did not start");
  return { browser, origin: served.origin };
}

describe("ocelle-tooltip on the strict-CSP fixture with the browser build (US3)", { timeout: 60_000 }, () => {
  for (const { name, run, expected } of tooltipScenarios) {
    it(name, async () => {
      const { browser, origin } = started();
      const page = await visit(browser, origin, "tooltip.html");
      await page.page.evaluate(defineDialogStandIns);
      await page.page.evaluate(defineTooltipStandIns);
      const observed = await run(fixtureDriver(page.page, page.log));
      expect({ observed, recorded: await page.finish() }).toEqual({ observed: expected, recorded: clean });
    });
  }
});

const name = "Publish item";
const help = "Supplemental publishing help.";
const changedHelp = "Revised publishing help.";
const iconTitle = "Distinct SVG title";
const peer = "Visible fixture peer";
const first = "First author note.";
const second = "Second author note.";
const third = "Third author note.";
const noteIds = [{ id: "first-note" }, { id: "second-note" }] as const;
const trigger = { id: "trg" } as const;
const tooltip = { id: "tip" } as const;
const destination = { id: "destination" } as const;
const aria = "aria-describedby";
const authorIds = "first-note second-note";

function authorNotes(firstText = first, secondText = second): string {
  return `<span id="first-note" hidden>${firstText}</span><span id="second-note" hidden>${secondText}</span><span id="third-note" hidden>${third}</span>`;
}

function composedButton(id = "trg", authored = `aria-describedby="${authorIds}"`, contents = ""): string {
  return `<ocelle-button id="${id}" aria-label="${name}" ${authored}>${contents}</ocelle-button>`;
}

function composedTooltip(contents: string, text = help, describes = true, id = "tip"): string {
  return `<ocelle-tooltip id="${id}" text="${text}"${describes ? " describes" : ""}>${contents}</ocelle-tooltip>`;
}

function compositionMarkup(contents: string, notes = authorNotes()): string {
  return `<button id="before">Before</button><section id="stage" aria-label="Tooltip fixture">${contents}<span>${peer}</span></section>
    <button id="after">After</button><div id="destination"></div>${notes}${standIns}`;
}

async function mountedComposition(opened: Visit, markup: string): Promise<Driver> {
  await opened.page.evaluate(defineDialogStandIns);
  await opened.page.evaluate(defineTooltipStandIns);
  const driver = fixtureDriver(opened.page, opened.log);
  await start(driver, markup);
  return driver;
}

async function usingAggregate(run: (opened: Visit) => Promise<void>): Promise<void> {
  const { browser, origin } = started();
  const opened = await visit(browser, origin, "tooltip.html");
  let recorded: Recorded;
  try {
    await run(opened);
  } finally {
    recorded = await opened.finish();
  }
  if (JSON.stringify(recorded) !== JSON.stringify(clean)) throw new Error(`Unexpected strict-CSP diagnostics ${JSON.stringify(recorded)}`);
}

function composition(driver: Driver) {
  return readTooltipComposition(driver, { trigger, tooltip, authors: noteIds });
}

type Read = Parameters<typeof readTooltipComposition>[1];

function semantics(sample: TooltipComposition) {
  const { native, ax, raw, mirror } = sample;
  return { tag: native?.tag, role: ax?.role, name: ax?.name, description: ax?.description, raw, mirror };
}

function expectedDescription(description: string, mirror: string | null = authorIds, role = "button", accessibleName = name) {
  return { tag: role === "link" ? "a" : "button", role, name: accessibleName, description, raw: null, mirror };
}

function refs(sample: TooltipComposition): readonly number[] {
  return sample.native?.refs.map(({ identity }) => identity) ?? [];
}

function authoredRefs(sample: TooltipComposition): readonly number[] {
  return sample.authors.map(({ identity }) => identity);
}

function descriptionIds(sample: TooltipComposition): string[] {
  return [sample.raw, sample.mirror, sample.native?.raw].flatMap((value) => (value ?? "").split(/\s+/).filter(Boolean));
}

function relationship(sample: TooltipComposition) {
  const managed = sample.tooltip?.managed ?? [];
  const contribution = managed[0];
  return {
    authors: sample.authors.map(({ connected, root }) => connected && root === sample.trigger.root),
    connected: sample.native?.connected,
    managed: managed.map(({ connected, root, text }) => ({ connected, belongsToTriggerRoot: root === sample.trigger.root, text })),
    exactReferences: JSON.stringify(refs(sample)) === JSON.stringify([...authoredRefs(sample), contribution?.identity]),
  };
}

function attached(text = help, authorCount = 2) {
  return {
    authors: Array.from({ length: authorCount }, () => true), connected: true,
    managed: [{ connected: true, belongsToTriggerRoot: true, text }], exactReferences: true,
  };
}

function changedAttribute(driver: Driver, element: CompositionElement, attribute: string, value: string | null): Promise<void> {
  return tooltipFixture(driver, { action: "attribute", element, name: attribute, value });
}

function move(driver: Driver, element: CompositionElement, to: CompositionElement | null): Promise<void> {
  return tooltipFixture(driver, { action: "move", element, to });
}

function watch(driver: Driver, owner: CompositionElement = tooltip, blockDelivery = false): Promise<void> {
  return tooltipFixture(driver, { action: "watchSlot", tooltip: owner, blockDelivery });
}

async function settleRendering(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => { resolve(); });
      });
    }
  });
}

async function pointAtTrigger(opened: Visit, driver: Driver, target: Read, painted: boolean): Promise<void> {
  const center = (await readTooltipComposition(driver, target)).native?.center;
  if (center === undefined) throw new Error("The tooltip has no rendered native trigger");
  await driver.pointer([painted ? center : rest]);
  await opened.page.waitForFunction(({ id, painted }) => {
    const bubble = document.getElementById(id)?.shadowRoot?.querySelector('[part="bubble"]');
    const box = bubble?.firstElementChild;
    const bounds = box?.getBoundingClientRect();
    const shown = bubble?.matches(":popover-open") === true &&
      box?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) === true &&
      bounds !== undefined && bounds.width > 0 && bounds.height > 0;
    return shown === painted;
  }, { id: "tip", painted }, { timeout: 5_000 });
}

describe("ocelle-button description ownership on the built tooltip under strict CSP", { timeout: 60_000 }, () => {
  for (const describes of [false, true]) {
    it(`keeps one native name and no separate exposed bubble when painted in ${describes ? "describes" : "default"} mode`, async () => {
      await usingAggregate(async (opened) => {
        const text = describes ? help : name;
        const icon = `<svg id="icon" slot="icon" viewBox="0 0 16 16"><title>${iconTitle}</title><circle cx="8" cy="8" r="6"/></svg>`;
        const driver = await mountedComposition(opened, compositionMarkup(`${composedButton("trg", undefined, icon)}${composedTooltip("", text, describes)}`));
        const options = { trigger, tooltip, authors: noteIds, icon: { id: "icon" }, subtree: "stage" };
        const baseline = await readTooltipComposition(driver, options);
        await move(driver, trigger, tooltip);
        const hidden = await readTooltipComposition(driver, options);
        await pointAtTrigger(opened, driver, options, true);
        const shown = await readTooltipComposition(driver, options);
        await pointAtTrigger(opened, driver, options, false);
        const dismissed = await readTooltipComposition(driver, options);
        expect([hidden, shown, dismissed].map((sample) => sample.tooltip?.bubble.painted)).toEqual([false, true, false]);
        expect(shown.tooltip?.bubble).toEqual({ open: true, painted: true, text });
        expect(shown.icon).toMatchObject({ title: iconTitle, painted: true, connected: true });
        expect(semantics(baseline)).toEqual(expectedDescription(`${first} ${second}`));
        expect(refs(baseline)).toEqual(authoredRefs(baseline));
        expect([hidden, shown, dismissed].every((sample) => sample.native?.identity === baseline.native?.identity && sample.native?.connected === true)).toBe(true);
        const expectedRefs = describes ? [...authoredRefs(baseline), hidden.tooltip?.managed[0]?.identity] : authoredRefs(baseline);
        for (const sample of [hidden, shown, dismissed]) {
          expect(semantics(sample)).toEqual(expectedDescription([first, second, ...(describes ? [text] : [])].join(" ")));
          expect(sample.subtree).toEqual(expect.arrayContaining([expect.objectContaining({ role: "StaticText", name: peer })]));
          expect(sample.subtree?.filter(({ name, role }) => name.includes(text) || role === "tooltip").map(({ role }) => role)).toEqual(describes ? [] : ["button"]);
          expect(refs(sample)).toEqual(expectedRefs);
        }
      });
    });
  }

  it("keeps native trigger description and actual authored object order", async () => {
    await usingAggregate(async (opened) => {
      const native = `<button id="trg" aria-label="${name}" aria-describedby="${authorIds}">Publish</button>`;
      const driver = await mountedComposition(opened, compositionMarkup(composedTooltip(native)));
      const observed = await composition(driver);
      expect(observed.native?.identity).toBe(observed.trigger.identity);
      expect(observed.ax).toMatchObject({ role: "button", name, description: `${first} ${second} ${help}` });
      expect(refs(observed)).toEqual([...authoredRefs(observed), observed.tooltip?.managed[0]?.identity]);
    });
  });

  it("rewrites the authored relationship on the same painted button and distinguishes removal from explicit clearing", async () => {
    await usingAggregate(async (opened) => {
      const driver = await mountedComposition(opened, compositionMarkup(composedTooltip(composedButton())));
      await pointAtTrigger(opened, driver, { trigger, tooltip }, true);
      const before = await composition(driver);
      const replacement = [{ id: "third-note" }, { id: "first-note" }] as const;
      const replacementIds = "third-note first-note";
      await changedAttribute(driver, trigger, aria, replacementIds);
      await settleRendering(opened.page);
      const rewritten = await readTooltipComposition(driver, { trigger, tooltip, authors: replacement });
      await changedAttribute(driver, trigger, aria, null);
      await settleRendering(opened.page);
      const removed = await readTooltipComposition(driver, { trigger, tooltip, authors: replacement });
      await pointAtTrigger(opened, driver, { trigger, tooltip }, false);
      await changedAttribute(driver, trigger, aria, "");
      await settleRendering(opened.page);
      const cleared = await readTooltipComposition(driver, { trigger, tooltip });

      expect([before.tooltip?.bubble.painted, rewritten.tooltip?.bubble.painted, removed.tooltip?.bubble.painted, cleared.tooltip?.bubble.painted]).toEqual([true, true, true, false]);
      expect([rewritten, removed, cleared].every((sample) =>
        sample.trigger.connected && sample.trigger.identity === before.trigger.identity && sample.native?.identity === before.native?.identity &&
        sample.tooltip?.assigned[0]?.identity === before.trigger.identity && sample.tooltip.managed[0]?.identity === before.tooltip?.managed[0]?.identity,
      )).toBe(true);
      expect(rewritten.authors[1]?.identity).toBe(before.authors[0]?.identity);
      expect(semantics(rewritten)).toEqual(expectedDescription(`${third} ${first} ${help}`, replacementIds));
      expect(relationship(rewritten)).toEqual(attached());
      expect(semantics(removed)).toEqual(semantics(rewritten));
      expect(refs(removed)).toEqual(refs(rewritten));
      expect(semantics(cleared)).toEqual(expectedDescription(help, null));
      expect(relationship(cleared)).toEqual(attached(help, 0));
    });
  });

  it("keeps distinct equal-text author objects through text replacement, empty text and disabling describes", async () => {
    await usingAggregate(async (opened) => {
      const repeated = "Equal author note.";
      const driver = await mountedComposition(opened, compositionMarkup(
        `${composedButton()}${composedTooltip("", help, false)}<div id="author-holder"></div>`, authorNotes(repeated, repeated),
      ));
      const baseline = await composition(driver);
      await move(driver, trigger, tooltip);
      await changedAttribute(driver, tooltip, "describes", "");
      await settleRendering(opened.page);
      const enabled = await composition(driver);
      await tooltipFixture(driver, { action: "hold", element: noteIds[0], name: "original-author" });
      await move(driver, noteIds[0], null);
      await tooltipFixture(driver, { action: "children", element: { id: "author-holder" }, markup: `<span id="first-note" hidden>${repeated}</span>` });
      await changedAttribute(driver, trigger, aria, authorIds);
      await changedAttribute(driver, tooltip, "text", changedHelp);
      await settleRendering(opened.page);
      const rewritten = await composition(driver);
      await changedAttribute(driver, tooltip, "text", "");
      await settleRendering(opened.page);
      const emptied = await composition(driver);
      await changedAttribute(driver, tooltip, "text", help);
      await settleRendering(opened.page);
      const resumed = await composition(driver);
      await changedAttribute(driver, tooltip, "describes", null);
      await settleRendering(opened.page);
      const unlinked = await composition(driver);

      const authoredDescription = baseline.ax?.description ?? "";
      expect(authoredDescription).toMatch(/^Equal author note\.(?: Equal author note\.)?$/);
      expect(refs(baseline)).toEqual(authoredRefs(baseline));
      expect(new Set(authoredRefs(baseline)).size).toBe(2);
      expect(relationship(enabled)).toEqual(attached());
      expect(enabled.ax?.description).toBe(`${authoredDescription} ${help}`);
      expect(rewritten.authors[0]?.identity).not.toBe(baseline.authors[0]?.identity);
      expect(rewritten.authors[1]?.identity).toBe(baseline.authors[1]?.identity);
      expect(refs(rewritten)).not.toContain(baseline.authors[0]?.identity);
      expect(relationship(rewritten)).toEqual(attached(changedHelp));
      expect(semantics(rewritten)).toEqual(expectedDescription(`${authoredDescription} ${changedHelp}`));
      expect([emptied, unlinked].map((sample) => sample.tooltip?.managed.length)).toEqual([0, 0]);
      expect([emptied, unlinked].map((sample) => refs(sample))).toEqual([authoredRefs(rewritten), authoredRefs(rewritten)]);
      expect([emptied, unlinked].map(semantics)).toEqual([semantics(baseline), semantics(baseline)]);
      expect(descriptionIds(emptied)).not.toContain(rewritten.tooltip?.managed[0]?.id);
      expect(descriptionIds(unlinked)).not.toContain(resumed.tooltip?.managed[0]?.id);
      expect(relationship(resumed)).toEqual(attached());
      expect([enabled, rewritten, emptied, resumed, unlinked].every((sample) => sample.native?.identity === baseline.native?.identity)).toBe(true);
    });
  });

  for (const scenario of [
    { label: "title-derived description", attributes: `aria-label="${name}"`, accessibleName: name, baseline: "Native title", authorIds: null },
    { label: "authored description before title", attributes: `aria-label="${name}" aria-describedby="${authorIds}"`, accessibleName: name, baseline: `${first} ${second}`, authorIds },
    { label: "title-derived name", attributes: "", accessibleName: "Native title", baseline: "", authorIds: null },
  ]) {
    it(`preserves the native title and exact ${scenario.label} before, during and after attachment`, async () => {
      await usingAggregate(async (opened) => {
        const authored = scenario.authorIds === null ? [] : noteIds;
        const markup = `<ocelle-button id="trg" title="Native title" ${scenario.attributes}></ocelle-button>`;
        const driver = await mountedComposition(opened, compositionMarkup(`${markup}${composedTooltip("")}`));
        const read = { trigger, tooltip, authors: authored };
        const before = await readTooltipComposition(driver, read);
        await move(driver, trigger, tooltip);
        await pointAtTrigger(opened, driver, read, true);
        const shown = await readTooltipComposition(driver, read);
        await pointAtTrigger(opened, driver, read, false);
        await move(driver, trigger, destination);
        await settleRendering(opened.page);
        const after = await readTooltipComposition(driver, read);

        const baseline = expectedDescription(scenario.baseline, scenario.authorIds, "button", scenario.accessibleName);
        expect([before, after].map(semantics)).toEqual([baseline, baseline]);
        expect([before, after].map(refs)).toEqual([authoredRefs(before), authoredRefs(before)]);
        expect([before, shown, after].map((sample) => sample.native?.title)).toEqual(["Native title", "Native title", "Native title"]);
        expect(shown.tooltip?.bubble.painted).toBe(true);
        expect(semantics(shown)).toEqual({ ...baseline, description: [scenario.baseline, help].filter(Boolean).join(" ") });
        expect(shown.native?.refs.map(({ text }) => text)).toEqual([
          ...(scenario.authorIds === null ? (scenario.baseline === "" ? [] : ["Native title"]) : [first, second]), help,
        ]);
        expect(refs(shown).slice(0, authored.length)).toEqual(authoredRefs(before));
        expect(shown.native?.refs.at(-1)?.identity).toBe(shown.tooltip?.managed[0]?.identity);
        expect(after.native?.identity).toBe(before.native?.identity);
        expect(descriptionIds(after)).not.toContain(shown.tooltip?.managed[0]?.id);
      });
    });
  }

  it("reconnects a detached trigger outside the old tooltip with its author relationships intact", async () => {
    await usingAggregate(async (opened) => {
      const driver = await mountedComposition(opened, compositionMarkup(composedTooltip(composedButton())));
      const before = await composition(driver);
      const held = { held: "button" } as const;
      await tooltipFixture(driver, { action: "hold", element: trigger, name: held.held });
      await move(driver, held, null);
      const detached = await readTooltipComposition(driver, { trigger: held, tooltip, authors: noteIds });
      await move(driver, held, destination);
      await settleRendering(opened.page);
      const after = await composition(driver);
      expect(relationship(before)).toEqual(attached());
      expect(detached.trigger).toMatchObject({ identity: before.trigger.identity, connected: false });
      expect(after.tooltip?.assigned).toEqual([]);
      expect(after.trigger).toEqual(before.trigger);
      expect(after.native?.identity).toBe(before.native?.identity);
      expect(refs(after)).toEqual(authoredRefs(before));
      expect(semantics(after)).toEqual(expectedDescription(`${first} ${second}`));
      expect(descriptionIds(after)).not.toContain(before.tooltip?.managed[0]?.id);
    });
  });

  it("releases a replaced direct trigger when its real replacement takes ownership", async () => {
    await usingAggregate(async (opened) => {
      const driver = await mountedComposition(opened, compositionMarkup(composedTooltip(composedButton())));
      const before = await composition(driver);
      const held = { held: "replaced" } as const;
      const replacement = { id: "replacement" } as const;
      await tooltipFixture(driver, { action: "hold", element: trigger, name: held.held });
      await tooltipFixture(driver, { action: "children", element: tooltip, markup: composedButton(replacement.id) });
      await move(driver, held, destination);
      await settleRendering(opened.page);
      const former = await composition(driver);
      const current = await readTooltipComposition(driver, { trigger: replacement, tooltip, authors: noteIds });
      expect(relationship(before)).toEqual(attached());
      expect(former.trigger.identity).toBe(before.trigger.identity);
      expect(former.native?.identity).toBe(before.native?.identity);
      expect(current.trigger.identity).not.toBe(former.trigger.identity);
      expect(current.tooltip?.assigned.map(({ identity }) => identity)).toEqual([current.trigger.identity]);
      expect(refs(former)).toEqual(authoredRefs(before));
      expect(semantics(former)).toEqual(expectedDescription(`${first} ${second}`));
      expect(descriptionIds(former)).not.toContain(before.tooltip?.managed[0]?.id);
      expect(relationship(current)).toEqual(attached());
      expect(semantics(current)).toEqual(expectedDescription(`${first} ${second} ${help}`));
    });
  });

  for (const late of [false, true]) {
    it(`keeps the new exact owner through ${late ? "observed late old-owner cleanup" : "ordinary same-root transfer"}`, async () => {
      await usingAggregate(async (opened) => {
        const next = { id: "next" } as const;
        const oldOwner = { held: "old-tooltip" } as const;
        const driver = await mountedComposition(opened, compositionMarkup(`${composedTooltip(composedButton())}${composedTooltip("", help, true, next.id)}`));
        const before = await composition(driver);
        expect(relationship(before)).toEqual(attached());
        expect(semantics(before)).toEqual(expectedDescription(`${first} ${second} ${help}`));
        await tooltipFixture(driver, { action: "hold", element: tooltip, name: oldOwner.held });
        await watch(driver, tooltip, late);
        await move(driver, trigger, next);
        await settleRendering(opened.page);
        const pendingOld = await composition(driver);
        const newOwner = await readTooltipComposition(driver, { trigger, tooltip: next, authors: noteIds });
        if (late) await move(driver, oldOwner, null);
        await settleRendering(opened.page);
        const releasedOld = await readTooltipComposition(driver, { trigger, tooltip: oldOwner });
        await tooltipFixture(driver, { action: "unwatchSlot", tooltip: oldOwner });
        const after = await readTooltipComposition(driver, { trigger, tooltip: next, authors: noteIds });

        expect(pendingOld.tooltip?.assigned).toEqual([]);
        expect(pendingOld.tooltip?.slotEvents).toEqual([{ trusted: true, blocked: late, assigned: [] }]);
        expect(pendingOld.tooltip?.managed).toEqual(late ? before.tooltip?.managed : []);
        expect(pendingOld.tooltip?.connected).toBe(true);
        expect(releasedOld.tooltip).toMatchObject({ identity: before.tooltip?.identity, connected: !late });
        expect(releasedOld.tooltip?.managed).toEqual([]);
        expect(newOwner.tooltip?.identity).not.toBe(before.tooltip?.identity);
        expect(newOwner.tooltip?.assigned.map(({ identity }) => identity)).toEqual([before.trigger.identity]);
        expect(newOwner.native?.identity).toBe(before.native?.identity);
        expect(newOwner.tooltip?.managed[0]?.identity).not.toBe(before.tooltip?.managed[0]?.identity);
        expect(relationship(newOwner)).toEqual(attached());
        expect(relationship(after)).toEqual(attached());
        expect(refs(after)).toEqual(refs(newOwner));
        expect(descriptionIds(after)).not.toContain(before.tooltip?.managed[0]?.id);
        expect(semantics(after)).toEqual(expectedDescription(`${first} ${second} ${help}`));
      });
    });
  }

  for (const mode of ["open", "closed"] as const) {
    it(`keeps exact local author objects and native AX through attachment and unlink in a ${mode} author root`, async () => {
      await usingAggregate(async (opened) => {
        const root = "local";
        const driver = await mountedComposition(opened, compositionMarkup('<div id="author-root"></div>', authorNotes("Document decoy first", "Document decoy second")));
        const localTrigger = { ...trigger, root };
        const localTooltip = { ...tooltip, root };
        const authors = noteIds.map((note) => ({ ...note, root }));
        const localDestination = { id: "local-destination", root } as const;
        await tooltipFixture(driver, { action: "root", host: { id: "author-root" }, name: root, mode,
          markup: `${authorNotes()}<div id="local-destination">${composedButton()}</div>${composedTooltip("")}` });
        const read = { trigger: localTrigger, tooltip: localTooltip, authors };
        const before = await readTooltipComposition(driver, read);
        await move(driver, localTrigger, localTooltip);
        await settleRendering(opened.page);
        const applied = await readTooltipComposition(driver, read);
        const retained = { held: "local-trigger" } as const;
        await tooltipFixture(driver, { action: "hold", element: localTrigger, name: retained.held });
        await move(driver, retained, null);
        await move(driver, retained, localDestination);
        await settleRendering(opened.page);
        const after = await readTooltipComposition(driver, read);
        const decoyRead = await readTooltipComposition(driver, { trigger: localTrigger, authors: noteIds });
        expect([before, applied, after].map((sample) => sample.native?.identity)).toEqual([before.native?.identity, before.native?.identity, before.native?.identity]);
        expect([before, applied, after].every((sample) => sample.trigger.connected && sample.tooltip?.connected === true &&
          sample.trigger.root === before.trigger.root && sample.tooltip.root === before.trigger.root)).toBe(true);
        expect(authoredRefs(decoyRead).some((identity) => authoredRefs(before).includes(identity))).toBe(false);
        expect([before, applied, after].map(authoredRefs)).toEqual(Array.from({ length: 3 }, () => authoredRefs(before)));
        expect([before, after].map(refs)).toEqual([authoredRefs(before), authoredRefs(before)]);
        expect(relationship(applied)).toEqual(attached());
        expect(descriptionIds(after)).not.toContain(applied.tooltip?.managed[0]?.id);
        expect([before, applied, after].map(semantics)).toEqual([
          expectedDescription(`${first} ${second}`), expectedDescription(`${first} ${second} ${help}`), expectedDescription(`${first} ${second}`),
        ]);
      });
    });
  }

  it("reaches an old tooltip refresh after the same trigger moves into a different authored root", async () => {
    await usingAggregate(async (opened) => {
      const driver = await mountedComposition(opened, compositionMarkup('<div id="old-root"></div><div id="new-root"></div>', ""));
      const oldRoot = "old";
      const newRoot = "new";
      const owner = { ...tooltip, root: oldRoot };
      const oldTrigger = { ...trigger, root: oldRoot };
      const newTrigger = { ...trigger, root: newRoot };
      const oldAuthors = noteIds.map((note) => ({ ...note, root: oldRoot }));
      const newAuthors = noteIds.map((note) => ({ ...note, root: newRoot }));
      await tooltipFixture(driver, { action: "root", host: { id: "old-root" }, name: oldRoot, mode: "open", markup: `${authorNotes()}${composedTooltip(composedButton())}` });
      await tooltipFixture(driver, { action: "root", host: { id: "new-root" }, name: newRoot, mode: "open", markup: `${authorNotes("Destination first.", "Destination second.")}<div id="new-holder"></div>` });
      const before = await readTooltipComposition(driver, { trigger: oldTrigger, tooltip: owner, authors: oldAuthors });
      await watch(driver, owner, true);
      try {
        await move(driver, oldTrigger, { id: "new-holder", root: newRoot });
        await settleRendering(opened.page);
        const moved = await readTooltipComposition(driver, { trigger: newTrigger, tooltip: owner, authors: newAuthors });
        await changedAttribute(driver, owner, "text", changedHelp);
        await settleRendering(opened.page);
        const refreshed = await readTooltipComposition(driver, { trigger: newTrigger, tooltip: owner, authors: newAuthors });
        expect(before.trigger.identity).toBe(moved.trigger.identity);
        expect(moved.trigger.root).not.toBe(before.trigger.root);
        expect(moved.tooltip?.root).toBe(before.trigger.root);
        expect(moved.tooltip?.assigned).toEqual([]);
        expect(moved.tooltip?.slotEvents).toEqual([{ trusted: true, blocked: true, assigned: [] }]);
        expect([moved.tooltip?.bubble.text, refreshed.tooltip?.bubble.text]).toEqual([help, changedHelp]);
        expect(refreshed.native?.identity).toBe(before.native?.identity);
        expect(authoredRefs(refreshed).some((identity) => authoredRefs(before).includes(identity))).toBe(false);
        expect(relationship(before), "initial accepted relationship before the reached stale refresh").toEqual(attached());
        expect(refs(refreshed)).toEqual(authoredRefs(refreshed));
        expect(descriptionIds(refreshed)).not.toContain(before.tooltip?.managed[0]?.id);
        expect(semantics(refreshed)).toEqual(expectedDescription("Destination first. Destination second."));
        expect(refreshed.tooltip, "the connected old tooltip has no managed supplement after refreshing the moved trigger")
          .toMatchObject({ identity: before.tooltip?.identity, root: before.trigger.root, connected: true, managed: [] });
      } finally {
        await tooltipFixture(driver, { action: "unwatchSlot", tooltip: owner });
      }
    });
  });

  it("restores the same first button before slot delivery without hiding painted help", async () => {
    await usingAggregate(async (opened) => {
      const driver = await mountedComposition(opened, compositionMarkup(composedTooltip(composedButton())));
      await pointAtTrigger(opened, driver, { trigger, tooltip }, true);
      const before = await composition(driver);
      expect(relationship(before)).toEqual(attached());
      expect(semantics(before)).toEqual(expectedDescription(`${first} ${second} ${help}`));
      await watch(driver);
      await tooltipFixture(driver, { action: "returnBeforeSlot", tooltip, text: changedHelp });
      const returned = await composition(driver);
      expect(returned.tooltip?.slotEvents).toEqual([{ trusted: true, blocked: false, assigned: before.tooltip?.assigned }]);
      expect(returned.tooltip?.bubble).toEqual({ open: true, painted: true, text: changedHelp });
      expect(returned.trigger).toEqual(before.trigger);
      expect(returned.native?.identity).toBe(before.native?.identity);
      expect(relationship(returned)).toEqual(attached(changedHelp));
      expect(returned.tooltip?.managed[0]?.identity).not.toBe(before.tooltip?.managed[0]?.identity);
      expect(returned.native?.refs).toEqual([...before.authors, returned.tooltip?.managed[0]]);
      expect(semantics(returned)).toEqual(expectedDescription(`${first} ${second} ${changedHelp}`));

      await changedAttribute(driver, trigger, "href", "link-target.html");
      const link = await composition(driver);
      await changedAttribute(driver, trigger, "href", null);
      const restored = await composition(driver);
      expect(link.native?.refs).toEqual(before.authors);
      expect(link.tooltip?.managed).toEqual([]);
      expect(restored.tooltip?.slotEvents).toEqual(returned.tooltip?.slotEvents);
      expect(restored.native?.refs).toEqual([...before.authors, restored.tooltip?.managed[0]]);
      expect(semantics(restored)).toEqual(expectedDescription(`${first} ${second} ${changedHelp}`));
    });
  });

  it("keeps author-only link behavior and reattaches to the returned button without a new assignment", async () => {
    await usingAggregate(async (opened) => {
      const href = "link-target.html";
      const linkOnly = { id: "link-only" } as const;
      const driver = await mountedComposition(opened, compositionMarkup(`${composedTooltip(composedButton())}${composedButton(linkOnly.id, `aria-describedby="${authorIds}" href="${href}"`)}`));
      const baseline = await readTooltipComposition(driver, { trigger: linkOnly, authors: noteIds });
      await watch(driver);
      const before = await composition(driver);
      await changedAttribute(driver, trigger, "href", href);
      await settleRendering(opened.page);
      const link = await composition(driver);
      await changedAttribute(driver, trigger, "href", null);
      await settleRendering(opened.page);
      const after = await composition(driver);
      expect([before, link, after].map((sample) => sample.tooltip?.assigned[0]?.identity)).toEqual(Array.from({ length: 3 }, () => before.trigger.identity));
      expect([before, link, after].map((sample) => sample.tooltip?.slotEvents)).toEqual([[], [], []]);
      expect(new Set([before.native?.identity, link.native?.identity, after.native?.identity]).size).toBe(3);
      expect([baseline.native?.href, link.native?.href]).toEqual([href, href]);
      expect([baseline, link].map(semantics)).toEqual(Array.from({ length: 2 }, () => expectedDescription(`${first} ${second}`, authorIds, "link")));
      expect(refs(baseline)).toEqual(authoredRefs(before));
      expect(refs(link)).toEqual(authoredRefs(before));
      expect(descriptionIds(link)).not.toContain(before.tooltip?.managed[0]?.id);
      expect([before, after].map(relationship)).toEqual([attached(), attached()]);
      expect([before, after].map(semantics)).toEqual([expectedDescription(`${first} ${second} ${help}`), expectedDescription(`${first} ${second} ${help}`)]);
    });
  });
});

const aggregate = "ocelle-elements.js";
const aggregateOutput = `browser/${aggregate}`;
const upgradePage = "tooltip-upgrade.html";
const browserConfig = fileURLToPath(new URL("../../vite.browser.config.ts", import.meta.url));
const staticRequests = [upgradePage, "tokens.css", "tooltip-delay.css", "fonts/SchibstedGrotesk-wght.woff2"];
type Component = "button" | "tooltip";

interface BuiltModule {
  readonly code: string;
  readonly imports: readonly string[];
  readonly modules: readonly string[];
}

type BuiltModules = ReadonlyMap<string, BuiltModule>;

function moduleFiles(result: Awaited<ReturnType<typeof build>>): BuiltModules {
  const outputs = Array.isArray(result) ? result : "output" in result ? [result] : [];
  const files = new Map<string, BuiltModule>();
  for (const { output } of outputs) {
    for (const asset of output) {
      if (asset.type === "chunk") files.set(asset.fileName, { code: asset.code, imports: asset.imports, modules: asset.moduleIds });
    }
  }
  return files;
}

function outputsFor(files: BuiltModules, entries: readonly string[]): string[] {
  const resolved = new Set<string>();
  const queue = [...entries];
  for (const entry of queue) {
    if (resolved.has(entry)) continue;
    const chunk = files.get(entry);
    if (chunk === undefined) throw new Error(`The build graph did not emit ${entry}`);
    resolved.add(entry);
    queue.push(...chunk.imports);
  }
  return [...resolved];
}

function contained(files: BuiltModules, entry: string, component: Component, extension: "ts" | "js"): boolean {
  return outputsFor(files, [entry]).some((path) => files.get(path)?.modules.some((id) => id.endsWith(`/ocelle-${component}.${extension}`)) === true);
}

/** The module build's emission of a component: the flat src-root module, or the co-located one since the 065 probe (RISK-002). */
function moduleEmission(host: string, component: Component): string {
  const flat = join(host, "module", `ocelle-${component}.js`);
  return existsSync(flat) ? flat : join(host, "module", "components", "atoms", `ocelle-${component}`, `ocelle-${component}.js`);
}

async function compileEntries(graph: string, entries: readonly Component[]): Promise<BuiltModules> {
  if (!("dir" in built)) throw new Error(built.problem);
  const host = join(built.dir, "host");
  return moduleFiles(await build({
    configFile: false,
    root: host,
    logLevel: "error",
    resolve: { conditions: ["module", "browser", "production"] },
    build: {
      write: false,
      lib: {
        entry: Object.fromEntries(entries.map((entry) => [entry, moduleEmission(host, entry)])),
        formats: ["es"],
        fileName: (_format, entry) => `${graph}/${entry}.js`,
      },
      rolldownOptions: { output: { chunkFileNames: `${graph}/chunks/[name]-[hash].js` } },
    },
  }));
}

let sharedBuild: Promise<BuiltModules> | undefined;
function sharedEntries(): Promise<BuiltModules> {
  return sharedBuild ??= compileEntries("shared", ["button", "tooltip"]);
}

interface AggregateInventory {
  readonly files: BuiltModules;
  readonly matchedServedBytes: boolean;
}

let witnessedAggregate: Promise<AggregateInventory> | undefined;
async function inspectAggregate(): Promise<AggregateInventory> {
  if (!("dir" in built)) throw new Error(built.problem);
  const files = moduleFiles(await build({
    configFile: browserConfig,
    logLevel: "error",
    build: { outDir: join(built.dir, "dist"), write: false },
  }));
  const servedBytes = await readFile(join(built.dir, "dist", aggregateOutput), "utf8");
  return { files, matchedServedBytes: files.get(aggregateOutput)?.code === servedBytes };
}

interface UpgradeSession {
  readonly opened: Visit;
  readonly requests: string[];
  readonly expectedRequests: string[];
  readonly csp: string | undefined;
  readonly origin: string;
}

async function openUpgrade(files: BuiltModules, entries: readonly string[], withAggregate: boolean): Promise<UpgradeSession> {
  const { browser, origin } = started();
  const modules = outputsFor(files, entries);
  const expectedRequests = [...staticRequests, ...modules, ...(withAggregate ? [aggregate] : [])].map((file) => `${origin}/${file}`).sort();
  const opened = await visit(browser, origin, upgradePage, [...modules, ...(withAggregate ? [aggregate] : [])]);
  const requests: string[] = [];
  opened.page.on("request", (request) => requests.push(request.url()));
  for (const path of modules) {
    const module = files.get(path);
    if (module === undefined) throw new Error(`The compiled fixture has no ${path}`);
    await opened.page.route(`${origin}/${path}`, (route) => route.fulfill({
      body: module.code,
      contentType: "text/javascript; charset=utf-8",
      headers: { "Content-Security-Policy": policy },
    }));
  }
  // Reload this script-free document with the full recorder attached, retaining the actual document response.
  const response = await opened.page.reload({ waitUntil: "load" });
  const csp = response?.headers()["content-security-policy"];
  await opened.page.evaluate(async () => { await document.fonts.load('400 16px "Schibsted Grotesk"'); });
  return { opened, requests, expectedRequests, csp, origin };
}

function defined(page: Page) {
  return page.evaluate(() => ({ button: customElements.get("ocelle-button") !== undefined, tooltip: customElements.get("ocelle-tooltip") !== undefined }));
}

async function loadEntry(session: UpgradeSession, entry: string): Promise<void> {
  await session.opened.page.addScriptTag({ type: "module", url: `${session.origin}/${entry}` });
  await settleRendering(session.opened.page);
}

async function finishUpgrade({ opened, csp, requests }: UpgradeSession) {
  return { csp, requests: [...requests].sort(), recorded: await opened.finish() };
}

interface UpgradeWitness {
  readonly initial: Awaited<ReturnType<typeof defined>>;
  readonly isolated: Awaited<ReturnType<typeof defined>>;
  readonly both: Awaited<ReturnType<typeof defined>>;
  readonly before: TooltipComposition;
  readonly attached: TooltipComposition;
  readonly unlinked: TooltipComposition;
  readonly tab: { readonly key: string; readonly trusted: boolean; readonly from: string | null } | null;
}

async function readUpgrade(session: UpgradeSession, firstTag: Component, firstEntry: string, secondEntry: string): Promise<UpgradeWitness> {
  const page = session.opened.page;
  const initial = await defined(page);
  await loadEntry(session, firstEntry);
  const isolated = await defined(page);
  const driver = await mountedComposition(session.opened, compositionMarkup(firstTag === "tooltip"
    ? composedTooltip(composedButton())
    : `${composedButton()}${composedTooltip("")}`));
  if (firstTag === "tooltip") await watch(driver);
  const before = await composition(driver);
  await loadEntry(session, secondEntry);
  const both = await defined(page);
  if (firstTag === "button") {
    await watch(driver);
    await move(driver, trigger, tooltip);
    await tabFrom(driver);
    await settleRendering(page);
  }
  const attached = await composition(driver);
  const tab = await page.evaluate(() => {
    const event = (window as Window & { ocelleLastKey?: KeyboardEvent }).ocelleLastKey;
    return event === undefined ? null : {
      key: event.key, trusted: event.isTrusted, from: event.target instanceof Element ? event.target.id : null,
    };
  });
  await move(driver, trigger, destination);
  await settleRendering(page);
  const unlinked = await composition(driver);
  return { initial, isolated, both, before, attached, unlinked, tab };
}

function firstOrder(witness: UpgradeWitness, tag: Component) {
  const { before, attached } = witness;
  return {
    initial: witness.initial,
    isolated: witness.isolated,
    both: witness.both,
    sameHost: before.trigger.identity === attached.trigger.identity,
    firstConstructorRetained: tag === "tooltip"
      ? before.tooltip?.constructorIdentity === attached.tooltip?.constructorIdentity && before.tooltip?.identity === attached.tooltip?.identity
      : before.trigger.constructorIdentity === attached.trigger.constructorIdentity,
    nativeBefore: before.native?.tag ?? null,
    nativeAfter: attached.native?.tag,
    firstRegistered: tag === "tooltip" ? before.tooltip?.defined : before.trigger.defined,
    initiallyAssigned: before.tooltip?.assigned[0]?.identity === before.trigger.identity,
    assignedAfter: attached.tooltip?.assigned.map(({ identity }) => identity),
    rawBefore: before.raw,
    mirrorBefore: before.mirror,
    authorNodesRetained: JSON.stringify(authoredRefs(before)) === JSON.stringify(authoredRefs(attached)),
    slotEventCount: attached.tooltip?.slotEvents.length,
    nativeLeafKept: before.native?.identity === attached.native?.identity,
    focused: attached.native?.focused,
  };
}

function observedRegistry(page: Page) {
  return page.evaluate(() => {
    const button = document.getElementById("trg");
    const tooltip = document.getElementById("tip");
    return {
      button: button?.constructor === customElements.get("ocelle-button") && button !== null,
      tooltip: tooltip?.constructor === customElements.get("ocelle-tooltip") && tooltip !== null,
    };
  });
}

describe("real compiled tooltip entry orders under strict CSP", { timeout: 60_000 }, () => {
  for (const shared of [true, false]) {
    for (const firstTag of ["tooltip", "button"] as const) {
      it(`attaches and unlinks with ${firstTag} first in ${shared ? "the staged shared graph" : "the independent standalone and aggregate graphs"}`, async () => {
        const otherTag = firstTag === "tooltip" ? "button" : "tooltip";
        const firstEntry = `${shared ? "shared" : "standalone"}/${firstTag}.js`;
        const secondEntry = shared ? `shared/${otherTag}.js` : aggregate;
        const files = shared ? await sharedEntries() : await compileEntries("standalone", [firstTag]);
        const initialGraph = outputsFor(files, [firstEntry]);
        const otherGraph = shared ? outputsFor(files, [secondEntry]) : [];
        const inventory = shared ? null : await (witnessedAggregate ??= inspectAggregate());
        const session = await openUpgrade(files, shared ? [firstEntry, secondEntry] : [firstEntry], !shared);
        let observed: UpgradeWitness;
        let registry: Awaited<ReturnType<typeof observedRegistry>>;
        let diagnostics: Awaited<ReturnType<typeof finishUpgrade>>;
        try {
          observed = await readUpgrade(session, firstTag, firstEntry, secondEntry);
          registry = await observedRegistry(session.opened.page);
        } finally {
          diagnostics = await finishUpgrade(session);
        }
        expect(contained(files, firstEntry, firstTag, "js")).toBe(true);
        expect(contained(files, firstEntry, otherTag, "js")).toBe(false);
        expect(initialGraph.some((path) => otherGraph.includes(path))).toBe(shared);
        const aggregateWitness = inventory === null ? null : {
          bytes: inventory.matchedServedBytes,
          button: contained(inventory.files, aggregateOutput, "button", "ts"),
          tooltip: contained(inventory.files, aggregateOutput, "tooltip", "ts"),
          outputs: outputsFor(inventory.files, [aggregateOutput]),
        };
        expect(aggregateWitness).toEqual(shared ? null : { bytes: true, button: true, tooltip: true, outputs: [aggregateOutput] });
        expect(diagnostics).toEqual({ csp: policy, requests: session.expectedRequests, recorded: clean });
        expect(registry).toEqual({ button: true, tooltip: true });

        const tooltipFirst = firstTag === "tooltip";
        expect(firstOrder(observed, firstTag)).toEqual({
          initial: { button: false, tooltip: false }, isolated: { button: !tooltipFirst, tooltip: tooltipFirst }, both: { button: true, tooltip: true },
          sameHost: true, firstConstructorRetained: true, nativeBefore: tooltipFirst ? null : "button", nativeAfter: "button",
          firstRegistered: true, initiallyAssigned: tooltipFirst, assignedAfter: [observed.before.trigger.identity],
          rawBefore: tooltipFirst ? authorIds : null, mirrorBefore: tooltipFirst ? null : authorIds, authorNodesRetained: true,
          slotEventCount: tooltipFirst ? 0 : 1, nativeLeafKept: !tooltipFirst, focused: !tooltipFirst,
        });
        expect(observed.tab).toEqual(tooltipFirst ? null : { key: "Tab", trusted: true, from: "before" });
        expect(semantics(observed.attached)).toEqual(expectedDescription(`${first} ${second} ${help}`));
        expect(relationship(observed.attached)).toEqual(attached());
        expect(observed.unlinked.native?.identity).toBe(observed.attached.native?.identity);
        expect(observed.unlinked.tooltip?.assigned).toEqual([]);
        expect(refs(observed.unlinked)).toEqual(authoredRefs(observed.before));
        expect(semantics(observed.unlinked)).toEqual(expectedDescription(`${first} ${second}`));
        expect(descriptionIds(observed.unlinked)).not.toContain(observed.attached.tooltip?.managed[0]?.id);
      });
    }
  }

  it("drops real late readiness for a replaced unresolved direct trigger in the shared build", async () => {
    const firstEntry = "shared/tooltip.js";
    const secondEntry = "shared/button.js";
    const files = await sharedEntries();
    const session = await openUpgrade(files, [firstEntry, secondEntry], false);
    const { opened } = session;
    let recorded: Awaited<ReturnType<typeof finishUpgrade>>;
    try {
      await loadEntry(session, firstEntry);
      const pendingDefinitions = await defined(opened.page);
      const driver = await mountedComposition(opened, compositionMarkup(composedTooltip(composedButton())));
      await watch(driver);
      const original = await composition(driver);
      const replacement = { id: "replacement" } as const;
      await move(driver, trigger, destination);
      await tooltipFixture(driver, { action: "children", element: tooltip, markup: composedButton(replacement.id) });
      await settleRendering(opened.page);
      const pending = await readTooltipComposition(driver, { trigger: replacement, tooltip, authors: noteIds });
      await loadEntry(session, secondEntry);
      const former = await composition(driver);
      const current = await readTooltipComposition(driver, { trigger: replacement, tooltip, authors: noteIds });

      expect(pendingDefinitions).toEqual({ button: false, tooltip: true });
      expect([original, pending].map((sample) => ({ raw: sample.raw, mirror: sample.mirror, native: sample.native, defined: sample.trigger.defined }))).toEqual([
        { raw: authorIds, mirror: null, native: null, defined: false }, { raw: authorIds, mirror: null, native: null, defined: false },
      ]);
      expect(original.tooltip?.assigned.map(({ identity }) => identity)).toEqual([original.trigger.identity]);
      expect(pending.tooltip?.assigned.map(({ identity }) => identity)).toEqual([pending.trigger.identity]);
      expect(pending.trigger.identity).not.toBe(original.trigger.identity);
      expect([former.trigger.identity, current.trigger.identity]).toEqual([original.trigger.identity, pending.trigger.identity]);
      expect([former.trigger.connected, current.trigger.connected, former.native?.connected, current.native?.connected]).toEqual([true, true, true, true]);
      expect(current.tooltip?.slotEvents).toEqual(pending.tooltip?.slotEvents);
      expect(refs(former)).toEqual(authoredRefs(original));
      expect(semantics(former)).toEqual(expectedDescription(`${first} ${second}`));
      expect(relationship(current)).toEqual(attached());
      expect(semantics(current)).toEqual(expectedDescription(`${first} ${second} ${help}`));
    } finally {
      recorded = await finishUpgrade(session);
    }
    expect(recorded).toEqual({ csp: policy, requests: session.expectedRequests, recorded: clean });
  });
});

describe("ocelle-tooltip button interactions on the strict-CSP browser build (US3)", { timeout: 60_000 }, () => {
  async function exercise(run: (driver: Driver) => Promise<unknown>): Promise<unknown> {
    const { browser, origin } = started();
    const fixture = "tooltip.html";
    const opened = await visit(browser, origin, fixture);
    const { page } = opened;
    const resources = [fixture, aggregate, "tokens.css", "tooltip-delay.css", "fonts/SchibstedGrotesk-wght.woff2"];
    const expectedRequests = resources.map((file) => `${origin}/${file}`).sort();
    let recorded: Recorded;
    let observed: unknown;
    try {
      const documentRequest = (await page.requests()).find((request) => request.isNavigationRequest());
      const response = await documentRequest?.response();
      expect(response?.headers()["content-security-policy"]).toBe(policy);
      await page.evaluate(async () => { await document.fonts.load('400 16px "Schibsted Grotesk"'); });
      await page.evaluate(defineDialogStandIns);
      await page.evaluate(defineTooltipStandIns);
      observed = await run(fixtureDriver(page, opened.log));
      expect((await page.requests()).map((request) => request.url()).sort()).toEqual(expectedRequests);
    } finally {
      recorded = await opened.finish();
    }
    expect(recorded).toEqual(clean);
    return observed;
  }

  for (const { name, run, expected } of tooltipButtonInteractions) {
    it(name, async () => {
      const observed = await exercise(run);
      expect(observed).toEqual(expected);
    });
  }
  for (const { name, run, expected } of interruptedOpenings) {
    it(name, async () => {
      expect(await exercise(run)).toEqual(expected);
    });
  }
});
