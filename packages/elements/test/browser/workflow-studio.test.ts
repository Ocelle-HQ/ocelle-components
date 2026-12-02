import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser, Locator, Page } from "playwright";
import { build } from "vite";
import { expect, inject, it } from "vitest";
import { renderWorkflowStudioAuthoring } from "../../../../storybook/stories/workflow-studio-authoring.ts";
import { renderWorkflowStudioCatalogUpgrades } from "../../../../storybook/stories/workflow-studio-catalog-upgrades.ts";
import { renderWorkflowStudioRunInspection } from "../../../../storybook/stories/workflow-studio-run-inspection.ts";
import { clean, launch, policy, serve, visit, type Served } from "./serve.ts";

const built = inject("elementsFixture");
const authoringSource = fileURLToPath(new URL("../../../../storybook/stories/workflow-studio-authoring.ts", import.meta.url));
const stylesheetSource = new URL("../../../../storybook/stories/workflow-studio.css", import.meta.url);
const script = "workflow-studio-mount.js";
const stylesheet = "workflow-studio.css";
const reviewId = "security-review-1";
const reviewerName = "Avery Example";

interface AuthoringEvidence {
  readonly semantic: {
    readonly steps: readonly { readonly id: string; readonly reviewer: string }[];
  };
  readonly requests: readonly { readonly type: string; readonly detail: unknown }[];
}

async function stageAuthoring(temporary: string): Promise<string> {
  const entry = join(temporary, "mount.ts");
  const staged = join(temporary, "staged");
  await writeFile(entry, `
    import { renderWorkflowStudioAuthoring } from ${JSON.stringify(authoringSource)};
    const { root, readSemanticSnapshot } = renderWorkflowStudioAuthoring({ scenario: "unassigned" });
    const requests = [];
    for (const type of ["ocelle-workflow-node-select", "ocelle-form-select-change"]) {
      root.addEventListener(type, (event) => requests.push({ type, detail: event.detail }), { capture: true });
    }
    globalThis.readStudioAuthoring = () => ({ semantic: JSON.parse(readSemanticSnapshot()), requests });
    document.getElementById("recipe-host").append(root);
  `);
  await build({
    configFile: false,
    root: temporary,
    logLevel: "error",
    build: { outDir: staged, lib: { entry, formats: ["es"], fileName: () => script } },
  });
  await copyFile(stylesheetSource, join(staged, stylesheet));
  return staged;
}

function readAuthoring(page: Page): Promise<AuthoringEvidence> {
  return page.evaluate(() => (globalThis as typeof globalThis & { readStudioAuthoring(): AuthoringEvidence }).readStudioAuthoring());
}

async function selectedStep(canvas: Locator): Promise<string | null> {
  return canvas.evaluate(async (element: HTMLElementTagNameMap["ocelle-workflow-canvas"]) => {
    await element.updateComplete;
    return element.selectedNodeId;
  });
}

it("updates the selected step and binds its reviewer through the built elements under strict CSP", async () => {
  expect(renderWorkflowStudioAuthoring, "the shared authoring host exports the renderer").toBeTypeOf("function");
  const temporary = await mkdtemp(join(tmpdir(), "ocelle-studio-csp-"));
  let server: Served | undefined;
  let browser: Browser | undefined;
  try {
    const staged = await stageAuthoring(temporary);
    server = await serve(built);
    browser = await launch();
    const { page, finish } = await visit(browser, server.origin, "workflow-studio.html", ["ocelle-elements.js", script, stylesheet]);
    const response = await page.request.get(page.url());
    expect(response.headers()["content-security-policy"]).toBe(policy);
    const scriptUrl = `${server.origin}/${script}`;
    const stylesheetUrl = `${server.origin}/${stylesheet}`;
    // The strict fixture server has a fixed file list. Fulfill just the two staged same-origin assets.
    await page.route(scriptUrl, (route) => route.fulfill({
      path: join(staged, script),
      contentType: "text/javascript; charset=utf-8",
      headers: { "Content-Security-Policy": policy },
    }));
    await page.route(stylesheetUrl, (route) => route.fulfill({
      path: join(staged, stylesheet),
      contentType: "text/css; charset=utf-8",
      headers: { "Content-Security-Policy": policy },
    }));
    await page.addStyleTag({ url: stylesheetUrl });
    await page.addScriptTag({ type: "module", url: scriptUrl });

    const recipe = page.getByRole("article", { name: "Workflow authoring", exact: true });
    const canvas = recipe.locator("ocelle-workflow-canvas");
    const publish = canvas.getByRole("button", { name: /^Publish decision\b/ });
    const review = canvas.getByRole("button", { name: /^Security review\b/ });
    const reviewer = recipe.getByRole("combobox", { name: "Accountable reviewer", exact: true });
    const finding = recipe.getByRole("button", { name: "Missing reviewer for Security review", exact: true });
    await publish.waitFor({ state: "visible" });
    expect(await selectedStep(canvas)).toBe(reviewId);
    expect(await finding.isVisible()).toBe(true);
    expect((await readAuthoring(page)).semantic.steps.find(({ id }) => id === reviewId)?.reviewer).toBe("");
    const original = (await readAuthoring(page)).semantic.steps;

    await publish.press("Enter");
    const publishSelection = await selectedStep(canvas);
    await review.waitFor({ state: "visible" });
    await review.press("Enter");
    const reviewSelection = await selectedStep(canvas);

    await reviewer.waitFor({ state: "visible" });
    expect(await reviewer.isEnabled()).toBe(true);
    expect(await reviewer.inputValue()).toBe("");
    await reviewer.evaluate((element) => {
      const field = element as HTMLSelectElement;
      const fixture = (field.getRootNode() as ShadowRoot).host.closest("[data-story]");
      if (fixture === null) throw new Error("The reviewer control is outside the authoring fixture");
      field.addEventListener("change", (event) => {
        fixture.setAttribute("data-reviewer-gesture", event.isTrusted ? field.value : "untrusted");
      }, { capture: true, once: true });
    });
    await reviewer.press("ArrowDown");
    expect(await recipe.getAttribute("data-reviewer-gesture"), "the trusted choice reaches the native reviewer control").toBe(reviewerName);
    const { requests, semantic } = await readAuthoring(page);
    expect(requests, "both native selections and the reviewer change reach the installed host").toEqual([
      { type: "ocelle-workflow-node-select", detail: { nodeId: "publish-decision" } },
      { type: "ocelle-workflow-node-select", detail: { nodeId: reviewId } },
      { type: "ocelle-form-select-change", detail: { value: reviewerName } },
    ]);
    const outcome = {
      selection: [publishSelection, reviewSelection],
      bindings: semantic.steps.map(({ id, reviewer }) => ({ id, reviewer })),
      findingVisible: await finding.isVisible(),
    };
    expect(await finish()).toEqual(clean);
    expect(outcome, "delivered selections and the reviewer choice update the packaged authoring fixture").toEqual({
      selection: ["publish-decision", reviewId],
      bindings: original.map(({ id, reviewer }) => ({ id, reviewer: id === reviewId ? reviewerName : reviewer })),
      findingVisible: false,
    });
  } finally {
    await browser?.close();
    await server?.close();
    await rm(temporary, { recursive: true, force: true });
  }
}, 45_000);

const runInspectionSource = fileURLToPath(new URL("../../../../storybook/stories/workflow-studio-run-inspection.ts", import.meta.url));

interface RunEvidence {
  readonly semantic: string;
  readonly requests: readonly { readonly type: string; readonly detail: unknown }[];
  readonly submissions: readonly string[];
}

async function stageRunInspection(temporary: string): Promise<string> {
  const entry = join(temporary, "mount.ts");
  const staged = join(temporary, "staged");
  await writeFile(entry, `
    import { renderWorkflowStudioRunInspection } from ${JSON.stringify(runInspectionSource)};
    const { root, readSemanticSnapshot, readSubmissions } = renderWorkflowStudioRunInspection();
    const requests = [];
    for (const type of ["ocelle-workflow-node-select", "ocelle-workflow-canvas-viewport-request",
      "ocelle-workflow-canvas-position-request", "ocelle-workflow-canvas-connection-request"]) {
      root.addEventListener(type, (event) => requests.push({ type, detail: event.detail }), { capture: true });
    }
    globalThis.readStudioRun = () => ({ semantic: readSemanticSnapshot(), requests, submissions: readSubmissions() });
    document.getElementById("recipe-host").append(root);
  `);
  await build({
    configFile: false,
    root: temporary,
    logLevel: "error",
    build: { outDir: staged, lib: { entry, formats: ["es"], fileName: () => script } },
  });
  await copyFile(stylesheetSource, join(staged, stylesheet));
  return staged;
}

function readRun(page: Page): Promise<RunEvidence> {
  return page.evaluate(() => (globalThis as typeof globalThis & { readStudioRun(): RunEvidence }).readStudioRun());
}

async function trustedRunGesture(target: Locator, name: string, act: () => Promise<void>): Promise<void> {
  await target.evaluate((element, label) => {
    element.addEventListener("click", (event) => {
      if (event.isTrusted && event.composedPath()[0] === element) document.documentElement.dataset.lastStudioClick = label;
    }, { capture: true, once: true });
  }, name);
  await act();
  expect(await target.page().locator("html").getAttribute("data-last-studio-click"), `trusted input reaches ${name}`).toBe(name);
}

it("navigates the read-only run and retains the refused interview answer with a linked error under strict CSP", async () => {
  expect(renderWorkflowStudioRunInspection, "the shared run fixture exports the renderer").toBeTypeOf("function");
  const temporary = await mkdtemp(join(tmpdir(), "ocelle-studio-run-csp-"));
  let server: Served | undefined;
  let browser: Browser | undefined;
  try {
    const staged = await stageRunInspection(temporary);
    server = await serve(built);
    browser = await launch();
    const { page, finish } = await visit(browser, server.origin, "workflow-studio.html", ["ocelle-elements.js", script, stylesheet]);
    const response = await page.request.get(page.url());
    expect(response.headers()["content-security-policy"]).toBe(policy);
    for (const [asset, contentType] of [[script, "text/javascript"], [stylesheet, "text/css"]] as const) {
      await page.route(`${server.origin}/${asset}`, (route) => route.fulfill({
        path: join(staged, asset),
        contentType: `${contentType}; charset=utf-8`,
        headers: { "Content-Security-Policy": policy },
      }));
    }
    await page.addStyleTag({ url: `${server.origin}/${stylesheet}` });
    await page.addScriptTag({ type: "module", url: `${server.origin}/${script}` });

    const recipe = page.getByRole("article", { name: "Run inspection", exact: true });
    const canvas = recipe.locator("ocelle-workflow-canvas");
    const interview = canvas.getByRole("button", { name: /^Planning interview\b/ });
    await interview.waitFor({ state: "visible" });
    expect(await canvas.evaluate((element: HTMLElementTagNameMap["ocelle-workflow-canvas"]) => element.mode)).toBe("read-only");
    const initial = await readRun(page);
    await trustedRunGesture(interview, "planning interview step", () => interview.press("Enter"));
    const interviewSelection = await selectedStep(canvas);
    const controls = canvas.locator("summary", { hasText: "Canvas controls" });
    await controls.press("Enter");
    const pan = canvas.getByRole("button", { name: "Pan right", exact: true });
    await trustedRunGesture(pan, "Pan right", () => pan.press("Enter"));
    const viewport = await canvas.evaluate(async (element: HTMLElementTagNameMap["ocelle-workflow-canvas"]) => {
      await element.updateComplete;
      return element.viewport;
    });
    const navigated = await readRun(page);
    expect(navigated.requests, "native run navigation delivers only selection and viewport requests").toEqual([
      { type: "ocelle-workflow-node-select", detail: { nodeId: "planning-interview" } },
      { type: "ocelle-workflow-canvas-viewport-request", detail: { viewport: { x: 64, y: 0, scale: 1 } } },
    ]);
    expect(navigated.semantic, "navigation preserves the run facts").toBe(initial.semantic);

    const opener = recipe.getByRole("button", { name: "Open planning interview", exact: true });
    await trustedRunGesture(opener, "Open planning interview", () => opener.press("Enter"));
    const dialog = page.getByRole("dialog", { name: "Planning interview", exact: true });
    await dialog.waitFor({ state: "visible" });
    const form = page.locator("ocelle-dialog form");
    const answer = form.getByRole("textbox", { name: "Interview answer", exact: true });
    const save = form.getByRole("button", { name: "Save answer", exact: true });
    await answer.waitFor({ state: "visible" });
    const originalField = await answer.elementHandle();
    await answer.pressSequentially("one hour");
    expect(await answer.inputValue()).toBe("one hour");
    await trustedRunGesture(save, "Save answer", () => save.click());
    const saved = await readRun(page);
    expect(saved.submissions, "the host reads the submitted draft from the real form").toEqual(["one hour"]);
    expect(saved.semantic, "the refused submission leaves the recorded run untouched").toBe(initial.semantic);
    const answerState = await answer.evaluate(async (element: HTMLTextAreaElement, original) => {
      const root = element.getRootNode();
      if (!(root instanceof ShadowRoot) || root.host.localName !== "ocelle-form-textarea") throw new Error("Interview answer is outside the packaged textarea");
      await (root.host as HTMLElementTagNameMap["ocelle-form-textarea"]).updateComplete;
      const error = element.ariaDescribedByElements?.find((part) => part.matches('[part="error"]'));
      return {
        sameField: element === original,
        value: element.value,
        invalid: element.getAttribute("aria-invalid"),
        error: error?.textContent.trim() ?? "",
        visibleError: (error?.getBoundingClientRect().height ?? 0) > 0,
      };
    }, originalField);
    expect(await finish()).toEqual(clean);
    expect({ interviewSelection, viewport, answerState }, "delivered navigation updates the run view and a refused save preserves the same answer with an accessible error").toEqual({
      interviewSelection: "planning-interview",
      viewport: { x: 64, y: 0, scale: 1 },
      answerState: { sameField: true, value: "one hour", invalid: "true", error: "Answer could not be saved. Try again.", visibleError: true },
    });
  } finally {
    await browser?.close();
    await server?.close();
    await rm(temporary, { recursive: true, force: true });
  }
}, 45_000);

const catalogSource = fileURLToPath(new URL("../../../../storybook/stories/workflow-studio-catalog-upgrades.ts", import.meta.url));

async function stageCatalogUpgrades(temporary: string): Promise<string> {
  const entry = join(temporary, "mount.ts");
  const staged = join(temporary, "staged");
  await writeFile(entry, `
    import { renderWorkflowStudioCatalogUpgrades } from ${JSON.stringify(catalogSource)};
    const { root, readSemanticSnapshot } = renderWorkflowStudioCatalogUpgrades({ seeded: true, compact: true });
    root.addEventListener("ocelle-dialog-close", (event) => { root.dataset.catalogDismissal = event.detail.reason; });
    globalThis.readStudioCatalog = readSemanticSnapshot;
    document.getElementById("recipe-host").append(root);
  `);
  await build({
    configFile: false,
    root: temporary,
    logLevel: "error",
    build: { outDir: staged, lib: { entry, formats: ["es"], fileName: () => script } },
  });
  await copyFile(stylesheetSource, join(staged, stylesheet));
  return staged;
}

function readCatalog(page: Page): Promise<string> {
  return page.evaluate(() => (globalThis as typeof globalThis & { readStudioCatalog(): string }).readStudioCatalog());
}

it("dismisses the packaged catalog comparison and restores the visible instance action under strict CSP", async () => {
  expect(renderWorkflowStudioCatalogUpgrades).toBeTypeOf("function");
  const temporary = await mkdtemp(join(tmpdir(), "ocelle-studio-catalog-csp-"));
  let server: Served | undefined;
  let browser: Browser | undefined;
  try {
    const staged = await stageCatalogUpgrades(temporary);
    server = await serve(built);
    browser = await launch();
    const { page, finish } = await visit(browser, server.origin, "workflow-studio.html", ["ocelle-elements.js", script, stylesheet]);
    const response = await page.request.get(page.url());
    expect(response.headers()["content-security-policy"]).toBe(policy);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [asset, contentType] of [[script, "text/javascript"], [stylesheet, "text/css"]] as const) {
      await page.route(`${server.origin}/${asset}`, (route) => route.fulfill({
        path: join(staged, asset),
        contentType: `${contentType}; charset=utf-8`,
        headers: { "Content-Security-Policy": policy },
      }));
    }
    await page.addStyleTag({ url: `${server.origin}/${stylesheet}` });
    await page.addScriptTag({ type: "module", url: `${server.origin}/${script}` });

    await page.getByRole("article", { name: "Catalog upgrades", exact: true }).waitFor({ state: "visible" });
    const recipe = page.locator('article[data-story="workflow-studio-catalog-upgrades"]');
    const layout = recipe.locator("ocelle-list-detail");
    const openerHost = recipe.locator("[data-compare-upgrade]");
    const opener = openerHost.getByRole("button", { name: "Compare available version", exact: true });
    const initial = await readCatalog(page);
    await opener.waitFor({ state: "visible" });
    await trustedRunGesture(opener, "Compare available version", () => opener.press("Enter"));

    const comparison = recipe.locator("[data-upgrade-comparison]");
    const modal = comparison.getByRole("dialog", { name: "Compare Security review versions", exact: true });
    await modal.waitFor({ state: "visible" });
    expect(await modal.evaluate((element) => element.matches(":modal"))).toBe(true);
    expect(await comparison.locator("[data-pinned-digest]").textContent()).toBe("sha256:" + "0123456789abcdef".repeat(4));
    expect(await comparison.locator("[data-offered-digest]").textContent()).toBe("sha256:" + "fedcba9876543210".repeat(4));
    expect(await readCatalog(page)).toBe(initial);

    // The host switches the compact pane while the modal owns focus, leaving the opener mounted.
    await layout.evaluate(async (element: HTMLElementTagNameMap["ocelle-list-detail"]) => {
      element.detailOpen = false;
      await element.updateComplete;
    });
    await openerHost.waitFor({ state: "hidden" });
    expect(await openerHost.evaluate((element) => element.isConnected)).toBe(true);
    const fallback = recipe.locator('[data-select-instance="security-review-1"]').locator("button");
    await fallback.waitFor({ state: "visible" });
    expect(await fallback.isEnabled()).toBe(true);

    const close = modal.getByRole("button", { name: "Close", exact: true });
    await trustedRunGesture(close, "Close catalog comparison", () => close.press("Enter"));
    await expect.poll(() => recipe.getAttribute("data-catalog-dismissal")).toBe("close-button");
    await modal.waitFor({ state: "hidden" });
    expect(await readCatalog(page)).toBe(initial);
    const selection = recipe.getByRole("button", { name: "Select Security review 1", exact: true });
    const returnedToSelectedInstance = await selection.evaluate(async (target) => {
      for (let frame = 0; frame < 24; frame += 1) {
        let active = document.activeElement;
        let nested = active?.shadowRoot?.activeElement;
        while (nested !== null && nested !== undefined) {
          active = nested;
          nested = active.shadowRoot?.activeElement;
        }
        if (active === target) return true;
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => { resolve(); });
        });
      }
      return false;
    });
    expect(await finish()).toEqual(clean);
    expect(returnedToSelectedInstance).toBe(true);
  } finally {
    await browser?.close();
    await server?.close();
    await rm(temporary, { recursive: true, force: true });
  }
}, 45_000);
