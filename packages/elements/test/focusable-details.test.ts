import { expect, it, vi } from "vitest";
import "../src/ocelle-dialog.ts";
import "../src/ocelle-drawer.ts";
import { walk } from "../src/focusable.ts";
import { inProcessDriver } from "./in-process.ts";
import { defineDialogStandIns, focusClose, presses, state } from "./scenarios/dialog.ts";

defineDialogStandIns();

const driver = inProcessDriver();
const opaque = (id: string): string => `<ocelle-test-closed id="${id}"></ocelle-test-closed>`;
const summary = '<summary id="summary">More</summary>';
const closed = {
  candidates: ["close", "b1", "summary"],
  tabStart: "summary",
  tab: "dlg[button] b1 summary dlg[button] b1",
  shiftTab: "summary b1 dlg[button] summary b1",
};
const open = {
  candidates: ["close", "b1", "summary", "visible-opaque"],
  tabStart: "summary",
  tab: "visible-opaque[c1] visible-opaque[c2] dlg[button] b1 summary",
  shiftTab: "visible-opaque[c2] visible-opaque[c1] summary b1 dlg[button]",
};
const cases = [
  { name: "closed link", content: `<details>${summary}<a href="#after" id="hidden-link">Hidden</a></details>`, expected: closed },
  { name: "closed opaque host", content: `<details>${summary}${opaque("hidden-opaque")}</details>`, expected: closed },
  { name: "opened opaque host", content: `<details open>${summary}${opaque("visible-opaque")}</details>`, expected: open },
  {
    name: "first summary and nested hidden details",
    content: `<details><a href="#after" id="hidden-link">Hidden before summary</a>
      <summary id="summary">More ${opaque("visible-opaque")}</summary>
      <summary id="second-summary">Later summary</summary><details open><summary>Nested</summary>
      ${opaque("hidden-opaque")}</details></details>`,
    expected: open,
  },
  {
    name: "ordinary rendered opaque host",
    content: opaque("visible-opaque"),
    expected: {
      candidates: ["close", "b1", "visible-opaque"],
      tabStart: "b1",
      tab: "visible-opaque[c1] visible-opaque[c2] dlg[button] b1 visible-opaque[c1]",
      shiftTab: "visible-opaque[c2] visible-opaque[c1] b1 dlg[button] visible-opaque[c2]",
    },
  },
] as const;

it.each(["ocelle-dialog", "ocelle-drawer"] as const)(
  "keeps the visible details focus cycle when the browser omits the closed-panel signal in %s",
  async (tag) => {
    const originalStyle = window.getComputedStyle.bind(window);
    const style = vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) =>
      originalStyle(element, element instanceof HTMLDetailsElement && pseudo === "::details-content" ? null : pseudo));
    try {
      const observed = [];
      for (const { name, content } of cases) {
        await driver.mount(`<button id="opener">Open</button><${tag} id="dlg" label="Test">
          <button id="b1">First</button>${content}</${tag}><button id="after">After</button><ocelle-test-act id="act"></ocelle-test-act>`);
        await driver.rules("ocelle-test-closed { display: contents; }");
        const link = document.getElementById("hidden-link");
        if (link !== null) {
          // WebKit 17.4 reports a closed-panel link as rendered and permits scripted focus on it.
          Object.defineProperty(link, "checkVisibility", { value: () => true });
        }
        await driver.inputClick("opener");
        await driver.setAttribute("dlg", "open", "");
        const dialog = document.getElementById("dlg")?.shadowRoot?.querySelector("dialog");
        const start = document.getElementById("summary") ?? document.getElementById("b1");
        if (dialog === null || dialog === undefined || start === null) throw new Error("The mounted overlay lacks the focus fixture");
        const candidates = walk(dialog).order.map(({ element }) => element.matches('[part="close-button"]') ? "close" : element.id);
        start.focus();
        const tabStart = await driver.focusPath();
        const tab = await presses(driver, 5);
        await focusClose(driver);
        const shiftTabStart = await driver.focusPath();
        const shiftTab = await presses(driver, 5, true);
        observed.push({ name, candidates, tabStart, tab, shiftTabStart, shiftTab, modal: await state(driver) });
      }
      expect(observed).toEqual(cases.map(({ name, expected }) => ({
        name, ...expected, shiftTabStart: "dlg[button]", modal: { open: true, modal: true, topLayer: 1 },
      })));
    } finally {
      style.mockRestore();
    }
  },
);

it("ignores authored panel children of a directly walked closed details without a summary", async () => {
  await driver.mount(`
    <details id="details"><a href="#after" id="link">Hidden</a></details>
    <section id="scroll-root">
      <div id="scroller"><button id="visible">Visible</button><div id="spacer"></div></div>
    </section>
  `);
  await driver.rules("#scroller { block-size: 32px; overflow-y: auto; } #spacer { block-size: 160px; }");
  const details = document.getElementById("details");
  const link = document.getElementById("link");
  const scrollRoot = document.getElementById("scroll-root");
  const scroller = document.getElementById("scroller");
  if (!(details instanceof HTMLDetailsElement) || link === null || scrollRoot === null || scroller === null) {
    throw new Error("The focus fixture is missing");
  }
  Object.defineProperty(link, "checkVisibility", { value: () => true });
  const closedCandidates = walk(details).order.map(({ element }) => element.id);
  details.open = true;
  const openCandidates = walk(details).order.map(({ element }) => element.id);
  const overflows = scroller.scrollHeight > scroller.clientHeight;
  const scrollCandidates = walk(scrollRoot).order.map(({ element }) => element.id);
  expect({ closedCandidates, openCandidates, overflows, scrollCandidates }).toEqual({
    closedCandidates: [], openCandidates: ["link"], overflows: true, scrollCandidates: ["visible"],
  });
});
