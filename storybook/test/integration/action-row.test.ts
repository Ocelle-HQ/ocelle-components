import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { Browser, Locator, Page } from "playwright";
import { afterAll, beforeAll, expect, inject, it } from "vitest";
import { parseIndex } from "../../../gates/lib/storybook-index.ts";
import { serve } from "../../../gates/lib/storybook-serve.ts";
import type { Server } from "../../../gates/lib/storybook-serve.ts";
import { axNodes } from "../../../packages/elements/test/commands.ts";

const variants = {
  ordinary: { id: "elements-ocelle-action-row--record-default", current: false, unread: false },
  current: { id: "elements-ocelle-action-row--record-current", current: true, unread: false },
  unread: { id: "elements-ocelle-action-row--record-unread", current: false, unread: true },
  currentUnread: { id: "elements-ocelle-action-row--record-current-unread", current: true, unread: true },
} as const;
const built = inject("storybook");
const storyIds = parseIndex(readFileSync(join(built.out, "index.json"), "utf8")).map(({ id }) => id);
const probe = "action-row-record-story-probe";
let server: Server | undefined;
let browser: Browser | undefined;

beforeAll(async () => {
  if (!Object.values(variants).some(({ id }) => storyIds.includes(id))) return;
  server = await serve(built.out);
  const executablePath = process.env.OCELLE_CHROMIUM_PATH;
  browser = await chromium.launch(executablePath === undefined || executablePath === "" ? {} : { executablePath });
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

type Variant = typeof variants[keyof typeof variants];

function recordActivations(row: Locator) {
  return row.evaluateHandle((host) => {
    const native: { trusted: boolean; detail: number; href: string | null }[] = [];
    const rowEvents: { rowId: string; bubbles: boolean; composed: boolean; cancelable: boolean }[] = [];
    host.addEventListener("click", (event) => {
      const anchor = event.composedPath().find((target) => target instanceof HTMLAnchorElement);
      native.push({ trusted: event.isTrusted, detail: (event as MouseEvent).detail, href: anchor?.getAttribute("href") ?? null });
    }, { capture: true });
    document.addEventListener("ocelle-action-row-activate", (event) => {
      const { rowId } = (event as CustomEvent<{ rowId: string }>).detail;
      rowEvents.push({ rowId, bubbles: event.bubbles, composed: event.composed, cancelable: event.cancelable });
      // Keep the preview in place so the same native link can receive both gestures.
      event.preventDefault();
    });
    return { native, rowEvents };
  });
}

async function exerciseLink(page: Page, row: Locator, link: Locator, href: string, rowId: string): Promise<void> {
  const events = await recordActivations(row);
  await page.evaluate(() => {
    const next = document.createElement("button");
    next.textContent = "After the record";
    document.getElementById("storybook-root")?.after(next);
  });

  await page.keyboard.press("Tab");
  expect(await link.evaluate((node) => node.matches(":focus-visible")), "native Tab focuses the named record link").toBe(true);
  await page.keyboard.press("Enter");
  await link.click();
  const expectedActivation = { rowId, bubbles: true, composed: true, cancelable: true };
  expect(await events.jsonValue(), "keyboard and pointer each reach the same native anchor and activate the row once").toEqual({
    native: [{ trusted: true, detail: 0, href }, { trusted: true, detail: 1, href }],
    rowEvents: [expectedActivation, expectedActivation],
  });

  await page.keyboard.press("Tab");
  const next = page.getByRole("button", { name: "After the record", exact: true });
  expect(await next.evaluate((node) => node.matches(":focus")), "the record contributes one stop in the Tab order").toBe(true);
}

async function verifyRecord(page: Page, row: Locator, variant: Variant): Promise<void> {
  const fixture = await row.evaluate(async (host, id) => {
    host.id = id;
    await (host as HTMLElementTagNameMap["ocelle-action-row"]).updateComplete;
    const text = (value: string): string => value.replace(/\s+/gu, " ").trim();
    return {
      title: text([...host.childNodes]
        .filter((child) => !(child instanceof Element) || !child.getAttribute("slot"))
        .map((child) => child.textContent ?? "").join(" ")),
      supporting: text(["description", "trailing-text"].flatMap((slot) =>
        [...host.querySelectorAll(`:scope > [slot="${slot}"]`)].map((child) => child.textContent)).join(" ")),
      current: host.getAttribute("current"),
      unread: text(host.getAttribute("unread-label") ?? ""),
      href: host.getAttribute("href") ?? "",
      rowId: host.getAttribute("row-id") ?? "",
    };
  }, probe);
  expect(fixture.title, "the story supplies a visible record title").not.toBe("");
  expect(fixture.supporting, "the story supplies supporting record text").not.toBe("");
  expect(fixture.href, "the story supplies a link destination").not.toBe("");
  expect(fixture.unread !== "", "the story sets unread independently of current").toBe(variant.unread);

  const links = row.getByRole("link");
  expect(await links.count(), "the visible record has one exposed link").toBe(1);
  expect(await row.getByRole("button").count(), "the record exposes no separate action button").toBe(0);
  const link = row.getByRole("link", { name: fixture.title, exact: true });
  expect(await link.isVisible(), "the link is visible and named from the record title").toBe(true);
  const control = await link.evaluate((node) => ({
    native: node instanceof HTMLAnchorElement,
    href: node.getAttribute("href"),
    current: node.getAttribute("aria-current"),
  }));
  expect(control).toEqual({ native: true, href: fixture.href, current: variant.current ? fixture.current : null });
  expect(["page", "true"].includes(control.current ?? ""), "the anchor reports just the specified current state").toBe(variant.current);

  const session = await page.context().newCDPSession(page);
  try {
    const tree = await axNodes(session, probe);
    const description = [fixture.supporting, fixture.unread].filter((part) => part !== "").join(" ");
    expect(tree.filter(({ role }) => role === "link").map(({ name, description }) => ({ name, description }))).toEqual([
      { name: fixture.title, description },
    ]);
  } finally {
    await session.detach();
  }
  await exerciseLink(page, row, link, fixture.href, fixture.rowId);
}

async function openRecord(variant: Variant, theme: "light" | "dark"): Promise<void> {
  if (browser === undefined || server === undefined) throw new Error("the built action row previews did not start");
  const page = await browser.newPage({ viewport: { width: 900, height: 600 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(8_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    const query = new URLSearchParams({ id: variant.id, viewMode: "story", globals: `theme:${theme}` });
    const response = await page.goto(`${server.origin}/iframe.html?${query}`, { waitUntil: "load" });
    expect(response?.status(), "the exact built record preview loads").toBe(200);
    const rows = page.locator('#storybook-root ocelle-action-row[layout="record"]');
    await rows.waitFor({ state: "visible" });
    expect(await rows.count(), "the preview has one isolated record example").toBe(1);
    expect(await page.locator("html").getAttribute("data-theme")).toBe(theme);
    await verifyRecord(page, rows, variant);
    expect(errors, "the real preview runs without page errors").toEqual([]);
  } finally {
    await page.close();
  }
}

async function openBothThemes(variant: Variant): Promise<void> {
  await openRecord(variant, "light");
  await openRecord(variant, "dark");
}

it("opens and activates the default record in the built Storybook", async () => {
  const variant = variants.ordinary;
  expect(storyIds, `built Storybook index contains ${variant.id}`).toContain(variant.id);
  await openBothThemes(variant);
}, 60_000);

it("opens and activates the current record in the built Storybook", async () => {
  const variant = variants.current;
  expect(storyIds, `built Storybook index contains ${variant.id}`).toContain(variant.id);
  await openBothThemes(variant);
}, 60_000);

it("opens and activates the unread record in the built Storybook", async () => {
  const variant = variants.unread;
  expect(storyIds, `built Storybook index contains ${variant.id}`).toContain(variant.id);
  await openBothThemes(variant);
}, 60_000);

it("opens and activates the current and unread record in the built Storybook", async () => {
  const variant = variants.currentUnread;
  expect(storyIds, `built Storybook index contains ${variant.id}`).toContain(variant.id);
  await openBothThemes(variant);
}, 60_000);
