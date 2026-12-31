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

  it("flags an unscheduled scenario body whose file is absent from the tree", () => {
    const findings = checkTestInventory(
      inventory([scenario({ file: "story/test.scen.story", wave: "stay", target: "stay" })]),
      plan([]),
      "W1",
      () => false,
    );
    expect(findings).toEqual(["scenario-file-missing: story/test.scen.story is absent from the tree"]);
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

  it("throws the usage error when an argv argument is missing", () => {
    expect(() => main(["/r/inventory.json"])).toThrow(
      "usage: node scripts/check-test-inventory.ts <inventory.json> <plan.json> <wave>",
    );
  });

  // Review round 1 (R1-01): the cases below replicate the reviewer's probes P1-P12 and pin the
  // clusters the CI mutation sweep found unexercised — the wave guards, the scoped-project filter,
  // the instance-label strip, the stay scheduling/known/target predicates and the CLI guards and
  // stdout format. Each fails on its mutant and passes on the real join.
  it("throws on a row whose wave is neither stay nor a W<n> label", () => {
    expect(() =>
      checkTestInventory(inventory([row({ file: "test/a.test.ts", wave: "W0" })]), plan([]), "W1", always),
    ).toThrow(/row test\/a\.test\.ts has a malformed wave: W0/);
  });

  it("throws on a gate wave that is not a W<n> label", () => {
    expect(() => checkTestInventory(inventory([]), plan([]), "x1", always)).toThrow(/wave must be a W<n> label, got: x1/);
  });

  it("never fails on a plan entry whose project is out of scope", () => {
    expect(checkTestInventory(inventory([]), plan([entry("gates", "test/a.test.ts")]), "W1", always)).toEqual([]);
  });

  it("strips the instance label from a plan entry before the project join", () => {
    expect(
      checkTestInventory(
        inventory([row({ file: "test/a.test.ts" })]),
        plan([entry("elements (chromium)", "test/a.test.ts")]),
        "W1",
        always,
      ),
    ).toEqual([]);
  });

  it("reconciles a stay scenario row on its file, not on its stay target", () => {
    expect(
      checkTestInventory(
        inventory([scenario({ file: "story/test.scen.story", wave: "stay", target: "stay" })]),
        plan([]),
        "W1",
        (path) => path === "story/test.scen.story",
      ),
    ).toEqual([]);
  });

  it("judges a later-wave row on its file only even when its target sits in the plan", () => {
    const later = row({ file: "test/later.test.ts", wave: "W5", target: "src/components/molecules/l/later.test.ts" });
    expect(
      checkTestInventory(
        inventory([later]),
        plan([entry("elements", "src/components/molecules/l/later.test.ts")]),
        "W1",
        () => false,
      ),
    ).toEqual(["undiscovered: test/later.test.ts (project elements, wave W5) is not in the scoped Vitest plan"]);
  });

  it("keeps a scheduled row undiscovered when its file is in the plan under another project", () => {
    expect(
      checkTestInventory(
        inventory([row({ file: "test/a.test.ts", wave: "W4", target: "src/components/atoms/a/a.test.ts" })]),
        plan([entry("elements-browser", "test/a.test.ts"), entry("elements", "test/b.test.ts")]),
        "W4",
        always,
      ),
    ).toEqual([
      "undiscovered: test/a.test.ts (project elements, wave W4) is not in the scoped Vitest plan",
      "extra-plan-entry: elements test/b.test.ts matches no inventory row and is not mission-added",
    ]);
  });

  it("discovers a moved row through its target at exactly its wave", () => {
    expect(
      checkTestInventory(
        inventory([row({ file: "test/old.test.ts", wave: "W4", target: "test/a.test.ts" })]),
        plan([entry("elements", "test/a.test.ts")]),
        "W4",
        always,
      ),
    ).toEqual([]);
  });

  it("does not discover a scheduled row through the stay label, and still flags the stay entry", () => {
    expect(
      checkTestInventory(
        inventory([row({ file: "test/old.test.ts", wave: "W4" })]),
        plan([entry("elements", "stay")]),
        "W4",
        always,
      ),
    ).toEqual([
      "undiscovered: test/old.test.ts (project elements, wave W4) is not in the scoped Vitest plan",
      "extra-plan-entry: elements stay matches no inventory row and is not mission-added",
    ]);
  });

  it("does not discover a scheduled row through its target under a foreign project", () => {
    expect(
      checkTestInventory(
        inventory([row({ file: "test/old.test.ts", wave: "W4", target: "src/components/atoms/a/a.test.ts" })]),
        plan([entry("elements-node", "src/components/atoms/a/a.test.ts")]),
        "W4",
        always,
      ),
    ).toEqual(["undiscovered: test/old.test.ts (project elements, wave W4) is not in the scoped Vitest plan"]);
  });

  it("flags a plan entry named stay that no stay row claims", () => {
    expect(
      checkTestInventory(
        inventory([scenario({ file: "story/test.scen.story", wave: "stay", target: "stay" })]),
        plan([entry("elements", "stay")]),
        "W1",
        always,
      ),
    ).toEqual(["extra-plan-entry: elements stay matches no inventory row and is not mission-added"]);
  });

  it("rejects an inventory JSON without missionAdded", () => {
    const deps = {
      read: (path: string) => (path === "/r/inv.json" ? JSON.stringify({ rows: [] }) : JSON.stringify(plan([]))),
      exists: always,
    };
    expect(() => main(["/r/inv.json", "/r/plan.json", "W1"], deps)).toThrow(/not a test inventory/);
  });

  it("rejects a plan JSON without an inventory array", () => {
    const deps = {
      read: (path: string) => (path === "/r/inv.json" ? JSON.stringify(inventory([])) : JSON.stringify({ shards: [[0]] })),
      exists: always,
    };
    expect(() => main(["/r/inv.json", "/r/plan.json", "W1"], deps)).toThrow(/not a Vitest plan/);
  });

  it("writes every finding as its own newline-terminated stdout line and exits 1", () => {
    const deps = {
      read: (path: string) =>
        path === "/r/inv.json"
          ? JSON.stringify(inventory([row({ file: "test/a.test.ts" }), row({ file: "test/b.test.ts" })]))
          : JSON.stringify(plan([entry("elements", "test/z.test.ts"), entry("elements", "test/y.test.ts")])),
      exists: always,
    };
    const written: string[] = [];
    const original = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk: string) => {
      written.push(chunk);
      return true;
    };
    let exit: number | undefined;
    try {
      exit = main(["/r/inv.json", "/r/plan.json", "W1"], deps);
    } finally {
      process.stdout.write = original;
    }
    expect(exit).toBe(1);
    expect(written).toEqual([
      "undiscovered: test/a.test.ts (project elements, wave stay) is not in the scoped Vitest plan\n",
      "undiscovered: test/b.test.ts (project elements, wave stay) is not in the scoped Vitest plan\n",
      "extra-plan-entry: elements test/z.test.ts matches no inventory row and is not mission-added\n",
      "extra-plan-entry: elements test/y.test.ts matches no inventory row and is not mission-added\n",
    ]);
  });
});