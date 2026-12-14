import { describe, expect, it } from "vitest";
import "../src/components/molecules/ocelle-listbox/ocelle-listbox.ts";
import "../src/components/molecules/ocelle-tabs/ocelle-tabs.ts";
import "../src/components/atoms/ocelle-segmented-choice/ocelle-segmented-choice.ts";
import { inProcessDriver } from "./in-process.ts";
import { selectionIconScenarios } from "./scenarios/selection-icon-names.ts";

const driver = inProcessDriver();

describe("Decorative selection icons on the source build", { timeout: 60_000 }, () => {
  for (const { name, run, expected } of selectionIconScenarios) {
    it(name, async () => {
      const observed = await run(driver);
      expect({ observed, clipboard: await driver.clipboardCalls() }).toEqual({ observed: expected, clipboard: [] });
    });
  }
});
