import { afterEach, describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import "../ocelle-button/ocelle-button.ts";
import "../../organisms/ocelle-dialog/ocelle-dialog.ts";
import "./ocelle-disclosure.ts";
import { inProcessDriver } from "../../../../test/in-process.ts";
import { disclosureRuleScenarios, disclosureScenarios } from "../../../../test/scenarios/disclosure.ts";

// User Story 1's browser scenarios for `ocelle-disclosure`, in process on the element source (020 contracts/checks.md
// § Scenario bodies; tasks.md T006): every shared body of scenarios/disclosure.ts, the US1 scenarios and the FR and
// edge-case bodies, on the in-process driver; the same bodies run on the built browser build on the strict-CSP
// fixture in test/browser/disclosure.test.ts. `ocelle-button` is imported for US1-19's panel control; the disclosure
// module defines `ocelle-icon` for its chevron. Forced colours, reduced motion and the viewport are reset after each
// test (in-process tests share one page).
const driver = inProcessDriver();

afterEach(async () => {
  await commands.emulateForcedColors("none");
  await commands.emulateReducedMotion("no-preference");
  await driver.viewport(1280, 800);
});

describe("ocelle-disclosure, in process (US1)", { timeout: 60_000 }, () => {
  it.each(["focus", "click"] as const)("%s() leaves a fresh detached disclosure closed before its first render (T015)", (method) => {
    const disclosure = document.createElement("ocelle-disclosure");
    expect([disclosure.isConnected, disclosure.shadowRoot]).toEqual([false, null]);
    expect(() => {
      disclosure[method]();
    }).not.toThrow();
    expect([disclosure.open === true, disclosure.hasAttribute("open")]).toEqual([false, false]);
  });

  it.each(disclosureScenarios)("$name", async ({ run, expected }) => {
    expect(await run(driver)).toEqual(expected);
  });
});

describe("ocelle-disclosure's rules and edge cases, in process (FR-003 to FR-014)", { timeout: 60_000 }, () => {
  it.each(disclosureRuleScenarios)("$name", async ({ run, expected }) => {
    expect(await run(driver)).toEqual(expected);
  });
});
