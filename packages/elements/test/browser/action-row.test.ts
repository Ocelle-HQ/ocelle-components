import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { actionRowScenarios } from "../scenarios/action-row.ts";
import type { Navigation, Outcome } from "../scenarios/link.ts";
import { rowStateNavigationScenarios, rowStateScenarios } from "../scenarios/row-states.ts";
import type { Driver } from "../scenarios/driver.ts";
import { fixtureDriver } from "./driver.ts";
import { clean, launch, serve, visit } from "./serve.ts";
import type { Served, Visit } from "./serve.ts";

// User Story 4's browser scenarios for `ocelle-action-row` on the strict-CSP fixture with the built browser build (012
// research.md R-11; tasks.md T051): every shared body of scenarios/action-row.ts on its own `action-row.html` page,
// which loads the browser build (it defines `ocelle-action-row` and `ocelle-icon`), with axe-core's `axe.min.js` served
// same-origin as `axe.js`; each test asserts zero CSP violations, no request outside the allowed list, no failed
// request and no console message or uncaught error on the page, beside the scenario's outcome.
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

describe("ocelle-action-row on the strict-CSP fixture with the browser build (US4)", { timeout: 120_000 }, () => {
  it.each(actionRowScenarios)("$name", async ({ run, expected }) => {
    if (browser === undefined || served === undefined) throw new Error("the suite did not start");
    const page = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js"]);
    const observed = await run(fixtureDriver(page.page, page.log));
    expect({ observed, recorded: await page.finish() }).toEqual({ observed: expected, recorded: clean });
  });
});

// User Story 5 (tasks.md T062): the shared bodies of scenarios/row-states.ts on the built browser build, and its link-row
// bodies on real navigation (the fixture's `link-target.html` allowed, as for the button's link navigation bodies).
describe("ocelle-action-row's states and card layout on the strict-CSP fixture with the browser build (US5)", { timeout: 120_000 }, () => {
  it.each(rowStateScenarios)("$name", async ({ run, expected }) => {
    if (browser === undefined || served === undefined) throw new Error("the suite did not start");
    const page = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js"]);
    const observed = await run(fixtureDriver(page.page, page.log));
    expect({ observed, recorded: await page.finish() }).toEqual({ observed: expected, recorded: clean });
  });
});

/** The longest wait, in milliseconds, for an action to navigate the page or open a tab before it counts as neither. */
const quiet = 1500;

/**
 * The fixture's real navigation (scenarios/link.ts `Navigation`), as test/browser/button.test.ts implements it for
 * `action-row.html`: the page's URL, the tabs its context opened and the server's visits of `link-target.html`.
 */
function navigation(opened: Visit, at: Served, origin: string): Navigation {
  const start = `${origin}/action-row.html`;
  let visits = at.visits().length;
  let tabs = opened.tabs.length;
  const path = (url: string): string => (url.startsWith(`${origin}/`) ? url.slice(origin.length + 1) : url);
  return {
    outcome: async (): Promise<Outcome> => {
      const deadline = Date.now() + quiet;
      while (Date.now() < deadline && opened.page.url() === start && opened.tabs.length === tabs && at.visits().length === visits) await new Promise((resolve) => setTimeout(resolve, 50));
      // A navigation, a tab or a download has started (or none came): give it time to finish, so its visit is counted.
      await new Promise((resolve) => setTimeout(resolve, 300));
      await opened.page.waitForLoadState("load");
      const added = opened.tabs.slice(tabs);
      for (const tab of added) await tab.waitForLoadState("load");
      const outcome: Outcome = { page: path(opened.page.url()), tabs: added.map((tab) => path(tab.url())), visits: at.visits().length - visits };
      for (const tab of added) await tab.close();
      if (opened.page.url() !== start) await opened.page.goto(start, { waitUntil: "load" });
      visits = at.visits().length;
      tabs = opened.tabs.length;
      return outcome;
    },
  };
}

describe("ocelle-action-row's link navigation on the strict-CSP fixture with the browser build (US5-1, US5-2, US5-6)", { timeout: 120_000 }, () => {
  it.each(rowStateNavigationScenarios)("$name", async ({ run, expected }) => {
    if (browser === undefined || served === undefined) throw new Error("the suite did not start");
    const page = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js", "link-target.html"]);
    const observed = await run(fixtureDriver(page.page, page.log), navigation(page, served, served.origin));
    expect({ observed, recorded: await page.finish() }).toEqual({ observed: expected, recorded: clean });
  });
});

const rowControl = '[part="control"]';
const rowActivate = "ocelle-action-row-activate";
const leadingIcon = '<svg id="r-icon" slot="icon" viewBox="0 0 24 24" fill="currentColor"><title>Folder</title><path d="M2 5h7l2 2h11v12H2z"/></svg>';
const trailingIcon = '<svg slot="trailing" viewBox="0 0 24 24" fill="currentColor"><title>Arrow</title><path d="M4 10h10V6l6 6-6 6v-4H4z"/></svg>';
const supportingText = '<span id="r-details" slot="description">Due Friday</span>';
const rowModes = [
  { role: "button", tag: "button", href: "", key: "Space" },
  { role: "link", tag: "a", href: ' href="#destination"', key: "Enter" },
] as const;

async function rowName(driver: Driver, id = "r"): Promise<{ role: string; name: string; description: string }> {
  const { role, name, description } = await driver.axState(id, rowControl);
  return { role, name, description };
}

interface NativeClick {
  readonly tag: string;
  readonly trusted: boolean;
}

type RowClickWindow = Window & { ocelleRowClicks?: NativeClick[] };

describe("decorative artwork in the packaged action row (#69)", { timeout: 120_000 }, () => {
  it.each(rowModes)("keeps the $role name independent of the icon and preserves moved overrides", async ({ role, href }) => {
    if (browser === undefined || served === undefined) throw new Error("the suite did not start");
    const opened = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js"]);
    const driver = fixtureDriver(opened.page, opened.log);
    const title = "Open project";
    const row = `<ocelle-action-row id="r"${href}`;
    await driver.mount(`<span id="host-name" hidden>Referenced name</span><span id="host-details" hidden>Referenced description</span>${row} title="Project details">${title}${supportingText}</ocelle-action-row>`);
    const initial = await rowName(driver);
    await driver.setProperty("r", "innerHTML", `${leadingIcon}${title}${supportingText}${trailingIcon}`);
    const decorated = await rowName(driver);

    await driver.setAttribute("r", "label", "Configured name");
    await driver.setAttribute("r", "aria-label", "Host label");
    await driver.setAttribute("r", "aria-labelledby", "host-name");
    await driver.setAttribute("r", "aria-describedby", "host-details");
    const referenced = await rowName(driver);
    await driver.setAttribute("r", "aria-labelledby", null);
    await driver.setAttribute("r", "aria-describedby", null);
    const afterRemoval = await rowName(driver);
    await driver.morph("r", `${row} label="Configured name"></ocelle-action-row>`);
    const afterOmission = await rowName(driver);
    await driver.setAttribute("r", "aria-labelledby", "");
    await driver.setAttribute("r", "aria-describedby", " ");
    const afterClearingReferences = await rowName(driver);
    await driver.setAttribute("r", "aria-label", "");
    const configured = await rowName(driver);
    await driver.setAttribute("r", "label", null);
    const restored = await rowName(driver);

    await driver.setProperty("r", "innerHTML", title);
    const tooltip = await rowName(driver);
    await driver.setAttribute("r", "title", "");
    const afterClearingTooltip = await rowName(driver);
    const recorded = await opened.finish();
    const fallback = { role, name: title, description: "Due Friday" };
    const explicit = { role, name: "Referenced name", description: "Referenced description" };
    expect({ initial, referenced, afterRemoval, afterOmission, afterClearingReferences, configured, tooltip, afterClearingTooltip, recorded }).toEqual({
      initial: fallback,
      referenced: explicit,
      afterRemoval: explicit,
      afterOmission: explicit,
      afterClearingReferences: { role, name: "Host label", description: "Due Friday" },
      configured: { role, name: "Configured name", description: "Due Friday" },
      tooltip: { role, name: title, description: "Project details" },
      afterClearingTooltip: { role, name: title, description: "" },
      recorded: clean,
    });
    expect({ decorated, restored }, "slotted artwork never participates in the computed fallback name").toEqual({ decorated: fallback, restored: fallback });
  });

  it.each(rowModes)("has no accessible images for the $role's leading or trailing artwork", async ({ role, href }) => {
    if (browser === undefined || served === undefined) throw new Error("the suite did not start");
    const opened = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js"]);
    const driver = fixtureDriver(opened.page, opened.log);
    await driver.mount(`<ocelle-action-row id="r"${href}>${leadingIcon}Open project${supportingText}${trailingIcon}</ocelle-action-row>`);
    const tree = await driver.axSubtree("r");
    const controls = tree.filter((node) => node.role === "button" || node.role === "link").map((node) => node.role);
    const images = tree.filter((node) => node.role === "image").map((node) => node.name);
    expect({ controls, recorded: await opened.finish() }).toEqual({ controls: [role], recorded: clean });
    expect(images, "decorative SVGs are absent from the actual accessibility subtree").toEqual([]);
  });

  it.each(rowModes)("keeps a one-character $role title accessible and preserves the styled whole-row control", async ({ role, tag, href, key }) => {
    if (browser === undefined || served === undefined) throw new Error("the suite did not start");
    const opened = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js"]);
    const driver = fixtureDriver(opened.page, opened.log);
    const content = `<span id="r-title">S</span>${supportingText}`;
    const colour = "rgb(17, 91, 147)";
    const iconSize = 26;
    await driver.mount(`<ocelle-action-row id="r" row-id="report"${href}>${content}</ocelle-action-row>`);
    await driver.rules(`#r::part(control) { color: ${colour}; --ocelle-icon-size: ${String(iconSize)}px; }`);
    const readAxe = async (): Promise<string[]> =>
      (await driver.axe("r"))
        .filter(({ id, impact }) => id === "label-content-name-mismatch" || impact === "serious" || impact === "critical")
        .map(({ id, kind }) => `${kind} ${id}`);
    const before = await rowName(driver);
    const beforeAxe = await readAxe();
    await driver.setProperty("r", "innerHTML", `${leadingIcon}${content}${trailingIcon}`);
    const withIcon = await rowName(driver);
    const withIconAxe = await readAxe();
    const { width, height } = await driver.box("r-icon");
    const styles = { title: await driver.computed("r-title", "color"), icon: await driver.computed("r-icon", "color"), width, height };

    await opened.page.locator("#r").locator(rowControl).evaluate((native) => {
      const clicks: NativeClick[] = [];
      (window as RowClickWindow).ocelleRowClicks = clicks;
      native.addEventListener("click", (event) => {
        clicks.push({ tag: native.localName, trusted: event.isTrusted });
      });
    });
    await driver.events("r", [rowActivate]);
    const readActivation = async () => ({
      clicks: await opened.page.evaluate(() => (window as RowClickWindow).ocelleRowClicks?.splice(0) ?? []),
      details: (await driver.takeEvents()).filter((event) => event.at === "ocelle-action-row#r").map((event) => event.detail),
    });
    const pointer = [];
    for (const target of ["r-icon", "r-title", "r-details"]) {
      await driver.preventNext(rowActivate);
      await driver.click(target);
      pointer.push(await readActivation());
    }
    await driver.focus("r");
    await driver.preventNext(rowActivate);
    await driver.press(key);
    const keyboard = await readActivation();

    await driver.setProperty("r", "innerHTML", content);
    const after = await rowName(driver);
    const afterAxe = await readAxe();
    const recorded = await opened.finish();
    const activation = { clicks: [{ tag, trusted: true }], details: [{ rowId: "report" }] };
    expect({ beforeAxe, withIconAxe, afterAxe, styles, pointer, keyboard, recorded }).toEqual({
      beforeAxe: [],
      withIconAxe: [],
      afterAxe: [],
      styles: { title: colour, icon: colour, width: iconSize, height: iconSize },
      pointer: [activation, activation, activation],
      keyboard: activation,
      recorded: clean,
    });
    const fallback = { role, name: "S", description: "Due Friday" };
    expect({ before, withIcon, after }, "the one-character title remains the name through icon insertion and removal").toEqual({
      before: fallback,
      withIcon: fallback,
      after: fallback,
    });

    const named = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js"]);
    const namedDriver = fixtureDriver(named.page, named.log);
    await namedDriver.mount(
      `<ocelle-action-row id="r"${href}><ocelle-icon slot="icon" name="folder" label="Folder"></ocelle-icon>Open project</ocelle-action-row>` +
      `<ocelle-action-row id="property-row"${href}><ocelle-icon id="property-icon" slot="icon" name="folder"></ocelle-icon>Open project</ocelle-action-row>`,
    );
    const readAccessibility = async (id: string) => ({
      ...(await rowName(namedDriver, id)),
      images: (await namedDriver.axSubtree(id)).filter((node) => node.role === "image").map((node) => node.name),
    });
    const declarative = await readAccessibility("r");
    const beforeProperty = await readAccessibility("property-row");
    await namedDriver.setProperty("property-icon", "label", "Archive");
    const propertyOnly = await readAccessibility("property-row");
    const propertyLabelAttribute = await namedDriver.attribute("property-icon", "label");
    const rowTitle = { role, name: "Open project", description: "", images: [] };
    expect({ declarative, beforeProperty, propertyOnly, propertyLabelAttribute, recorded: await named.finish() }, "declarative and property-only ocelle-icon labels stay out of the packaged row's name").toEqual({
      declarative: rowTitle,
      beforeProperty: rowTitle,
      propertyOnly: rowTitle,
      propertyLabelAttribute: null,
      recorded: clean,
    });
  });
});

function recordRow(id: string, attributes = 'href="link-target.html"', long = false): string {
  const title = long ? "InspectionRecordsAndSupportingEvidence".repeat(3) : "Equipment record";
  const details = long ? "Calibration covers the pump, cable, gauge and safety enclosure." : "Checked yesterday";
  const end = long ? "WarehouseReferenceAndCalibrationLog".repeat(3) : "Bay 4";
  return `<ocelle-action-row id="${id}" row-id="${id}" layout="record" ${attributes}><span id="${id}-title">${title}</span>`
    + `<span id="${id}-details" slot="description">${details}</span><span id="${id}-end" slot="trailing-text">${end}</span></ocelle-action-row>`;
}

async function openRecordFixture() {
  if (browser === undefined || served === undefined) throw new Error("the suite did not start");
  const opened = await visit(browser, served.origin, "action-row.html", ["ocelle-elements.js", "axe.js", "link-target.html"]);
  return { opened, driver: fixtureDriver(opened.page, opened.log), outcomes: navigation(opened, served, served.origin) };
}

async function canceledActivation(driver: Driver, id: string, act: () => Promise<void>) {
  await driver.events(id, ["click", rowActivate]);
  await driver.preventNext(rowActivate);
  await act();
  const events = (await driver.takeEvents()).filter((event) => event.at === `ocelle-action-row#${id}`);
  return {
    clicks: events.filter((event) => event.type === "click").map((event) => event.isTrusted),
    requests: events.filter((event) => event.type === rowActivate).map((event) => event.detail),
  };
}

const recordDescriptions = [
  { route: "supporting metadata and end text", attributes: "", content: 'Equipment record<span slot="description">Calibrated</span><span slot="trailing-text">Bay 4</span>', name: "Equipment record", base: "Calibrated Bay 4", title: "" },
  { route: "explicit host description", attributes: 'aria-describedby="host-details" title="Fixture tooltip"', content: 'Equipment record<span slot="description">Calibrated</span><span slot="trailing-text">Bay 4</span>', name: "Equipment record", base: "Maintenance schedule", title: "Fixture tooltip" },
  { route: "native tooltip description", attributes: 'title="Calibration history"', content: "Equipment record", name: "Equipment record", base: "Calibration history", title: "Calibration history" },
  { route: "native title used for the name", attributes: 'title="Equipment record"', content: "", name: "Equipment record", base: "", title: "Equipment record" },
  { route: "no baseline description", attributes: "", content: "Equipment record", name: "Equipment record", base: "", title: "" },
] as const;

describe("record links on the packaged strict-CSP fixture", { timeout: 120_000 }, () => {
  it("uses one native anchor for Enter and the title, metadata and rendered end text", async () => {
    const { opened, driver, outcomes } = await openRecordFixture();
    const available = recordRow("record", 'href="link-target.html" busy');
    await driver.mount(available + recordRow("disabled", 'href="link-target.html" busy unavailable') + recordRow("invalid", 'href="  "') + recordRow("missing", ""));
    const record = opened.page.locator("#record");
    const control = record.locator(rowControl);
    expect(await record.locator("a, button").count(), "one native control in the row").toBe(1);
    expect(await control.evaluate((element) => ({ tag: element.localName, href: element.getAttribute("href") }))).toEqual({ tag: "a", href: "link-target.html" });
    expect(await driver.tabOrder()).toEqual([["ocelle-action-row#record", "a"], ["ocelle-action-row#disabled", "a"], ["ocelle-action-row#invalid", "button"], ["ocelle-action-row#missing", "button"]]);
    const availableAX = await driver.axState("record", rowControl);
    const disabledAX = await driver.axState("disabled", rowControl);
    expect({ available: [availableAX.role, availableAX.busy, availableAX.disabled], unavailable: [disabledAX.role, disabledAX.busy, disabledAX.disabled, disabledAX.focusable] }).toEqual({
      available: ["link", true, false], unavailable: ["link", true, true, true],
    });
    expect(await opened.page.locator("#disabled").locator(rowControl).getAttribute("href")).toBeNull();
    for (const id of ["invalid", "missing"]) {
      expect(await rowName(driver, id)).toEqual({ role: "button", name: "Equipment record", description: "Checked yesterday" });
      expect((await driver.box(`${id}-end`)).width, "link-only end text stays out of fallback buttons").toBe(0);
    }
    await driver.events("disabled", [rowActivate]);
    await driver.click("disabled-title", { force: true });
    await driver.focus("disabled");
    await driver.press("Enter");
    expect(await driver.takeEvents()).toEqual([]);
    expect(opened.page.url()).toMatch(/\/action-row\.html$/);

    await driver.focus("record");
    const activation = { clicks: [true], requests: [{ rowId: "record" }] };
    expect(await canceledActivation(driver, "record", () => driver.press("Enter"))).toEqual(activation);
    for (const id of ["record-title", "record-details"]) {
      expect(await canceledActivation(driver, "record", () => driver.click(id))).toEqual(activation);
    }
    expect(opened.page.url(), "canceled native actions stay on the fixture").toMatch(/\/action-row\.html$/);
    for (const options of [{ modifiers: ["Control"] }, { button: "middle" }] as const) {
      await driver.click("record-details", options);
      expect(await outcomes.outcome(), "modified and middle clicks use native new-tab navigation").toEqual({ page: "action-row.html", tabs: ["link-target.html"], visits: 1 });
      expect((await driver.takeEvents()).filter((event) => event.type === rowActivate), "native new-tab gestures do not dispatch the row request").toEqual([]);
    }
    await driver.focus("record");
    await driver.press("Enter");
    expect(await outcomes.outcome(), "Enter follows the actual destination in this tab").toEqual({ page: "link-target.html", tabs: [], visits: 1 });

    await driver.mount(available);
    const end = await driver.box("record-end");
    expect(end.width * end.height, "plain end text has a rendered target inside the record link").toBeGreaterThan(0);
    expect(await canceledActivation(driver, "record", () => driver.click("record-end")), "the rendered end text delivers one native link click").toEqual(activation);
    await driver.click("record-end");
    expect(await outcomes.outcome(), "clicking the end text follows the same destination").toEqual({ page: "link-target.html", tabs: [], visits: 1 });
    expect(await opened.finish()).toEqual(clean);
  });

  it.each(recordDescriptions)("preserves $route and focus through unread updates", async ({ attributes, content, name, base, title }) => {
    const { opened, driver } = await openRecordFixture();
    await driver.mount(`<span hidden id="host-details">Maintenance schedule</span><ocelle-action-row id="r" layout="record" href="link-target.html" current="page" ${attributes}>${content}</ocelle-action-row>`);
    const control = opened.page.locator("#r").locator(rowControl);
    await driver.focus("r");
    const native = await control.elementHandle();
    const observations = [];
    for (const unread of [null, "Non lu", "À consulter", "  ", null]) {
      await driver.setAttribute("r", "unread-label", unread);
      observations.push({
        ...(await rowName(driver)),
        focused: await control.evaluate((element, before) => {
          const root = element.getRootNode();
          return element === before && root instanceof ShadowRoot && root.activeElement === element;
        }, native),
        title: await control.evaluate((element) => element.getAttribute("title") ?? ""),
        current: await control.getAttribute("aria-current"),
      });
    }
    expect({ observations, recorded: await opened.finish() }, "unread updates compose the computed description on the same focused native anchor").toEqual({
      observations: ["", "Non lu", "À consulter", "", ""].map((unread) => ({
        role: "link", name, description: [base, unread].filter(Boolean).join(" "), focused: true, title, current: "page",
      })),
      recorded: clean,
    });
  });

  it.each(["ltr", "rtl"] as const)("keeps %s record text and the full native hit region usable at 320px and double text size", async (direction) => {
    const { opened, driver } = await openRecordFixture();
    await driver.mount(`<div id="records" dir="${direction}">${recordRow("short", 'href="link-target.html" current="page"')}${recordRow("long", 'href="link-target.html"', true)}<span id="target-size"></span></div>`);
    await driver.rules("body { margin: 0; } #records { display: grid; grid-template-columns: minmax(0, 1fr); } #target-size { display: block; inline-size: var(--ocelle-target-min); block-size: var(--ocelle-target-min); }");
    const measure = async (id: string) => {
      const box = await driver.box(id, ".hit");
      const [heading, metadata, trailing] = await Promise.all([driver.box(`${id}-title`), driver.box(`${id}-details`), driver.box(`${id}-end`)]);
      return { box, heading, metadata, trailing };
    };
    const wide = await measure("short");
    const mark = await driver.box("short", ".bar");
    const inlinePadding = Number.parseFloat(await driver.computed("short", "padding-inline-end", ".layout"));
    const before = await driver.box("short-title");
    const font = await driver.computed("short-title", "font-size");
    await driver.viewport(320, 900);
    const standard = await Promise.all([measure("short"), measure("long")]);
    const standardWidth = await opened.page.evaluate(() => document.documentElement.scrollWidth);
    const standardMinimum = await driver.box("target-size");
    await driver.rules("html { font-size: 200%; }");
    const minimum = await driver.box("target-size");
    const short = await measure("short");
    const long = await measure("long");
    await opened.page.keyboard.press("Tab");
    const active = await driver.activeInner("short");
    const outline = await driver.computed("short", "outline-style", ".hit");
    const { x, y, width, height } = short.box;
    const point = [ [x + 4, y + height / 2], [x + width - 4, y + height / 2], [x + width / 2, y + 4], [x + width / 2, y + height - 4] ] as const;
    const edgeClicks = [];
    for (const [left, top] of point) {
      edgeClicks.push(await canceledActivation(driver, "short", () => opened.page.mouse.click(left, top)));
    }
    const renderedEnd = wide.trailing.width > 0 && wide.trailing.height > 0;
    const inlineEndGap = direction === "ltr"
      ? wide.box.x + wide.box.width - (wide.trailing.x + wide.trailing.width)
      : wide.trailing.x - wide.box.x;
    const endAligned = inlineEndGap >= -0.5 && inlineEndGap <= inlinePadding + 1;
    const startMarked = mark.width > 0 && mark.height > 0
      && (direction === "ltr" ? mark.x < wide.box.x + wide.box.width / 2 : mark.x > wide.box.x + wide.box.width / 2);
    expect({ renderedEnd, endAligned, startMarked }, "end text and current rule sit at opposite logical edges with real rendered bounds").toEqual({ renderedEnd: true, endAligned: true, startMarked: true });
    expect(Number.parseFloat(await driver.computed("short-title", "font-size"))).toBeCloseTo(2 * Number.parseFloat(font), 1);
    const overlap = (left: typeof short.box, right: typeof short.box) =>
      Math.min(left.x + left.width, right.x + right.width) - Math.max(left.x, right.x) > 0.5
      && Math.min(left.y + left.height, right.y + right.height) - Math.max(left.y, right.y) > 0.5;
    for (const [bounds, target] of [[standard[0], standardMinimum], [standard[1], standardMinimum], [short, minimum], [long, minimum]] as const) {
      const { box, heading, metadata, trailing } = bounds;
      expect([box.width >= target.width, box.height >= target.height]).toEqual([true, true]);
      expect([overlap(heading, metadata), overlap(heading, trailing), overlap(metadata, trailing)]).toEqual([false, false, false]);
      expect([heading, metadata, trailing].every((part) => part.width > 0 && part.height > 0 && part.x >= box.x - 0.5 && part.x + part.width <= box.x + box.width + 0.5)).toBe(true);
    }
    expect(long.heading.height, "long title wraps at doubled text size").toBeGreaterThan(before.height * 2);
    expect(long.box.y, "the adjoining rows stack without overlap or a gap").toBeCloseTo(short.box.y + short.box.height, 0);
    expect(Number.parseFloat(await driver.computed("short", "border-block-end-width", ".hit"))).toBe(Number.parseFloat(await driver.computed("short", "--ocelle-border-width")));
    expect([standardWidth, await opened.page.evaluate(() => document.documentElement.scrollWidth)]).toEqual([320, 320]);
    expect({ active, outline, edgeClicks, recorded: await opened.finish() }).toEqual({
      active: "a", outline: "solid",
      edgeClicks: point.map(() => ({ clicks: [true], requests: [{ rowId: "short" }] })),
      recorded: clean,
    });
  });

  it.each(["light", "dark"] as const)("shares the %s hover tint and only emphasizes the current title", async (theme) => {
    const { opened, driver } = await openRecordFixture();
    await driver.mount(recordRow("ordinary") + recordRow("current-record", 'href="link-target.html" current="page" unread-label="Non lu"') + '<p id="away">Away</p>');
    await driver.theme(theme);
    await driver.hover("away");
    const shade = async (token: string) => driver.resolveColour((await driver.computed("current-record", token)).trim());
    const [sheet, hover, inkSoft, current] = await Promise.all(["--ocelle-color-sheet", "--ocelle-color-hover-bg", "--ocelle-color-ink-soft", "--ocelle-color-current"].map(shade));
    const paint = async (id: string) => ({
      fill: await driver.computed(id, "background-color", ".hit"),
      weights: await Promise.all(["title", "details", "end"].map((part) => driver.computed(`${id}-${part}`, "font-weight"))),
      metadata: await driver.computed(`${id}-details`, "color"),
    });
    const normal = await paint("ordinary");
    const resting = await paint("current-record");
    const restingMarker = await driver.computed("current-record", "background-color", ".bar");
    await driver.hover("ordinary");
    const normalHover = await paint("ordinary");
    await driver.hover("current-record");
    const currentHover = await paint("current-record");
    const hoverMarker = await driver.computed("current-record", "background-color", ".bar");
    expect([normal.fill, resting.fill, normalHover.fill, currentHover.fill], "available current and ordinary rows share the resting and real hover fills").toEqual([sheet, sheet, hover, hover]);
    expect([restingMarker, hoverMarker, normal.metadata, resting.metadata]).toEqual([current, current, inkSoft, inkSoft]);
    const [normalTitle, ...normalSupporting] = normal.weights;
    const [currentTitle, ...currentSupporting] = resting.weights;
    expect(Number(currentTitle)).toBeGreaterThan(Number(normalTitle));
    expect(currentSupporting).toEqual(normalSupporting);
    expect(currentHover.weights).toEqual(resting.weights);
    expect(await opened.finish()).toEqual(clean);
  });

  it("keeps a separate forced-colors hover cue, keyboard outline and unread mark on current records", async () => {
    const { opened, driver } = await openRecordFixture();
    await driver.mount(recordRow("ordinary") + recordRow("current-record", 'href="link-target.html" current="page" unread-label="Non lu"') + '<p id="away">Away</p>');
    await driver.forcedColors("active");
    const highlight = await driver.resolveColour("Highlight");
    const dashed = (id: string) => opened.page.locator(`#${id}`).evaluate((host, color) =>
      [...host.shadowRoot?.querySelectorAll("*") ?? []].some((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 && [null, "::before", "::after"].some((part) => {
          const style = getComputedStyle(element, part);
          if (part !== null && (style.content === "none" || style.content === "normal")) return false;
          return (style.outlineStyle === "dashed" && style.outlineColor === color && Number.parseFloat(style.outlineWidth) > 0)
            || (style.borderTopStyle === "dashed" && style.borderTopColor === color && Number.parseFloat(style.borderTopWidth) > 0);
        });
      }), highlight);
    await driver.hover("away");
    const resting = [await dashed("ordinary"), await dashed("current-record")];
    const hovered = [];
    for (const id of ["ordinary", "current-record"]) {
      await opened.page.keyboard.press("Tab");
      await driver.hover(id);
      hovered.push({
        focused: await driver.activeInner(id),
        solid: await driver.computed(id, "outline-style", ".hit"),
        color: await driver.computed(id, "outline-color", ".hit"),
        dashed: await dashed(id),
      });
    }
    const marked = await driver.pixels("current-record");
    const current = await driver.computed("current-record", "background-color", ".bar");
    await driver.setAttribute("current-record", "unread-label", " ");
    const unmarked = await driver.pixels("current-record");
    const markChangesPaint = marked.width === unmarked.width && marked.height === unmarked.height && Array.from(marked.data).some((value, index) => value !== unmarked.data[index]);
    const currentAfter = await driver.computed("current-record", "background-color", ".bar");
    const focusAfter = await driver.activeInner("current-record");
    const cue = { focused: "a", solid: "solid", color: highlight, dashed: true };
    expect({ resting, hovered, current, currentAfter, focusAfter, markChangesPaint, recorded: await opened.finish() }, "the real pointer hover and focused anchor paint distinct cues, and unread changes paint without replacing current").toEqual({
      resting: [false, false], hovered: [cue, cue], current: highlight, currentAfter: highlight, focusAfter: "a", markChangesPaint: true, recorded: clean,
    });
  });
});
