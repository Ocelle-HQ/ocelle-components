// The W2 staging-transform red tests (076 tasks T010; contracts/build-mechanism.md § Pipeline; research.md R-03/R-13;
// data-model.md § ShippedMapping): every named rule of the transform is pinned against the staged output, never the
// sources — the flat tree of today stages unchanged (every src module staged byte-identically, no styles file), the
// R-13 census reads off the staged elements (52 styled: 50 combined-lit + 2 standalone dialog/drawer; ocelle-form-input
// carries no css literal, only doc-only @csspart hits), the `@ocelle-styles-record` reconstruction is byte-exact on
// the three real import shapes (combined lit import restored at its original binding position, the standalone
// `import { css } from "lit";` re-inserted at its anchor, the anchored pill-tag sheet blocks), the unstyled element
// stages with its specifiers rewritten only, every post-migration specifier form resolves to `./<staged>.ts`, and
// the loud failures (basename collision, record mismatch, unmapped specifier, map sources entry with no staged
// module) each fail. The transform itself (scripts/flatten-for-build.ts) is a neutral sentinel stub in the scaffold;
// every test fails on its assertions until the transform is implemented, which is the red this phase records.
import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fixupMapSources, flattenForBuild, main } from "../../scripts/flatten-for-build.ts";
import type { StagedModule } from "../../scripts/flatten-for-build.ts";

const packageDir = fileURLToPath(new URL("../..", import.meta.url));

const created: string[] = [];
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-flatten-"));
  created.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of created) rmSync(dir, { recursive: true, force: true });
  created.length = 0;
});

/** Writes `src/<rel>` files into a fresh fixture package and returns its directory. */
const fixturePackage = (files: Readonly<Record<string, string>>): string => {
  const dir = temp();
  for (const [rel, text] of Object.entries(files)) {
    const path = join(dir, "src", rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  return dir;
};

/** Every `.ts` file under `dir`, as sorted names relative to `dir` with posix separators. */
const walkTs = (dir: string): string[] => {
  const out: string[] = [];
  const visit = (current: string, rel: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const next = rel === "" ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) visit(join(current, entry.name), next);
      else if (entry.name.endsWith(".ts")) out.push(next);
    }
  };
  visit(dir, "");
  return out.sort();
};

const stagedOf = (result: { readonly modules: readonly StagedModule[] }): string[] => result.modules.map((module) => module.staged);
const stagedText = (stagingDir: string, staged: string): string => readFileSync(join(stagingDir, staged), "utf8");
const stagedPathOf = (modules: readonly StagedModule[], staged: string): string | undefined =>
  modules.find((module) => module.staged === staged)?.staged;

/** The `@ocelle-styles-record` header a styles file carries. */
const recordHeader = (record: unknown): string => `/**\n * @ocelle-styles-record ${JSON.stringify(record)}\n */\n`;

// The button shape (research R-13): one combined lit import; the css literal composed into the styles array.
const ALPHA_FRAGMENT = ["css`", "  :host {", "    display: block;", "  }", "`"].join("\n");
const ALPHA_BASELINE = [
  "// Alpha element (W2 fixture).",
  'import { LitElement, css, html, nothing } from "lit";',
  'import { controlStyles } from "./control.ts";',
  "",
  "/** The alpha element. */",
  "export class OcelleAlpha extends LitElement {",
  "  static override styles = [css`",
  "  :host {",
  "    display: block;",
  "  }",
  "`, controlStyles];",
  "}",
  "",
].join("\n");
const ALPHA_MIGRATED = [
  "// Alpha element (W2 fixture).",
  'import { LitElement, html, nothing } from "lit";',
  'import { controlStyles } from "../../../control.ts";',
  'import { alphaStyles } from "./ocelle-alpha.styles.ts";',
  "",
  "/** The alpha element. */",
  "export class OcelleAlpha extends LitElement {",
  "  static override styles = [alphaStyles, controlStyles];",
  "}",
  "",
].join("\n");
const alphaStylesBody = [
  'import { css } from "lit";',
  "",
  "export const alphaStyles = css`",
  "  :host {",
  "    display: block;",
  "  }",
  "`;",
  "",
].join("\n");
const alphaFixture = (record: unknown, migrated = ALPHA_MIGRATED): Record<string, string> => ({
  "components/atoms/alpha/ocelle-alpha.ts": migrated,
  "components/atoms/alpha/ocelle-alpha.styles.ts": recordHeader(record) + alphaStylesBody,
  "components/atoms/alpha/index.ts": 'export { OcelleAlpha } from "./ocelle-alpha.ts";\n',
  "control.ts": 'export const controlStyles: string[] = [];\n',
  "index.ts": 'export { OcelleAlpha } from "./components/atoms/alpha/index.ts";\n',
  "browser.ts": 'import "./index.ts";\n',
});
const ALPHA_RECORD = {
  import: 'import { LitElement, css, html, nothing } from "lit";',
  mode: "replace",
  anchor: 'import { LitElement, html, nothing } from "lit";',
  fragments: { alphaStyles: ALPHA_FRAGMENT },
  anchored: [],
};

// The dialog shape (research R-13): the standalone `import { css } from "lit";` line, re-inserted at its anchor.
const DIALOG_FRAGMENT = ["css`", "  :host {", "    display: block;", "  }", "`"].join("\n");
const DIALOG_BASELINE = [
  "// Dialog element (W2 fixture).",
  'import { css } from "lit";',
  'import type { CSSResultGroup } from "lit";',
  'import { OcelleOverlay } from "./overlay.ts";',
  "",
  "/** The dialog element. */",
  "export class OcelleDialog extends LitElement {",
  "  static override styles: CSSResultGroup = [OcelleOverlay.styles, css`",
  "  :host {",
  "    display: block;",
  "  }",
  "`];",
  "}",
  "",
].join("\n");
const DIALOG_MIGRATED = [
  "// Dialog element (W2 fixture).",
  'import type { CSSResultGroup } from "lit";',
  'import { OcelleOverlay } from "../../../overlay.ts";',
  'import { dialogStyles } from "./ocelle-dialog.styles.ts";',
  "",
  "/** The dialog element. */",
  "export class OcelleDialog extends LitElement {",
  "  static override styles: CSSResultGroup = [OcelleOverlay.styles, dialogStyles];",
  "}",
  "",
].join("\n");
const DIALOG_RECORD = {
  import: 'import { css } from "lit";',
  mode: "insert",
  anchor: 'import type { CSSResultGroup } from "lit";',
  fragments: { dialogStyles: DIALOG_FRAGMENT },
  anchored: [],
};
const dialogFixture = (record: unknown): Record<string, string> => ({
  "components/atoms/dialog/ocelle-dialog.ts": DIALOG_MIGRATED,
  "components/atoms/dialog/ocelle-dialog.styles.ts": recordHeader(record) + [
    'import { css } from "lit";',
    "",
    "export const dialogStyles = css`",
    "  :host {",
    "    display: block;",
    "  }",
    "`;",
    "",
  ].join("\n"),
  "components/atoms/dialog/index.ts": 'export { OcelleDialog } from "./ocelle-dialog.ts";\n',
  "overlay.ts": 'export const OcelleOverlay = { styles: [] as string[] };\n',
  "index.ts": 'export { OcelleDialog } from "./components/atoms/dialog/index.ts";\n',
  "browser.ts": 'import "./index.ts";\n',
});

// The pill-tag shape (research R-13): the module-level interactiveStyles declaration and the constructed-sheet side
// effect are anchored fragments re-inserted before their anchor line; the array literal is a recorded identifier.
const PILL_ARRAY_FRAGMENT = ["css`", "  :host {", "    display: inline-block;", "  }", "`"].join("\n");
const PILL_SHEET_BLOCK = [
  "/** One constructed sheet of `interactiveStyles`, shared by every pill. */",
  "const interactiveSheet = new CSSStyleSheet();",
  "interactiveSheet.replaceSync(interactiveStyles.cssText);",
].join("\n");
const PILL_BASELINE = [
  "// Pill element (W2 fixture).",
  'import { LitElement, css, html } from "lit";',
  'import { iconSlotStyles } from "./icon-slot.ts";',
  "/** The interactive sheet. */",
  "const interactiveStyles = css`",
  "  :host {",
  "    contain: layout;",
  "  }",
  "`;",
  PILL_SHEET_BLOCK,
  "/** The pill element. */",
  "export class OcellePill extends LitElement {",
  "  static override styles = [css`",
  "  :host {",
    "    display: inline-block;",
  "  }",
  "`, iconSlotStyles];",
  "",
  "  attach(): void {",
  "    void interactiveSheet;",
  "  }",
  "}",
  "",
].join("\n");
const PILL_MIGRATED = [
  "// Pill element (W2 fixture).",
  'import { LitElement, html } from "lit";',
  'import { iconSlotStyles } from "../../../icon-slot.ts";',
  'import { interactiveSheet, pillTagStyles } from "./ocelle-pill.styles.ts";',
  "/** The pill element. */",
  "export class OcellePill extends LitElement {",
  "  static override styles = [pillTagStyles, iconSlotStyles];",
  "",
  "  attach(): void {",
  "    void interactiveSheet;",
  "  }",
  "}",
  "",
].join("\n");
const PILL_RECORD = {
  import: 'import { LitElement, css, html } from "lit";',
  mode: "replace",
  anchor: 'import { LitElement, html } from "lit";',
  fragments: { pillTagStyles: PILL_ARRAY_FRAGMENT },
  anchored: [
    {
      text: [
        "/** The interactive sheet. */",
        "const interactiveStyles = css`",
        "  :host {",
        "    contain: layout;",
        "  }",
        "`;",
      ].join("\n"),
      anchor: "/** The pill element. */",
    },
    { text: PILL_SHEET_BLOCK, anchor: "/** The pill element. */" },
  ],
};
const pillFixture = (record: unknown): Record<string, string> => ({
  "components/molecules/pill/ocelle-pill.ts": PILL_MIGRATED,
  "components/molecules/pill/ocelle-pill.styles.ts": recordHeader(record) + [
    'import { css } from "lit";',
    "",
    "export const pillTagStyles = css`",
    "  :host {",
    "    display: inline-block;",
    "  }",
    "`;",
    "/** The interactive sheet. */",
    "export const interactiveStyles = css`",
    "  :host {",
    "    contain: layout;",
    "  }",
    "`;",
    PILL_SHEET_BLOCK.replace("const interactiveSheet", "export const interactiveSheet"),
    "",
  ].join("\n"),
  "components/molecules/pill/index.ts": 'export { OcellePill } from "./ocelle-pill.ts";\n',
  "icon-slot.ts": 'export const iconSlotStyles: string[] = [];\n',
  "index.ts": 'export { OcellePill } from "./components/molecules/pill/index.ts";\n',
  "browser.ts": 'import "./index.ts";\n',
});

// The form-input edge case (research R-13): no css literal, no styles file, doc-only @csspart hits.
const INPUT_BASELINE = [
  "// Input element (W2 fixture).",
  'import { html } from "lit";',
  'import { controlStyles } from "./control.ts";',
  "",
  "/**",
  " * The input element.",
  " * @csspart control - The control.",
  " */",
  "export class OcelleInput extends LitElement {",
  "  static override styles = [controlStyles];",
  "}",
  "",
].join("\n");
const INPUT_MIGRATED = INPUT_BASELINE.replace('"./control.ts"', '"../../../control.ts"');

// The minimal styled shape (the record-validation fixtures below): one combined lit import, one recorded
// identifier, one fragment — every invalid-record case varies only one field of this record.
const MINIMAL_ELEMENT = [
  "// Minimal element (W2 fixture).",
  'import { LitElement, html } from "lit";',
  'import { minimalStyles } from "./ocelle-minimal.styles.ts";',
  "export class OcelleMinimal extends LitElement {",
  "  static override styles = [minimalStyles];",
  "}",
  "",
].join("\n");
const MINIMAL_RECORD = {
  import: 'import { LitElement, css, html } from "lit";',
  mode: "replace",
  anchor: 'import { LitElement, html } from "lit";',
  fragments: { minimalStyles: "MS" },
  anchored: [],
};
const minimalFixture = (record: unknown): Record<string, string> => ({
  "components/atoms/minimal/ocelle-minimal.ts": MINIMAL_ELEMENT,
  "components/atoms/minimal/ocelle-minimal.styles.ts": recordHeader(record) + 'export const minimalStyles = "MS";\n',
});

// The twice-identifier shape: one recorded identifier used twice in the element, so the global flag of the
// fragment replace is observable (a first-occurrence-only replace leaves the second identifier behind).
const TWICE_ELEMENT = [
  "// Twice element (W2 fixture).",
  'import { LitElement, html } from "lit";',
  'import { twiceStyles } from "./ocelle-twice.styles.ts";',
  "export class OcelleTwice extends LitElement {",
  "  static override styles = [twiceStyles, twiceStyles];",
  "}",
  "",
].join("\n");
const TWICE_BASELINE = [
  "// Twice element (W2 fixture).",
  'import { LitElement, css, html } from "lit";',
  "export class OcelleTwice extends LitElement {",
  "  static override styles = [TWICE, TWICE];",
  "}",
  "",
].join("\n");
const TWICE_RECORD = {
  import: 'import { LitElement, css, html } from "lit";',
  mode: "replace",
  anchor: 'import { LitElement, html } from "lit";',
  fragments: { twiceStyles: "TWICE" },
  anchored: [],
};
const twiceFixture = (record: unknown): Record<string, string> => ({
  "components/atoms/twice/ocelle-twice.ts": TWICE_ELEMENT,
  "components/atoms/twice/ocelle-twice.styles.ts": recordHeader(record) + 'export const twiceStyles = "TWICE";\n',
});

// The double-`.ts` shape: a component module whose leaf carries a second `.ts`, so the styles-sibling suffix
// replacement is only correct anchored to the end of the path; the unanchored mutant resolves a sibling that
// does not exist and then fails the styles import as an unmapped specifier.
const TWIX_ELEMENT = [
  "// Twix element (W2 fixture).",
  'import { LitElement, html } from "lit";',
  'import { twixStyles } from "./x.ts.styles.ts";',
  "export class OcelleTwix extends LitElement {",
  "  static override styles = [twixStyles];",
  "}",
  "",
].join("\n");
const TWIX_BASELINE = [
  "// Twix element (W2 fixture).",
  'import { LitElement, css, html } from "lit";',
  "export class OcelleTwix extends LitElement {",
  "  static override styles = [TWIX];",
  "}",
  "",
].join("\n");
const TWIX_RECORD = {
  import: 'import { LitElement, css, html } from "lit";',
  mode: "replace",
  anchor: 'import { LitElement, html } from "lit";',
  fragments: { twixStyles: "TWIX" },
  anchored: [],
};
const twixFixture = (record: unknown): Record<string, string> => ({
  "components/atoms/twix/x.ts.ts": TWIX_ELEMENT,
  "components/atoms/twix/x.ts.styles.ts": recordHeader(record) + 'export const twixStyles = "TWIX";\n',
});

// The repeated-anchor shape: the record's restore anchor is one verbatim line appearing twice, so the anchor
// uniqueness count is observable (a count that never increments passes the uniqueness gate silently).
const DUO_ELEMENT = [
  "// Duo element (W2 fixture).",
  'import { LitElement, html } from "lit";',
  'import { nothing } from "lit";',
  'import { nothing } from "lit";',
  'import { duoStyles } from "./ocelle-duo.styles.ts";',
  "export class OcelleDuo extends LitElement {",
  "  static override styles = [duoStyles];",
  "}",
  "",
].join("\n");
const DUO_RECORD = {
  import: 'import { css } from "lit";',
  mode: "insert",
  anchor: 'import { nothing } from "lit";',
  fragments: { duoStyles: "DUO" },
  anchored: [],
};

describe("flattenForBuild", () => {
  it("stages today's flat tree unchanged: every src module is staged byte-identically and no styles file exists", () => {
    const staging = join(temp(), "staging");
    const result = flattenForBuild({ packageDir, stagingDir: staging });
    const names = walkTs(join(packageDir, "src"));
    expect(stagedOf(result).sort()).toEqual(names.map((name) => `src/${name}`));
    for (const module of result.modules) {
      expect(readFileSync(join(staging, module.staged), "utf8")).toEqual(readFileSync(join(packageDir, module.source), "utf8"));
    }
    expect(stagedOf(result).some((staged) => staged.endsWith(".styles.ts"))).toBe(false);
  });

  it("records the R-13 census on today's staged output: 50 combined + 2 standalone styled elements, form-input unstyled with doc-only @csspart", () => {
    const staging = join(temp(), "staging");
    const result = flattenForBuild({ packageDir, stagingDir: staging });
    const elements = result.modules.filter(({ staged }) => staged.startsWith("src/ocelle-"));
    const styled = elements.filter((module) => stagedText(staging, module.staged).includes("css`"));
    const standalone = styled.filter((module) => /^import \{ css \} from "lit";$/m.test(stagedText(staging, module.staged)));
    const combined = styled.filter((module) => !standalone.includes(module));
    const formInputs = elements.filter((module) => module.staged === "src/ocelle-form-input.ts");
    expect(elements).toHaveLength(53);
    expect(styled).toHaveLength(52);
    expect(combined).toHaveLength(50);
    expect(standalone.map(({ staged }) => staged).sort()).toEqual(["src/ocelle-dialog.ts", "src/ocelle-drawer.ts"]);
    expect(formInputs).toHaveLength(1);
    const formTextInput = stagedText(staging, "src/ocelle-form-input.ts");
    expect(formTextInput.includes("css`")).toBe(false);
    expect(formTextInput.includes("@csspart")).toBe(true);
  });

  it("reconstructs a combined-import element exactly from its @ocelle-styles-record and stages neither the styles file nor the barrel", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const result = flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(stagedOf(result).sort()).toEqual(["src/browser.ts", "src/control.ts", "src/index.ts", "src/ocelle-alpha.ts"]);
    expect(stagedPathOf(result.modules, "src/ocelle-alpha.ts")).toBe("src/ocelle-alpha.ts");
    expect(stagedText(staging, "src/ocelle-alpha.ts")).toEqual(ALPHA_BASELINE);
    expect(stagedPathOf(result.modules, "src/index.ts")).toBe("src/index.ts");
    expect(stagedText(staging, "src/index.ts")).toEqual('export { OcelleAlpha } from "./ocelle-alpha.ts";\n');
  });

  it("re-inserts the standalone css import at its anchor (dialog shape)", () => {
    const dir = fixturePackage(dialogFixture(DIALOG_RECORD));
    const staging = join(dir, ".staging");
    const result = flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(stagedPathOf(result.modules, "src/ocelle-dialog.ts")).toBe("src/ocelle-dialog.ts");
    expect(stagedText(staging, "src/ocelle-dialog.ts")).toEqual(DIALOG_BASELINE);
  });

  it("re-inserts the anchored interactiveStyles and sheet blocks before their anchor (pill-tag shape)", () => {
    const dir = fixturePackage(pillFixture(PILL_RECORD));
    const staging = join(dir, ".staging");
    const result = flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(stagedPathOf(result.modules, "src/ocelle-pill.ts")).toBe("src/ocelle-pill.ts");
    expect(stagedText(staging, "src/ocelle-pill.ts")).toEqual(PILL_BASELINE);
  });

  it("stages the unstyled element with its specifiers rewritten only (form-input shape: doc-only @csspart, no styles file)", () => {
    const dir = fixturePackage({
      "components/atoms/input/ocelle-input.ts": INPUT_MIGRATED,
      "control.ts": 'export const controlStyles: string[] = [];\n',
      "index.ts": 'export { OcelleInput } from "./components/atoms/input/ocelle-input.ts";\n',
      "browser.ts": 'import "./index.ts";\n',
    });
    const staging = join(dir, ".staging");
    const result = flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(stagedPathOf(result.modules, "src/ocelle-input.ts")).toBe("src/ocelle-input.ts");
    expect(stagedText(staging, "src/ocelle-input.ts")).toEqual(INPUT_BASELINE);
  });

  it("rewrites every post-migration specifier form to the staged sibling: both shared forms, the sibling barrel, both shared-to-component forms", () => {
    const dir = fixturePackage({
      "components/atoms/alpha/ocelle-alpha.ts": "export const alpha = 1;\n",
      "components/atoms/alpha/index.ts": 'export { alpha } from "./ocelle-alpha.ts";\n',
      "components/molecules/beta/ocelle-beta.ts": [
        'import { control } from "../../../control.ts";',
        'import { panel } from "../../../shared/panel.ts";',
        'import { alpha } from "../../atoms/alpha/index.ts";',
        "export const beta = [control, panel, alpha];",
        "",
      ].join("\n"),
      "control.ts": "export const control = 1;\n",
      "shared/panel.ts": "export const panel = 2;\n",
      "registration-flat.ts": 'import "./components/atoms/alpha/ocelle-alpha.ts";\n',
      "shared/registration-nested.ts": 'import "../components/atoms/alpha/ocelle-alpha.ts";\n',
      "index.ts": 'export { alpha } from "./components/atoms/alpha/index.ts";\n',
      "browser.ts": 'import "./index.ts";\n',
    });
    const staging = join(dir, ".staging");
    const result = flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(stagedOf(result).sort()).toEqual([
      "src/browser.ts",
      "src/control.ts",
      "src/index.ts",
      "src/ocelle-alpha.ts",
      "src/ocelle-beta.ts",
      "src/panel.ts",
      "src/registration-flat.ts",
      "src/registration-nested.ts",
    ]);
    expect(stagedPathOf(result.modules, "src/ocelle-beta.ts")).toBe("src/ocelle-beta.ts");
    expect(stagedText(staging, "src/ocelle-beta.ts")).toEqual([
      'import { control } from "./control.ts";',
      'import { panel } from "./panel.ts";',
      'import { alpha } from "./ocelle-alpha.ts";',
      "export const beta = [control, panel, alpha];",
      "",
    ].join("\n"));
    expect(stagedText(staging, "src/registration-flat.ts")).toEqual('import "./ocelle-alpha.ts";\n');
    expect(stagedText(staging, "src/registration-nested.ts")).toEqual('import "./ocelle-alpha.ts";\n');
    expect(stagedText(staging, "src/index.ts")).toEqual('export { alpha } from "./ocelle-alpha.ts";\n');
  });

  it("throws a basename collision across the staged set", () => {
    const dir = fixturePackage({
      "components/atoms/one/ocelle-x.ts": "export const one = 1;\n",
      "components/molecules/two/ocelle-x.ts": "export const two = 2;\n",
    });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/basename collision/);
  });

  it("fails loudly on a record mismatch: an anchor absent from the element, a missing styles import, a missing record header", () => {
    const missingAnchor = fixturePackage(alphaFixture({ ...ALPHA_RECORD, anchor: 'import { LitElement } from "lit";' }));
    expect(() => flattenForBuild({ packageDir: missingAnchor, stagingDir: join(missingAnchor, ".staging") })).toThrow(/record mismatch/);
    const noStylesImport = fixturePackage(alphaFixture(ALPHA_RECORD, ALPHA_MIGRATED.replace('import { alphaStyles } from "./ocelle-alpha.styles.ts";\n', "")));
    expect(() => flattenForBuild({ packageDir: noStylesImport, stagingDir: join(noStylesImport, ".staging") })).toThrow(/record mismatch/);
    const noRecordFiles: Record<string, string> = { ...alphaFixture(ALPHA_RECORD) };
    noRecordFiles["components/atoms/alpha/ocelle-alpha.styles.ts"] = alphaStylesBody;
    const noRecord = fixturePackage(noRecordFiles);
    expect(() => flattenForBuild({ packageDir: noRecord, stagingDir: join(noRecord, ".staging") })).toThrow(/styles record/);
  });

  it("throws an unmapped relative specifier that resolves to no staged module", () => {
    const dir = fixturePackage({
      "components/atoms/alpha/ocelle-alpha.ts": 'import { gone } from "./gone.ts";\nexport const alpha = gone;\n',
      "control.ts": "export const control = 1;\n",
    });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/unmapped specifier/);
  });

  it("never stages a non-TypeScript file or a tree below a component's direct children", () => {
    const dir = fixturePackage({
      "components/atoms/alpha/ocelle-alpha.ts": "export const alpha = 1;\n",
      "components/atoms/alpha/fixtures/deep.ts": "export const deep = 1;\n",
      "components/atoms/alpha/fixtures/nested/deeper.ts": "export const deeper = 1;\n",
      "notes.md": "# Not TypeScript.\n",
      "index.ts": 'export { alpha } from "./components/atoms/alpha/ocelle-alpha.ts";\n',
    });
    const result = flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") });
    expect(stagedOf(result).sort()).toEqual(["src/index.ts", "src/ocelle-alpha.ts"]);
  });

  it("throws on a component-tier file that is not a component module path", () => {
    const dir = fixturePackage({ "components/atoms/loose.ts": "export const loose = 1;\n" });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/is not a component module path/);
  });

  it("throws on a module below src/shared", () => {
    const dir = fixturePackage({ "shared/nested/panel.ts": "export const panel = 1;\n" });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/sits below src\/shared/);
  });

  it("throws on a file below an unknown src directory", () => {
    const dir = fixturePackage({ "utils/tool.ts": "export const tool = 1;\n" });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/sits below an unknown src directory/);
  });

  it("names both sources and their separator in the basename collision error", () => {
    const dir = fixturePackage({
      "components/atoms/one/ocelle-x.ts": "export const one = 1;\n",
      "components/molecules/two/ocelle-x.ts": "export const two = 2;\n",
    });
    let message = "";
    try {
      flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain("basename collision: src/ocelle-x.ts is staged from ");
    expect(message).toContain(" and ");
    expect(message).toContain("components/atoms/one/ocelle-x.ts");
    expect(message).toContain("components/molecules/two/ocelle-x.ts");
  });

  it("returns the staged modules sorted by staged path whatever the directory order", () => {
    // 16 root modules written in reverse order: the directory's readdir order is a filesystem detail, so only a
    // genuinely sorted result is stable — a sort-removal or comparator mutant surfaces the raw scan order.
    const files: Record<string, string> = {};
    for (let i = 15; i >= 0; i -= 1) files[`t${String(i).padStart(2, "0")}.ts`] = `export const t${String(i)} = ${String(i)};\n`;
    const dir = fixturePackage(files);
    const result = flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") });
    expect(stagedOf(result)).toEqual(Array.from({ length: 16 }, (_, i) => `src/t${String(i).padStart(2, "0")}.ts`));
  });

  it("sorts staged modules by staged path when directory order is the reverse of leaf order", () => {
    // Two component directories whose names sort opposite their staged leaves (aaa/ocelle-z before bbb/ocelle-a),
    // so the readdir scan order is NOT the staged order even on a name-ordered filesystem: a sort-removal
    // (MethodExpression) or comparator-direction (UnaryOperator) mutant surfaces the raw scan order [z, a], which
    // the root-file test above cannot expose because a name-ordered readdir already returns that scan sorted.
    const dir = fixturePackage({
      "components/atoms/aaa/ocelle-z.ts": "export const z = 1;\n",
      "components/atoms/bbb/ocelle-a.ts": "export const a = 1;\n",
    });
    const result = flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") });
    expect(stagedOf(result)).toEqual(["src/ocelle-a.ts", "src/ocelle-z.ts"]);
  });

  it("fails loudly when the styles record is not valid JSON", () => {
    const dir = fixturePackage({
      "components/atoms/alpha/ocelle-alpha.ts": ALPHA_MIGRATED,
      "components/atoms/alpha/ocelle-alpha.styles.ts": "/**\n * @ocelle-styles-record {not json}\n */\n" + alphaStylesBody,
    });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/styles record is not valid JSON/);
  });

  it("fails loudly on an invalid record import field", () => {
    const emptyImport = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, import: "" }));
    expect(() => flattenForBuild({ packageDir: emptyImport, stagingDir: join(emptyImport, ".staging") })).toThrow(
      /import must be a non-empty string/,
    );
    const numericImport = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, import: 42 }));
    expect(() => flattenForBuild({ packageDir: numericImport, stagingDir: join(numericImport, ".staging") })).toThrow(
      /import must be a non-empty string/,
    );
  });

  it("fails loudly on an invalid record mode field", () => {
    const swapMode = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, mode: "swap" }));
    expect(() => flattenForBuild({ packageDir: swapMode, stagingDir: join(swapMode, ".staging") })).toThrow(
      /mode must be 'replace' or 'insert'/,
    );
    const numericMode = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, mode: 42 }));
    expect(() => flattenForBuild({ packageDir: numericMode, stagingDir: join(numericMode, ".staging") })).toThrow(
      /mode must be 'replace' or 'insert'/,
    );
  });

  it("fails loudly on an invalid record anchor field", () => {
    const numericAnchor = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, anchor: 42 }));
    expect(() => flattenForBuild({ packageDir: numericAnchor, stagingDir: join(numericAnchor, ".staging") })).toThrow(
      /anchor must be a string/,
    );
  });

  it("fails loudly on an invalid record fragments field", () => {
    const arrayFragments = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, fragments: [] }));
    expect(() => flattenForBuild({ packageDir: arrayFragments, stagingDir: join(arrayFragments, ".staging") })).toThrow(
      /fragments must be an object/,
    );
    const numericFragments = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, fragments: 42 }));
    expect(() => flattenForBuild({ packageDir: numericFragments, stagingDir: join(numericFragments, ".staging") })).toThrow(
      /fragments must be an object/,
    );
    const nullFragments = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, fragments: null }));
    expect(() => flattenForBuild({ packageDir: nullFragments, stagingDir: join(nullFragments, ".staging") })).toThrow(
      /fragments must be an object/,
    );
    const nonIdentifier = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, fragments: { "1bad": "MS" } }));
    expect(() => flattenForBuild({ packageDir: nonIdentifier, stagingDir: join(nonIdentifier, ".staging") })).toThrow(
      /fragment identifier 1bad is not an identifier/,
    );
    const numericFragment = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, fragments: { minimalStyles: 42 } }));
    expect(() => flattenForBuild({ packageDir: numericFragment, stagingDir: join(numericFragment, ".staging") })).toThrow(
      /fragment minimalStyles must be a string/,
    );
  });

  it("fails loudly on an invalid record anchored field", () => {
    const objectAnchored = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, anchored: {} }));
    expect(() => flattenForBuild({ packageDir: objectAnchored, stagingDir: join(objectAnchored, ".staging") })).toThrow(
      /anchored must be an array/,
    );
    const numericEntry = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, anchored: [42] }));
    expect(() => flattenForBuild({ packageDir: numericEntry, stagingDir: join(numericEntry, ".staging") })).toThrow(
      /each anchored entry must be an object/,
    );
    const nullEntry = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, anchored: [null] }));
    expect(() => flattenForBuild({ packageDir: nullEntry, stagingDir: join(nullEntry, ".staging") })).toThrow(
      /each anchored entry must be an object/,
    );
    const numericText = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, anchored: [{ text: 42, anchor: "x" }] }));
    expect(() => flattenForBuild({ packageDir: numericText, stagingDir: join(numericText, ".staging") })).toThrow(
      /each anchored entry needs a text and an anchor string/,
    );
    const missingAnchor = fixturePackage(minimalFixture({ ...MINIMAL_RECORD, anchored: [{ text: "MS" }] }));
    expect(() => flattenForBuild({ packageDir: missingAnchor, stagingDir: join(missingAnchor, ".staging") })).toThrow(
      /each anchored entry needs a text and an anchor string/,
    );
  });

  it("fails loudly when a recorded fragment identifier is absent from the element", () => {
    const dir = fixturePackage(alphaFixture({ ...ALPHA_RECORD, fragments: { absentIdent: ALPHA_FRAGMENT } }));
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(
      /fragment identifier absentIdent not found/,
    );
  });

  it("replaces every occurrence of a recorded fragment identifier (twice-identifier shape)", () => {
    const dir = fixturePackage(twiceFixture(TWICE_RECORD));
    const staging = join(dir, ".staging");
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    let staged: string;
    try {
      staged = stagedText(staging, "src/ocelle-twice.ts");
    } catch (error) {
      staged = `unexpected error: ${String(error)}`;
    }
    expect(staged).toEqual(TWICE_BASELINE);
  });

  it("reconstructs a module whose leaf carries a second .ts (end-anchored styles-sibling suffix)", () => {
    const dir = fixturePackage(twixFixture(TWIX_RECORD));
    const staging = join(dir, ".staging");
    const result = flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(stagedOf(result).sort()).toEqual(["src/x.ts.ts"]);
    expect(stagedText(staging, "src/x.ts.ts")).toEqual(TWIX_BASELINE);
  });

  it("restages into an existing staging directory, replacing its previous contents", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    mkdirSync(join(staging, "src"), { recursive: true });
    writeFileSync(join(staging, "src/stray.ts"), "export const stray = 1;\n");
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    expect(walkTs(staging)).toEqual(["src/browser.ts", "src/control.ts", "src/index.ts", "src/ocelle-alpha.ts"]);
  });

  it("fails loudly when the restore anchor is not unique (repeated-anchor shape)", () => {
    const dir = fixturePackage({
      "components/atoms/duo/ocelle-duo.ts": DUO_ELEMENT,
      "components/atoms/duo/ocelle-duo.styles.ts": recordHeader(DUO_RECORD) + 'export const duoStyles = "DUO";\n',
    });
    expect(() => flattenForBuild({ packageDir: dir, stagingDir: join(dir, ".staging") })).toThrow(/is not unique/);
  });
});

describe("fixupMapSources", () => {
  it("rewrites every emitted map's sources to the real source path and leaves the rest of the map byte-intact", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    const map = { version: 3, file: "ocelle-alpha.js.map", sourceRoot: "", sources: ["../.staging/src/ocelle-alpha.ts"], names: [], mappings: "AAAA" };
    const mapPath = join(dist, "ocelle-alpha.js.map");
    writeFileSync(mapPath, JSON.stringify(map));
    fixupMapSources({ packageDir: dir, stagingDir: staging, distDir: dist });
    expect(readFileSync(mapPath, "utf8")).toEqual(JSON.stringify({ ...map, sources: ["../src/components/atoms/alpha/ocelle-alpha.ts"] }));
  });

  it("throws when a map sources entry matches no staged module", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    writeFileSync(
      join(dist, "stray.js.map"),
      JSON.stringify({ version: 3, file: "stray.js.map", sourceRoot: "", sources: ["../.staging/src/stray.ts"], names: [], mappings: "AAAA" }),
    );
    expect(() => {
      fixupMapSources({ packageDir: dir, stagingDir: staging, distDir: dist });
    }).toThrow(/no staged module/);
  });

  it("defaults the staging and dist directories to the package's .staging and dist", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    flattenForBuild({ packageDir: dir });
    const map = { version: 3, file: "ocelle-alpha.js.map", sourceRoot: "", sources: ["../.staging/src/ocelle-alpha.ts"], names: [], mappings: "AAAA" };
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    writeFileSync(join(dist, "ocelle-alpha.js.map"), JSON.stringify(map));
    fixupMapSources({ packageDir: dir });
    expect(readFileSync(join(dist, "ocelle-alpha.js.map"), "utf8")).toEqual(
      JSON.stringify({ ...map, sources: ["../src/components/atoms/alpha/ocelle-alpha.ts"] }),
    );
  });

  it("touches only the .js.map files in dist and leaves the sibling module alone", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    const map = { version: 3, file: "ocelle-alpha.js.map", sourceRoot: "", sources: ["../.staging/src/ocelle-alpha.ts"], names: [], mappings: "AAAA" };
    writeFileSync(join(dist, "ocelle-alpha.js.map"), JSON.stringify(map));
    writeFileSync(join(dist, "ocelle-alpha.js"), "export const alpha = 1;\n");
    fixupMapSources({ packageDir: dir, stagingDir: staging, distDir: dist });
    expect(readFileSync(join(dist, "ocelle-alpha.js.map"), "utf8")).toEqual(
      JSON.stringify({ ...map, sources: ["../src/components/atoms/alpha/ocelle-alpha.ts"] }),
    );
    expect(readFileSync(join(dist, "ocelle-alpha.js"), "utf8")).toEqual("export const alpha = 1;\n");
  });

  it("throws when an emitted map has no sources array", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    writeFileSync(
      join(dist, "nosources.js.map"),
      JSON.stringify({ version: 3, file: "nosources.js.map", sourceRoot: "", names: [], mappings: "AAAA" }),
    );
    expect(() => {
      fixupMapSources({ packageDir: dir, stagingDir: staging, distDir: dist });
    }).toThrow(/not a source map with sources/);
  });
});

describe("main", () => {
  it("stages with exit 0, fixes the maps with exit 0, and exits non-zero on a transform error or a bad argument", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    writeFileSync(
      join(dist, "ocelle-alpha.js.map"),
      JSON.stringify({ version: 3, file: "ocelle-alpha.js.map", sourceRoot: "", sources: ["../.staging/src/ocelle-alpha.ts"], names: [], mappings: "AAAA" }),
    );
    expect(main([], { packageDir: dir, stagingDir: staging })).toBe(0);
    expect(existsSync(join(staging, "src/ocelle-alpha.ts"))).toBe(true);
    expect(main(["--fixup-maps"], { packageDir: dir, stagingDir: staging, distDir: dist })).toBe(0);
    const clash = fixturePackage({
      "components/atoms/one/ocelle-x.ts": "export const one = 1;\n",
      "components/molecules/two/ocelle-x.ts": "export const two = 2;\n",
    });
    expect(main([], { packageDir: clash, stagingDir: join(clash, ".staging") })).not.toBe(0);
    expect(main(["--bogus"], { packageDir: dir, stagingDir: staging })).not.toBe(0);
  });

  it("--fixup-maps rewrites the emitted map's sources, not merely a staging pass", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, ".staging");
    const dist = join(dir, "dist");
    mkdirSync(dist, { recursive: true });
    flattenForBuild({ packageDir: dir, stagingDir: staging });
    const map = { version: 3, file: "ocelle-alpha.js.map", sourceRoot: "", sources: ["../.staging/src/ocelle-alpha.ts"], names: [], mappings: "AAAA" };
    writeFileSync(join(dist, "ocelle-alpha.js.map"), JSON.stringify(map));
    expect(main(["--fixup-maps"], { packageDir: dir, stagingDir: staging, distDir: dist })).toBe(0);
    expect(readFileSync(join(dist, "ocelle-alpha.js.map"), "utf8")).toEqual(
      JSON.stringify({ ...map, sources: ["../src/components/atoms/alpha/ocelle-alpha.ts"] }),
    );
  });

  it("stages into the --staging-dir path named in argv", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const staging = join(dir, "elsewhere");
    expect(main(["--staging-dir", staging], { packageDir: dir })).toBe(0);
    expect(existsSync(join(staging, "src/ocelle-alpha.ts"))).toBe(true);
  });

  it("exits 2 naming the missing --staging-dir path on stderr", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const writes: string[] = [];
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      writes.push(String(chunk));
      return true;
    });
    const code = main(["--staging-dir"], { packageDir: dir });
    stderr.mockRestore();
    expect(code).toBe(2);
    expect(writes.join("")).toContain("--staging-dir requires a path");
  });

  it("names an unknown argument on stderr", () => {
    const dir = fixturePackage(alphaFixture(ALPHA_RECORD));
    const writes: string[] = [];
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      writes.push(String(chunk));
      return true;
    });
    const code = main(["--bogus"], { packageDir: dir, stagingDir: join(dir, ".staging") });
    stderr.mockRestore();
    expect(code).toBe(2);
    expect(writes.join("")).toContain("unknown argument --bogus");
  });

  it("names a transform error on stderr with the flatten-for-build prefix and a trailing newline", () => {
    const clash = fixturePackage({
      "components/atoms/one/ocelle-x.ts": "export const one = 1;\n",
      "components/molecules/two/ocelle-x.ts": "export const two = 2;\n",
    });
    const writes: string[] = [];
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      writes.push(String(chunk));
      return true;
    });
    const code = main([], { packageDir: clash, stagingDir: join(clash, ".staging") });
    stderr.mockRestore();
    expect(code).toBe(1);
    const output = writes.join("");
    expect(output.startsWith("flatten-for-build: ")).toBe(true);
    expect(output).toContain("basename collision");
    expect(output.endsWith("\n")).toBe(true);
  });

  it("defaults the package directory to the script's own package and reports the staged count on stdout", () => {
    const staging = join(temp(), "staging");
    const writes: string[] = [];
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      writes.push(String(chunk));
      return true;
    });
    const code = main(["--staging-dir", staging]);
    stdout.mockRestore();
    expect(code).toBe(0);
    expect(writes.join("")).toMatch(/staged \d+ modules/);
    expect(existsSync(join(staging, "src/index.ts"))).toBe(true);
  });
});