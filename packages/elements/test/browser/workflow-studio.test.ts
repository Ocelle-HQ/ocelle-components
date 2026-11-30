import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser, Locator, Page } from "playwright";
import { build } from "vite";
import { expect, inject, it } from "vitest";
import { renderWorkflowStudioAuthoring } from "../../../../storybook/stories/workflow-studio-authoring.ts";
import { clean, launch, policy, serve, visit } from "./serve.ts";
import type { Served } from "./serve.ts";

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
