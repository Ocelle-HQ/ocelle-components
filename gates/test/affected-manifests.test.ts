import { describe, expect, it } from "vitest";
import { manifestImpact } from "../lib/affected-manifests.ts";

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
