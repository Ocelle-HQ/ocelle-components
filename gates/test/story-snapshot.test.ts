import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import * as story from "../bin/story-evidence.ts";

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), "ocelle-story-snapshot-"));
  roots.push(root);
  return root;
}

function write(path: string, contents: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
  chmodSync(path, 0o644);
}

describe("tracked replay snapshot routes", () => {
  it.each(["sha1", "sha256"] as const)("matches Git %s object IDs with the original tracked modes", (format) => {
    const root = fixture();
    const git = (args: readonly string[], input?: string) => execFileSync("git", args, { cwd: root, input, encoding: "utf8" }).trim();
    git(["init", "--quiet", `--object-format=${format}`]);
    const contents = "fixture data Ω\n";
    write(join(root, "regular"), contents);
    write(join(root, "executable"), contents);
    chmodSync(join(root, "executable"), 0o755);
    symlinkSync("regular", join(root, "link"));
    const regular = git(["hash-object", "--stdin"], contents);
    const link = git(["hash-object", "--stdin"], "regular");
    const length = regular.length;
    expect(story.verifiedWorkingBlob(root, "regular", length)).toEqual({ mode: "100644", oid: regular });
    expect(story.verifiedWorkingBlob(root, "executable", length)).toEqual({ mode: "100755", oid: regular });
    expect(story.verifiedWorkingBlob(root, "link", length)).toEqual({ mode: "120000", oid: link });
  });

  it("rejects both a path outside the checkout and an aliased parent inside it", () => {
    const root = fixture();
    const checkout = join(root, "checkout");
    write(join(checkout, "direct", "fixture"), "local bytes\n");
    write(join(root, "neighbor", "fixture"), "outside witness bytes\n");
    symlinkSync("direct", join(checkout, "alias"));
    expect(story.verifiedWorkingBlob(checkout, "direct/fixture", 40)?.mode).toBe("100644");
    expect(story.verifiedWorkingBlob(checkout, "../neighbor/fixture", 40)).toBeUndefined();
    expect(story.verifiedWorkingBlob(checkout, "alias/fixture", 40)).toBeUndefined();
  });

  it("does not mistake a directory for a tracked blob", () => {
    const root = fixture();
    mkdirSync(join(root, "directory"));
    expect(story.verifiedWorkingBlob(root, "directory", 40)).toBeUndefined();
  });
});

describe("generated replay snapshot routes", () => {
  it("binds the checkout root to its directory type and reports a root-only permission change", () => {
    const root = fixture();
    const snapshot = () => story.generatedInputManifest(root, new Set(), join(root, "absent-deps"), false);
    chmodSync(root, 0o700);
    const before = snapshot();
    expect(before.get(".")).toEqual({ fingerprint: JSON.stringify([0o700, "directory", null]) });
    chmodSync(root, 0o750);
    expect(story.changedInput(before, snapshot())).toBe(".");
  });

  it("keeps local links and all three installed roots distinct", () => {
    const root = fixture();
    const checkout = join(root, "checkout");
    const installed = join(root, "installed");
    const modules = join(installed, "node_modules");
    const packages = join(installed, "packages", "elements", "dist");
    const storybook = join(installed, "storybook", "dist");
    write(join(checkout, "local", "data.txt"), "local\n");
    write(join(modules, "dependency.txt"), "installed dependency\n");
    write(join(packages, "element.js"), "export {};\n");
    write(join(storybook, "index.html"), "<!doctype html>\n");
    symlinkSync(checkout, join(checkout, "local-root"));
    symlinkSync(join(checkout, "local"), join(checkout, "local-child"));
    symlinkSync(modules, join(checkout, "modules"));
    symlinkSync(join(modules, "dependency.txt"), join(checkout, "one-module"));
    symlinkSync(packages, join(checkout, "workspace-element"));
    symlinkSync(storybook, join(checkout, "workspace-storybook"));

    const manifest = story.repositoryInputs(installed, checkout, new Set(), false);
    expect([...manifest.keys()]).toEqual([
      ".", "local", "local/data.txt", "local-child", "local-root", "modules", "one-module", "workspace-element", "workspace-storybook",
      "<installed dependencies>", "<installed dependencies>/dependency.txt",
      "<installed workspace packages>/elements", "<installed workspace packages>/elements/dist", "<installed workspace packages>/elements/dist/element.js",
      "<installed workspace storybook>", "<installed workspace storybook>/dist", "<installed workspace storybook>/dist/index.html",
    ]);
    expect(manifest.get("local-root")?.identity).toBeUndefined();
    expect(manifest.get("<installed dependencies>/dependency.txt")?.fingerprint).not.toBe(manifest.get("local/data.txt")?.fingerprint);
  });

  it("omits only the root worktree pointer during independent setup comparison", () => {
    const root = fixture();
    const modules = join(root, "absent-deps");
    write(join(root, ".git"), "worktree pointer\n");
    write(join(root, "nested", ".git"), "nested generated input\n");
    expect([...story.generatedInputManifest(root, new Set(), modules, false).keys()]).toEqual([
      ".", "nested", "nested/.git",
    ]);
    expect([...story.generatedInputManifest(root, new Set(), modules, true).keys()]).toEqual([
      ".", ".git", "nested", "nested/.git",
    ]);
  });

  it("compares generated files in JavaScript path order when UTF-8 byte order differs", () => {
    const root = fixture();
    const supplementary = "\u{10000}.txt";
    const privateUse = "\uE000.txt";
    write(join(root, privateUse), "first write\n");
    write(join(root, supplementary), "second write\n");
    const manifest = story.generatedInputManifest(root, new Set(), join(root, "absent-deps"), false);
    expect([...manifest.keys()]).toEqual([".", supplementary, privateUse]);
  });

  it("keeps an independent directory and symbolic link distinct in the fingerprint", () => {
    const root = fixture();
    const directory = join(root, "directory");
    const link = join(root, "link");
    mkdirSync(directory);
    chmodSync(directory, 0o755);
    symlinkSync("directory", link);

    const manifest = story.generatedInputManifest(root, new Set(), join(root, "absent-deps"), false);
    const targetDigest = createHash("sha256").update("directory").digest("hex");
    expect(manifest.get("directory")).toEqual({ fingerprint: JSON.stringify([0o755, "directory", null]) });
    expect(manifest.get("link")).toEqual({
      fingerprint: JSON.stringify([lstatSync(link).mode & 0o7777, "link", targetDigest]),
    });
  });

  it.each([false, true])("rejects a neighboring path that shares only the checkout prefix with installed modules present=%s", (installed) => {
    const root = fixture();
    const checkout = join(root, "checkout");
    const neighbor = join(root, "checkout-neighbor", "data.txt");
    const modules = join(root, "installed", "node_modules");
    mkdirSync(checkout);
    write(neighbor, "outside witness\n");
    if (installed) mkdirSync(modules, { recursive: true });
    symlinkSync(neighbor, join(checkout, "neighbor"));
    expect(() => story.generatedInputManifest(checkout, new Set(), modules, false))
      .toThrow("causal generated setup link leaves the checkout and installed dependencies: neighbor");
  });
});

describe("generated replay snapshot comparison", () => {
  function clocks(clock: number, data: string): { modules: string; workspace: string } {
    return {
      modules: `fields:\n  "prunedAt": "${String(clock)}"\n  "setting": "${data}"\n`,
      workspace: `{
  "lastValidatedTimestamp": ${String(clock)},
  "record": {
    "recordedAtNs": ${String(clock + 1)},
    "file": {
        "mtimeNs": ${String(clock + 2)},
        "ctimeNs": ${String(clock + 3)}
    },
    "setting": "${data}"
  }
}\n`,
    };
  }

  it("ignores only pinned setup clock fields and leaves the raw files intact", () => {
    const root = fixture();
    const left = join(root, "first");
    const right = join(root, "second");
    const modules = "node_modules/.modules.yaml";
    const workspace = "node_modules/.pnpm-workspace-state-v1.json";
    const first = clocks(1000, "stable");
    const second = clocks(2000, "stable");
    write(join(left, modules), first.modules);
    write(join(left, workspace), first.workspace);
    write(join(right, modules), second.modules);
    write(join(right, workspace), second.workspace);
    write(join(left, ".git"), "one worktree pointer\n");
    write(join(right, ".git"), "another worktree pointer\n");
    const snapshot = (cwd: string) => story.generatedInputManifest(cwd, new Set(), join(root, "absent-deps"), false);
    const baseline = snapshot(left);

    expect(story.changedInput(baseline, snapshot(right))).toBeUndefined();
    expect(baseline.has(".git")).toBe(false);
    expect(readFileSync(join(right, modules), "utf8")).toBe(second.modules);
    expect(readFileSync(join(right, workspace), "utf8")).toBe(second.workspace);

    write(join(right, modules), clocks(3000, "changed").modules);
    expect(story.changedInput(baseline, snapshot(right))).toBe(modules);
    write(join(right, modules), second.modules);
    write(join(right, workspace), clocks(3000, "changed").workspace);
    expect(story.changedInput(baseline, snapshot(right))).toBe(workspace);
  });

  it("compares new and removed paths and a mode-only change in traversal order", () => {
    const root = fixture();
    const file = join(root, "generated.txt");
    const snapshot = () => story.generatedInputManifest(root, new Set(), join(root, "missing-deps"), false);
    const before = snapshot();
    write(file, "same bytes\n");
    const after = snapshot();
    expect(story.changedInput(before, after)).toBe("generated.txt");
    expect(story.changedInput(after, before)).toBe("generated.txt");
    chmodSync(file, 0o755);
    expect(readFileSync(file, "utf8")).toBe("same bytes\n");
    expect(story.changedInput(after, snapshot())).toBe("generated.txt");
  });

  it("observes timestamp-only drift only while holding the same checkout", () => {
    const root = fixture();
    const file = join(root, "generated.txt");
    write(file, "fixed bytes\n");
    utimesSync(file, 1000, 1000);
    const snapshot = (held: boolean) => story.generatedInputManifest(root, new Set(), join(root, "absent-deps"), held);
    const independent = snapshot(false);
    const held = snapshot(true);

    utimesSync(file, 2000, 2000);

    const changed = snapshot(true);
    expect(changed.get("generated.txt")?.identity).toBe(held.get("generated.txt")?.identity);
    expect(story.changedInput(independent, snapshot(false))).toBeUndefined();
    expect(story.changedInput(held, changed)).toBe("generated.txt");
    expect(readFileSync(file, "utf8")).toBe("fixed bytes\n");
  });

  it("allows only the chosen fixture fingerprint to change while requiring its physical identity", () => {
    const root = fixture();
    const data = "gates.json";
    const generated = "profile.txt";
    write(join(root, data), "new\n");
    write(join(root, generated), "stable\n");
    const held = () => story.generatedInputManifest(root, new Set([data]), join(root, "missing-deps"), true);
    const allowed = new Set([data]);
    const baseline = held();
    write(join(root, data), "older bytes\n");
    const swapped = held();
    expect(swapped.get(data)?.identity).toBe(baseline.get(data)?.identity);
    expect(story.changedInput(baseline, swapped)).toBe(data);
    expect(story.changedInput(baseline, swapped, allowed)).toBeUndefined();
    write(join(root, generated), "changed\n");
    expect(story.changedInput(baseline, held(), allowed)).toBe(generated);

    write(join(root, "replacement.json"), "older bytes\n");
    renameSync(join(root, "replacement.json"), join(root, data));
    const replaced = held();
    expect(replaced.get(data)?.identity).not.toBe(swapped.get(data)?.identity);
    const fixtureOnly = (manifest: ReturnType<typeof held>) => new Map([...manifest].filter(([path]) => path === data));
    expect(story.changedInput(fixtureOnly(swapped), fixtureOnly(replaced), allowed)).toBe(data);
  });
});
