import { afterEach, describe, expect, it, vi } from "vitest";
import { commands } from "vitest/browser";
import "./ocelle-action-row.ts";
import "../../atoms/ocelle-icon/ocelle-icon.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";
import { actionRowScenarios } from "../../../../test/scenarios/action-row.ts";
import { rowStateScenarios, rowStateSinkScenarios } from "../../../../test/scenarios/row-states.ts";

// User Story 4's browser scenarios for `ocelle-action-row`, in process on the element source (012 research.md R-11;
// tasks.md T051): the shared bodies of scenarios/action-row.ts on the in-process driver, light and dark, forced colours
// and right to left as each body sets them, with axe on each body's page; the same bodies run on the built browser
// build on the strict-CSP fixture in test/browser/action-row.test.ts. `ocelle-icon` is imported for the bodies that
// slot one. Forced colours are reset after each test (in-process tests share one page).
const driver = inProcessDriver();

afterEach(async () => {
  await commands.emulateForcedColors("none");
  await commands.emulateReducedMotion("no-preference");
});

describe("ocelle-action-row, in process (US4)", { timeout: 60_000 }, () => {
  it.each(actionRowScenarios)("$name", async ({ run, expected }) => {
    expect(await run(driver)).toEqual(expected);
  });
});

// User Story 5 (tasks.md T062): the shared bodies of scenarios/row-states.ts (the row's states and the card layout),
// and its in-process link-row bodies on the navigation sink's records.
describe("ocelle-action-row's states and card layout, in process (US5)", { timeout: 60_000 }, () => {
  it.each([...rowStateScenarios, ...rowStateSinkScenarios])("$name", async ({ run, expected }) => {
    expect(await run(driver)).toEqual(expected);
  });
});

/** The row with the properties of data-model.md § `ocelle-action-row` that phase 5 gives it, typed here so the test reads them whatever the element declares. */
type Row = HTMLElementTagNameMap["ocelle-action-row"] & {
  rowId?: string | undefined;
  label?: string | undefined;
  layout?: string | undefined;
  presentation?: string | undefined;
  ground?: string | undefined;
  href?: string | undefined;
  target?: string | undefined;
  rel?: string | undefined;
  busy?: boolean;
  current?: string | undefined;
  unavailable?: boolean;
};

function created(): Row {
  const host = document.createElement("ocelle-action-row") as Row;
  host.textContent = "Mission 42";
  document.body.append(host);
  return host;
}

/** The inner control of a row: its local name and the attributes the link tests read, absent ones left out. */
function inner(host: Row): Record<string, string> {
  const found = host.shadowRoot?.querySelector('[part="control"]');
  if (found === null || found === undefined) return { tag: "none" };
  return Object.fromEntries([["tag", found.localName], ...["type", "href", "target", "rel", "aria-busy"].flatMap((name) => (found.hasAttribute(name) ? [[name, found.getAttribute(name) ?? ""] as const] : []))]);
}

// The reflected properties (data-model.md § `ocelle-action-row`; FR-030; tasks.md T056): `rowId` (`row-id`),
// `layout`, `presentation`, `ground`, `href`, `target`, `rel` and `busy` reflect a property set from script to the
// attribute and read the attribute back; `label` is not reflected. In process only: the scenarios set attributes.
describe("ocelle-action-row's reflected properties", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("reflects rowId as row-id, layout, presentation, ground, href, target, rel and busy set as properties, and not label; removes busy when set false and the strings when set to undefined", async () => {
    const host = created();
    await host.updateComplete;
    const initial = { busy: host.busy, attribute: host.hasAttribute("busy") };
    Object.assign(host, { rowId: "m-42", layout: "card", presentation: "flush", ground: "chrome", href: "/missions/42", target: "_self", rel: "next", busy: true, label: "Open mission 42" });
    await host.updateComplete;
    const names = ["row-id", "layout", "presentation", "ground", "href", "target", "rel", "busy", "label"];
    const set = Object.fromEntries(names.map((name) => [name, host.getAttribute(name)]));
    Object.assign(host, { rowId: undefined, layout: undefined, presentation: undefined, ground: undefined, href: undefined, target: undefined, rel: undefined, busy: false });
    await host.updateComplete;
    expect({ initial, set, cleared: names.map((name) => host.hasAttribute(name)) }).toEqual({
      initial: { busy: false, attribute: false },
      set: { "row-id": "m-42", layout: "card", presentation: "flush", ground: "chrome", href: "/missions/42", target: "_self", rel: "next", busy: "", label: null },
      cleared: [false, false, false, false, false, false, false, false, false],
    });
  });

  it("reads row-id, layout, presentation, ground, href, target and rel as strings, busy as a boolean and label from its attribute", async () => {
    document.body.innerHTML = '<ocelle-action-row row-id="m-1" layout="card" presentation="flush" ground="state" href="/a" target="_blank" rel="nofollow" busy label="Open">A</ocelle-action-row><ocelle-action-row>B</ocelle-action-row>';
    const [on, off] = [...document.querySelectorAll("ocelle-action-row")] as Row[];
    await on?.updateComplete;
    await off?.updateComplete;
    expect({
      on: { rowId: on?.rowId, layout: on?.layout, presentation: on?.presentation, ground: on?.ground, href: on?.href, target: on?.target, rel: on?.rel, busy: on?.busy, label: on?.label },
      off: { rowId: off?.rowId, busy: off?.busy, label: off?.label },
    }).toEqual({
      on: { rowId: "m-1", layout: "card", presentation: "flush", ground: "state", href: "/a", target: "_blank", rel: "nofollow", busy: true, label: "Open" },
      off: { rowId: undefined, busy: false, label: undefined },
    });
  });
});

// Link mode (FR-002, FR-021, FR-030; data-model.md § Shared: the control; tasks.md T056): a row with an `href` that
// parses as a URL and is not a `javascript:` URL renders an inner `<a>` with the `href` as written, its `target` and
// `rel`, and `rel="noopener"` for `target="_blank"` without `rel`; otherwise an inner `<button type="button">` with
// none of them. In process only: the fixture's link bodies are phase 6's (US5-1, US5-2).
// User Story 5's reflected properties (data-model.md § `ocelle-action-row`; FR-030, FR-037, FR-039; tasks.md T062):
// `current` reflects as written and `unavailable` as a boolean, false by default; the inner control follows each.
describe("ocelle-action-row's reflected current and unavailable properties", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("reflects current as written and unavailable as a boolean (false by default), each followed by the inner control, and removes them when set to undefined and false", async () => {
    const host = created();
    await host.updateComplete;
    const initial = { unavailable: host.unavailable, attribute: host.hasAttribute("unavailable") };
    Object.assign(host, { current: "page", unavailable: true });
    await host.updateComplete;
    const control = (): Element | null | undefined => host.shadowRoot?.querySelector('[part="control"]');
    const set = { current: host.getAttribute("current"), unavailable: host.getAttribute("unavailable"), ariaCurrent: control()?.getAttribute("aria-current") ?? null, ariaDisabled: control()?.getAttribute("aria-disabled") ?? null };
    Object.assign(host, { current: undefined, unavailable: false });
    await host.updateComplete;
    const cleared = { current: host.hasAttribute("current"), unavailable: host.hasAttribute("unavailable"), ariaCurrent: control()?.hasAttribute("aria-current"), ariaDisabled: control()?.hasAttribute("aria-disabled") };
    document.body.innerHTML = '<ocelle-action-row current="true" unavailable>A</ocelle-action-row>';
    const parsed = document.querySelector("ocelle-action-row") as Row;
    await parsed.updateComplete;
    expect({ initial, set, cleared, parsed: { current: parsed.current, unavailable: parsed.unavailable } }).toEqual({
      initial: { unavailable: false, attribute: false },
      set: { current: "page", unavailable: "", ariaCurrent: "page", ariaDisabled: "true" },
      cleared: { current: false, unavailable: false, ariaCurrent: false, ariaDisabled: false },
      parsed: { current: "true", unavailable: true },
    });
  });
});

describe("ocelle-action-row's link mode", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders an inner <a> with href, target and rel in link mode, noopener for _blank without rel, and an inner <button> with none of them otherwise", async () => {
    document.body.innerHTML =
      '<ocelle-action-row id="a" href="/missions/42" target="_self" rel="next">A</ocelle-action-row>' +
      '<ocelle-action-row id="b" href="/missions/42" target="_blank">B</ocelle-action-row>' +
      '<ocelle-action-row id="c" href="/missions/42" target="_blank" rel="nofollow">C</ocelle-action-row>' +
      '<ocelle-action-row id="j" href="javascript:alert(1)" target="_blank">J</ocelle-action-row>' +
      '<ocelle-action-row id="e" href="  " rel="next">E</ocelle-action-row>' +
      '<ocelle-action-row id="n">N</ocelle-action-row>';
    const hosts = [...document.querySelectorAll("ocelle-action-row")] as Row[];
    await Promise.all(hosts.map((host) => host.updateComplete));
    expect(Object.fromEntries(hosts.map((host) => [host.id, inner(host)]))).toEqual({
      a: { tag: "a", href: "/missions/42", target: "_self", rel: "next" },
      b: { tag: "a", href: "/missions/42", target: "_blank", rel: "noopener" },
      c: { tag: "a", href: "/missions/42", target: "_blank", rel: "nofollow" },
      j: { tag: "button", type: "button" },
      e: { tag: "button", type: "button" },
      n: { tag: "button", type: "button" },
    });
  });

  it("follows an href set and removed later, and reports aria-busy on the inner link while busy", async () => {
    const host = created();
    await host.updateComplete;
    const before = inner(host);
    host.href = "/missions/42";
    host.busy = true;
    await host.updateComplete;
    const linked = inner(host);
    host.href = undefined;
    host.busy = false;
    await host.updateComplete;
    expect({ before, linked, after: inner(host) }).toEqual({ before: { tag: "button", type: "button" }, linked: { tag: "a", href: "/missions/42", "aria-busy": "true" }, after: { tag: "button", type: "button" } });
  });
});

// The host guard (FR-001; plan decision 23; src/shared/control.ts `guardHost`): a click dispatched on the host itself does
// not pass through the inner control, so the row stops it and dispatches no activate event, while its own `click()`
// passes through the inner control and activates it. In process only: the driver dispatches no synthetic event.
describe("ocelle-action-row's host guard", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("stops a click dispatched on the host (no activate event, no click at the document), and its click() activates it once", async () => {
    const host = created();
    await host.updateComplete;
    const seen: string[] = [];
    const record = (event: Event): void => {
      seen.push(event.type);
    };
    document.addEventListener("click", record);
    document.addEventListener("ocelle-action-row-activate", record);
    host.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, cancelable: true }));
    const synthetic = [...seen];
    seen.length = 0;
    host.click();
    const clicked = [...seen].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    document.removeEventListener("click", record);
    document.removeEventListener("ocelle-action-row-activate", record);
    expect({ synthetic, clicked }).toEqual({ synthetic: [], clicked: ["click", "ocelle-action-row-activate"] });
  });
});

// Added after the mutation run of T059 (operator decision at phase 5, 2026-11-16, option (a); reviews/phase-5/notes.md):
// behaviours the scenarios left unasserted, one test per surviving behaviour. In process only: they read the inner
// control's attributes, change a text node's data, forward a slot through another shadow root and move a row between
// trees, none of which the driver does.

/** Waits for the row to render, then for a frame, and again, as the driver's settle does. */
async function settled(host: Row): Promise<void> {
  await host.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await host.updateComplete;
}

/** The page's element with `id`. */
function byId(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`no #${id}`);
  return found;
}

/** The inner control of a row. */
function controlOf(host: Element): Element {
  const found = host.shadowRoot?.querySelector('[part="control"]');
  if (found === null || found === undefined) throw new Error("no inner control");
  return found;
}

describe("ocelle-action-row's name and description sources, in process", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("leaves no empty ARIA attribute on the inner control: no aria-labelledby or aria-describedby without a reference or a texted slot, no aria-label for a whitespace label or beside a host aria-labelledby; and sets each when it has a source", async () => {
    document.body.innerHTML =
      '<p id="owner">Mission 42 by Ana</p>' +
      '<ocelle-action-row id="plain">Mission 42</ocelle-action-row>' +
      '<ocelle-action-row id="blank" label="   ">Mission 42</ocelle-action-row>' +
      '<ocelle-action-row id="both" aria-labelledby="owner" label="Open" aria-label="Open it">Mission 42</ocelle-action-row>' +
      '<ocelle-action-row id="described">Mission 42<span slot="description">Due Friday</span></ocelle-action-row>';
    for (const host of [...document.querySelectorAll("ocelle-action-row")] as Row[]) await settled(host);
    const attributes = (id: string): Record<string, string | null> => {
      const inner = controlOf(document.getElementById(id) as Element);
      return Object.fromEntries(["aria-label", "aria-labelledby", "aria-describedby"].map((name) => [name, inner.getAttribute(name)]));
    };
    expect({ plain: attributes("plain"), blank: attributes("blank"), both: attributes("both"), described: attributes("described") }).toEqual({
      plain: { "aria-label": null, "aria-labelledby": null, "aria-describedby": null },
      blank: { "aria-label": null, "aria-labelledby": null, "aria-describedby": null },
      both: { "aria-label": null, "aria-labelledby": "", "aria-describedby": null },
      described: { "aria-label": null, "aria-labelledby": null, "aria-describedby": "" },
    });
  });

  it("describes the row once text is written into the data of a slotted element's text node, which fires no slotchange and changes no child list", async () => {
    document.body.innerHTML = '<ocelle-action-row id="r">Mission 42<span slot="description"> </span></ocelle-action-row>';
    const host = document.getElementById("r") as Row;
    await settled(host);
    const before = controlOf(host).ariaDescribedByElements?.length ?? 0;
    const text = host.querySelector("span")?.firstChild as Text;
    text.data = "Due Friday";
    await settled(host);
    expect({ before, after: controlOf(host).ariaDescribedByElements?.map((element) => element.textContent) ?? null }).toEqual({ before: 0, after: ["Due Friday"] });
  });

  it("reads a description forwarded through another shadow root's slot (the flattened assignment)", async () => {
    document.body.innerHTML = '<div id="outer"><span id="due">Due Friday</span></div>';
    const outer = byId("outer");
    outer.attachShadow({ mode: "open" }).innerHTML = '<ocelle-action-row>Mission 42<slot slot="description"></slot></ocelle-action-row>';
    const host = outer.shadowRoot?.querySelector("ocelle-action-row") as Row;
    await settled(host);
    expect(controlOf(host).ariaDescribedByElements?.map((element) => element.id) ?? null).toEqual(["due"]);
  });

  it("resolves a moved aria-labelledby when it was moved before the row was connected, and again when the row is connected in another tree", async () => {
    document.body.innerHTML = '<p id="owner">Mission 42 by Ana</p><div id="other"></div>';
    const early = document.createElement("ocelle-action-row") as Row;
    early.textContent = "Mission 42";
    early.setAttribute("aria-labelledby", "owner");
    document.body.append(early);
    await settled(early);
    const connected = controlOf(early).ariaLabelledByElements?.map((element) => element.textContent) ?? null;
    const root = byId("other").attachShadow({ mode: "open" });
    root.innerHTML = '<p id="owner">Mission 42 by Ben</p>';
    root.append(early);
    await settled(early);
    expect({ connected, moved: controlOf(early).ariaLabelledByElements?.map((element) => element.textContent) ?? null }).toEqual({ connected: ["Mission 42 by Ana"], moved: ["Mission 42 by Ben"] });
  });
});

const rowModes = [
  { role: "button", destination: "", key: " " },
  { role: "link", destination: ' href="#project"', key: "Enter" },
] as const;

const folderIcon = '<svg id="folder-icon" slot="icon" viewBox="0 0 16 16"><title>Folder</title><path d="M2 2h12v12H2z"/></svg>';
const trailingIcon = '<svg slot="trailing" viewBox="0 0 16 16"><title>Arrow</title><path d="M2 2h12v12H2z"/></svg>';

async function rowAccessibility(id = "r") {
  const { role, name, description } = await driver.axState(id, '[part="control"]');
  const images = (await driver.axSubtree(id)).filter((node) => node.role === "image").map((node) => node.name);
  return { role, name, description, images };
}

describe("ocelle-action-row's decorative artwork, in process", () => {
  it.each(rowModes)("keeps titled SVGs out of the native $role's name and subtree while retaining keyboard activation", async ({ role, destination, key }) => {
    await driver.mount(
      `<ocelle-action-row id="r" row-id="project"${destination}>${folderIcon}Open project` +
      `<span slot="description">Due Friday</span>${trailingIcon}</ocelle-action-row>`,
    );
    const accessibility = await rowAccessibility();
    await driver.events("r", ["click", "ocelle-action-row-activate"]);
    await driver.focus("r");
    await driver.press(key);
    const events = (await driver.takeEvents()).filter((event) => event.at === "ocelle-action-row#r");
    expect({
      accessibility,
      clicks: events.filter((event) => event.type === "click").map((event) => event.isTrusted),
      activations: events.filter((event) => event.type === "ocelle-action-row-activate").map((event) => event.detail),
    }).toEqual({
      accessibility: { role, name: "Open project", description: "Due Friday", images: [] },
      clicks: [true],
      activations: [{ rowId: "project" }],
    });
  });

  it.each(rowModes)("preserves the $role's name and description precedence as the title and its decorative artwork change", async ({ role, destination }) => {
    await driver.mount(
      '<p id="owner">Project owner</p><p id="due">Review tomorrow</p>' +
      `<ocelle-action-row id="r"${destination} label="Open record" aria-label="Inspect project" aria-labelledby="owner" aria-describedby="due">` +
      `${folderIcon}<span id="row-title">Open project</span><span slot="description">Due Friday</span>${trailingIcon}</ocelle-action-row>`,
    );
    const references = await rowAccessibility();
    await driver.setAttribute("r", "aria-labelledby", " ");
    const hostLabel = await rowAccessibility();
    await driver.setAttribute("r", "aria-label", "");
    const configuredLabel = await rowAccessibility();
    await driver.batch([
      { op: "attribute", id: "r", name: "label", value: null },
      { op: "attribute", id: "r", name: "aria-describedby", value: "" },
    ]);
    const titleFallback = await rowAccessibility();
    await driver.batch([{ op: "text", id: "row-title", text: "S" }]);
    const changedTitle = await rowAccessibility();
    await driver.batch([{ op: "remove", id: "folder-icon" }]);
    const clearedIcon = await rowAccessibility();
    await driver.batch([{ op: "insert", container: "r", markup: folderIcon.replace("Folder", "Archive") }]);
    const reinsertedIcon = await rowAccessibility();

    expect({ references, hostLabel, configuredLabel, titleFallback, changedTitle, clearedIcon, reinsertedIcon }).toEqual({
      references: { role, name: "Project owner", description: "Review tomorrow", images: [] },
      hostLabel: { role, name: "Inspect project", description: "Review tomorrow", images: [] },
      configuredLabel: { role, name: "Open record", description: "Review tomorrow", images: [] },
      titleFallback: { role, name: "Open project", description: "Due Friday", images: [] },
      changedTitle: { role, name: "S", description: "Due Friday", images: [] },
      clearedIcon: { role, name: "S", description: "Due Friday", images: [] },
      reinsertedIcon: { role, name: "S", description: "Due Friday", images: [] },
    });

    await driver.mount(`<ocelle-action-row id="r"${destination}>Open project</ocelle-action-row><ocelle-action-row id="other-row"${destination}>Review project</ocelle-action-row>`);
    const first = byId("r") as Row;
    const other = byId("other-row") as Row;
    const imageSource = 'src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"';
    const icons = [
      `<img id="image-probe" slot="icon" alt="Folder picture" ${imageSource}>`,
      '<span id="image-probe" slot="icon" role="img" aria-label="Folder symbol" aria-hidden="false">📁</span>',
      '<svg id="image-probe" slot="icon" aria-hidden="true" viewBox="0 0 16 16"><title>Folder drawing</title><path d="M2 2h12v12H2z"/></svg>',
    ];
    const transitions = [];
    for (const markup of icons) {
      first.insertAdjacentHTML("afterbegin", markup);
      await settled(first);
      const image = byId("image-probe");
      const slotted = await rowAccessibility();
      other.append(image);
      await Promise.all([settled(first), settled(other)]);
      const moved = await rowAccessibility("other-row");
      image.remove();
      await settled(other);
      transitions.push({ slotted, moved, detached: image.getAttribute("aria-hidden") });
    }
    const firstName = { role, name: "Open project", description: "", images: [] };
    const otherName = { role, name: "Review project", description: "", images: [] };
    expect(transitions, "all direct image kinds stay decorative through a row move and keep the author's value on release").toEqual([
      { slotted: firstName, moved: otherName, detached: null },
      { slotted: firstName, moved: otherName, detached: "false" },
      { slotted: firstName, moved: otherName, detached: "true" },
    ]);

    first.insertAdjacentHTML("afterbegin", `<img id="image-probe" slot="icon" alt="Changed picture" ${imageSource}>`);
    await settled(first);
    const image = byId("image-probe");
    image.setAttribute("aria-hidden", "false");
    await settled(first);
    const edited = await rowAccessibility();
    image.setAttribute("slot", "released");
    await settled(first);
    expect({ edited, released: image.getAttribute("aria-hidden") }, "the latest authored value survives release from the decorative slot").toEqual({
      edited: firstName,
      released: "false",
    });

    await driver.mount(
      `<ocelle-action-row id="r"${destination}><ocelle-icon slot="icon" name="folder" label="Folder"></ocelle-icon>Open project</ocelle-action-row>` +
      `<ocelle-action-row id="property-row"${destination}><ocelle-icon slot="icon" name="folder" aria-hidden="false"></ocelle-icon>Open project</ocelle-action-row>` +
      '<div id="released-icons"></div>',
    );
    const [declarativeIcon, propertyIcon] = document.querySelectorAll("ocelle-icon");
    if (declarativeIcon === undefined || propertyIcon === undefined) throw new Error("Both named icons must be present.");
    const declarative = await rowAccessibility();
    const beforeProperty = await rowAccessibility("property-row");
    propertyIcon.label = "Archive";
    await propertyIcon.updateComplete;
    const propertyOnly = await rowAccessibility("property-row");
    const propertyLabelAttribute = propertyIcon.getAttribute("label");

    declarativeIcon.id = "declarative-icon";
    propertyIcon.id = "property-icon";
    byId("released-icons").append(declarativeIcon, propertyIcon);
    await Promise.all([settled(byId("r") as Row), settled(byId("property-row") as Row)]);
    const releasedIcons = await Promise.all([declarativeIcon, propertyIcon].map(async (icon) => ({
      images: (await driver.axSubtree(icon.id)).filter((node) => node.role === "image").map((node) => node.name),
      hidden: icon.getAttribute("aria-hidden"),
    })));
    expect({ declarative, beforeProperty, propertyOnly, propertyLabelAttribute, releasedIcons }, "a named ocelle-icon contributes a name only when released from the decorative slot").toEqual({
      declarative: firstName,
      beforeProperty: firstName,
      propertyOnly: firstName,
      propertyLabelAttribute: null,
      releasedIcons: [{ images: ["Folder"], hidden: null }, { images: ["Archive"], hidden: "false" }],
    });

    await driver.mount('<p id="ornament-name">Archive folder</p>' +
      `<ocelle-action-row id="r"${destination}><span id="ownership-title">Open project</span></ocelle-action-row>`);
    const row = byId("r") as Row;
    const title = byId("ownership-title");
    const labels = [["aria-label", "Folder"], ["aria-labelledby", "ornament-name"], ["title", "Folder"]] as const;
    for (const [attribute, value] of labels) {
      const ornament = document.createElement("span");
      ornament.slot = "icon";
      ornament.setAttribute("role", "img");
      row.prepend(ornament);
      await settled(row);
      ornament.setAttribute(attribute, value);
      await settled(row);
      const named = await rowAccessibility();
      ornament.removeAttribute(attribute);
      await settled(row);
      const cleared = await rowAccessibility();
      ornament.remove();
      await settled(row);
      expect({ named, cleared, released: ornament.getAttribute("aria-hidden") }, `changing ${attribute} keeps the ornament decorative and preserves the authored value on release`).toEqual({
        named: firstName,
        cleared: firstName,
        released: null,
      });
    }

    row.insertAdjacentHTML("afterbegin", `<img id="stable-ornament" slot="icon" alt="Folder" ${imageSource}>`);
    await settled(row);
    const stableIcon = byId("stable-ornament");
    const visibilityWrites: MutationRecord[] = [];
    const visibilityObserver = new MutationObserver((records) => {
      visibilityWrites.push(...records);
    });
    visibilityObserver.observe(stableIcon, { attributeFilter: ["aria-hidden"] });
    stableIcon.title = "Renamed folder";
    title.textContent = "Inspect project";
    await settled(row);
    visibilityObserver.disconnect();
    expect({ accessibility: await rowAccessibility(), writes: visibilityWrites.length }, "renaming a row and its ornament does not rewrite stable visibility").toEqual({
      accessibility: { ...firstName, name: "Inspect project" },
      writes: 0,
    });

    let disconnections = 0;
    row.addController({ hostDisconnected() { disconnections += 1; } });
    stableIcon.setAttribute("aria-hidden", "false");
    row.remove();
    const disconnected = stableIcon.getAttribute("aria-hidden");
    stableIcon.removeAttribute("aria-hidden");
    title.textContent = "Draft project";
    await settled(row);
    const detached = stableIcon.getAttribute("aria-hidden");
    document.body.append(row);
    await settled(row);
    const reconnected = await rowAccessibility();
    expect({ disconnections, disconnected, detached, reconnected }, "disconnecting releases a same-task authored change, then reconnecting restores decoration").toEqual({
      disconnections: 1,
      disconnected: "false",
      detached: null,
      reconnected: { ...firstName, name: "Draft project" },
    });

    stableIcon.remove();
    await settled(row);
    const firstRelease = stableIcon.getAttribute("aria-hidden");
    row.prepend(stableIcon);
    await settled(row);
    stableIcon.setAttribute("aria-hidden", "false");
    await settled(row);
    const reassigned = await rowAccessibility();
    stableIcon.remove();
    await settled(row);
    expect({ firstRelease, reassigned, releasedAgain: stableIcon.getAttribute("aria-hidden") }, "reassigning the same ornament tracks a new authored visibility value").toEqual({
      firstRelease: null,
      reassigned: { ...firstName, name: "Draft project" },
      releasedAgain: "false",
    });
  });
});

describe("ocelle-action-row's end group takes no space when empty", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shrink-wraps a title-only row to its title and its inline padding (13 px a side, the border included), and shows the tags of a row without a trailing icon", async () => {
    document.body.innerHTML =
      '<div id="wrap"><ocelle-action-row id="t"><span id="title">Mission 42</span></ocelle-action-row></div>' +
      '<ocelle-action-row id="g">Mission 43<span id="tag" slot="tags">Blocked</span></ocelle-action-row>';
    byId("wrap").style.display = "inline-block";
    const [titled, tagged] = [document.getElementById("t") as Row, document.getElementById("g") as Row];
    await settled(titled);
    await settled(tagged);
    const host = titled.getBoundingClientRect();
    const title = byId("title").getBoundingClientRect();
    const tag = byId("tag").getBoundingClientRect();
    expect({ width: Math.abs(host.width - (title.width + 26)) <= 0.5, tag: tag.width > 0 }).toEqual({ width: true, tag: true });
  });
});

// A modifier click on a button-mode row (FR-033, data-model.md § Event `ocelle-action-row-activate`: any click in
// button mode activates; only link mode ignores Ctrl, Meta, Shift and Alt clicks). Added after the red commit for the
// surviving mutant at src/ocelle-action-row.ts's modifier check (operator decision at phase 6, 2026-11-16, option (a)).
describe("ocelle-action-row's modifier clicks in button mode", { timeout: 60_000 }, () => {
  it("dispatches exactly one click and one ocelle-action-row-activate for each Ctrl, Meta, Shift and Alt click on a button-mode row", async () => {
    await driver.mount('<div id="wrap"><ocelle-action-row id="r" row-id="m-42">Mission 42</ocelle-action-row></div>');
    await driver.events("r", ["click", "ocelle-action-row-activate"]);
    const found: Record<string, unknown> = {};
    for (const modifier of ["Control", "Meta", "Shift", "Alt"] as const) {
      await driver.click("r", { modifiers: [modifier] });
      const records = (await driver.takeEvents()).filter((record) => record.target === "ocelle-action-row#r");
      found[modifier] = Object.fromEntries(["click", "ocelle-action-row-activate"].map((type) => [type, new Set(records.filter((record) => record.type === type).map((record) => record.serial)).size]));
    }
    const once = { click: 1, "ocelle-action-row-activate": 1 };
    expect(found).toEqual({ Control: once, Meta: once, Shift: once, Alt: once });
  });
});

describe("ocelle-action-row's record presentation, in process", () => {
  it("limits record presentation to native links and preserves busy and unavailable activation", async () => {
    await driver.mount(
      '<ocelle-action-row id="r" row-id="record" layout="record" href="/files/42?view=history#notes" target="_self" rel="next">Record<span id="record-end" slot="trailing-text">3 files</span></ocelle-action-row>' +
      '<ocelle-action-row id="invalid" layout="record" href="http://[">Invalid<span id="invalid-end" slot="trailing-text">3 files</span></ocelle-action-row>' +
      '<ocelle-action-row id="missing" layout="record">Missing<span id="missing-end" slot="trailing-text">3 files</span></ocelle-action-row>' +
      '<ocelle-action-row id="legacy" layout="card" href="/files/43" unread-label="Unread file">Legacy<span id="legacy-end" slot="trailing-text">3 files</span></ocelle-action-row>',
    );
    const row = byId("r") as Row;
    const fallback = { tag: "button", type: "button" };
    expect(inner(byId("invalid") as Row)).toEqual(fallback);
    expect(inner(byId("missing") as Row)).toEqual(fallback);
    expect(await rowAccessibility("legacy")).toEqual({ role: "link", name: "Legacy", description: "", images: [] });

    row.addEventListener("ocelle-action-row-activate", (event) => { event.preventDefault(); });
    await driver.events("r", ["ocelle-action-row-activate"]);
    await driver.setAttribute("r", "busy", "");
    expect(inner(row)).toEqual({
      tag: "a", href: "/files/42?view=history#notes", target: "_self", rel: "next", "aria-busy": "true",
    });
    expect(row.shadowRoot?.querySelectorAll('a, button, [tabindex]').length).toBe(1);
    await driver.focus("r");
    await driver.press("Enter");
    expect((await driver.takeEvents()).filter((event) => event.at === "ocelle-action-row#r").map(({ detail }) => detail)).toEqual([{ rowId: "record" }]);
    const availableEnd = byId("record-end").getBoundingClientRect().width > 0;

    await driver.setAttribute("r", "unavailable", "");
    const control = controlOf(row);
    expect(inner(row)).toEqual({ tag: "a", "aria-busy": "true" });
    expect([control.getAttribute("role"), control.getAttribute("tabindex"), control.getAttribute("aria-disabled")]).toEqual(["link", "0", "true"]);
    await driver.focus("r");
    expect(row.shadowRoot?.activeElement).toBe(control);
    await driver.press("Enter");
    expect((await driver.takeEvents()).filter((event) => event.at === "ocelle-action-row#r")).toEqual([]);
    const unavailableEnd = byId("record-end").getBoundingClientRect().width > 0;
    await driver.setAttribute("r", "unavailable", null);
    expect(controlOf(row)).toBe(control);
    expect(control.getAttribute("href")).toBe("/files/42?view=history#notes");
    const fallbackEnds = ["invalid-end", "missing-end", "legacy-end"].map((id) => byId(id).getBoundingClientRect().width > 0);

    expect({ availableEnd, unavailableEnd, fallbackEnds }, "record end text is rendered only with a valid destination and record layout")
      .toEqual({ availableEnd: true, unavailableEnd: true, fallbackEnds: [false, false, false] });
  });

  it("inserts, replaces and removes plain end text after existing supporting text", async () => {
    await driver.mount(
      '<ocelle-action-row id="r" layout="record" href="/files/42" title="File tooltip">File record' +
      '<span slot="description">Due Friday</span><span slot="tags">Verified</span>' +
      '<span id="end-text" slot="trailing-text"> </span></ocelle-action-row>',
    );
    const observation = async () => ({
      accessibility: await rowAccessibility(),
      endVisible: byId("end-text").getBoundingClientRect().width > 0,
    });
    const before = await observation();
    await driver.batch([{ op: "text", id: "end-text", text: "3 files" }]);
    const inserted = await observation();
    await driver.batch([{ op: "text", id: "end-text", text: "5 files" }]);
    const replaced = await observation();
    await driver.batch([{ op: "text", id: "end-text", text: "   " }]);
    const blank = await observation();
    await driver.batch([{ op: "remove", id: "end-text" }]);
    const without = await rowAccessibility();
    expect(controlOf(byId("r")).getAttribute("title")).toBe("File tooltip");

    const named = { role: "link", name: "File record", images: [] };
    const supporting = { accessibility: { ...named, description: "Due Friday Verified" }, endVisible: false };
    expect({ before, inserted, replaced, blank, without }, "record end text renders and follows existing descriptions as its text changes").toEqual({
      before: supporting,
      inserted: { accessibility: { ...named, description: "Due Friday Verified 3 files" }, endVisible: true },
      replaced: { accessibility: { ...named, description: "Due Friday Verified 5 files" }, endVisible: true },
      blank: supporting,
      without: supporting.accessibility,
    });
  });

  it("keeps naming and description overrides while current and unread change independently on the focused link", async () => {
    await driver.mount(
      '<p id="owner">Team record</p><p id="override">Owner review</p>' +
      '<ocelle-action-row id="r" layout="record" href="/files/42" label="File action" aria-label="Inspect file" aria-labelledby="owner"' +
      ' aria-describedby="override" title="File tooltip">File record<span slot="description">Verified</span><span slot="trailing-text">3 files</span></ocelle-action-row>',
    );
    const row = byId("r");
    const control = controlOf(row);
    await driver.focus("r");
    const observation = async () => ({
      accessibility: await rowAccessibility(),
      current: control.getAttribute("aria-current"),
      tooltip: control.getAttribute("title"),
      sameFocus: controlOf(row) === control && row.shadowRoot?.activeElement === control,
    });
    const ordinary = await observation();
    await driver.setAttribute("r", "unread-label", " Unread file ");
    const unread = await observation();
    await driver.setAttribute("r", "current", "page");
    const combined = await observation();
    await driver.setAttribute("r", "aria-labelledby", " ");
    await driver.setAttribute("r", "unread-label", "Updated file");
    const replaced = await observation();
    await driver.setAttribute("r", "aria-label", "");
    await driver.setAttribute("r", "unread-label", "   ");
    const currentOnly = await observation();
    await driver.setAttribute("r", "label", null);
    await driver.setAttribute("r", "aria-describedby", " ");
    await driver.setAttribute("r", "unread-label", "Unread file");
    await driver.setAttribute("r", "current", null);
    const supporting = await observation();
    await driver.setAttribute("r", "unread-label", null);
    const cleared = await observation();

    const expected = (name: string, description: string, current: string | null) => ({
      accessibility: { role: "link", name, description, images: [] },
      current, tooltip: "File tooltip", sameFocus: true,
    });
    expect({ ordinary, unread, combined, replaced, currentOnly, supporting, cleared }, "unread follows the effective description independently of current and preserves name, tooltip and focus").toEqual({
      ordinary: expected("Team record", "Owner review", null),
      unread: expected("Team record", "Owner review Unread file", null),
      combined: expected("Team record", "Owner review Unread file", "page"),
      replaced: expected("Inspect file", "Owner review Updated file", "page"),
      currentOnly: expected("File action", "Owner review", "page"),
      supporting: expected("File record", "Verified 3 files Unread file", null),
      cleared: expected("File record", "Verified 3 files", null),
    });

    const tooltipRows = [
      { id: "hidden-title", attributes: "", content: "<span hidden>Invisible</span>", name: "Tooltip", description: "Unread" },
      { id: "decorative-title", attributes: "", content: '<span aria-hidden="true">Invisible to AT</span>', name: "Tooltip", description: "Unread" },
      { id: "nested-hidden-title", attributes: "", content: "<span><span hidden>Invisible</span></span>", name: "Tooltip", description: "Unread" },
      { id: "blank-name-reference", attributes: 'aria-labelledby="blank-ref"', content: "", name: "Tooltip", description: "Unread" },
      { id: "hidden-name-reference", attributes: 'aria-labelledby="hidden-ref"', content: "", name: "Referenced name", description: "Tooltip Unread" },
      { id: "host-aria-name", attributes: 'aria-label="Explicit record name"', content: "", name: "Explicit record name", description: "Tooltip Unread" },
      { id: "configured-name", attributes: 'label="Configured record name"', content: "", name: "Configured record name", description: "Tooltip Unread" },
    ];
    await driver.mount(
      '<p id="blank-ref"></p><p id="hidden-ref" hidden>Referenced name</p>' +
        tooltipRows.map(({ id, attributes, content }) =>
          `<ocelle-action-row id="${id}" layout="record" href="#record" title="Tooltip" unread-label="Unread" ${attributes}>${content}</ocelle-action-row>`).join(""),
    );
    expect(await Promise.all(tooltipRows.map(({ id }) => rowAccessibility(id))), "only a tooltip that does not supply the actual accessible name precedes unread")
      .toEqual(tooltipRows.map(({ name, description }) => ({ role: "link", name, description, images: [] })));
  });

  it.each([
    { source: "comes from the title fallback", content: "File record", title: ' title="File tooltip"', name: "File record", description: "File tooltip" },
    { source: "uses the title for the name", content: "", title: ' title="File tooltip"', name: "File tooltip", description: "" },
    { source: "has no description source", content: "File record", title: "", name: "File record", description: "" },
  ])("composes and clears unread while the record $source", async ({ content, title, name, description }) => {
    await driver.mount(`<ocelle-action-row id="r" layout="record" href="/files/42"${title}>${content}</ocelle-action-row>`);
    const row = byId("r");
    const control = controlOf(row);
    await driver.focus("r");
    const observation = async () => ({
      accessibility: await rowAccessibility(),
      tooltip: control.getAttribute("title"),
      sameFocus: controlOf(row) === control && row.shadowRoot?.activeElement === control,
    });
    const before = await observation();
    await driver.setAttribute("r", "unread-label", "Unread file");
    const on = await observation();
    const activeReferences = control.ariaDescribedByElements?.map((reference) => reference.textContent);
    await driver.setAttribute("r", "unread-label", "Updated file");
    const changed = await observation();
    await driver.setAttribute("r", "unread-label", null);
    const cleared = await observation();
    const prefix = description === "" ? "" : `${description} `;
    const expected = (value: string) => ({
      accessibility: { role: "link", name, description: value, images: [] },
      tooltip: title === "" ? null : "File tooltip", sameFocus: true,
    });
    expect({ before, on, changed, cleared, restoredReferences: control.ariaDescribedByElements?.length ?? 0 },
      "unread supplements only an eligible title description, then restores native precedence").toEqual({
      before: expected(description),
      on: expected(`${prefix}Unread file`),
      changed: expected(`${prefix}Updated file`),
      cleared: expected(description),
      restoredReferences: 0,
    });
    const expectedReferences = description === "" ? ["Unread file"] : [description, "Unread file"];
    expect(activeReferences, "only the effective description and unread text are referenced").toEqual(expectedReferences);
  });

  it("keeps blank end text and unread labels out of the visible record", async () => {
    await driver.mount('<ocelle-action-row id="r" layout="record" href="/files/42" unread-label="   ">Record<span id="end-text" slot="trailing-text"> </span></ocelle-action-row>');
    const row = byId("r");
    const end = row.shadowRoot?.querySelector<HTMLElement>(".end-text");
    const endText = document.getElementById("end-text");
    expect(end?.hidden, "blank optional end text contributes no rendered metadata").toBe(true);
    expect(row.shadowRoot?.querySelector(".unread-mark"), "whitespace is not an unread state").toBeNull();
    expect(await rowAccessibility()).toEqual({ role: "link", name: "Record", description: "", images: [] });

    if (endText === null) throw new Error("The test record must supply slotted end text");
    endText.textContent = "30 Nov";
    await driver.setAttribute("r", "unread-label", "  Unread record  ");
    const unread = row.shadowRoot?.querySelector(".unread-mark");
    expect(end?.hidden).toBe(false);
    expect(unread?.getAttribute("aria-hidden"), "the visible marker is decorative").toBe("true");
    expect(unread?.getBoundingClientRect().width, "a nonblank unread input paints the marker").toBeGreaterThan(0);
    expect(await rowAccessibility()).toEqual({ role: "link", name: "Record", description: "30 Nov Unread record", images: [] });
  });

  it("keeps the native tooltip as the description when the visible title is forwarded through another slot", async () => {
    await driver.mount('<div id="container">Forwarded record title</div>');
    const container = document.getElementById("container");
    if (container === null) throw new Error("The consumer slot container must be mounted");
    const root = container.attachShadow({ mode: "open" });
    root.innerHTML = '<ocelle-action-row id="r" layout="record" href="/files/42" title="Additional context" unread-label="Unread"><slot></slot></ocelle-action-row>';
    const row = root.querySelector("ocelle-action-row");
    if (row === null) throw new Error("The slotted action row must be mounted");
    await settled(row);
    expect(await rowAccessibility(), "the name comes from text assigned through the consumer's slot").toEqual({
      role: "link", name: "Forwarded record title", description: "Additional context Unread", images: [],
    });
  });

  it("uses the tooltip as the name only when rendered title text is absent", async () => {
    const cases = [
      { id: "blank", html: "    ", name: "Tooltip", description: "Unread" },
      { id: "not-displayed", html: '<span style="display:none">Removed</span>', name: "Tooltip", description: "Unread" },
      { id: "not-visible", html: '<span style="visibility:hidden">Hidden</span>', name: "Tooltip", description: "Unread" },
      { id: "visible", html: "<span><span hidden>Removed</span>File record</span>", name: "File record", description: "Tooltip Unread" },
    ];
    await driver.mount(cases.map(({ id, html }) =>
      `<ocelle-action-row id="${id}" layout="record" href="/files" title="Tooltip" unread-label="Unread">${html}</ocelle-action-row>`).join(""));
    for (const { id, name, description } of cases) {
      expect({ [id]: await rowAccessibility(id) }).toEqual({ [id]: { role: "link", name, description, images: [] } });
    }
  });

  it("keeps the tooltip description when deferred title rendering leaves the native name intact", async () => {
    await driver.mount('<ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread"><span style="content-visibility:hidden">File record</span></ocelle-action-row>');
    expect(await rowAccessibility()).toEqual({ role: "link", name: "File record", description: "Tooltip Unread", images: [] });
  });

  it("uses the tooltip description after a nonblank naming reference even without reference text", async () => {
    const cases = [
      { id: "explicit", html: '<p id="explicit-ref" hidden aria-label="Owner label"></p>', name: "Owner label", description: "Tooltip Unread" },
      { id: "alternate", html: '<img id="alternate-ref" hidden alt="File label">', name: "File label", description: "Tooltip Unread" },
      { id: "tooltip", html: '<p id="tooltip-ref" hidden title="Reference label"></p>', name: "Reference label", description: "Tooltip Unread" },
      { id: "blank-explicit", html: '<p id="blank-explicit-ref" hidden aria-label="  "></p>', name: "Tooltip", description: "Unread" },
      { id: "blank-alt", html: '<img id="blank-alt-ref" hidden alt="  ">', name: "Tooltip", description: "Unread" },
      { id: "blank-tooltip", html: '<p id="blank-tooltip-ref" hidden title="  "></p>', name: "Tooltip", description: "Unread" },
    ];
    await driver.mount(cases.map(({ id, html }) =>
      `${html}<ocelle-action-row id="${id}" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="${id}-ref"></ocelle-action-row>`).join(""));
    for (const { id, name, description } of cases) {
      expect({ [id]: await rowAccessibility(id) }).toEqual({ [id]: { role: "link", name, description, images: [] } });
    }
  });

  it("reflects the unread property and exposes it only on a record link", async () => {
    await driver.mount('<ocelle-action-row id="r" href="/files" layout="record">File record</ocelle-action-row>');
    const row = document.querySelector("ocelle-action-row");
    if (row === null) throw new Error("The record row must be mounted");
    const read = async () => ({
      attribute: row.getAttribute("unread-label"),
      marker: row.shadowRoot?.querySelector(".unread-mark") !== null,
      description: (await rowAccessibility()).description,
    });
    row.unreadLabel = "Unread file";
    await settled(row);
    expect(await read()).toEqual({ attribute: "Unread file", marker: true, description: "Unread file" });
    row.layout = "card";
    await settled(row);
    expect(await read()).toEqual({ attribute: "Unread file", marker: false, description: "" });
    row.unreadLabel = undefined;
    await settled(row);
    expect(await read()).toEqual({ attribute: null, marker: false, description: "" });
  });

  it("moves the tooltip out of the unread description when a slotted title becomes hidden", async () => {
    await driver.mount('<ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread"><span id="record-title">Visible title</span></ocelle-action-row>');
    const row = byId("r") as Row;
    const title = byId("record-title");
    const before = await rowAccessibility();
    title.hidden = true;
    await settled(row);
    const after = await rowAccessibility();
    title.hidden = false;
    await settled(row);
    const restored = await rowAccessibility();
    expect({ before, after, restored }).toEqual({
      before: { role: "link", name: "Visible title", description: "Tooltip Unread", images: [] },
      after: { role: "link", name: "Tooltip", description: "Unread", images: [] },
      restored: { role: "link", name: "Visible title", description: "Tooltip Unread", images: [] },
    });
  });

  it("updates the unread description as an external naming reference loses and regains its text", async () => {
    await driver.mount('<p id="record-name">Referenced title</p><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="record-name"></ocelle-action-row>');
    const row = byId("r") as Row;
    const reference = byId("record-name");
    const before = await rowAccessibility();
    reference.textContent = "";
    await settled(row);
    const after = await rowAccessibility();
    reference.textContent = "Updated title";
    await settled(row);
    const restored = await rowAccessibility();
    expect({ before, after, restored }).toEqual({
      before: { role: "link", name: "Referenced title", description: "Tooltip Unread", images: [] },
      after: { role: "link", name: "Tooltip", description: "Unread", images: [] },
      restored: { role: "link", name: "Updated title", description: "Tooltip Unread", images: [] },
    });
  });

  it("keeps the tooltip in the unread description when default-slot artwork names the row", async () => {
    await driver.mount('<ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread"><img alt="Authored icon name"></ocelle-action-row>');
    expect(await rowAccessibility()).toMatchObject({ role: "link", name: "Authored icon name", description: "Tooltip Unread" });
  });

  it("recalculates the title fallback after authored light-DOM visibility and image alt changes", async () => {
    await driver.mount('<style>.record-title-hidden { visibility: hidden; }</style><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread"><img id="record-title" alt="File icon"></ocelle-action-row>');
    const row = byId("r") as Row;
    const title = byId("record-title") as HTMLImageElement;
    const states = [];
    for (const [attribute, value] of [["style", "display:none"], ["class", "record-title-hidden"], ["aria-hidden", "true"], ["alt", ""], ["alt", "  "]] as const) {
      title.setAttribute(attribute, value);
      await settled(row);
      const { name, description } = await rowAccessibility();
      states.push([attribute, name, description]);
      title.removeAttribute(attribute);
      title.alt = "File icon";
      await settled(row);
    }
    expect(states).toEqual([
      ["style", "Tooltip", "Unread"],
      ["class", "Tooltip", "Unread"],
      ["aria-hidden", "Tooltip", "Unread"],
      ["alt", "Tooltip", "Unread"],
      ["alt", "  ", "Tooltip Unread"],
    ]);
  });

  it("uses authored light-DOM names only when the native link uses them", async () => {
    await driver.mount('<ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread"><img id="image"><span id="label"></span></ocelle-action-row>');
    const row = byId("r") as Row;
    const image = byId("image");
    const label = byId("label");
    image.title = "Art title";
    await settled(row);
    const titled = await rowAccessibility();
    image.setAttribute("alt", "");
    await settled(row);
    const decorative = await rowAccessibility();
    label.setAttribute("aria-label", "Authored name");
    await settled(row);
    const labelled = await rowAccessibility();
    label.setAttribute("aria-label", "  ");
    await settled(row);
    const blank = await rowAccessibility();
    expect({ titled, decorative, labelled, blank }).toMatchObject({
      titled: { name: "Art title", description: "Tooltip Unread" },
      decorative: { name: "Tooltip", description: "Unread" },
      labelled: { name: "Authored name", description: "Tooltip Unread" },
      blank: { name: "Tooltip", description: "Unread" },
    });
  });

  it("refreshes the unread fallback when naming-reference descendants or alternative text change", async () => {
    await driver.mount('<p id="record-name" hidden><span>Reference text</span></p><img id="record-alt" hidden><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="record-name"></ocelle-action-row>');
    const row = byId("r") as Row;
    const reference = byId("record-name");
    const image = byId("record-alt");
    const text = reference.firstElementChild?.firstChild as Text;
    text.data = "";
    await settled(row);
    const cleared = await rowAccessibility();
    reference.setAttribute("aria-label", "ARIA reference");
    await settled(row);
    const labelled = await rowAccessibility();
    reference.removeAttribute("aria-label");
    await settled(row);
    reference.title = "Tooltip reference";
    await settled(row);
    const titled = await rowAccessibility();
    row.setAttribute("aria-labelledby", "record-alt");
    await settled(row);
    image.setAttribute("alt", "Image reference");
    await settled(row);
    const alternate = await rowAccessibility();
    expect({ cleared, labelled, titled, alternate }).toMatchObject({
      cleared: { name: "Tooltip", description: "Unread" },
      labelled: { name: "ARIA reference", description: "Tooltip Unread" },
      titled: { name: "Tooltip reference", description: "Tooltip Unread" },
      alternate: { name: "Image reference", description: "Tooltip Unread" },
    });
  });

  it("stops observing replaced references and leaves detached rows idle", async () => {
    await driver.mount('<p id="old-ref">Old name</p><p id="new-ref">New name</p><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="old-ref"></ocelle-action-row>');
    const row = byId("r") as Row;
    const oldReference = byId("old-ref");
    const newReference = byId("new-ref");
    const updates = vi.spyOn(row, "requestUpdate");
    row.setAttribute("aria-labelledby", "new-ref");
    await settled(row);
    updates.mockClear();
    oldReference.textContent = "Replaced";
    await settled(row);
    const replaced = updates.mock.calls.length;
    updates.mockClear();
    row.remove();
    newReference.textContent = "Removed";
    await settled(row);
    expect(updates).not.toHaveBeenCalled();
    row.setAttribute("unread-label", "Updated unread");
    await settled(row);
    updates.mockClear();
    newReference.textContent = "Disconnected";
    await settled(row);
    const disconnected = updates.mock.calls.length;
    const owner = document.createElement("div").attachShadow({ mode: "open" });
    owner.append(oldReference, row);
    row.setAttribute("aria-labelledby", "old-ref");
    await settled(row);
    updates.mockClear();
    oldReference.textContent = "Still disconnected";
    await settled(row);
    const detached = updates.mock.calls.length;
    updates.mockRestore();
    expect({ replaced, disconnected, detached }).toEqual({ replaced: 0, disconnected: 0, detached: 0 });
  });

  it("moves the tooltip out of unread when a visible naming reference loses its visible descendant", async () => {
    await driver.mount('<style>.record-reference-hidden { visibility: hidden; }</style><p id="record-reference"><span id="reference-title">Referenced title</span></p><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="record-reference"></ocelle-action-row>');
    const row = byId("r") as Row;
    const title = byId("reference-title");
    const before = await rowAccessibility();
    const hiddenStates = [];
    for (const [attribute, value] of [["hidden", ""], ["aria-hidden", "true"], ["style", "display:none"], ["class", "record-reference-hidden"]] as const) {
      title.setAttribute(attribute, value);
      await settled(row);
      hiddenStates.push(await rowAccessibility());
      title.removeAttribute(attribute);
      await settled(row);
    }
    const restored = await rowAccessibility();
    const visible = { role: "link", name: "Referenced title", description: "Tooltip Unread", images: [] };
    const hidden = { role: "link", name: "Tooltip", description: "Unread", images: [] };
    expect({ before, hiddenStates, restored }).toEqual({ before: visible, hiddenStates: [hidden, hidden, hidden, hidden], restored: visible });
  });

  it("keeps the tooltip in the unread description when a naming reference contains image alt text", async () => {
    await driver.mount('<p id="record-reference"><img alt="Reference image name"></p><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="record-reference"></ocelle-action-row>');
    expect(await rowAccessibility()).toMatchObject({ role: "link", name: "Reference image name", description: "Tooltip Unread" });
  });

  it("still uses the text of a directly referenced hidden naming subtree", async () => {
    await driver.mount('<p id="record-reference" hidden><span hidden>Directly referenced text</span></p><ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="record-reference"></ocelle-action-row>');
    expect(await rowAccessibility()).toMatchObject({ role: "link", name: "Directly referenced text", description: "Tooltip Unread" });
  });

  it("uses the row tooltip for the name when a default-slot span has only its own tooltip", async () => {
    await driver.mount('<ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread"><span title="Slotted tooltip"></span></ocelle-action-row>');
    expect(await rowAccessibility()).toEqual({ role: "link", name: "Tooltip", description: "Unread", images: [] });
  });

  it.each([
    { source: "a labelled title descendant", head: '<span id="external">External title</span>', input: "", title: '<span aria-labelledby="external"></span>', name: "External title" },
    { source: "a labelled image with empty alt", head: '<span id="external">External title</span>', input: "", title: '<img aria-labelledby="external" alt="">', name: "External title" },
    { source: "generated text in a naming reference", head: '<style>.generated-title::before { content: "Generated title"; }</style><span id="external" class="generated-title"></span>', input: ' aria-labelledby="external"', title: "", name: "Generated title" },
  ])("preserves the native tooltip and name from $source when unread changes", async ({ head, input, title, name }) => {
    await driver.mount(`${head}<ocelle-action-row id="r" layout="record" href="/files" title="File tooltip"${input}>${title}</ocelle-action-row>`);
    const row = byId("r") as Row;
    const control = controlOf(row);
    row.focus();
    const before = await rowAccessibility();
    await driver.setAttribute("r", "unread-label", "Unread");
    const unread = await rowAccessibility();
    await driver.setAttribute("r", "unread-label", null);
    const cleared = await rowAccessibility();
    expect([before, unread, cleared].map((state) => [state.name, state.description])).toEqual([
      [name, "File tooltip"],
      [name, "File tooltip Unread"],
      [name, "File tooltip"],
    ]);
    expect(control.getAttribute("title")).toBe("File tooltip");
    expect(row.shadowRoot?.activeElement).toBe(control);
  });

  it("tracks the slotted title's current same-tree references and does not follow a reference chain", async () => {
    await driver.mount(
      '<span id="empty"></span><span id="cycle" aria-labelledby="picture"></span>' +
      '<span id="external" aria-labelledby="other">External name</span><span id="other">Other name</span>' +
      '<ocelle-action-row id="r" layout="record" href="/files" title="Tooltip" unread-label="Unread">' +
      '<img id="picture" alt="" aria-labelledby="missing empty cycle external"></ocelle-action-row>',
    );
    const row = byId("r") as Row;
    const read = async () => {
      const { name, description } = await rowAccessibility();
      return [name, description];
    };
    const initial = await read();
    byId("external").textContent = "";
    await settled(row);
    const cleared = await read();
    byId("picture").setAttribute("aria-labelledby", "other cycle");
    await settled(row);
    const reassigned = await read();
    byId("picture").setAttribute("aria-labelledby", "picture cycle");
    await settled(row);
    const cycled = await read();
    expect({ initial, cleared, reassigned, cycled }).toEqual({
      initial: ["External name", "Tooltip Unread"],
      cleared: ["Tooltip", "Unread"],
      reassigned: ["Other name", "Tooltip Unread"],
      cycled: ["Tooltip", "Unread"],
    });
  });

  it("uses only rendered generated text and honors the CSS text alternative for the record name", async () => {
    const image = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27/%3E")';
    const cases = [
      { id: "after", pseudo: "after", css: 'content:"Generated after"', name: "Generated after" },
      { id: "alternative", pseudo: "before", css: `content:${image} / "Text alternative"`, name: "Text alternative" },
      { id: "empty-alternative", pseudo: "before", css: 'content:"Visual text" / ""', name: "Tooltip" },
      { id: "whitespace", pseudo: "before", css: 'content:" "', name: "Tooltip" },
      { id: "image", pseudo: "before", css: `content:${image}`, name: "Tooltip" },
      { id: "display-none", pseudo: "before", css: 'content:"Visual text";display:none', name: "Tooltip" },
      { id: "visibility-hidden", pseudo: "before", css: 'content:"Visual text";visibility:hidden', name: "Tooltip" },
      { id: "hidden-reference", pseudo: "before", css: 'content:"Visual text"', name: "Tooltip", hidden: true },
    ];
    await driver.mount(`<style>${cases.map(({ id, pseudo, css }) => `#source-${id}::${pseudo}{${css}}`).join("")}</style>` + cases.map(({ id, hidden }) =>
      `<span id="source-${id}"${hidden ? " hidden" : ""}></span><ocelle-action-row id="${id}" layout="record" href="/files" title="Tooltip" unread-label="Unread" aria-labelledby="source-${id}"></ocelle-action-row>`).join(""));
    for (const { id, name } of cases) {
      const observed = await rowAccessibility(id);
      expect({ [id]: [observed.name, observed.description] }).toEqual({ [id]: [name, name === "Tooltip" ? "Unread" : "Tooltip Unread"] });
    }
  });

  it("adds current emphasis to the title alone without changing how supporting text is rendered", async () => {
    await driver.mount(
      '<ocelle-action-row id="r" layout="record" href="/files/42" unread-label="Unread file">' +
      '<span id="record-title">File record</span><span id="record-meta" slot="description">Verified</span>' +
      '<span id="record-tail" slot="trailing-text">3 files</span></ocelle-action-row>',
    );
    const row = byId("r");
    const control = controlOf(row);
    await driver.focus("r");
    const weights = () => ["record-title", "record-meta", "record-tail"].map((id) => Number(getComputedStyle(byId(id)).fontWeight));
    const [regularTitle, regularMeta, regularTail] = weights();
    await driver.setAttribute("r", "current", "true");
    const [currentTitle, currentMeta, currentTail] = weights();
    expect(control.getAttribute("aria-current")).toBe("true");
    expect(row.shadowRoot?.activeElement).toBe(control);
    expect({ titleIsBolder: Number(currentTitle) > Number(regularTitle), currentMeta, currentTail },
      "current record emphasis increases only the visible title weight").toEqual({
      titleIsBolder: true, currentMeta: regularMeta, currentTail: regularTail,
    });
  });
});
