// Plant for mutation testing: the sample's test, renamed with it, in the elements project (Chromium).
import { expect, it } from "vitest";
import { name } from "../src/y.ts";

it("names the renamed", () => {
  expect(name).toBe("renamed");
});
