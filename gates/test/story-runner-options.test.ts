import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { withVitest } from "../lib/vitest-run.ts";

async function withRunnerFixture(use: (root: string, runner: string, receipt: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "ocelle-runner-options-"));
  try {
    const dependency = join(root, "node_modules", "vitest");
    const runner = join(dependency, "node.mjs");
    const receipt = join(dependency, "receipt.json");
    await mkdir(dependency, { recursive: true });
    await writeFile(join(root, "package.json"), "{}");
    await writeFile(join(dependency, "package.json"), JSON.stringify({ exports: { "./node": "./node.mjs" } }));
    await writeFile(runner, `
      import { writeFile } from "node:fs/promises";

      export async function createVitest(options, overrides) {
        const receipt = new URL("receipt.json", import.meta.url);
        const details = { module: import.meta.url, options, overrides: overrides ?? null };
        await writeFile(receipt, JSON.stringify({ ...details, closed: false }));
        return {
          async close() {
            await writeFile(receipt, JSON.stringify({ ...details, closed: true }));
          },
        };
      }
    `);
    await use(root, runner, receipt);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

describe("story Vitest construction", () => {
  it("uses the ordinary checkout runner with its usual config loading and cache settings", async () => {
    await withRunnerFixture(async (root, runner, receipt) => {
      expect(await withVitest(root, () => Promise.resolve("ordinary run"))).toBe("ordinary run");
      const actual: unknown = JSON.parse(await readFile(receipt, "utf8"));
      expect(actual).toEqual({
        module: pathToFileURL(runner).href,
        options: { root, run: true, watch: false, reporters: [], includeTaskLocation: false },
        overrides: null,
        closed: true,
      });
    });
  });

  it("uses native config loading and the supplied private cache for isolated replay", async () => {
    await withRunnerFixture(async (root, runner, receipt) => {
      const cache = join(root, "private-runner-cache");
      expect(await withVitest(root, () => Promise.resolve("isolated run"), true, cache)).toBe("isolated run");
      const actual: unknown = JSON.parse(await readFile(receipt, "utf8"));
      expect(actual).toEqual({
        module: pathToFileURL(runner).href,
        options: {
          root, run: true, watch: false, reporters: [], includeTaskLocation: true,
          cache: false, fsModuleCache: false, configLoader: "native",
        },
        overrides: { cacheDir: cache },
        closed: true,
      });
    });
  });

  it("closes the resolved checkout runner after the operation rejects", async () => {
    await withRunnerFixture(async (root, runner, receipt) => {
      await expect(withVitest(root, () => Promise.reject(new Error("operation interrupted")), true)).rejects.toThrow(
        "operation interrupted",
      );
      const actual: unknown = JSON.parse(await readFile(receipt, "utf8"));
      expect(actual).toEqual({
        module: pathToFileURL(runner).href,
        options: { root, run: true, watch: false, reporters: [], includeTaskLocation: true },
        overrides: null,
        closed: true,
      });
    });
  });
});
