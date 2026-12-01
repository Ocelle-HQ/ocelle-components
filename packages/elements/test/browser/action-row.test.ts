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
