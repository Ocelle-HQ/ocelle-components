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
import { afterEach, describe, expect, it } from "vitest";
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
});