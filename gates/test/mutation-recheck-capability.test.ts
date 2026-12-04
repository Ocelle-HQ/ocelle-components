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
    const access = vi.fn(() => undefined);
    const smoke = vi.fn(() => true);
    expect(inspectCapability(input, access, smoke)).toEqual({ status: "unavailable", reason, ownedProcess: "not-run" });
    expect(access).not.toHaveBeenCalled();
    expect(smoke).not.toHaveBeenCalled();
  });

  it.each([
    { target: "/sys/fs/cgroup/parent", failure: "missing", reason: "delegated-ancestry-unreadable" },
    { target: "/sys/fs/cgroup/parent", failure: "type", reason: "delegated-ancestry-not-directory" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.procs", failure: "missing", reason: "delegated-procs-unreadable" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.procs", failure: "type", reason: "delegated-procs-not-regular" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.procs", failure: "owner", reason: "delegated-procs-owner-mismatch" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.procs", failure: "access", reason: "delegated-procs-access-denied" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.subtree_control", failure: "missing", reason: "delegated-subtree-control-unreadable" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.subtree_control", failure: "type", reason: "delegated-subtree-control-not-regular" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.subtree_control", failure: "owner", reason: "delegated-subtree-control-owner-mismatch" },
    { target: "/sys/fs/cgroup/parent/delegated/cgroup.subtree_control", failure: "access", reason: "delegated-subtree-control-access-denied" },
  ])("returns sanitized $reason without running the owned child", async ({ target, failure, reason }) => {
    const { inspectCapability, inspectDelegation } = await probe();
    const smoke = vi.fn(() => true);
    const stat = (name: string) => {
      if (name === target && failure === "missing") throw new Error("private-path and raw platform error");
      const directory = !name.includes("/cgroup.");
      const wrongType = name === target && failure === "type";
      return {
        isDirectory: () => directory && !wrongType,
        isFile: () => !directory && !wrongType,
        uid: name === target && failure === "owner" ? 999 : 1000,
      };
    };
    const access = (name: string) => {
      if (name === target && failure === "access") throw new Error("private-path and raw platform error");
    };
    const input = { ...worker, membership: "0::/parent/delegated\n" };
    expect(inspectCapability(input, (path, uid) => inspectDelegation(path, uid, { stat, access }), smoke)).toEqual({
      status: "unavailable", reason, ownedProcess: "not-run",
    });
    expect(smoke).not.toHaveBeenCalled();
  });

  it("does not promote a same-identity child receipt to trusted observer authority", async () => {
    const { inspectCapability } = await probe();
    const smoke = vi.fn(() => true);
    expect(inspectCapability(worker, () => undefined, smoke)).toEqual({
      status: "unavailable", reason: "protected-authority-unverified", ownedProcess: "closed",
    });
    expect(smoke).toHaveBeenCalledTimes(1);
    expect(inspectCapability(worker, () => undefined, () => false)).toEqual({
      status: "unavailable", reason: "protected-authority-unverified", ownedProcess: "unverified",
    });
  });

  it("uses a real bounded owned child for the inert round-trip control", async () => {
    const { ownedProcessRoundTrip } = await probe();
    expect(ownedProcessRoundTrip()).toBe(true);
  });
});
