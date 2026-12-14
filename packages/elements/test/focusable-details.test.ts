import { expect, it, vi } from "vitest";
import "../src/components/organisms/ocelle-dialog/ocelle-dialog.ts";
import "../src/components/organisms/ocelle-drawer/ocelle-drawer.ts";
// The overlay's close control paints an `ocelle-icon`, which 076 T011 no longer registers through the overlay's
// import (entry-dialog.test.ts pins that); the walk over the open dialog sees the icon's shadow root only once the
// icon is defined, so the test defines it here, as the root barrel does for a consumer.
import "../src/components/atoms/ocelle-icon/ocelle-icon.ts";
import { walk } from "../src/shared/focusable.ts";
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
    const style = vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const computed = originalStyle(element, pseudo);
      if (!(element instanceof HTMLDetailsElement) || pseudo !== "::details-content") return computed;
      return new Proxy(computed, {
        get(target, property): unknown {
          if (property === "contentVisibility") return "";
          if (property === "getPropertyValue") {
            return (name: string) => name === "content-visibility" ? "" : target.getPropertyValue(name);
          }
          const value: unknown = Reflect.get(target, property, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    });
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

async function mountPanel(tag: string, initiallyOpen: boolean, rule?: "visible" | "auto") {
  await driver.mount(`<button id="opener">Open</button><${tag} id="dlg" label="Test">
    <button id="b1">First</button><details id="details"${initiallyOpen ? " open" : ""}>${summary}
      <a id="panel-link" href="#after">Panel link</a>
      <button id="hidden-button" hidden>Hidden</button><button id="inert-button" inert>Inert</button>
    </details></${tag}><button id="after">After</button><ocelle-test-act id="act"></ocelle-test-act>`);
  if (rule !== undefined) await driver.rules(`#details::details-content { content-visibility: ${rule}; }`);
  await driver.inputClick("opener");
  await driver.setAttribute("dlg", "open", "");
  const dialog = document.getElementById("dlg")?.shadowRoot?.querySelector("dialog");
  const close = dialog?.querySelector('[part="close-button"]');
  const first = document.getElementById("b1");
  const details = document.getElementById("details");
  const label = document.getElementById("summary");
  const link = document.getElementById("panel-link");
  if (dialog === undefined || dialog === null || close === undefined || close === null || first === null ||
      !(details instanceof HTMLDetailsElement) || label === null || link === null) {
    throw new Error("The painted-panel focus fixture is missing");
  }
  await Promise.all(dialog.getAnimations({ subtree: true }).map(({ finished }) => finished));
  const linkBox = link.getBoundingClientRect();
  const hit = document.elementFromPoint(linkBox.x + linkBox.width / 2, linkBox.y + linkBox.height / 2);
  return { dialog, close, first, details, label, link, hit };
}

it.each(["ocelle-dialog", "ocelle-drawer"] as const)(
  "includes a CSS-rendered closed panel in the trusted focus cycle of %s",
  async (tag) => {
    const panelStates = [
      { name: "native closed panel", open: false, painted: false },
      { name: "open panel", open: true, painted: true },
      { name: "CSS-rendered closed panel", open: false, painted: true },
    ];
    for (const { name, open: initiallyOpen, painted } of panelStates) {
      const { dialog, close, first, details, label, link, hit } = await mountPanel(tag, initiallyOpen, painted && !initiallyOpen ? "visible" : undefined);
      expect({
        name, open: details.hasAttribute("open"), visibility: getComputedStyle(details, "::details-content").contentVisibility,
        rendered: link.checkVisibility(), hit: link.contains(hit),
      }).toEqual({ name, open: initiallyOpen, visibility: painted ? "visible" : "hidden", rendered: painted, hit: painted });

      const panel = walk(dialog);
      const disclosure = walk(details);
      label.focus();
      const tabStart = await driver.focusPath();
      const tab = await presses(driver, 5);
      await focusClose(driver);
      const shiftTabStart = await driver.focusPath();
      const shiftTab = await presses(driver, 5, true);
      const detailsStops = painted ? [label, link] : [label];
      const overlayStops = [close, first, ...detailsStops];
      expect({
        name, panelFlat: panel.flat.map(({ element }) => element), panelOrder: panel.order.map(({ element }) => element),
        detailsFlat: disclosure.flat.map(({ element }) => element), detailsOrder: disclosure.order.map(({ element }) => element),
        tabStart, tab, shiftTabStart, shiftTab, modal: await state(driver),
      }).toEqual({
        name, panelFlat: overlayStops, panelOrder: overlayStops, detailsFlat: detailsStops, detailsOrder: detailsStops,
        tabStart: "summary", tab: painted ? "panel-link dlg[button] b1 summary panel-link" : "dlg[button] b1 summary dlg[button] b1",
        shiftTabStart: "dlg[button]", shiftTab: painted ? "panel-link summary b1 dlg[button] panel-link" : "summary b1 dlg[button] summary b1",
        modal: { open: true, modal: true, topLayer: 1 },
      });
    }
  },
);

it.each(["ocelle-dialog", "ocelle-drawer"] as const)(
  "%s includes a painted CSS auto closed panel in the trusted focus cycle",
  async (tag) => {
    const { dialog, close, first, details, label, link, hit } = await mountPanel(tag, false, "auto");
    expect({
      open: details.open,
      visibility: getComputedStyle(details, "::details-content").contentVisibility,
      rendered: link.checkVisibility({ contentVisibilityAuto: true }),
      hit: link.contains(hit),
      modal: await state(driver),
    }).toEqual({ open: false, visibility: "auto", rendered: true, hit: true, modal: { open: true, modal: true, topLayer: 1 } });

    const panel = walk(dialog);
    const disclosure = walk(details);
    label.focus();
    const tabStart = await driver.focusPath();
    const tab = await presses(driver, 5);
    await focusClose(driver);
    const shiftTabStart = await driver.focusPath();
    const shiftTab = await presses(driver, 5, true);
    const detailsStops = [label, link];
    const overlayStops = [close, first, label, link];
    expect({
      panelFlat: panel.flat.map(({ element }) => element), panelOrder: panel.order.map(({ element }) => element),
      detailsFlat: disclosure.flat.map(({ element }) => element), detailsOrder: disclosure.order.map(({ element }) => element),
      tabStart, tab, shiftTabStart, shiftTab, modal: await state(driver),
    }).toEqual({ panelFlat: overlayStops, panelOrder: overlayStops, detailsFlat: detailsStops, detailsOrder: detailsStops,
      tabStart: "summary", tab: "panel-link dlg[button] b1 summary panel-link",
      shiftTabStart: "dlg[button]", shiftTab: "panel-link summary b1 dlg[button] panel-link",
      modal: { open: true, modal: true, topLayer: 1 },
    });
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
