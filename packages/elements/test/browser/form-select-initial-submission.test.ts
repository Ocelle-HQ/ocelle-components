import type { Browser } from "playwright";
import { afterAll, beforeAll, expect, inject, it } from "vitest";
import { initialSubmissionCases, selectSubmissionInConnectionTask } from "../scenarios/form-select-initial-submission.ts";
import { clean, launch, serve, visit } from "./serve.ts";
import type { Served } from "./serve.ts";

const built = inject("elementsFixture");
const scripts = ["first-load.html", "first-load.js", "live-regions.js", "ocelle-elements.js", "submit"];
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

it.each(initialSubmissionCases)("matches native form data before rendering under strict CSP with $name", async ({ nameAttribute, disabled, options, value, initial, reset }) => {
  if (browser === undefined || served === undefined) throw new Error("the suite did not start");
  const fixture = await visit(browser, served.origin, "first-load.html", scripts);
  const setup = {
    options,
    ...(nameAttribute === undefined ? {} : { nameAttribute }),
    ...(disabled === undefined ? {} : { disabled }),
    ...(value === undefined ? {} : { value }),
  };
  const native = await fixture.page.evaluate(selectSubmissionInConnectionTask, { native: true, ...setup });
  const custom = await fixture.page.evaluate(selectSubmissionInConnectionTask, { native: false, ...setup });
  const recorded = await fixture.finish();
  expect(native).toEqual({ beforeRender: [true, true], initial, reset, errors: [], events: [] });
  expect(custom).toEqual(native);
  expect(recorded).toEqual(clean);
});
