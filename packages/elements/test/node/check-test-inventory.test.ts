// The W1 inventory-join red tests (076 tasks T006; contracts/test-classification.md § Check semantics):
// every named red condition is pinned against the pure join with synthetic rows and an injected treeExists —
// a lost file, a re-environmented file, an extra scoped plan entry, the mission-added allowlist, the
// per-wave strictness of a scheduled row, and a scheduled scenario body whose target is absent from the
// tree — plus the CLI's exit codes. The join itself (scripts/check-test-inventory.ts) is a sentinel stub
// in the scaffold; every test fails on its assertions until the join is implemented, which is the red
// this phase records.
import { describe, expect, it } from "vitest";
import { checkTestInventory, main } from "../../scripts/check-test-inventory.ts";
import type { Inventory, InventoryRow, PlanEntry, PlanJson } from "../../scripts/check-test-inventory.ts";

const row = (over: Partial<InventoryRow> & { file: string }): InventoryRow => ({
  owner: "shared-infra",
  project: "elements",
  environment: "browser/chromium",
  target: "stay",
  suffix: "stay",
  wave: "stay",
  ...over,
});
const scenario = (over: Partial<InventoryRow> & { file: string }): InventoryRow =>
  row({ project: "n/a", environment: "n/a", ...over });
const entry = (project: string, file: string): PlanEntry => ({ project, file });
const plan = (entries: readonly PlanEntry[]): PlanJson => ({ revision: "test", inventory: [...entries], shards: [[...entries]] });
const inventory = (rows: readonly InventoryRow[], missionAdded: readonly string[] = []): Inventory => ({ missionAdded: [...missionAdded], rows: [...rows] });
const always: (path: string) => boolean = () => true;

describe("checkTestInventory", () => {
  it("passes an unmigrated tree at W1: every row is discoverable in its named project and no scenario target is judged", () => {
    const findings = checkTestInventory(
      inventory([
        row({ file: "test/a.test.ts" }),
        row({ file: "test/b.test.ts", wave: "W4", target: "src/components/atoms/b/b.test.ts" }),
        scenario({ file: "test/scenarios/a.ts", wave: "W5", target: "src/components/atoms/a/a.scenarios.ts" }),
      ]),
      plan([entry("elements", "test/a.test.ts"), entry("elements", "test/b.test.ts")]),
      "W1",
      always,
    );
    expect(findings).toEqual([]);
  });

  it("flags a row whose file is lost from the plan and whose target is not scheduled", () => {
    const findings = checkTestInventory(inventory([row({ file: "test/gone.test.ts" })]), plan([]), "W1", always);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain("test/gone.test.ts");
  });

  it("flags a re-environmented file: the plan entry sits in another project than the row names", () => {
    const findings = checkTestInventory(
      inventory([row({ file: "test/reenv.test.ts" })]),
      plan([entry("elements-node", "test/reenv.test.ts")]),
      "W1",
      always,
    );
    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain("test/reenv.test.ts");
  });

  it("flags an extra scoped plan entry that matches no row and is not mission-added", () => {
    const findings = checkTestInventory(
      inventory([row({ file: "test/a.test.ts" })]),
      plan([entry("elements", "test/a.test.ts"), entry("elements", "test/extra.test.ts")]),
      "W1",
      always,
    );
    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain("test/extra.test.ts");
  });

  it("allows a mission-added plan entry that no row classifies", () => {
    const findings = checkTestInventory(
      inventory([row({ file: "test/a.test.ts" })], ["test/node/check-test-inventory.test.ts"]),
      plan([entry("elements", "test/a.test.ts"), entry("elements-node", "test/node/check-test-inventory.test.ts")]),
      "W1",
      always,
    );
    expect(findings).toEqual([]);
  });

  it("judges a later-wave row on its file only, and on its target once the wave is scheduled", () => {
    const later = row({ file: "test/later.test.ts", wave: "W5", target: "src/components/molecules/l/later.test.ts" });
    expect(checkTestInventory(inventory([later]), plan([entry("elements", "test/later.test.ts")]), "W4", () => false)).toEqual([]);
    expect(
      checkTestInventory(inventory([later]), plan([entry("elements", "src/components/molecules/l/later.test.ts")]), "W5", () => false),
    ).toEqual([]);
    const findings = checkTestInventory(inventory([later]), plan([]), "W5", () => false);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain("test/later.test.ts");
  });

  it("flags a scheduled scenario body whose target is absent from the tree", () => {
    const body = scenario({ file: "test/scenarios/busy.ts", wave: "W4", target: "src/components/atoms/button/busy.scenarios.ts" });
    const findings = checkTestInventory(inventory([body]), plan([]), "W4", (path) => path === "test/scenarios/busy.ts");
    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain("busy.scenarios.ts");
  });

  it("exits 0 on a clean join and 1 when the join has findings", () => {
    const files: Record<string, string> = {
      "/r/inventory.json": JSON.stringify(inventory([row({ file: "test/a.test.ts" })])),
      "/r/plan-clean.json": JSON.stringify(plan([entry("elements", "test/a.test.ts")])),
      "/r/plan-dirty.json": JSON.stringify(plan([entry("elements", "test/missing.test.ts")])),
    };
    const deps = {
      read: (path: string) => {
        const text = files[path];
        if (text === undefined) throw new Error(`no fixture ${path}`);
        return text;
      },
      exists: always,
    };
    expect(main(["/r/inventory.json", "/r/plan-clean.json", "W1"], deps)).toBe(0);
    expect(main(["/r/inventory.json", "/r/plan-dirty.json", "W1"], deps)).toBe(1);
  });
});