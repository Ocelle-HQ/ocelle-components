import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { selectionIconScenarios } from "../scenarios/selection-icon-names.ts";
import { fixtureDriver } from "./driver.ts";
import { clean, launch, serve, visit } from "./serve.ts";
import type { Served } from "./serve.ts";

const built = inject("elementsFixture");
let server: Served | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  if (built === undefined) throw new Error("the strict-CSP fixture build is missing");
  if ("problem" in built) throw new Error(built.problem);
  server = await serve(built);
  browser = await launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

describe("Decorative selection icons on the strict-CSP build", { timeout: 120_000 }, () => {
  for (const { name, fixture, run, expected } of selectionIconScenarios) {
    it(name, async () => {
      if (browser === undefined || server === undefined) throw new Error("the suite did not start");
      const opened = await visit(browser, server.origin, `${fixture}.html`, ["ocelle-elements.js", "axe.js"]);
      const driver = fixtureDriver(opened.page, opened.log);
      const observed = await run(driver);
      const clipboard = await driver.clipboardCalls();
      expect({ observed, clipboard, recorded: await opened.finish() }).toEqual({ observed: expected, clipboard: [], recorded: clean });
    });
  }
});
