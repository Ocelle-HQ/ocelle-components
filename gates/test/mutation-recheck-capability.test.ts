import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const modulePath = new URL("../../tooling/speckit/bin/mutation-recheck-capability.ts", import.meta.url);

async function probe() {
  expect(existsSync(modulePath)).toBe(true);
  return import("../../tooling/speckit/bin/mutation-recheck-capability.ts");
}

const mount = (mode: string): string => `31 29 0:27 / /sys/fs/cgroup ${mode},nosuid,nodev - cgroup2 cgroup ${mode}\n`;
const worker = { platform: "linux", uid: 1000, membership: "0::/delegated\n", mounts: mount("rw") };

describe("local advisory Mutation capability probe", () => {
  it.each([
    { input: { ...worker, mounts: mount("ro") }, reason: "cgroup-read-only" },
    { input: { ...worker, uid: 0 }, reason: "requires-unprivileged-linux" },
    { input: { ...worker, membership: "0::/\n" }, reason: "delegated-group-absent" },
    { input: { ...worker, membership: "0::/delegated/../outside\n" }, reason: "delegated-group-absent" },
  ])("refuses $reason before accessing a group or running a process", async ({ input, reason }) => {
    const { inspectCapability } = await probe();
    const access = vi.fn(() => true);
    const smoke = vi.fn(() => true);
    expect(inspectCapability(input, access, smoke)).toEqual({ status: "unavailable", reason, ownedProcess: "not-run" });
    expect(access).not.toHaveBeenCalled();
    expect(smoke).not.toHaveBeenCalled();
  });

  it("reports missing delegation even when a nested cgroup is visible", async () => {
    const { inspectCapability } = await probe();
    const access = vi.fn(() => false);
    const smoke = vi.fn(() => true);
    expect(inspectCapability(worker, access, smoke)).toEqual({
      status: "unavailable", reason: "delegated-group-unverified", ownedProcess: "not-run",
    });
    expect(access).toHaveBeenCalledExactlyOnceWith("/sys/fs/cgroup/delegated", 1000);
    expect(smoke).not.toHaveBeenCalled();
  });

  it("does not promote a same-identity child receipt to trusted observer authority", async () => {
    const { inspectCapability } = await probe();
    const smoke = vi.fn(() => true);
    expect(inspectCapability(worker, () => true, smoke)).toEqual({
      status: "unavailable", reason: "protected-authority-unverified", ownedProcess: "closed",
    });
    expect(smoke).toHaveBeenCalledTimes(1);
  });

  it("uses a real bounded owned child for the inert round-trip control", async () => {
    const { ownedProcessRoundTrip } = await probe();
    expect(ownedProcessRoundTrip()).toBe(true);
  });
});
