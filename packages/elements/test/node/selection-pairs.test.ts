import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { copyFieldRows, linkRows, listboxRows, optionRows, paintedTokens, segmentRows, segmentedChoiceRows, selectionPairs, styleTemplate, tabPanelRows, tabRows, tabsRows } from "./selection-pairs-check.ts";
import type { PairEntry } from "./selection-pairs-check.ts";

// The listbox's colour pairs, since phase 3 the tabs', since phase 4 the segmented choice's and since phase 5 the copy field's and since phase 6 the link's (014 spec FR-058; research.md R-15, R-17; T018), on the element source: the colour tokens
// the style templates of `ocelle-option.ts` and `ocelle-listbox.ts` paint per role are exactly R-15's (the option's text
// `ink` and `disabled-ink`, fill `hover-bg`, bar `accent-strong`, ring `color-focus`; the listbox none), and every pair
// of R-15's rows is a `checked` row of packages/tokens/contrast/pairs.json in both themes (`disabled-ink` exempt). In
// the same test the check runs on a copy of pairs.json with the light `color-accent-strong` on `color-canvas` row
// removed and reports that pair, and on a stylesheet whose bar is `control-border` and reports the token. The built
// stylesheets are checked the same way in test/build/build.test.ts.
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");
const pairs = JSON.parse(read("../../../tokens/contrast/pairs.json")) as PairEntry[];
const withoutCanvasBar = pairs.filter((entry) => !(entry.theme === "light" && entry.fg === "color-accent-strong" && entry.bg === "color-canvas"));

describe("the listbox's, the tabs', the segmented choice's, the copy field's and the link's colour pairs (FR-058, R-15, R-17)", () => {
  it("ocelle-option paints exactly R-15's tokens per role, every R-15 pair checked in pairs.json, and the planted copy without the light canvas bar row reports it", () => {
    const option = styleTemplate(read("../../src/components/atoms/ocelle-option/ocelle-option.ts") + read("../../src/components/atoms/ocelle-option/ocelle-option.styles.ts"));
    expect(selectionPairs(option, optionRows.pairs, pairs)).toEqual({ painted: optionRows.painted, missing: [] });
    expect(selectionPairs(option, optionRows.pairs, withoutCanvasBar)).toEqual({ painted: optionRows.painted, missing: ["color-accent-strong on color-canvas in light"] });
  });

  it("ocelle-listbox paints no colour token of its own", () => {
    const listbox = styleTemplate(read("../../src/components/molecules/ocelle-listbox/ocelle-listbox.ts") + read("../../src/components/molecules/ocelle-listbox/ocelle-listbox.styles.ts"));
    expect(listbox).not.toBe("");
    expect(selectionPairs(listbox, listboxRows.pairs, pairs)).toEqual({ painted: listboxRows.painted, missing: [] });
  });

  it("ocelle-tab paints exactly R-15's tokens per role, every R-15 pair checked in pairs.json, and the planted copy without the light canvas bar row reports it (014 phase 3)", () => {
    const tab = styleTemplate(read("../../src/components/atoms/ocelle-tab/ocelle-tab.ts") + read("../../src/components/atoms/ocelle-tab/ocelle-tab.styles.ts"));
    expect(selectionPairs(tab, tabRows.pairs, pairs)).toEqual({ painted: tabRows.painted, missing: [] });
    expect(selectionPairs(tab, tabRows.pairs, withoutCanvasBar)).toEqual({ painted: tabRows.painted, missing: ["color-accent-strong on color-canvas in light"] });
  });

  it("ocelle-tab-panel paints only its focus outline in color-focus, every pair checked; ocelle-tabs paints no colour token of its own (014 phase 3)", () => {
    const panel = styleTemplate(read("../../src/components/molecules/ocelle-tab-panel/ocelle-tab-panel.ts") + read("../../src/components/molecules/ocelle-tab-panel/ocelle-tab-panel.styles.ts"));
    const tabs = styleTemplate(read("../../src/components/molecules/ocelle-tabs/ocelle-tabs.ts") + read("../../src/components/molecules/ocelle-tabs/ocelle-tabs.styles.ts"));
    expect({ panelSheet: panel !== "", tabsSheet: tabs !== "" }).toEqual({ panelSheet: true, tabsSheet: true });
    expect(selectionPairs(panel, tabPanelRows.pairs, pairs)).toEqual({ painted: tabPanelRows.painted, missing: [] });
    expect(selectionPairs(tabs, tabsRows.pairs, pairs)).toEqual({ painted: tabsRows.painted, missing: [] });
  });

  it("ocelle-segment paints exactly R-15's tokens per role, every R-15 pair checked in pairs.json, and the planted copy without the light canvas bar row reports it (014 phase 4)", () => {
    const segment = styleTemplate(read("../../src/components/atoms/ocelle-segment/ocelle-segment.ts") + read("../../src/components/atoms/ocelle-segment/ocelle-segment.styles.ts"));
    expect(selectionPairs(segment, segmentRows.pairs, pairs)).toEqual({ painted: segmentRows.painted, missing: [] });
    expect(selectionPairs(segment, segmentRows.pairs, withoutCanvasBar)).toEqual({ painted: segmentRows.painted, missing: ["color-accent-strong on color-canvas in light"] });
  });

  it("ocelle-segmented-choice paints no colour token of its own (014 phase 4)", () => {
    const group = styleTemplate(read("../../src/components/atoms/ocelle-segmented-choice/ocelle-segmented-choice.ts") + read("../../src/components/atoms/ocelle-segmented-choice/ocelle-segmented-choice.styles.ts"));
    expect({ sheet: group !== "" }).toEqual({ sheet: true });
    expect(selectionPairs(group, segmentedChoiceRows.pairs, pairs)).toEqual({ painted: segmentedChoiceRows.painted, missing: [] });
  });

  it("ocelle-copy-field paints exactly R-15's tokens per role, every R-15 pair checked in pairs.json, and the planted copy without the light inset divider row reports it (014 phase 5)", () => {
    const field = styleTemplate(read("../../src/components/atoms/ocelle-copy-field/ocelle-copy-field.ts") + read("../../src/components/atoms/ocelle-copy-field/ocelle-copy-field.styles.ts"));
    const withoutInsetDivider = pairs.filter((entry) => !(entry.theme === "light" && entry.fg === "color-accent-strong" && entry.bg === "color-inset"));
    expect(selectionPairs(field, copyFieldRows.pairs, pairs)).toEqual({ painted: copyFieldRows.painted, missing: [] });
    expect(selectionPairs(field, copyFieldRows.pairs, withoutInsetDivider)).toEqual({ painted: copyFieldRows.painted, missing: ["color-accent-strong on color-inset in light"] });
  });

  it("ocelle-link paints exactly R-15's tokens per role, every R-15 pair checked in pairs.json, and the planted copy without the light rail link row reports it (014 phase 6)", () => {
    const link = styleTemplate(read("../../src/components/atoms/ocelle-link/ocelle-link.ts") + read("../../src/components/atoms/ocelle-link/ocelle-link.styles.ts"));
    const withoutRailLink = pairs.filter((entry) => !(entry.theme === "light" && entry.fg === "color-link" && entry.bg === "color-rail"));
    expect(selectionPairs(link, linkRows.pairs, pairs)).toEqual({ painted: linkRows.painted, missing: [] });
    expect(selectionPairs(link, linkRows.pairs, withoutRailLink)).toEqual({ painted: linkRows.painted, missing: ["color-link on color-rail in light"] });
  });

  it("reads the roles from a stylesheet: a bar in control-border is reported in the bar role, forced-colours rules are not read", () => {
    const planted = ":host { color: var(--ocelle-color-ink); } :host(:hover) { background: var(--ocelle-color-hover-bg); } :host::before { background: var(--ocelle-color-control-border); } :host::after { border: 3px solid var(--ocelle-color-focus); } [part=list] { outline: 1px solid var(--ocelle-color-rule); } @media (forced-colors: active) { :host::before { background: var(--ocelle-color-accent); } }";
    expect(paintedTokens(planted)).toEqual({ text: ["color-ink"], fill: ["color-hover-bg"], bar: ["color-control-border"], ring: ["color-focus"], line: ["color-rule"] });
  });
});
