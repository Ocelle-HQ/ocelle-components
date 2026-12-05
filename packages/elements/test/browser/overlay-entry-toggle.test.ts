import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { defineDialogStandIns } from "../scenarios/dialog.ts";
import type { InPage } from "../scenarios/driver.ts";
import { entryToggleRows, runEntryToggleWitness } from "../scenarios/overlay-entry-toggle-witness.ts";
import { fixtureDriver } from "./driver.ts";
import { clean, launch, serve, visit } from "./serve.ts";
import type { Served } from "./serve.ts";

const built = inject("elementsFixture");
let served: Served | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  served = await serve(built);
  browser = await launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await served?.close();
});

describe("overlay entry rapid-toggle witness, built strict-CSP", { timeout: 60_000 }, () => {
  for (const { kind, row } of entryToggleRows) {
    it(`${kind}: ${row.name}`, async () => {
      if (served === undefined || browser === undefined) throw new Error("The strict-CSP fixture did not start");
      const page = await visit(browser, served.origin, "overlays.html");
      await page.page.evaluate(defineDialogStandIns);
      const inPage: InPage = (read, arg) => page.page.evaluate(read as (arg: unknown) => never, arg);
      const observed = await runEntryToggleWitness(fixtureDriver(page.page, page.log), inPage, row);
      const recorded = await page.finish();
      expect({ observed, recorded }).toEqual({ observed: row.expected, recorded: clean });
    });
  }
});
