import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { brandPairs, fr026Foregrounds, styleTemplate } from "../node/brand-pairs-check.ts";
import type { PairEntry } from "../node/brand-pairs-check.ts";
import { expectedPainted, progressPairsCheck, styleTemplate as progressTemplate } from "../node/progress-pairs-check.ts";
import { copyFieldRows, linkRows, listboxRows, optionRows, segmentRows, segmentedChoiceRows, selectionPairs, tabPanelRows, tabRows, tabsRows } from "../node/selection-pairs-check.ts";
import { buildPackage, elements } from "./package-build.ts";

// The two builds as the package ships them (005 FR-001, FR-002, FR-004, FR-016, FR-029, FR-033; US1 scenario 17's
// import half; research.md R-05, T016), after the package's own build script:
// - the module build (dist/*.js) imports only its own files and `lit` or `lit/…`, and an element's module imports
//   neither the package root nor another element;
// - the browser build (dist/browser/ocelle-elements.js) is self-contained (no import statement and no dynamic import),
//   holds Lit's production build at the versions the lockfile resolves (lit-html 3.3.3, lit-element 4.2.2,
//   @lit/reactive-element 2.1.2) and none of its development build, no `ssr-dom-shim` and no console call, defines
//   `ocelle-icon` and `ocelle-brand-mark`, and starts with the licence banner;
// - from phase 5 (T055; US4 scenario 4, the stylesheet as shipped; analysis L5): the pairing check of
//   test/node/brand-pairs-check.ts on the `css` template of the built dist/ocelle-brand-mark.js finds exactly FR-026's
//   tokens per variant and every FR-026 pair checked in pairs.json, and dist/ocelle-brand-mark.js imports neither the
//   package root nor ocelle-icon.js;
// - 012 (tasks.md T020): dist/ocelle-button.js, imported by the root and importing no other element, and the browser
//   build defining `ocelle-button`; and (tasks.md T053) dist/ocelle-action-row.js the same way, `ocelle-action-row`.
// - since 014 phase 2 (research.md R-16, R-17; T017, T018): dist/ocelle-listbox.js imports ./ocelle-option.js (a parent's
//   entry defines its children) and dist/ocelle-option.js imports no other element; the selection pairs check of
//   test/node/selection-pairs-check.ts on the `css` templates of the built option and listbox finds R-15's tokens and
//   every pair checked; the browser build defines ocelle-listbox and ocelle-option.
// - since 014 phase 3 (T044, T045): dist/ocelle-tabs.js imports ./ocelle-tab.js and ./ocelle-tab-panel.js, and the tab
//   and the panel import no other element; the selection pairs check on the built tab, panel and tabs finds R-15's
//   tokens and every pair checked; the browser build defines the three.
// - since 014 phase 4 (T063, T064): dist/ocelle-segmented-choice.js imports ./ocelle-segment.js, and the segment imports
//   no other element; the selection pairs check on the built segment and segmented choice finds R-15's tokens and every
//   pair checked; the browser build defines both.
// - since 014 phase 5 (T078, T079): dist/ocelle-copy-field.js imports ./ocelle-icon.js and no other element; the
//   selection pairs check on the built copy field finds R-15's tokens and every pair checked; the browser build
//   defines it.
// - since 014 phase 6 (T094, T095): dist/ocelle-link.js imports the internal ./link-target.js and no element; the
//   selection pairs check on the built link finds R-15's tokens and every pair checked; the browser build defines it.
// - 018 (tasks.md T016): dist/ocelle-status-indicator.js the same way as 012's, `ocelle-status-indicator`; and (tasks.md T027)
//   dist/ocelle-metric.js the same way, `ocelle-metric`; and (tasks.md T038) dist/ocelle-pill-tag.js the same way,
//   `ocelle-pill-tag`, except that from phase 6 (US5, FR-034; review round 1, R1-01) it imports exactly one element
//   module, ./ocelle-tooltip.js, for the tooltip it renders.
const dist = join(elements, "dist");
const browserBuild = join(dist, "browser", "ocelle-elements.js");

/** The module specifiers a module imports or re-exports, static and dynamic. */
function specifiers(text: string): string[] {
  const found = [...text.matchAll(/(?:^|[;\s])(?:import|export)\s*(?:[^'";]*?\sfrom\s*)?["']([^"']+)["']/g), ...text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)];
  return [...new Set(found.map((match) => String(match[1])))].sort();
}

function moduleFiles(): string[] {
  return existsSync(dist) ? readdirSync(dist).filter((name) => name.endsWith(".js")).sort() : [];
}

beforeAll(async () => {
  await buildPackage();
}, 300_000);

describe("the module build (dist/*.js)", () => {
  it("imports only its own files and lit or lit/…: lit, and the root its element module", () => {
    const files = moduleFiles();
    const imported = files.flatMap((name) => specifiers(readFileSync(join(dist, name), "utf8")).map((specifier) => ({ name, specifier })));
    const own = (specifier: string): boolean => specifier.startsWith("./") && files.includes(specifier.slice(2));
    const lit = (specifier: string): boolean => specifier === "lit" || specifier.startsWith("lit/");
    expect({
      files: files.filter((name) => ["index.js", "ocelle-anchored-popover.js", "ocelle-icon.js", "ocelle-brand-mark.js", "ocelle-dialog.js", "ocelle-drawer.js", "ocelle-tooltip.js", "ocelle-card.js", "ocelle-section-header.js", "ocelle-page-header.js", "ocelle-context-sidebar.js", "ocelle-personal-rail.js", "ocelle-button.js", "ocelle-action-row.js", "browser.js"].includes(name)),
      outside: imported.filter(({ specifier }) => !own(specifier) && !lit(specifier)),
      litImported: imported.some(({ specifier }) => lit(specifier)),
      rootImportsAnchoredPopover: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-anchored-popover.js"),
      rootImportsIcon: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-icon.js"),
      rootImportsMark: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-brand-mark.js"),
      rootImportsDialog: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-dialog.js"),
      rootImportsDrawer: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-drawer.js"),
      rootImportsTooltip: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-tooltip.js"),
      rootImportsCard: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-card.js"),
      rootImportsHeader: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-section-header.js"),
      rootImportsPageHeader: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-page-header.js"),
      rootImportsSidebar: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-context-sidebar.js"),
      rootImportsRail: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-personal-rail.js"),
      rootImportsButton: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-button.js"),
      rootImportsRow: imported.some(({ name, specifier }) => name === "index.js" && specifier === "./ocelle-action-row.js"),
    }).toEqual({
      files: ["browser.js", "index.js", "ocelle-action-row.js", "ocelle-anchored-popover.js", "ocelle-brand-mark.js", "ocelle-button.js", "ocelle-card.js", "ocelle-context-sidebar.js", "ocelle-dialog.js", "ocelle-drawer.js", "ocelle-icon.js", "ocelle-page-header.js", "ocelle-personal-rail.js", "ocelle-section-header.js", "ocelle-tooltip.js"],
      outside: [],
      litImported: true,
      rootImportsAnchoredPopover: true,
      rootImportsIcon: true,
      rootImportsMark: true,
      rootImportsDialog: true,
      rootImportsDrawer: true,
      rootImportsTooltip: true,
      rootImportsCard: true,
      rootImportsHeader: true,
      rootImportsPageHeader: true,
      rootImportsSidebar: true,
      rootImportsRail: true,
      rootImportsButton: true,
      rootImportsRow: true,
    });
  });

  // 065 RISK-009: the component-owned styles module ships flat beside the element (dist/ocelle-button.styles.js, a
  // sanctioned addition to the packed file set), so the element imports its own styles module and no other element.
  it("dist/ocelle-button.js imports lit, the registration helper, the internal control and slot modules and its own styles module, but neither the package root nor another element (012 tasks.md T020)", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-button.js")) ? readFileSync(join(dist, "ocelle-button.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      control: imported.includes("./control.js"),
      iconSlot: imported.includes("./icon-slot.js"),
      root: imported.includes("./index.js"),
      styles: imported.includes("./ocelle-button.styles.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-") && !specifier.endsWith(".styles.js")),
    }).toEqual({ lit: true, define: true, control: true, iconSlot: true, root: false, styles: true, elements: [] });
  });

  it("dist/ocelle-action-row.js imports lit, the registration helper and the internal control and slot modules, but neither the package root nor another element (012 tasks.md T053)", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-action-row.js")) ? readFileSync(join(dist, "ocelle-action-row.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      control: imported.includes("./control.js"),
      iconSlot: imported.includes("./icon-slot.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, control: true, iconSlot: true, root: false, elements: [] });
  });

  it("dist/ocelle-brand-mark.js imports lit and the registration helper, but neither the package root nor ocelle-icon.js (US1-17)", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-brand-mark.js")) ? readFileSync(join(dist, "ocelle-brand-mark.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      root: imported.includes("./index.js"),
      icon: imported.includes("./ocelle-icon.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, root: false, icon: false, elements: [] });
  });

  it("the css template of dist/ocelle-brand-mark.js paints exactly FR-026's tokens per variant, each FR-026 pair a checked row of pairs.json (US4-4, the stylesheet as shipped)", () => {
    const shipped = styleTemplate(existsSync(join(dist, "ocelle-brand-mark.js")) ? readFileSync(join(dist, "ocelle-brand-mark.js"), "utf8") : "");
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    expect(brandPairs(shipped, pairs)).toEqual({ painted: fr026Foregrounds, missing: [] });
  });

  // 008 tasks.md T019: the dialog's module imports Lit, the registration helper and the overlays' internal base, which
  // imports the icon it renders; neither imports the package root.
  it("dist/ocelle-dialog.js imports lit, the registration helper and ./overlay.js, not the package root; dist/overlay.js imports ./ocelle-icon.js", () => {
    const read = (name: string): string[] => specifiers(existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");
    const dialog = read("ocelle-dialog.js");
    const overlay = read("overlay.js");
    expect({
      lit: dialog.includes("lit"),
      define: dialog.includes("./define.js"),
      base: dialog.includes("./overlay.js"),
      root: dialog.includes("./index.js") || overlay.includes("./index.js"),
      icon: overlay.includes("./ocelle-icon.js"),
    }).toEqual({ lit: true, define: true, base: true, root: false, icon: true });
  });

  // 008 tasks.md T032: the drawer's module imports Lit, the registration helper and the overlays' internal base, not
  // the package root and not the dialog's module.
  it("dist/ocelle-drawer.js imports lit, the registration helper and ./overlay.js, neither the package root nor ./ocelle-dialog.js", () => {
    const drawer = specifiers(existsSync(join(dist, "ocelle-drawer.js")) ? readFileSync(join(dist, "ocelle-drawer.js"), "utf8") : "");
    expect({
      lit: drawer.includes("lit"),
      define: drawer.includes("./define.js"),
      base: drawer.includes("./overlay.js"),
      root: drawer.includes("./index.js"),
      dialog: drawer.includes("./ocelle-dialog.js"),
    }).toEqual({ lit: true, define: true, base: true, root: false, dialog: false });
  });

  // 008 tasks.md T043: the tooltip's module imports Lit and the registration helper; it imports neither the package
  // root, nor another element, nor the overlays' internal base (which would define ocelle-icon).
  it("dist/ocelle-tooltip.js imports lit and the registration helper, neither the package root, another element nor ./overlay.js", () => {
    const tooltip = specifiers(existsSync(join(dist, "ocelle-tooltip.js")) ? readFileSync(join(dist, "ocelle-tooltip.js"), "utf8") : "");
    expect({
      exists: existsSync(join(dist, "ocelle-tooltip.js")),
      lit: tooltip.includes("lit"),
      define: tooltip.includes("./define.js"),
      root: tooltip.includes("./index.js"),
      base: tooltip.includes("./overlay.js"),
      elements: tooltip.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ exists: true, lit: true, define: true, root: false, base: false, elements: [] });
  });

  it("dist/ocelle-icon.js imports lit and the registration helper, but neither the package root nor another element", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-icon.js")) ? readFileSync(join(dist, "ocelle-icon.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, root: false, elements: [] });
  });
});

describe("the module build of the listbox (dist/ocelle-listbox.js, dist/ocelle-option.js)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-listbox.js imports lit, the registration helper and ./ocelle-option.js, and not the package root; dist/ocelle-option.js imports no other element", () => {
    const listbox = specifiers(read("ocelle-listbox.js"));
    const option = specifiers(read("ocelle-option.js"));
    expect({
      lit: listbox.includes("lit"),
      define: listbox.includes("./define.js"),
      root: listbox.includes("./index.js"),
      elements: listbox.filter((specifier) => specifier.startsWith("./ocelle-")),
      optionElements: option.filter((specifier) => specifier.startsWith("./ocelle-")),
      optionDefine: option.includes("./define.js"),
    }).toEqual({ lit: true, define: true, root: false, elements: ["./ocelle-option.js"], optionElements: [], optionDefine: true });
  });

  it("the css templates of the built option and listbox paint R-15's tokens, each R-15 pair a checked row of pairs.json (the stylesheets as shipped)", () => {
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    expect({
      option: selectionPairs(styleTemplate(read("ocelle-option.js")), optionRows.pairs, pairs),
      listbox: selectionPairs(styleTemplate(read("ocelle-listbox.js")), listboxRows.pairs, pairs),
      listboxSheet: styleTemplate(read("ocelle-listbox.js")) !== "",
    }).toEqual({ option: { painted: optionRows.painted, missing: [] }, listbox: { painted: listboxRows.painted, missing: [] }, listboxSheet: true });
  });
});

describe("the module build of the tabs (dist/ocelle-tabs.js, dist/ocelle-tab.js, dist/ocelle-tab-panel.js)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-tabs.js imports lit, the registration helper, ./ocelle-tab.js and ./ocelle-tab-panel.js, and not the package root; the tab and the panel import no other element", () => {
    const tabs = specifiers(read("ocelle-tabs.js"));
    expect({
      lit: tabs.includes("lit"),
      define: tabs.includes("./define.js"),
      root: tabs.includes("./index.js"),
      elements: tabs.filter((specifier) => specifier.startsWith("./ocelle-")).sort(),
      tabElements: specifiers(read("ocelle-tab.js")).filter((specifier) => specifier.startsWith("./ocelle-")),
      panelElements: specifiers(read("ocelle-tab-panel.js")).filter((specifier) => specifier.startsWith("./ocelle-")),
      childDefine: [specifiers(read("ocelle-tab.js")).includes("./define.js"), specifiers(read("ocelle-tab-panel.js")).includes("./define.js")],
    }).toEqual({ lit: true, define: true, root: false, elements: ["./ocelle-tab-panel.js", "./ocelle-tab.js"], tabElements: [], panelElements: [], childDefine: [true, true] });
  });

  it("the css templates of the built tab, panel and tabs paint R-15's tokens, each R-15 pair a checked row of pairs.json (the stylesheets as shipped)", () => {
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    expect({
      tab: selectionPairs(styleTemplate(read("ocelle-tab.js")), tabRows.pairs, pairs),
      panel: selectionPairs(styleTemplate(read("ocelle-tab-panel.js")), tabPanelRows.pairs, pairs),
      tabs: selectionPairs(styleTemplate(read("ocelle-tabs.js")), tabsRows.pairs, pairs),
      sheets: ["ocelle-tab.js", "ocelle-tab-panel.js", "ocelle-tabs.js"].map((name) => styleTemplate(read(name)) !== ""),
    }).toEqual({ tab: { painted: tabRows.painted, missing: [] }, panel: { painted: tabPanelRows.painted, missing: [] }, tabs: { painted: tabsRows.painted, missing: [] }, sheets: [true, true, true] });
  });
});

describe("the module build of the segmented choice (dist/ocelle-segmented-choice.js, dist/ocelle-segment.js)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-segmented-choice.js imports lit, the registration helper and ./ocelle-segment.js, and not the package root; the segment imports no other element", () => {
    const group = specifiers(read("ocelle-segmented-choice.js"));
    expect({
      lit: group.includes("lit"),
      define: group.includes("./define.js"),
      root: group.includes("./index.js"),
      elements: group.filter((specifier) => specifier.startsWith("./ocelle-")).sort(),
      segmentElements: specifiers(read("ocelle-segment.js")).filter((specifier) => specifier.startsWith("./ocelle-")),
      childDefine: specifiers(read("ocelle-segment.js")).includes("./define.js"),
    }).toEqual({ lit: true, define: true, root: false, elements: ["./ocelle-segment.js"], segmentElements: [], childDefine: true });
  });

  it("the css templates of the built segment and segmented choice paint R-15's tokens, each R-15 pair a checked row of pairs.json (the stylesheets as shipped)", () => {
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    expect({
      segment: selectionPairs(styleTemplate(read("ocelle-segment.js")), segmentRows.pairs, pairs),
      group: selectionPairs(styleTemplate(read("ocelle-segmented-choice.js")), segmentedChoiceRows.pairs, pairs),
      sheets: ["ocelle-segment.js", "ocelle-segmented-choice.js"].map((name) => styleTemplate(read(name)) !== ""),
    }).toEqual({ segment: { painted: segmentRows.painted, missing: [] }, group: { painted: segmentedChoiceRows.painted, missing: [] }, sheets: [true, true] });
  });
});

describe("the module build of the copy field (dist/ocelle-copy-field.js)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-copy-field.js imports lit, the registration helper and ./ocelle-icon.js, and not the package root or another element", () => {
    const field = specifiers(read("ocelle-copy-field.js"));
    expect({
      lit: field.includes("lit"),
      define: field.includes("./define.js"),
      root: field.includes("./index.js"),
      elements: field.filter((specifier) => specifier.startsWith("./ocelle-")).sort(),
    }).toEqual({ lit: true, define: true, root: false, elements: ["./ocelle-icon.js"] });
  });

  it("the css template of the built copy field paints R-15's tokens, each R-15 pair a checked row of pairs.json (the stylesheet as shipped)", () => {
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    const sheet = styleTemplate(read("ocelle-copy-field.js"));
    expect({ sheet: sheet !== "", field: selectionPairs(sheet, copyFieldRows.pairs, pairs) }).toEqual({ sheet: true, field: { painted: copyFieldRows.painted, missing: [] } });
  });
});

describe("the module build of the link (dist/ocelle-link.js)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-link.js imports lit, the registration helper and the internal ./link-target.js, and not the package root or any element", () => {
    const link = specifiers(read("ocelle-link.js"));
    expect({
      lit: link.includes("lit"),
      define: link.includes("./define.js"),
      target: link.includes("./link-target.js"),
      root: link.includes("./index.js"),
      elements: link.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, target: true, root: false, elements: [] });
  });

  it("the css template of the built link paints R-15's tokens, each R-15 pair a checked row of pairs.json (the stylesheet as shipped)", () => {
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    const sheet = styleTemplate(read("ocelle-link.js"));
    expect({ sheet: sheet !== "", link: selectionPairs(sheet, linkRows.pairs, pairs) }).toEqual({ sheet: true, link: { painted: linkRows.painted, missing: [] } });
  });
});

// 011 (FR-001, contracts/elements-package.md § Entry points; T015): each new element module imports lit, the
// registration helper and its own internal modules, and neither the package root nor another element's module.
describe("the module build's 011 element modules", () => {
  const imports = (file: string): string[] => specifiers(existsSync(join(dist, file)) ? readFileSync(join(dist, file), "utf8") : "");

  it("dist/ocelle-section-header.js imports lit, the registration helper, the slot state and the card context, and neither the package root nor another element", () => {
    const imported = imports("ocelle-section-header.js");
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")),
    }).toEqual({ lit: true, own: ["./card-context.js", "./define.js", "./slot-state.js"], outside: [] });
  });

  it("dist/ocelle-card.js imports lit, the registration helper, the slot state and the card context, and neither the package root nor ocelle-section-header.js", () => {
    const imported = imports("ocelle-card.js");
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")),
    }).toEqual({ lit: true, own: ["./card-context.js", "./define.js", "./slot-state.js"], outside: [] });
  });
});

// 011 phase 3 (FR-001, contracts/elements-package.md § Entry points; T027): the page header's module imports lit, the
// registration helper and the slot state, and neither the package root, the card context nor another element's module.
describe("the module build's page-header module", () => {
  it("dist/ocelle-page-header.js imports lit, the registration helper and the slot state, and neither the package root, the card context nor another element", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-page-header.js")) ? readFileSync(join(dist, "ocelle-page-header.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")),
    }).toEqual({ lit: true, own: ["./define.js", "./slot-state.js"], outside: [] });
  });
});

// 011 phase 4 (FR-001, contracts/elements-package.md § Entry points; T034): the context sidebar's module imports lit,
// the registration helper, the naming module (its internals key and accessible name) and the slot state, and neither
// the package root, the card context nor another element's module.
describe("the module build's context-sidebar module", () => {
  it("dist/ocelle-context-sidebar.js imports lit, the registration helper, the naming module and the slot state, and neither the package root, the card context nor another element", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-context-sidebar.js")) ? readFileSync(join(dist, "ocelle-context-sidebar.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")),
    }).toEqual({ lit: true, own: ["./define.js", "./naming.js", "./slot-state.js"], outside: [] });
  });
});

// 011 phase 5 (FR-001, contracts/elements-package.md § Entry points; T042): the personal rail's module imports lit,
// the registration helper, the naming module (its internals key and accessible name) and the slot state, and neither
// the package root, the card context nor another element's module.
describe("the module build's personal-rail module", () => {
  it("dist/ocelle-personal-rail.js imports lit, the registration helper, the naming module and the slot state, and neither the package root, the card context nor another element", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-personal-rail.js")) ? readFileSync(join(dist, "ocelle-personal-rail.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")),
    }).toEqual({ lit: true, own: ["./define.js", "./naming.js", "./slot-state.js"], outside: [] });
  });
});

// 011 phase 4 review R2-02 (landing L1-02; FR-034, research.md R-11 § Type declarations; T051): the published type
// declarations, like the manifest, do not declare the internals key: the landmark classes' declarations declare
// `label` and no `internalsKey` (neither the `[internalsKey]` member nor its import), and the naming module's declare
// `accessibleName` and no `internalsKey` export. Each "no" sits beside its positive in the same assertion.
describe("the module build's type declarations", () => {
  const declarations = (file: string): string => (existsSync(join(dist, file)) ? readFileSync(join(dist, file), "utf8") : "");

  it("emits the popover declaration with its documented host API", () => {
    const popover = declarations("ocelle-anchored-popover.d.ts");
    expect({
      root: declarations("index.d.ts").includes('export { OcelleAnchoredPopover } from "./ocelle-anchored-popover.js"'),
      publicClass: popover.includes("export declare class OcelleAnchoredPopover"),
      documentedClose: /\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*close\(\): void;/.test(popover),
    }).toEqual({ root: true, publicClass: true, documentedClose: true });
  });

  it("dist/ocelle-context-sidebar.d.ts and dist/ocelle-personal-rail.d.ts declare label and no internalsKey, and dist/naming.d.ts declares accessibleName and no internalsKey", () => {
    const read = (file: string, positive: string): { readonly declares: boolean; readonly internalsKey: boolean } => {
      const text = declarations(file);
      return { declares: text.includes(positive), internalsKey: text.includes("internalsKey") };
    };
    expect({
      sidebar: read("ocelle-context-sidebar.d.ts", "label: string | undefined;"),
      rail: read("ocelle-personal-rail.d.ts", "label: string | undefined;"),
      naming: read("naming.d.ts", "export declare function accessibleName("),
    }).toEqual({
      sidebar: { declares: true, internalsKey: false },
      rail: { declares: true, internalsKey: false },
      naming: { declares: true, internalsKey: false },
    });
  });
});

// 013 (T007; contracts/elements.md § Modules and exports, PLAN-CORRECTNESS-1-012 (a)): the container import rule. A
// container module imports its item element and no other element: dist/ocelle-facts.js imports ./ocelle-fact.js and
// no other element module, and dist/ocelle-fact.js imports none; the sheet's shipped stylesheet holds its two-column
// tracks (R-03) and the threshold's default (R-02).
describe("the module build of ocelle-facts and ocelle-fact (013)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-facts.js imports lit, the registration helper and ./ocelle-fact.js, and no other element module nor the root", () => {
    const imported = specifiers(read("ocelle-facts.js"));
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, root: false, elements: ["./ocelle-fact.js"] });
  });

  it("dist/ocelle-fact.js imports lit and the registration helper, and no element module nor the root", () => {
    const imported = specifiers(read("ocelle-fact.js"));
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, root: false, elements: [] });
  });

  it("dist/ocelle-facts.js ships the two-column tracks fit-content(50%) minmax(0, 1fr), the four grid tracks and the threshold's default calc(var(--ocelle-space-10) * 6)", () => {
    const code = read("ocelle-facts.js").replace(/\s+/g, " ");
    expect({
      columns: code.includes("grid-template-columns: fit-content(50%) minmax(0, 1fr)"),
      grid: code.includes("grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)"),
      threshold: code.includes("calc(var(--ocelle-space-10) * 6)"),
    }).toEqual({ columns: true, grid: true, threshold: true });
  });
});

// 013 phase 2 (T025; contracts/elements.md § Modules and exports; research.md R-04): dist/ocelle-empty-state.js imports
// no element module, and its shipped stylesheet spans a slotted `ocelle-progress` across the column up to the reading
// measure, the rule phase 2's stand-in cannot reach (its plant runs in phase 3 against the real bar).
describe("the module build of ocelle-empty-state (013)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-empty-state.js imports lit and the registration helper, and no element module nor the root", () => {
    const imported = specifiers(read("ocelle-empty-state.js"));
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, root: false, elements: [] });
  });

  it("dist/ocelle-empty-state.js ships ::slotted(ocelle-progress) with inline-size 100% and max-inline-size var(--ocelle-measure-reading)", () => {
    const code = read("ocelle-empty-state.js").replace(/\s+/g, " ");
    expect({
      rule: /::slotted\(ocelle-progress\) \{ inline-size: 100%; max-inline-size: var\(--ocelle-measure-reading\);? \}/.test(code),
    }).toEqual({ rule: true });
  });
});

// 013 phase 3 (T040, T041; contracts/elements.md § Modules and exports; contracts/checks.md § Contrast):
// dist/ocelle-progress.js imports no element module, and its shipped stylesheet paints the same tokens as the source,
// each pair the bar makes a checked row of pairs.json (the stylesheet as shipped).
describe("the module build of ocelle-progress (013)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-progress.js imports lit and the registration helper, and no element module nor the root", () => {
    const imported = specifiers(read("ocelle-progress.js"));
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, root: false, elements: [] });
  });

  it("the css template of dist/ocelle-progress.js paints the mark and edge in color-accent-strong, the track in color-inset and its boundary in color-control-border or, tinted, color-accent-strong, each pair a checked row of pairs.json", () => {
    const pairs = JSON.parse(readFileSync(join(elements, "..", "tokens", "contrast", "pairs.json"), "utf8")) as PairEntry[];
    expect(progressPairsCheck(progressTemplate(read("ocelle-progress.js")), pairs)).toEqual({ painted: expectedPainted, missing: [] });
  });
});

// 020 phase 1 (T006; contracts/elements.md § Internal modules used): dist/ocelle-disclosure.js imports lit, the
// registration helper, the control and slot-convention modules and `ocelle-icon` for its chevron, and no other element
// module nor the root.
describe("the module build of ocelle-disclosure (020)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-disclosure.js imports lit, the registration helper, src/control and src/icon-slot, and of the element modules only ocelle-icon, not the root", () => {
    const imported = specifiers(read("ocelle-disclosure.js"));
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      control: imported.includes("./control.js"),
      iconSlot: imported.includes("./icon-slot.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, control: true, iconSlot: true, root: false, elements: ["./ocelle-icon.js"] });
  });
});

// 020 phase 2 (T026; contracts/elements.md § Internal modules used): dist/ocelle-code-block.js imports lit, the
// registration helper and the overflow-region module, and no element module nor the root.
describe("the module build of ocelle-code-block (020)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-code-block.js imports lit, the registration helper and src/overflow-region, and no element module, not the root", () => {
    const imported = specifiers(read("ocelle-code-block.js"));
    expect({
      lit: imported.includes("lit"),
      define: imported.includes("./define.js"),
      region: imported.includes("./overflow-region.js"),
      root: imported.includes("./index.js"),
      elements: imported.filter((specifier) => specifier.startsWith("./ocelle-")),
    }).toEqual({ lit: true, define: true, region: true, root: false, elements: [] });
  });
});

// 018 (tasks.md T016): dist/ocelle-status-indicator.js imports lit, the registration helper and the internal naming and
// status modules, and no element module nor the root; the root imports it, and the browser build defines the element.
describe("the module build of ocelle-status-indicator (018)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-status-indicator.js imports lit, ./define.js, ./naming.js and ./status.js, and no element module nor the root, and dist/index.js imports it", () => {
    const imported = specifiers(read("ocelle-status-indicator.js"));
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      rootImportsIt: specifiers(read("index.js")).includes("./ocelle-status-indicator.js"),
      status: existsSync(join(dist, "status.js")),
    }).toEqual({ lit: true, own: ["./define.js", "./naming.js", "./status.js"], rootImportsIt: true, status: true });
  });

  it("the browser build defines ocelle-status-indicator", () => {
    expect(read(join("browser", "ocelle-elements.js")).includes('"ocelle-status-indicator"')).toBe(true);
  });
});

// 018 (tasks.md T027): dist/ocelle-metric.js imports lit and the registration helper, and no element module nor the
// root; the root imports it, and the browser build defines the element.
describe("the module build of ocelle-metric (018)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-metric.js imports lit and ./define.js, and no element module nor the root, and dist/index.js imports it", () => {
    const imported = specifiers(read("ocelle-metric.js"));
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      rootImportsIt: specifiers(read("index.js")).includes("./ocelle-metric.js"),
    }).toEqual({ lit: true, own: ["./define.js"], rootImportsIt: true });
  });

  it("the browser build defines ocelle-metric", () => {
    expect(read(join("browser", "ocelle-elements.js")).includes('"ocelle-metric"')).toBe(true);
  });
});

// 018 (tasks.md T038; phase 6, FR-034, contracts/elements-status.md: the entry point also defines `ocelle-tooltip`;
// review round 1, R1-01): dist/ocelle-pill-tag.js imports lit, the internal control conventions (for `linkHref`), the
// registration helper, the slot convention, the status vocabulary and exactly one element module, ./ocelle-tooltip.js
// (the tooltip around an interactive pill's control), and no other element module nor the root; the root imports it,
// and the browser build defines the element.
describe("the module build of ocelle-pill-tag (018)", () => {
  const read = (name: string): string => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), "utf8") : "");

  it("dist/ocelle-pill-tag.js imports lit, ./control.js, ./define.js, ./icon-slot.js, ./ocelle-tooltip.js and ./status.js, and no other element module nor the root, and dist/index.js imports it", () => {
    const imported = specifiers(read("ocelle-pill-tag.js"));
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      rootImportsIt: specifiers(read("index.js")).includes("./ocelle-pill-tag.js"),
    }).toEqual({ lit: true, own: ["./control.js", "./define.js", "./icon-slot.js", "./ocelle-tooltip.js", "./status.js"], rootImportsIt: true });
  });

  it("the browser build defines ocelle-pill-tag", () => {
    expect(read(join("browser", "ocelle-elements.js")).includes('"ocelle-pill-tag"')).toBe(true);
  });
});

describe("the browser build (dist/browser/ocelle-elements.js)", () => {
  const text = (): string => (existsSync(browserBuild) ? readFileSync(browserBuild, "utf8") : "");

  it("is self-contained: it defines ocelle-icon, ocelle-brand-mark, ocelle-dialog, ocelle-drawer, ocelle-tooltip, ocelle-card, ocelle-section-header, ocelle-page-header, ocelle-context-sidebar, ocelle-personal-rail, ocelle-button, ocelle-action-row, ocelle-facts, ocelle-fact, ocelle-empty-state, ocelle-progress, ocelle-listbox, ocelle-option, ocelle-tabs, ocelle-tab, ocelle-tab-panel, ocelle-segmented-choice, ocelle-segment, ocelle-copy-field, ocelle-link, ocelle-disclosure and ocelle-code-block, with no import statement and no dynamic import", () => {
    const code = text();
    expect({
      exists: code !== "",
      definesAnchoredPopover: code.includes('"ocelle-anchored-popover"'),
      definesIcon: code.includes('"ocelle-icon"'),
      definesMark: code.includes('"ocelle-brand-mark"'),
      definesDialog: code.includes('"ocelle-dialog"'),
      definesDrawer: code.includes('"ocelle-drawer"'),
      definesTooltip: code.includes('"ocelle-tooltip"'),
      definesCard: code.includes('"ocelle-card"'),
      definesHeader: code.includes('"ocelle-section-header"'),
      definesPageHeader: code.includes('"ocelle-page-header"'),
      definesSidebar: code.includes('"ocelle-context-sidebar"'),
      definesRail: code.includes('"ocelle-personal-rail"'),
      definesButton: code.includes('"ocelle-button"'),
      definesRow: code.includes('"ocelle-action-row"'),
      definesFacts: code.includes('"ocelle-facts"') && code.includes('"ocelle-fact"'),
      definesEmptyState: code.includes('"ocelle-empty-state"'),
      definesProgress: code.includes('"ocelle-progress"'),
      definesListbox: code.includes('"ocelle-listbox"') && code.includes('"ocelle-option"'),
      definesTabs: code.includes('"ocelle-tabs"') && code.includes('"ocelle-tab"') && code.includes('"ocelle-tab-panel"'),
      definesSegmentedChoice: code.includes('"ocelle-segmented-choice"') && code.includes('"ocelle-segment"'),
      definesCopyField: code.includes('"ocelle-copy-field"'),
      definesLink: code.includes('"ocelle-link"'),
      definesDisclosure: code.includes('"ocelle-disclosure"'),
      definesCodeBlock: code.includes('"ocelle-code-block"'),
      specifiers: specifiers(code),
      dynamicImport: /\bimport\s*\(/.test(code),
    }).toEqual({
      exists: true,
      definesAnchoredPopover: true,
      definesIcon: true,
      definesMark: true,
      definesDialog: true,
      definesDrawer: true,
      definesTooltip: true,
      definesCard: true,
      definesHeader: true,
      definesPageHeader: true,
      definesSidebar: true,
      definesRail: true,
      definesButton: true,
      definesRow: true,
      definesFacts: true,
      definesEmptyState: true,
      definesProgress: true,
      definesListbox: true,
      definesTabs: true,
      definesSegmentedChoice: true,
      definesCopyField: true,
      definesLink: true,
      definesDisclosure: true,
      definesCodeBlock: true,
      specifiers: [],
      dynamicImport: false,
    });
  });

  it("holds Lit's production build at the locked versions, not its development build, no ssr-dom-shim and no console call", () => {
    const code = text();
    expect({
      litHtml: code.includes("litHtmlVersions") && /["']3\.3\.3["']/.test(code),
      litElement: code.includes("litElementVersions") && /["']4\.2\.2["']/.test(code),
      reactiveElement: code.includes("reactiveElementVersions") && /["']2\.1\.2["']/.test(code),
      development: ["lit-html/development", "dev mode", "development/"].filter((marker) => code.includes(marker)),
      ssrDomShim: code.includes("ssr-dom-shim"),
      console: code.includes("console."),
    }).toEqual({ litHtml: true, litElement: true, reactiveElement: true, development: [], ssrDomShim: false, console: false });
  });

  it("starts with the licence banner naming @ocelle/elements under Apache-2.0, Lit's copyright and BSD-3-Clause, and THIRD_PARTY_NOTICES", () => {
    const first = text().split("\n")[0] ?? "";
    expect({
      opens: first.startsWith("/*!"),
      statements: [
        "@ocelle/elements, Apache-2.0",
        "Includes Lit (lit, lit-html, lit-element, @lit/reactive-element), Copyright Google LLC, BSD-3-Clause",
        "Full notices: THIRD_PARTY_NOTICES in the @ocelle/elements package",
      ].filter((statement) => !first.includes(statement)),
    }).toEqual({ opens: true, statements: [] });
  });
});

// 019 (FR-040, contracts/ocelle-data-table.md; tasks.md T010): the data table's module imports lit, the registration
// helper and 009's overflow-region module it is built on, and neither the package root nor another element's module.
describe("the module build's data-table module", () => {
  it("dist/ocelle-data-table.js imports lit, the registration helper and the overflow-region module, and neither the package root nor another element", () => {
    const imported = specifiers(existsSync(join(dist, "ocelle-data-table.js")) ? readFileSync(join(dist, "ocelle-data-table.js"), "utf8") : "");
    expect({
      lit: imported.includes("lit"),
      own: imported.filter((specifier) => specifier.startsWith("./")),
      outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")),
    }).toEqual({ lit: true, own: ["./define.js", "./overflow-region.js"], outside: [] });
  });
});

// 019 phase 2 (FR-040, contracts/ocelle-event-timeline.md, contracts/ocelle-timeline-event.md; tasks.md T034): the
// timeline's module imports its event's module, the registration helper, the overflow-region module (for
// `resolveName`) and the internal timeline-time module, and no other element; the event's module imports no element.
describe("the module build's timeline modules", () => {
  const imports = (file: string): string[] => specifiers(existsSync(join(dist, file)) ? readFileSync(join(dist, file), "utf8") : "");
  const own = (file: string): unknown => {
    const imported = imports(file);
    return { lit: imported.includes("lit"), own: imported.filter((specifier) => specifier.startsWith("./")), outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")) };
  };

  it("dist/ocelle-event-timeline.js imports ./ocelle-timeline-event.js and no other element module, with the registration helper, the overflow-region and the timeline-time modules", () => {
    expect(own("ocelle-event-timeline.js")).toEqual({ lit: true, own: ["./define.js", "./ocelle-timeline-event.js", "./overflow-region.js", "./timeline-time.js"], outside: [] });
  });

  it("dist/ocelle-timeline-event.js imports no element module, only the registration helper and the timeline-time module", () => {
    expect(own("ocelle-timeline-event.js")).toEqual({ lit: true, own: ["./define.js", "./timeline-time.js"], outside: [] });
  });
});

// 019 phase 3 (FR-040, contracts/ocelle-evidence-chain.md, contracts/ocelle-evidence-step.md; tasks.md T057): the
// chain's module imports its step's module, the registration helper and the overflow-region module (for
// `resolveName`), and no other element; the step's module imports no element.
describe("the module build's evidence-chain modules", () => {
  const imports = (file: string): string[] => specifiers(existsSync(join(dist, file)) ? readFileSync(join(dist, file), "utf8") : "");
  const own = (file: string): unknown => {
    const imported = imports(file);
    return { lit: imported.includes("lit"), own: imported.filter((specifier) => specifier.startsWith("./")), outside: imported.filter((specifier) => !specifier.startsWith("./") && specifier !== "lit" && !specifier.startsWith("lit/")) };
  };

  it("dist/ocelle-evidence-chain.js imports ./ocelle-evidence-step.js and no other element module, with the registration helper and the overflow-region module", () => {
    expect(own("ocelle-evidence-chain.js")).toEqual({ lit: true, own: ["./define.js", "./ocelle-evidence-step.js", "./overflow-region.js"], outside: [] });
  });

  it("dist/ocelle-evidence-step.js imports no element module, only the registration helper", () => {
    expect(own("ocelle-evidence-step.js")).toEqual({ lit: true, own: ["./define.js"], outside: [] });
  });
});
