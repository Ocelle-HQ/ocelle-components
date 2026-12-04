import type { Driver } from "./driver.ts";

const selections = [
  { fixture: "listbox", group: "ocelle-listbox", item: "ocelle-option", role: "option", label: "Spec", arrow: "ArrowDown", joined: false },
  { fixture: "tabs", group: "ocelle-tabs", item: "ocelle-tab", role: "tab", label: "Plan", arrow: "ArrowRight", joined: false },
  { fixture: "segmented-choice", group: "ocelle-segmented-choice", item: "ocelle-segment", role: "button", label: "Mine", arrow: "ArrowRight", joined: false },
  { fixture: "segmented-choice", group: "ocelle-segmented-choice", item: "ocelle-segment", role: "button", label: "Mine", arrow: "ArrowRight", joined: true },
] as const;

type Selection = (typeof selections)[number];

const icon = '<svg id="artwork" slot="icon" viewBox="0 0 16 16"><title id="art-title">Folder</title><path d="M1 2h14v12H1z"/></svg>';

function markup(selection: Selection, label: string, artwork: string): string {
  const { group, item, joined } = selection;
  const panels = selection.fixture === "tabs"
    ? '<ocelle-tab-panel id="first-panel"><p>First content</p></ocelle-tab-panel><ocelle-tab-panel id="second-panel"><p>Second content</p></ocelle-tab-panel>'
    : "";
  return `<span id="reference" hidden>Referenced label</span><${group} id="choices" label="Choices" value="first"${joined ? " joined" : ""}>
  <${item} id="first" value="first"><span id="first-label">${label}</span>${artwork}</${item}>
  <${item} id="second" value="second">Other</${item}>${panels}</${group}><div id="parking"></div>`;
}

async function control(driver: Driver, id: string, role: Selection["role"]) {
  const nodes = await driver.axSubtree(id);
  return {
    names: nodes.filter((node) => node.role === role).map((node) => node.name),
    artwork: nodes.filter((node) => node.role === "image" || node.role === "img" || /Folder|Archive/.test(node.name)),
  };
}

async function panel(driver: Driver, selection: Selection, owner: "first" | "second") {
  if (selection.fixture !== "tabs") return [];
  return (await driver.axSubtree(`${owner}-panel`))
    .filter((node) => node.role === "tabpanel")
    .map((node) => node.name);
}

function expectedControl(name: string) {
  return { names: [name], artwork: [] };
}

function expectedPanel(selection: Selection, name: string) {
  return selection.fixture === "tabs" ? [name] : [];
}

async function labelAssociation(driver: Driver, selection: Selection, owner: "first" | "second"): Promise<string | null> {
  return selection.fixture === "tabs" ? driver.attribute(`${owner}-panel`, "aria-labelledby") : null;
}

async function iconRendered(driver: Driver): Promise<boolean> {
  const { width, height } = await driver.box("artwork");
  return width > 0 && height > 0;
}

async function nameFindings(driver: Driver): Promise<string[]> {
  return (await driver.axe("choices"))
    .filter(({ id, impact, kind }) => id === "label-content-name-mismatch" || (kind === "violation" && (impact === "serious" || impact === "critical")))
    .map(({ id, kind }) => `${kind} ${id}`);
}

async function initialAndKeyboard(driver: Driver, selection: Selection) {
  await driver.mount(markup(selection, selection.label, icon));
  const initial = {
    first: await control(driver, "first", selection.role),
    second: await control(driver, "second", selection.role),
    panel: await panel(driver, selection, "first"),
    labelledBy: await labelAssociation(driver, selection, "first"),
    rendered: await iconRendered(driver),
  };
  await driver.listenFor(["choices"], [`${selection.group}-change`]);
  await driver.focus("first");
  await driver.pressKeys(selection.arrow);
  await driver.pressKeys("Enter");
  return {
    initial,
    moved: {
      focus: await driver.focusChain(),
      value: await driver.property("choices", "value"),
      events: (await driver.heardEvents()).map(({ target, detail }) => ({ target, detail })),
      selected: await driver.attribute("second", selection.role === "button" ? "aria-pressed" : "aria-selected"),
      panel: await panel(driver, selection, "second"),
      labelledBy: await labelAssociation(driver, selection, "second"),
    },
  };
}

async function namesWithAuthoredLabels(driver: Driver, selection: Selection) {
  await driver.mount(markup(selection, selection.label, icon));
  await driver.batch([
    { op: "attribute", id: "first", name: "aria-label", value: "Authored label" },
    { op: "attribute", id: "first", name: "aria-labelledby", value: "reference" },
    { op: "attribute", id: "second", name: "aria-label", value: "Authored label" },
    { op: "attribute", id: "second", name: "aria-labelledby", value: "reference" },
  ]);
  const names = async () => [await control(driver, "first", selection.role), await control(driver, "second", selection.role)];
  const referenced = await names();
  await driver.batch([
    { op: "attribute", id: "first", name: "aria-labelledby", value: null },
    { op: "attribute", id: "second", name: "aria-labelledby", value: null },
  ]);
  const authored = await names();
  await driver.batch([
    { op: "attribute", id: "first", name: "aria-label", value: null },
    { op: "attribute", id: "second", name: "aria-label", value: null },
  ]);
  return { referenced, authored, fallback: await names(), panel: await panel(driver, selection, "first") };
}

async function movingArtwork(driver: Driver, selection: Selection) {
  await driver.mount(markup(selection, "S", ""));
  const before = { control: await control(driver, "first", selection.role), axe: await nameFindings(driver) };
  await driver.batch([{ op: "insert", container: "parking", markup: icon }]);
  await driver.batch([{ op: "move", id: "artwork", to: "first" }]);
  const inserted = {
    control: await control(driver, "first", selection.role),
    panel: await panel(driver, selection, "first"),
    rendered: await iconRendered(driver),
    axe: await nameFindings(driver),
  };
  await driver.batch([
    { op: "text", id: "first-label", text: "New label" },
    { op: "text", id: "art-title", text: "Archive" },
    { op: "attribute", id: "artwork", name: "aria-hidden", value: "false" },
  ]);
  await driver.laterTask();
  const edited = { control: await control(driver, "first", selection.role), panel: await panel(driver, selection, "first") };
  await driver.batch([{ op: "move", id: "artwork", to: "second" }]);
  const reassigned = {
    first: await control(driver, "first", selection.role),
    second: await control(driver, "second", selection.role),
    rendered: await iconRendered(driver),
    axe: await nameFindings(driver),
  };
  await driver.batch([{ op: "move", id: "artwork", to: "parking" }]);
  return {
    before,
    inserted,
    edited,
    reassigned,
    removed: {
      control: await control(driver, "second", selection.role),
      authored: await driver.attribute("artwork", "aria-hidden"),
      rendered: await iconRendered(driver),
    },
  };
}

async function releaseUnauthoredArtwork(driver: Driver, selection: Selection) {
  await driver.mount(markup(selection, selection.label, ""));
  await driver.batch([{ op: "insert", container: "parking", markup: icon }]);
  const before = await driver.attribute("artwork", "aria-hidden");
  await driver.batch([{ op: "move", id: "artwork", to: "first" }]);
  const first = await control(driver, "first", selection.role);
  await driver.batch([{ op: "move", id: "artwork", to: "second" }]);
  const second = await control(driver, "second", selection.role);
  await driver.batch([{ op: "move", id: "artwork", to: "parking" }]);
  return { before, first, second, released: await driver.attribute("artwork", "aria-hidden") };
}

export const selectionIconScenarios = selections.flatMap((selection) => {
  const prefix = selection.joined ? "joined segment" : selection.item;
  const first = expectedControl(selection.label);
  const second = expectedControl("Other");
  return [
    {
      name: `${prefix}: a rendered titled SVG leaves the name and keyboard selection intact`,
      fixture: selection.fixture,
      run: (driver: Driver) => initialAndKeyboard(driver, selection),
      expected: {
        initial: {
          first,
          second,
          panel: expectedPanel(selection, selection.label),
          labelledBy: selection.fixture === "tabs" ? "first" : null,
          rendered: true,
        },
        moved: {
          focus: [`${selection.item}#second`],
          value: "second",
          events: [{ target: "choices", detail: { value: "second" } }],
          selected: "true",
          panel: expectedPanel(selection, "Other"),
          labelledBy: selection.fixture === "tabs" ? "second" : null,
        },
      },
    },
    {
      name: `${prefix}: an assigned icon preserves authored name precedence and stays out of the tree`,
      fixture: selection.fixture,
      run: (driver: Driver) => namesWithAuthoredLabels(driver, selection),
      expected: {
        referenced: [expectedControl("Referenced label"), expectedControl("Referenced label")],
        authored: [expectedControl("Authored label"), expectedControl("Authored label")],
        fallback: [first, second],
        panel: expectedPanel(selection, selection.label),
      },
    },
    {
      name: `${prefix}: inserting and moving a titled icon preserves a short accessible label and authored visibility`,
      fixture: selection.fixture,
      run: (driver: Driver) => movingArtwork(driver, selection),
      expected: {
        before: { control: expectedControl("S"), axe: [] },
        inserted: { control: expectedControl("S"), panel: expectedPanel(selection, "S"), rendered: true, axe: [] },
        edited: { control: expectedControl("New label"), panel: expectedPanel(selection, "New label") },
        reassigned: { first: expectedControl("New label"), second, rendered: true, axe: [] },
        removed: { control: second, authored: "false", rendered: true },
      },
    },
    {
      name: `${prefix}: releasing a titled icon restores the absence of aria-hidden`,
      fixture: selection.fixture,
      run: (driver: Driver) => releaseUnauthoredArtwork(driver, selection),
      expected: { before: null, first, second, released: null },
    },
  ];
});
