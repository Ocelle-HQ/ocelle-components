import { afterEach, describe, expect, it } from "vitest";
import "./ocelle-list-detail.ts";
import "../../../../test/fixtures/list-detail-controls.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";
import { listDetailFixes, listDetailGuards, listDetailScenarios } from "../../../../test/scenarios/list-detail.ts";

// User Story 3's browser scenarios for `ocelle-list-detail`, in process on the element source (009 research.md R-17,
// T050): the shared bodies of scenarios/list-detail.ts on the in-process driver, so Stryker's mutants of
// src/ocelle-list-detail.ts, src/shared/tiers.ts and src/shared/list-detail-measure.ts are killed by real layout, keys, clicks and
// focus. The bodies with base.css mount it in process. The same bodies run on the built browser build on the
// strict-CSP fixture in test/browser/list-detail.test.ts.
const driver = inProcessDriver();

afterEach(async () => {
  await driver.forcedColors("none");
});

describe("ocelle-list-detail, in process (US3)", { timeout: 60_000 }, () => {
  it.each([...listDetailScenarios, ...listDetailGuards, ...listDetailFixes])("$name", async ({ run, expected }) => {
    expect(await run(driver)).toEqual(expected);
  });
});
