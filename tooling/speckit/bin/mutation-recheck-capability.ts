import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { accessSync, constants, lstatSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cgroupRoot = "/sys/fs/cgroup";
const fixture = "gates/test/integration/mutation.test.ts";
const pins = {
  main: "7200ba9edcbdebe26fcfe2486a7831e60caf93ad",
  mainTree: "ba3661ab304c0b62835f965fcbbc2c3d9a767b58",
  fixtureHead: "dd0529bb69f6c74266f697ac4fa797dd4fc04f50",
  fixtureTree: "a685d730d5e912c92fee61820937c8466e82caf1",
  fixtureBlob: "fa82f8836c409884ff65b179d6916ba9e44ed243",
  phaseRed: "76ed6e622da468449e24476f7729d011fe45b5c7",
  phaseScaffold: "be0b635dfb22e1ef4c238c3b3f6e6316106624b5",
};

interface PlatformView {
  readonly platform: string;
  readonly uid: number | undefined;
  readonly membership: string;
  readonly mounts: string;
}

function unavailable(reason: string, ownedProcess: "not-run" | "closed" | "unverified" = "not-run") {
  return { status: "unavailable", reason, ownedProcess } as const;
}

type DelegationRefusal = "delegated-ancestry-unreadable" | "delegated-ancestry-not-directory"
  | `delegated-${"procs" | "subtree-control"}-${"unreadable" | "not-regular" | "owner-mismatch" | "access-denied"}`;

interface DelegationIO {
  readonly stat: (path: string) => { readonly uid: number; isDirectory(): boolean; isFile(): boolean };
  readonly access: (path: string) => void;
}

const delegationIO: DelegationIO = {
  stat: (path) => lstatSync(path),
  access: (path) => { accessSync(path, constants.R_OK | constants.W_OK); },
};

/** Resource access hints cannot authenticate a supervisor or its observations. */
export function inspectCapability(view: PlatformView, delegation: (path: string, uid: number) => DelegationRefusal | undefined, smoke: () => boolean) {
  if (view.platform !== "linux" || view.uid === undefined || view.uid <= 0) return unavailable("requires-unprivileged-linux");
  const mount = view.mounts.split("\n").map((line) => line.split(" - ")).find(([field, fs]) =>
    field?.split(" ")[4] === cgroupRoot && fs?.startsWith("cgroup2 "));
  const fields = mount?.[0]?.split(" ");
  if (fields?.[3] !== "/") return unavailable("cgroup-v2-mount-unverified");
  if (fields[5]?.split(",").includes("rw") !== true) return unavailable("cgroup-read-only");

  const member = view.membership.split("\n").find((line) => line.startsWith("0::"))?.slice(3);
  const parts = member?.slice(1).split("/") ?? [];
  if (member?.startsWith("/") !== true || parts.some((part) => part === "" || part === "." || part === "..")) {
    return unavailable("delegated-group-absent");
  }
  const refusal = delegation(cgroupRoot + member, view.uid);
  if (refusal !== undefined) return unavailable(refusal);
  return unavailable("protected-authority-unverified", smoke() ? "closed" : "unverified");
}

function statDelegation(io: DelegationIO, path: string): ReturnType<DelegationIO["stat"]> | undefined {
  try {
    return io.stat(path);
  } catch {
    return undefined;
  }
}

/** Return a fixed refusal code without disclosing group paths, owner IDs or platform errors. */
export function inspectDelegation(path: string, uid: number, io = delegationIO): DelegationRefusal | undefined {
  let candidate = path;
  while (candidate !== cgroupRoot) {
    const directory = statDelegation(io, candidate);
    if (directory === undefined) return "delegated-ancestry-unreadable";
    if (!directory.isDirectory()) return "delegated-ancestry-not-directory";
    candidate = candidate.slice(0, candidate.lastIndexOf("/"));
  }
  for (const [file, role] of [["cgroup.procs", "procs"], ["cgroup.subtree_control", "subtree-control"]] as const) {
    const name = `${path}/${file}`;
    const control = statDelegation(io, name);
    if (control === undefined) return `delegated-${role}-unreadable`;
    if (!control.isFile()) return `delegated-${role}-not-regular`;
    if (control.uid !== uid) return `delegated-${role}-owner-mismatch`;
    try {
      io.access(name);
    } catch {
      return `delegated-${role}-access-denied`;
    }
  }
  return undefined;
}

/** A same-identity inert pipe exchange and the exit of the exact child Node launched. */
export function ownedProcessRoundTrip(): boolean {
  const uid = process.getuid?.();
  if (process.platform !== "linux" || uid === undefined || uid <= 0) return false;
  const challenge = randomUUID();
  const script = 'process.stdout.write(require("node:fs").readFileSync(0, "utf8"));';
  const child = spawnSync(process.execPath, ["--eval", script], {
    input: challenge, encoding: "utf8", env: {}, timeout: 3_000, killSignal: "SIGKILL", maxBuffer: 4096,
  });
  return child.error === undefined && child.status === 0 && child.signal === null && child.stdout === challenge && child.stderr === "";
}

function readView(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

function verifiedCheckout(): { readonly head: string; readonly tree: string } | undefined {
  const cwd = fileURLToPath(new URL("../../..", import.meta.url));
  const git = (...args: string[]): string => execFileSync("git", args, {
    cwd, encoding: "utf8", env: { PATH: process.env.PATH ?? "", GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1" },
    stdio: ["ignore", "pipe", "ignore"], timeout: 3000, maxBuffer: 4096,
  }).trim();
  try {
    for (const pin of [pins.main, pins.fixtureHead, pins.phaseRed, pins.phaseScaffold]) git("merge-base", "--is-ancestor", pin, "HEAD");
    if (git("rev-parse", `${pins.main}^{tree}`) !== pins.mainTree || git("rev-parse", `${pins.fixtureHead}^{tree}`) !== pins.fixtureTree
      || git("rev-parse", `${pins.fixtureHead}:${fixture}`) !== pins.fixtureBlob || git("hash-object", "--no-filters", "--", fixture) !== pins.fixtureBlob) return undefined;
    return { head: git("rev-parse", "HEAD"), tree: git("rev-parse", "HEAD^{tree}") };
  } catch {
    return undefined;
  }
}

if (import.meta.main) {
  const context = process.env.GITHUB_ACTIONS === "true" && process.env.RUNNER_ENVIRONMENT === "github-hosted"
    ? "declared-github-hosted" : "local";
  const checkout = verifiedCheckout();
  const result = checkout === undefined ? unavailable("checkout-pins-unverified")
    : process.version !== "v26.13.0" ? unavailable("pinned-node-unavailable")
    : inspectCapability({
      platform: process.platform, uid: process.getuid?.(), membership: readView("/proc/self/cgroup"), mounts: readView("/proc/self/mountinfo"),
    }, inspectDelegation, ownedProcessRoundTrip);
  console.log(JSON.stringify({ kind: "advisory-capability", context, checkout, pins, ...result }));
  process.exitCode = 2;
}
