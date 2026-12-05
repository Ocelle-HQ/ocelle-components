import { describe, expect, it } from "vitest";
import { isAffectedManifest, manifestImpact } from "../lib/affected-manifests.ts";

describe("op 059 hosted manifest boundaries", () => {
  const path = "packages/elements/package.json";
  const metadata = { name: "@ocelle/elements", type: "module", version: "1.0.0" };
  const entry = { ".": "./dist/index.js" };
  const added = { "./ocelle-form-select-v2.js": "./dist/ocelle-form-select-v2.js", "./ocelle-2.js": "./dist/ocelle-2.js", "./ocelle-form-2.js": "./dist/ocelle-form-2.js" };
  const withExports = (exports: unknown) => ({ ...metadata, exports });
  const impact = (base: unknown, current: unknown, at = path) => manifestImpact(at, { base: JSON.stringify(base), current: JSON.stringify(current) });

  it.each([null, [], ["tsc"], "tsc", 1, false].map((scripts) => ({ scripts })))("rejects a nonrecord scripts value $scripts before any description exemption", ({ scripts }) => {
    const base = { ...metadata, scripts, description: "Old description" };
    expect(impact(base, { ...base, description: "New description" })).toBe("full");
  });

  it("distinguishes Storybook description text from a reordered unchanged description and unrelated changes", () => {
    const base = { name: "@ocelle/storybook", type: "module", version: "1.0.0", description: "Old description", scripts: { build: "storybook build" } };
    const { description, ...rest } = base;
    const at = "storybook/package.json";
    expect([
      impact(base, { ...base, description: "New description" }, at),
      impact(base, { ...rest, description }, at),
      impact(base, { ...base, description: "New description", scripts: { build: "storybook build --quiet" } }, at),
      impact(base, { ...base, scripts: { build: "storybook build --quiet" } }, at),
    ]).toEqual(["description", "full", "full", "full"]);
  });

  it("accepts ordered literal exports with digits and multiple dotted suffixes", () => {
    const direct = { ".": "./dist/index.js", "./kit2/item3.b4.min.js": "./dist5/item6.f7.min.js" };
    expect(impact(withExports(direct), withExports({ ...entry, ...added, "./kit2/item3.b4.min.js": direct["./kit2/item3.b4.min.js"] }))).toBe("elements-exports");
  });

  it.each([
    {},
    { ".": "./dist/deprecated.js" },
    { ...entry, "legacy./entry.js": "./dist/entry.js" },
    { ...entry, "./legacy.js with suffix": "./dist/entry.js" },
    { ...entry, "legacy": "./dist/entry.js" },
    { ...entry, "./legacy.js": "prefix ./dist/entry.js" },
    { ...entry, "./legacy.js": "./dist/entry.js with suffix" },
    { ...entry, "./legacy.js": { default: "./dist/entry.js" } },
  ])("rejects an unproved literal export map %j even when it has a valid new export", (exports) => {
    expect(impact(withExports(exports), withExports({ ...exports, ...added }))).toBe("full");
  });

  it.each([
    { "./widget.js": "./dist/widget.js" },
    { "./library/ocelle-test.js": "./dist/library/ocelle-test.js" },
    { "./ocelle-test.js.extra": "./dist/ocelle-test.js.extra" },
    { "./ocelle-test.js": "./dist/other.js" },
    { "./ocelle-TEST.js": "./dist/ocelle-TEST.js" },
  ])("keeps unsupported new export %j on the full path despite its valid literal shape", (extra) => {
    expect(impact(withExports(entry), withExports({ ...entry, ...added, ...extra }))).toBe("full");
  });

  it("requires prior values and their order, exact cardinality and unchanged other fields", () => {
    const icon = "./ocelle-icon.js";
    const browser = "./browser.js";
    const original = { ...entry, [icon]: "./dist/ocelle-icon.js", [browser]: "./dist/browser/ocelle-elements.js" };
    const base = withExports(original);
    expect([
      impact(base, withExports({ ...entry, [browser]: original[browser], [icon]: original[icon], ...added })),
      impact(base, withExports({ ...original, [icon]: "./dist/different.js", ...added })),
      impact(base, withExports({ ...entry, [icon]: original[icon], ...added })),
      impact(base, { ...withExports({ ...original, ...added }), version: "1.0.1" }),
      impact(base, { name: metadata.name, exports: original, type: metadata.type, version: metadata.version }),
      impact(base, withExports({ ...original, ...added })),
    ]).toEqual(["full", "full", "full", "full", "full", "elements-exports"]);
  });

  it("limits the additive exemption to the Elements manifest", () => {
    const tokens = { ...withExports(entry), name: "@ocelle/tokens" };
    expect(impact(tokens, { ...tokens, exports: { ...entry, ...added } }, "packages/tokens/package.json")).toBe("full");
  });
});

describe("ordinary manifest metadata and JSON token boundaries", () => {
  const elements = "packages/elements/package.json";
  const manifest = { name: "@ocelle/elements", type: "module", version: "1.0.0" };
  const repository = { type: "git", url: "https://example.invalid/components", directory: "packages/elements" };
  const publishConfig = { access: "public", registry: "https://example.invalid/" };
  const descriptionImpact = (values: Readonly<Record<string, unknown>>, path = elements) => manifestImpact(path, {
    base: JSON.stringify({ ...values, description: "Previous wording" }),
    current: JSON.stringify({ ...values, description: "Updated wording" }),
  });

  it("accepts a description edit with all supported repository, publish and file metadata", () => {
    expect(descriptionImpact({
      ...manifest,
      private: false,
      files: ["dist", "README.md"],
      repository,
      publishConfig,
      scripts: { build: "prepare docs", check: "verify docs" },
    })).toBe("description");
  });

  it("accepts empty collections and the versionless root manifest", () => {
    expect([
      descriptionImpact({ ...manifest, private: true, files: [], repository: {}, publishConfig: {}, scripts: {} }),
      descriptionImpact({ name: "ocelle-components", type: "module", private: true, scripts: {} }, "package.json"),
    ]).toEqual(["description", "description"]);
  });

  it.each([
    { label: "non-boolean private", fields: { private: "false" } },
    { label: "mixed scripts", fields: { scripts: { build: "prepare docs", check: 1 } } },
    { label: "non-array files", fields: { files: "dist" } },
    { label: "mixed files", fields: { files: ["dist", 1] } },
    { label: "non-record repository", fields: { repository: "https://example.invalid/components" } },
    { label: "mixed repository values", fields: { repository: { ...repository, directory: false } } },
    { label: "extra repository key", fields: { repository: { ...repository, label: "Components" } } },
    { label: "non-record publish config", fields: { publishConfig: ["public"] } },
    { label: "mixed publish config values", fields: { publishConfig: { ...publishConfig, registry: false } } },
    { label: "extra publish config key", fields: { publishConfig: { ...publishConfig, tag: "latest" } } },
    { label: "wrong package name", fields: { name: "@ocelle/other" } },
    { label: "wrong module type", fields: { type: "commonjs" } },
    { label: "missing package version", fields: { version: undefined } },
  ])("requires full selection for $label despite an otherwise description-only edit", ({ fields }) => {
    expect(descriptionImpact({ ...manifest, ...fields })).toBe("full");
  });

  it("ignores JSON indentation while retaining canonical quotes, backslashes and whitespace inside strings", () => {
    const body = { ...manifest, description: 'Open "draft plan" in the \\ docs folder.\nKeep the second line.\tNext.' };
    const compact = JSON.stringify(body);
    const formatted = `\r\n\t${JSON.stringify(body, null, "\t").replaceAll("\n", "\r\n")}\r\n`;
    expect(manifestImpact(elements, { base: compact, current: formatted })).toBe("formatting");
  });

  it("keeps whitespace inside scripts and the order of script keys material", () => {
    const base = JSON.stringify({ ...manifest, scripts: { build: "prepare  docs", check: "verify docs" } });
    const changed = JSON.stringify({ ...manifest, scripts: { build: "prepare docs", check: "verify docs" } });
    const reordered = JSON.stringify({ ...manifest, scripts: { check: "verify docs", build: "prepare  docs" } });
    expect([
      manifestImpact(elements, { base, current: changed }),
      manifestImpact(elements, { base, current: reordered }),
    ]).toEqual(["full", "full"]);
  });

  it("falls back on malformed JSON, duplicate keys and noncanonical escapes despite matching retained values", () => {
    const base = JSON.stringify({ ...manifest, description: "Ordinary wording" });
    const duplicate = base.replace('"description":', '"description":"Earlier wording","description":');
    const alias = base.replace("Ordinary", "\\u004frdinary");
    expect([
      manifestImpact(elements, { base, current: base.slice(0, -1) }),
      manifestImpact(elements, { base, current: duplicate }),
      manifestImpact(elements, { base, current: alias }),
    ]).toEqual(["full", "full", "full"]);
  });
});

describe("affected manifest field families", () => {
  const root = "package.json";
  const elements = "packages/elements/package.json";
  const tokens = "packages/tokens/package.json";
  const styles = "packages/styles/package.json";
  const storybook = "storybook/package.json";
  const published = { type: "module", version: "1.0.0" };
  const elementIdentity = { name: "@ocelle/elements", ...published };
  const rootIdentity = { name: "ocelle-components", type: "module" };
  const fixtures: readonly {
    path: string;
    identity: Record<string, unknown>;
    fields: Record<string, unknown>;
    disallowed: Record<string, unknown>;
  }[] = [
    {
      path: root,
      identity: rootIdentity,
      fields: { private: true, packageManager: "pnpm@12.16.1", engines: { node: "26.13.0" }, devDependencies: { vitest: "^5.0.0" } },
      disallowed: { version: "1.0.0" },
    },
    {
      path: elements,
      identity: elementIdentity,
      fields: {
        private: false,
        scripts: { build: "assemble" },
        exports: { ".": "./dist/index.js" },
        files: ["dist"],
        license: "",
        repository: { type: "git", url: "https://example.invalid/component", directory: "packages/elements" },
        publishConfig: { access: "public", registry: "https://example.invalid/" },
        customElements: "custom-elements.json",
        dependencies: { "@ocelle/tokens": "^1.0.0" },
        peerDependencies: { "@ocelle/styles": "^1.0.0" },
      },
      disallowed: { devDependencies: { vitest: "^5.0.0" } },
    },
    {
      path: tokens,
      identity: { name: "@ocelle/tokens", ...published },
      fields: { exports: { ".": "./dist/index.js", "./colors.js": "./dist/colors.js" }, files: ["dist", "README.md"], license: "MIT" },
      disallowed: { peerDependencies: { "@ocelle/styles": "^1.0.0" } },
    },
    {
      path: styles,
      identity: { name: "@ocelle/styles", ...published },
      fields: { scripts: {}, files: [], peerDependencies: { "@ocelle/tokens": "^1.0.0" } },
      disallowed: { customElements: "custom-elements.json" },
    },
    {
      path: storybook,
      identity: { name: "@ocelle/storybook", ...published },
      fields: { scripts: { build: "storybook build", dev: "storybook dev" }, devDependencies: {} },
      disallowed: { exports: { ".": "./dist/index.js" } },
    },
  ];
  const compare = (path: string, base: Record<string, unknown>, current: Record<string, unknown>) => manifestImpact(path, {
    base: JSON.stringify(base),
    current: JSON.stringify(current),
  });
  const descriptionEdit = (path: string, fields: Record<string, unknown>) =>
    compare(path, { ...fields, description: "Prior wording" }, { ...fields, description: "Updated wording" });

  it.each(fixtures)("preserves the independent $path field boundary", ({ path, identity, fields, disallowed }) => {
    const admitted = Object.entries(fields).map(([field, value]) => ({
      field,
      impact: descriptionEdit(path, { ...identity, [field]: value }),
    }));
    expect(admitted).toEqual(Object.keys(fields).map((field) => ({ field, impact: "description" })));
    expect([
      descriptionEdit(path, identity),
      descriptionEdit(path, { ...identity, ...fields }),
      descriptionEdit(path, { ...identity, ...disallowed }),
    ]).toEqual(["description", "description", "full"]);
  });

  const rejectedFields = [
    { path: root, identity: rootIdentity, field: "packageManager", value: 12 },
    { path: root, identity: rootIdentity, field: "engines", value: ["26.13.0"] },
    { path: root, identity: rootIdentity, field: "devDependencies", value: null },
    { path: elements, identity: elementIdentity, field: "customElements", value: { manifest: "custom-elements.json" } },
    { path: elements, identity: elementIdentity, field: "dependencies", value: { "@ocelle/tokens": false } },
    { path: elements, identity: elementIdentity, field: "peerDependencies", value: "^1.0.0" },
    { path: elements, identity: elementIdentity, field: "exports", value: { ".": { default: "./dist/index.js" } } },
    { path: elements, identity: elementIdentity, field: "files", value: { 0: "dist" } },
    { path: elements, identity: elementIdentity, field: "license", value: ["MIT"] },
    { path: elements, identity: elementIdentity, field: "repository", value: { type: "git", url: "https://example.invalid/component", path: "packages/elements" } },
    { path: elements, identity: elementIdentity, field: "publishConfig", value: { access: "public", directory: "dist" } },
    { path: elements, identity: elementIdentity, field: "__proto__", value: { name: "unsupported" } },
  ];

  it.each(rejectedFields)("requires full selection for invalid $field data on either side of $path", ({ path, identity, field, value }) => {
    const prior = { ...identity, description: "Prior wording" };
    const next = { ...identity, description: "Updated wording" };
    expect([
      compare(path, { ...prior, [field]: value }, next),
      compare(path, prior, { ...next, [field]: value }),
    ]).toEqual(["full", "full"]);
  });

  it("keeps a removed or reordered string record material while accepting a description edit with its exact values", () => {
    const peerDependencies = { "@ocelle/tokens": "^1.0.0", "@ocelle/styles": "^1.0.0" };
    const base = { ...elementIdentity, peerDependencies, description: "" };
    const sameRecord = { ...base, description: "Updated wording" };
    const reordered = { "@ocelle/styles": "^1.0.0", "@ocelle/tokens": "^1.0.0" };
    const removed = { ...elementIdentity, description: "Updated wording" };
    expect([
      compare(elements, base, sameRecord),
      compare(elements, base, { ...sameRecord, peerDependencies: reordered }),
      compare(elements, base, removed),
      compare(elements, removed, base),
    ]).toEqual(["description", "full", "full", "full"]);
  });
});

describe("Storybook manifest registration", () => {
  const path = "storybook/package.json";
  const stock = { name: "@ocelle/storybook", type: "module", version: "1.0.0" };
  const formatted = (at: string, value: Record<string, unknown>) => manifestImpact(at, {
    base: JSON.stringify(value),
    current: JSON.stringify(value, null, 2),
  });

  it("recognizes the exact Storybook manifest path", () => {
    expect(isAffectedManifest("packages/styles/package.json")).toBe(true);
    expect(isAffectedManifest("storybook/other.json")).toBe(false);
    expect(formatted("storybook/other.json", stock)).toBe("full");
    expect(isAffectedManifest(path), "the canonical Storybook path is registered").toBe(true);
    expect(isAffectedManifest("")).toBe(false);
    expect(formatted(path, stock)).toBe("formatting");
    expect(formatted("", stock)).toBe("full");
  });

  it("matches the registered Storybook package name", () => {
    expect(isAffectedManifest(path)).toBe(true);
    expect(formatted(path, stock), "the canonical Storybook name admits formatting").toBe("formatting");
    expect(formatted(path, { ...stock, name: "" })).toBe("full");
  });

  it("admits a valid required Storybook version", () => {
    expect(isAffectedManifest(path)).toBe(true);
    expect(formatted(path, stock), "a valid Storybook version admits formatting").toBe("formatting");
    expect(formatted(path, { ...stock, version: 1 })).toBe("full");
    expect(formatted(path, { name: stock.name, type: stock.type })).toBe("full");
  });

  it("admits Storybook development dependencies independently of the root occurrence", () => {
    const devDependencies = { tool: "1.0.0" };
    expect(formatted(path, stock)).toBe("formatting");
    expect(formatted("package.json", { name: "ocelle-components", type: "module", devDependencies })).toBe("formatting");
    expect(formatted(path, { ...stock, devDependencies }), "Storybook development dependencies admit formatting").toBe("formatting");
  });
});
