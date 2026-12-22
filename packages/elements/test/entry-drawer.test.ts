import { describe, expect, it } from "vitest";
import { OcelleDrawer } from "../src/components/organisms/ocelle-drawer/ocelle-drawer.ts";

// The `ocelle-drawer` entry point (008 contracts/elements-overlays.md § Entry points; tasks.md T032): importing only
// src/ocelle-drawer.ts defines `ocelle-drawer` and, for the close control, `ocelle-icon` - the entry side-effect
// imports the icon atom (67c5c377d, after the visual evidence caught the gap the T011 removal left); no other
// element of the package: the shared overlay still imports no component (076 T011, reviews/conflict-decisions.md).
// This file's own iframe (Vitest browser mode, isolate on) holds only what this import defines.
describe("importing src/ocelle-drawer.ts", () => {
  it("defines ocelle-drawer as OcelleDrawer and the close control's ocelle-icon, and not ocelle-dialog or ocelle-brand-mark", () => {
    expect({
      drawer: customElements.get("ocelle-drawer") === OcelleDrawer,
      icon: customElements.get("ocelle-icon") !== undefined,
      dialog: customElements.get("ocelle-dialog"),
      mark: customElements.get("ocelle-brand-mark"),
    }).toEqual({ drawer: true, icon: true, dialog: undefined, mark: undefined });
    expect(OcelleDrawer).toBeTypeOf("function");
  });
});
