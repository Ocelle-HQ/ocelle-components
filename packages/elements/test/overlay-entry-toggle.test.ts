import { afterEach, describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import "../src/components/organisms/ocelle-dialog/ocelle-dialog.ts";
import "../src/components/organisms/ocelle-drawer/ocelle-drawer.ts";
import { inProcessDriver } from "./in-process.ts";
import { defineDialogStandIns } from "./scenarios/dialog.ts";
import { entryToggleRows, runEntryToggleWitness } from "./scenarios/overlay-entry-toggle-witness.ts";

defineDialogStandIns();

afterEach(async () => {
  await commands.emulateForcedColors("none");
  await commands.emulateReducedMotion("no-preference");
});

describe("overlay entry rapid-toggle witness, in process", { timeout: 30_000 }, () => {
  for (const { kind, row } of entryToggleRows) {
    it(`${kind}: ${row.name}`, async () => {
      const observed = await runEntryToggleWitness(inProcessDriver(), async (read, argument) => read(argument), row);
      expect(observed).toEqual(row.expected);
    });
  }
});
