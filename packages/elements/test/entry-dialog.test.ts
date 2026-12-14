import { describe, expect, it } from "vitest";
import { OcelleDialog } from "../src/components/organisms/ocelle-dialog/ocelle-dialog.ts";

// The `ocelle-dialog` entry point (008 contracts/elements-overlays.md § Entry points; tasks.md T017): importing only
// src/ocelle-dialog.ts defines `ocelle-dialog` as the class it exports, and no other element of the package: the
// close control's `ocelle-icon` is no longer registered through this import (076 T011, reviews/conflict-decisions.md).
// This file's own iframe (Vitest browser mode, isolate on) holds only what this import defines.
describe("importing src/ocelle-dialog.ts", () => {
  it("defines ocelle-dialog as OcelleDialog, and not ocelle-icon or ocelle-brand-mark", () => {
    expect({
      dialog: customElements.get("ocelle-dialog") === OcelleDialog,
      icon: customElements.get("ocelle-icon"),
      mark: customElements.get("ocelle-brand-mark"),
    }).toEqual({ dialog: true, icon: undefined, mark: undefined });
    expect(OcelleDialog).toBeTypeOf("function");
  });
});
