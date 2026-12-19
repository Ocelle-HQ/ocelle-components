/// <reference types="vite/client" />
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import "./ocelle-personal-rail.ts";
import "../../atoms/ocelle-button/ocelle-button.ts";
import "../../atoms/ocelle-icon/ocelle-icon.ts";
import railItems from "../../../../test/browser/fixtures/rail-items.css?raw";
import { inProcessDriver } from "../../../../test/in-process.ts";
import { dividerAtEndScenarios, personalRailScenarios, initialsRailScenarios } from "../../../../test/scenarios/personal-rail.ts";

// 011 User Story 4's personal-rail scenarios, in process on the element source (research.md R-13, T042): the shared
// bodies of scenarios/personal-rail.ts on the in-process driver at the spec's 1280 × 800 px viewport, with the
// stand-in item stylesheet the fixture pages link (browser/fixtures/rail-items.css) in the document's head. The same
// bodies run on the built browser build on the strict-CSP fixture in test/browser/personal-rail.test.ts.
const driver = inProcessDriver();

beforeAll(() => {
  const sheet = document.createElement("style");
  sheet.textContent = railItems;
  document.head.append(sheet);
});

beforeEach(async () => {
  await driver.viewport(1280, 800);
});

afterEach(async () => {
  await commands.emulateForcedColors("none");
});

describe("ocelle-personal-rail, in process (011 US4)", () => {
  it("defaults the divider flag to false and reflects property changes", async () => {
    await driver.mount('<ocelle-personal-rail id="divider-flag"></ocelle-personal-rail>');
    const rail = document.getElementById("divider-flag");
    if (rail === null) throw new Error("Missing mounted personal rail");
    const initial: unknown = Reflect.get(rail, "dividerAtEnd");
    const initialAttribute = await driver.attribute("divider-flag", "divider-at-end");
    await driver.setProperty("divider-flag", "dividerAtEnd", true);
    const enabledAttribute = await driver.attribute("divider-flag", "divider-at-end");
    await driver.setProperty("divider-flag", "dividerAtEnd", false);
    expect({
      initial,
      initialAttribute,
      enabledAttribute,
      disabledAttribute: await driver.attribute("divider-flag", "divider-at-end"),
    }).toEqual({ initial: false, initialAttribute: null, enabledAttribute: "", disabledAttribute: null });
  });

  it.each(personalRailScenarios)("$name", async ({ run, expected }) => {
    expect(await run(driver)).toEqual(expected);
  });

  for (const { name, run, expected } of dividerAtEndScenarios) {
    it(name, async () => {
      expect(await run(driver), "the rendered rail matches the scenario").toEqual(expected);
    });
  }
});

describe("Initials in the personal rail in process", { timeout: 60_000 }, () => {
  it.each(initialsRailScenarios)("$name", async ({ run, expected }) => {
    const observed = await run(driver);
    expect(observed, "rail geometry, keyboard focus and initials").toEqual(expected);
  });
});
