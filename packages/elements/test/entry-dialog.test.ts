import { describe, expect, it } from "vitest";
import { OcelleDialog } from "../src/components/organisms/ocelle-dialog/ocelle-dialog.ts";

// The `ocelle-dialog` entry point (008 contracts/elements-overlays.md § Entry points; tasks.md T017): importing only
// src/ocelle-dialog.ts defines `ocelle-dialog` and, for the close control, `ocelle-icon` - the entry side-effect
// imports the icon atom (67c5c377d, after the visual evidence caught the gap the T011 removal left); no other
// element of the package: the shared overlay still imports no component (076 T011, reviews/conflict-decisions.md).
// This file's own iframe (Vitest browser mode, isolate on) holds only what this import defines.
describe("importing src/ocelle-dialog.ts", () => {
  it("defines ocelle-dialog as OcelleDialog and the close control's ocelle-icon, and not ocelle-brand-mark", () => {
    expect({
      dialog: customElements.get("ocelle-dialog") === OcelleDialog,
      icon: customElements.get("ocelle-icon") !== undefined,
      mark: customElements.get("ocelle-brand-mark"),
    }).toEqual({ dialog: true, icon: true, mark: undefined });
    expect(OcelleDialog).toBeTypeOf("function");
  });
});
