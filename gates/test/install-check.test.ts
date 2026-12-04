import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { browserCheck, servedFiles } from "../bin/install-check.ts";
import {
  browserFindings,
  childEnv,
  decodeProvenance,
  finding,
  installCheck,
  pageHtml,
  parseOptions,
  parseReference,
  peerFindings,
  provenanceFindings,
  rehearse,
  signatureFindings,
} from "../lib/install-check.ts";
import type { CommandResult, Expected, Options, Ports, Reference } from "../lib/install-check.ts";
import {
  attestationBody,
  audit,
  cleanPage,
  defineButton,
  fakeBrowser,
  fakeClock,
  fakeVerifier,
  fixture,
  inlineStyle,
  names,
  recorded,
  referenceCopy,
  remoteLoad,
  scripted,
  spawned,
  stubRegistry,
  withManifest,
  without,
  writeTarballs,
} from "./install-check-fixtures.ts";
import type { Fixture, Stub } from "./install-check-fixtures.ts";

// 030 US4 (T050; FR-030 to FR-034; research.md R-05, R-11, R-12; contracts/install-check.md): the install check,
// offline. The decode-and-compare and the signature reading run on recorded real registry responses
// (fixtures/install-check/registry/, fixtures.md of reviews/phase-4); the install, entry-point, peer, retry and
// environment paths run real npm against a stub registry (no dist.attestations advertised) or on fixture tarballs; the
// browser rules run the real browser adapter (Chromium on 127.0.0.1 under the strict CSP) on fixture tarballs; the
// verifier and the clock are injected. `--rehearse` is judged on the reference copy with the recorded responses.
const version = "1.0.0";
const sha = "4".repeat(40);
const ocelle: Expected = { repository: "Ocelle-HQ/ocelle-components", commit: sha, workflow: ".github/workflows/release.yml", ref: "refs/tags/v1.0.0" };
const reference = JSON.parse(readFileSync(referenceCopy, "utf8")) as Reference;
const semverExpected: Expected = {
  repository: reference.withProvenance.repository,
  commit: reference.withProvenance.commit,
  workflow: reference.withProvenance.workflow,
  ref: reference.withProvenance.ref,
};
const semverAnswer = { status: 200, body: recorded("semver-7.7.2.attestations.json") };
const lodashAnswer = { status: 404, body: recorded("lodash-4.17.21.attestations.404.json") };

/** The upper-case per-registry auth-token variable npm reads, assembled at run time so no committed line holds it. */
const authKey = ["NPM", "CONFIG", "//registry.npmjs.org/:_authToken"].join("_");
const plantedValue = ["planted", "value", "for", "the", "allow", "list"].join("-");
/** A parent environment with the variables a credential could hide in, beside the ones the allow list passes. */
const planted: Readonly<Record<string, string>> = {
  [authKey]: plantedValue,
  NODE_AUTH_TOKEN: plantedValue,
  NPM_TOKEN: plantedValue,
  GITHUB_TOKEN: plantedValue,
  GH_TOKEN: plantedValue,
  npm_config_registry: "http://127.0.0.1:9/",
  npm_config_userconfig: "/planted/npmrc",
  NPM_CONFIG_ALWAYS_AUTH: "true",
  OCELLE_UNRELATED: plantedValue,
};

/** The keys a child's environment may hold (contracts/install-check.md § Environment of every child process). */
const allowedKeys = [
  "PATH",
  "HOME",
  "TMPDIR",
  "npm_config_userconfig",
  "npm_config_globalconfig",
  "npm_config_cache",
  "npm_config_registry",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "NO_PROXY",
  "http_proxy",
  "https_proxy",
  "no_proxy",
  "NODE_EXTRA_CA_CERTS",
  "SSL_CERT_FILE",
];

const parentEnv = (): Record<string, string | undefined> => ({ ...process.env, ...planted });

const cleanups: (() => Promise<void> | void)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

function workDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "ocelle-install-check-test-"));
  cleanups.push(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  return dir;
}

async function stub(packages: Fixture | undefined, options: { readonly tarballStatus?: number } = {}): Promise<Stub> {
  const served = await stubRegistry(packages, options);
  cleanups.push(served.close);
  return served;
}

/** A directory holding the fixture's tarballs under pnpm pack's names. */
function tarballDir(packages: Fixture): string {
  const dir = join(workDir(), "tarballs");
  mkdirSync(dir);
  writeTarballs(dir, packages);
  return dir;
}

/** Attestation answers naming this repository for the three packages at `version`. */
function ocelleAnswers(): Record<string, { status: number; body: string }> {
  return Object.fromEntries(["@ocelle/tokens", "@ocelle/styles", "@ocelle/elements"].map((name) => [`${name}@${version}`, { status: 200, body: attestationBody(name, version, ocelle) }]));
}

function ports(run: Ports["run"], browser: Ports["browser"], verifier = fakeVerifier(ocelleAnswers()).verifier, clock = fakeClock()): Ports {
  return { run, browser, verifier, clock };
}

const slow = 120_000;

/** What the fake npm makes of one `npm install` of these `@ocelle/` specs: the fixture packages it writes, or a failed run. */
type Install = (specs: readonly string[]) => Partial<Fixture> | CommandResult;

/** One child process the fake npm saw, with what its directories held when it started. */
interface Seen {
  readonly line: string;
  readonly cwd: string;
  /** The entries of the working directory. */
  readonly entries: readonly string[];
  /** The entries of the child's HOME. */
  readonly home: readonly string[];
  /** The text of the child's npm user and global configs. */
  readonly configs: readonly string[];
  /** The entries of npm's cache directory. */
  readonly cache: readonly string[];
}

/**
 * Fake child processes for registry mode with no registry: `npm view` finds the version, the Node import succeeds, and
 * `npm install` writes the packages `install` gives into the project's node_modules (or answers its failed run).
 */
function fakeNpm(install: Install): { readonly run: Ports["run"]; readonly calls: Seen[] } {
  const calls: Seen[] = [];
  const ok: CommandResult = { exitCode: 0, stdout: "", stderr: "" };
  return {
    calls,
    run: (command, args, cwd, env) => {
      const line = [command, ...args].join(" ");
      const configs = [env.npm_config_userconfig, env.npm_config_globalconfig].map((file) => readFileSync(String(file), "utf8"));
      calls.push({ line, cwd, entries: readdirSync(cwd).sort(), home: readdirSync(String(env.HOME)), configs, cache: readdirSync(String(env.npm_config_cache)) });
      if (line.startsWith("npm view")) return Promise.resolve({ exitCode: 0, stdout: `"${version}"\n`, stderr: "" });
      if (!line.startsWith("npm install")) return Promise.resolve(ok);
      const answer = install(args.filter((arg) => arg.startsWith("@ocelle/")));
      if ("exitCode" in answer) return Promise.resolve(answer);
      for (const key of ["tokens", "styles", "elements"] as const) {
        for (const [path, text] of Object.entries(answer[key] ?? {})) {
          const file = join(cwd, "node_modules", names[key], path);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, text);
        }
      }
      return Promise.resolve(ok);
    },
  };
}

/** As npm installs them: all three for the three specs, elements and its peer tokens for elements alone. */
function asNpm(packages: Fixture): Install {
  return (specs) => (specs.length === 3 ? packages : { elements: packages.elements, tokens: packages.tokens });
}

/** A registry run of `version` against a registry the fake npm never reaches. */
const registryRun: Options = { mode: "registry", version, expected: ocelle, registry: "http://127.0.0.1:9/", timeout: 600_000 };

/** The summary of a registry run with no finding. */
const registryClean = `install-check: @ocelle/tokens, @ocelle/styles and @ocelle/elements ${version} from http://127.0.0.1:9/: no finding`;

/** The SLSA statement of an attestations body, as the decode reads it. */
interface Statement {
  subject: { name: string }[];
  predicate: { buildDefinition: { externalParameters: { workflow: { repository: string } } } };
}

/** `attestationBody(name, version, expected)` with its SLSA statement changed by `change`. */
function changedBody(name: string, version: string, expected: Expected, change: (statement: Statement) => void): string {
  const body = JSON.parse(attestationBody(name, version, expected)) as { attestations: { bundle: { dsseEnvelope: { payload: string } } }[] };
  const envelope = body.attestations[0]?.bundle.dsseEnvelope ?? { payload: "" };
  const statement = JSON.parse(Buffer.from(envelope.payload, "base64").toString("utf8")) as Statement;
  change(statement);
  envelope.payload = Buffer.from(JSON.stringify(statement)).toString("base64");
  return JSON.stringify(body);
}

/**
 * The value `call` returns, after asserting that it returns at all: a call that throws fails the test as an assertion
 * naming the error, not as an error of the test itself.
 */
function returns<T>(call: () => T): T {
  let value: T | undefined;
  expect(() => {
    value = call();
  }).not.toThrow();
  return value as T;
}

describe("finding lines (contracts/install-check.md § Output)", () => {
  it("prints <package>@<version>: install-check: <rule>: <message>, and <package> alone without a version", () => {
    expect(returns(() => finding("@ocelle/elements", "1.0.0", "peer-unresolved", "declares no peer @ocelle/tokens; expected ^1.0.0"))).toBe(
      "@ocelle/elements@1.0.0: install-check: peer-unresolved: declares no peer @ocelle/tokens; expected ^1.0.0",
    );
    expect(returns(() => finding("@ocelle/tokens", undefined, "not-visible", "x"))).toBe("@ocelle/tokens: install-check: not-visible: x");
  });
});

describe("options (contracts/install-check.md § Option)", () => {
  it("registry mode: --version, --repository and --commit, with the workflow, ref, registry and 600 s bound defaults", () => {
    expect(returns(() => parseOptions(["--version", "1.0.0", "--repository", "Ocelle-HQ/ocelle-components", "--commit", sha]))).toEqual({
      mode: "registry",
      version: "1.0.0",
      expected: { repository: "Ocelle-HQ/ocelle-components", commit: sha, workflow: ".github/workflows/release.yml", ref: "refs/tags/v1.0.0" },
      registry: "https://registry.npmjs.org/",
      timeout: 600_000,
    });
  });

  it("registry mode takes --workflow, --ref, --registry (given a trailing slash) and --timeout in seconds", () => {
    expect(
      returns(() => parseOptions(["--version", "2.1.0", "--repository", "a/b", "--commit", sha, "--workflow", "w.yml", "--ref", "refs/heads/x", "--registry", "http://127.0.0.1:4873", "--timeout", "60"])),
    ).toEqual({ mode: "registry", version: "2.1.0", expected: { repository: "a/b", commit: sha, workflow: "w.yml", ref: "refs/heads/x" }, registry: "http://127.0.0.1:4873/", timeout: 60_000 });
  });

  it("--from-tarballs <dir> and --rehearse need no version", () => {
    expect(returns(() => parseOptions(["--from-tarballs", "copy"]))).toEqual({ mode: "tarballs", dir: "copy", registry: "https://registry.npmjs.org/", timeout: 600_000 });
    expect(returns(() => parseOptions(["--rehearse"]))).toEqual({ mode: "rehearse", registry: "https://registry.npmjs.org/", timeout: 600_000 });
  });

  it("refuses a registry run without --version, --repository or --commit, an option without its value, and an unknown option", () => {
    expect(() => parseOptions(["--repository", "a/b", "--commit", sha])).toThrow("--version is required");
    expect(() => parseOptions(["--version", "1.0.0", "--commit", sha])).toThrow("--repository is required");
    expect(() => parseOptions(["--version", "1.0.0", "--repository", "a/b"])).toThrow("--commit is required");
    expect(() => parseOptions(["--version"])).toThrow("--version needs a value");
    expect(() => parseOptions(["--rehearse", "--nope"])).toThrow("unknown option --nope");
    expect(() => parseOptions(["--rehearse", "--timeout", "soon"])).toThrow("--timeout needs a whole number of seconds");
  });

  it("an option followed by another option, or by an empty value, has no value", () => {
    expect(() => parseOptions(["--version", "--repository", "a/b", "--commit", sha])).toThrow("--version needs a value");
    expect(() => parseOptions(["--version", "", "--repository", "a/b", "--commit", sha])).toThrow("--version needs a value");
  });

  it("--timeout takes digits and nothing else", () => {
    expect(() => parseOptions(["--rehearse", "--timeout", "60s"])).toThrow("--timeout needs a whole number of seconds");
    expect(() => parseOptions(["--rehearse", "--timeout", "x60"])).toThrow("--timeout needs a whole number of seconds");
  });
});

describe("the child environment is an allow list (FR-030; research.md R-11)", () => {
  const dirs = { home: "/w/home", userconfig: "/w/npmrc-user", globalconfig: "/w/npmrc-global", cache: "/w/cache" };

  it("passes PATH, the temporary HOME and TMPDIR, the empty npm configs, the cache, the registry, and the proxy and CA variables, and nothing else", () => {
    const parent = {
      ...planted,
      PATH: "/usr/bin",
      HOME: "/home/someone-else",
      HTTPS_PROXY: "http://proxy:1",
      https_proxy: "http://proxy:2",
      HTTP_PROXY: "http://proxy:3",
      http_proxy: "http://proxy:4",
      NO_PROXY: "localhost",
      no_proxy: "127.0.0.1",
      NODE_EXTRA_CA_CERTS: "/ca.pem",
      SSL_CERT_FILE: "/cert.pem",
    };
    expect(returns(() => childEnv(parent, dirs, "http://127.0.0.1:4873/"))).toEqual({
      PATH: "/usr/bin",
      HOME: "/w/home",
      TMPDIR: "/w/home",
      npm_config_userconfig: "/w/npmrc-user",
      npm_config_globalconfig: "/w/npmrc-global",
      npm_config_cache: "/w/cache",
      npm_config_registry: "http://127.0.0.1:4873/",
      HTTPS_PROXY: "http://proxy:1",
      https_proxy: "http://proxy:2",
      HTTP_PROXY: "http://proxy:3",
      http_proxy: "http://proxy:4",
      NO_PROXY: "localhost",
      no_proxy: "127.0.0.1",
      NODE_EXTRA_CA_CERTS: "/ca.pem",
      SSL_CERT_FILE: "/cert.pem",
    });
  });

  it("leaves out a proxy or CA variable the parent does not have", () => {
    expect(returns(() => childEnv({ PATH: "/bin", [authKey]: plantedValue }, dirs, "https://registry.npmjs.org/"))).toEqual({
      PATH: "/bin",
      HOME: "/w/home",
      TMPDIR: "/w/home",
      npm_config_userconfig: "/w/npmrc-user",
      npm_config_globalconfig: "/w/npmrc-global",
      npm_config_cache: "/w/cache",
      npm_config_registry: "https://registry.npmjs.org/",
    });
  });
});

describe("provenance: decode and compare on recorded registry responses (FR-031, FR-034)", () => {
  it("decodes the SLSA provenance v1 statement of semver@7.7.2 into the reference's repository, commit, workflow and ref", () => {
    expect(returns(() => decodeProvenance("semver", "7.7.2", semverAnswer.body))).toEqual(semverExpected);
  });

  it("passes semver@7.7.2 against the reference values", () => {
    expect(returns(() => provenanceFindings("semver", "7.7.2", semverAnswer, semverExpected))).toEqual([]);
  });

  it("repository-mismatch when the attestation names another repository", () => {
    expect(returns(() => provenanceFindings("semver", "7.7.2", semverAnswer, { ...semverExpected, repository: "Ocelle-HQ/ocelle-components" }))).toEqual([
      "semver@7.7.2: install-check: repository-mismatch: the provenance names repository npm/node-semver, expected Ocelle-HQ/ocelle-components",
    ]);
  });

  it("commit-mismatch when the attestation names another commit", () => {
    expect(returns(() => provenanceFindings("semver", "7.7.2", semverAnswer, { ...semverExpected, commit: sha }))).toEqual([
      `semver@7.7.2: install-check: commit-mismatch: the provenance names commit 281055e7716ef0415a8826972471331989ede58c, expected ${sha}`,
    ]);
  });

  it("workflow-mismatch when the attestation names another workflow", () => {
    expect(returns(() => provenanceFindings("semver", "7.7.2", semverAnswer, { ...semverExpected, workflow: ".github/workflows/publish.yml" }))).toEqual([
      "semver@7.7.2: install-check: workflow-mismatch: the provenance names workflow .github/workflows/release.yml, expected .github/workflows/publish.yml",
    ]);
  });

  it("ref-mismatch when the attestation names another ref", () => {
    expect(returns(() => provenanceFindings("semver", "7.7.2", semverAnswer, { ...semverExpected, ref: "refs/tags/v7.7.2" }))).toEqual([
      "semver@7.7.2: install-check: ref-mismatch: the provenance names ref refs/heads/main, expected refs/tags/v7.7.2",
    ]);
  });

  // Replaced in the green step (030 phase 4): the red version compared against `ocelle`, whose workflow path is also
  // .github/workflows/release.yml, so only three values differed. The input now differs in all four, and each line
  // is asserted in full.
  it("reports each differing value, in the order repository, commit, workflow, ref", () => {
    expect(returns(() => provenanceFindings("semver", "7.7.2", semverAnswer, { ...ocelle, workflow: ".github/workflows/publish.yml" }))).toEqual([
      "semver@7.7.2: install-check: repository-mismatch: the provenance names repository npm/node-semver, expected Ocelle-HQ/ocelle-components",
      `semver@7.7.2: install-check: commit-mismatch: the provenance names commit 281055e7716ef0415a8826972471331989ede58c, expected ${sha}`,
      "semver@7.7.2: install-check: workflow-mismatch: the provenance names workflow .github/workflows/release.yml, expected .github/workflows/publish.yml",
      "semver@7.7.2: install-check: ref-mismatch: the provenance names ref refs/heads/main, expected refs/tags/v1.0.0",
    ]);
  });

  it("attestation-missing for lodash@4.17.21, which the registry answers 404", () => {
    expect(returns(() => provenanceFindings("lodash", "4.17.21", lodashAnswer, semverExpected))).toEqual(["lodash@4.17.21: install-check: attestation-missing: the registry has no attestation for it (HTTP 404)"]);
  });

  it("attestation-missing when the attestations hold no SLSA provenance v1 statement", () => {
    const publishOnly = JSON.stringify({ attestations: (JSON.parse(semverAnswer.body) as { attestations: { predicateType: string }[] }).attestations.filter((one) => one.predicateType !== "https://slsa.dev/provenance/v1") });
    expect(returns(() => decodeProvenance("semver", "7.7.2", publishOnly))).toBe("the registry's attestations hold no SLSA provenance v1 statement");
    expect(returns(() => provenanceFindings("semver", "7.7.2", { status: 200, body: publishOnly }, semverExpected))).toEqual([
      "semver@7.7.2: install-check: attestation-missing: the registry's attestations hold no SLSA provenance v1 statement",
    ]);
  });

  it("attestation-missing for a response that is JSON null", () => {
    expect(returns(() => decodeProvenance("semver", "7.7.2", "null"))).toBe("the registry's attestations hold no SLSA provenance v1 statement");
  });

  it("attestation-missing when the statement is for another package", () => {
    expect(returns(() => provenanceFindings("lodash", "4.17.21", semverAnswer, semverExpected))).toEqual([
      "lodash@4.17.21: install-check: attestation-missing: the provenance statement names pkg:npm/semver@7.7.2, not pkg:npm/lodash@4.17.21",
    ]);
  });

  it("reads a scoped package's purl-escaped subject", () => {
    expect(returns(() => provenanceFindings("@ocelle/tokens", "1.0.0", { status: 200, body: attestationBody("@ocelle/tokens", "1.0.0", ocelle) }, ocelle))).toEqual([]);
  });

  it("reads the repository from a git+https://github.com/<owner>/<repo>.git URL", () => {
    const body = changedBody("@ocelle/tokens", "1.0.0", ocelle, (statement) => {
      statement.predicate.buildDefinition.externalParameters.workflow.repository = "git+https://github.com/Ocelle-HQ/ocelle-components.git";
    });
    expect(returns(() => decodeProvenance("@ocelle/tokens", "1.0.0", body))).toEqual(ocelle);
  });

  it("keeps a repository URL that is not on github.com whole, and a .git inside a repository name", () => {
    const offGitHub = changedBody("@ocelle/tokens", "1.0.0", ocelle, (statement) => {
      statement.predicate.buildDefinition.externalParameters.workflow.repository = "https://git.example/https://github.com/Ocelle-HQ/ocelle-components";
    });
    const dotted = changedBody("@ocelle/tokens", "1.0.0", ocelle, (statement) => {
      statement.predicate.buildDefinition.externalParameters.workflow.repository = "https://github.com/Ocelle-HQ/ocelle.github.io";
    });
    expect(returns(() => decodeProvenance("@ocelle/tokens", "1.0.0", offGitHub))).toEqual({ ...ocelle, repository: "https://git.example/https://github.com/Ocelle-HQ/ocelle-components" });
    expect(returns(() => decodeProvenance("@ocelle/tokens", "1.0.0", dotted))).toEqual({ ...ocelle, repository: "Ocelle-HQ/ocelle.github.io" });
  });

  it("a statement of several subjects names the package when any one of them does, and the finding lists them all", () => {
    const among = changedBody("@ocelle/tokens", "1.0.0", ocelle, (statement) => {
      statement.subject = [{ name: "pkg:npm/other@1.0.0" }, { name: "pkg:npm/%40ocelle/tokens@1.0.0" }];
    });
    const neither = changedBody("@ocelle/tokens", "1.0.0", ocelle, (statement) => {
      statement.subject = [{ name: "pkg:npm/other@1.0.0" }, { name: "pkg:npm/another@2.0.0" }];
    });
    expect(returns(() => decodeProvenance("@ocelle/tokens", "1.0.0", among))).toEqual(ocelle);
    expect(returns(() => provenanceFindings("@ocelle/tokens", "1.0.0", { status: 200, body: neither }, ocelle))).toEqual([
      "@ocelle/tokens@1.0.0: install-check: attestation-missing: the provenance statement names pkg:npm/other@1.0.0, pkg:npm/another@2.0.0, not pkg:npm/@ocelle/tokens@1.0.0",
    ]);
  });

  it("cannot run on any other registry answer", () => {
    expect(() => provenanceFindings("semver", "7.7.2", { status: 500, body: "" }, semverExpected)).toThrow("semver@7.7.2: the attestations endpoint answered HTTP 500");
  });
});

describe("signatures: the recorded npm audit signatures --json output (FR-031)", () => {
  it("finds nothing in the passing audit of semver@7.7.2 and lodash@4.17.21", () => {
    expect(returns(() => signatureFindings(audit("audit-signatures-pass.json")))).toEqual([]);
  });

  it("signature-invalid for the tampered lodash signature", () => {
    expect(returns(() => signatureFindings(audit("audit-signatures-fail.json")))).toEqual([
      "lodash@4.17.21: install-check: signature-invalid: EINTEGRITYSIGNATURE: the registry signature does not verify (keyid SHA256:jl3bwswu80PjjokCgh0o2w5c2U4LhQAE57gj9cz1kzA)",
    ]);
  });

  it("signature-invalid for a package with a missing signature", () => {
    const missing = JSON.stringify({ invalid: [], missing: [{ name: "@ocelle/tokens", version: "1.0.0", registry: "https://registry.npmjs.org/" }] });
    expect(returns(() => signatureFindings({ exitCode: 1, stdout: missing, stderr: "" }))).toEqual([
      "@ocelle/tokens@1.0.0: install-check: signature-invalid: missing: the registry provides signing keys, but the package has no signature",
    ]);
  });

  it("cannot run when npm reports an error or fails without naming a package", () => {
    expect(() => signatureFindings({ exitCode: 1, stdout: '{"error":{"summary":"Failed to download","detail":""}}', stderr: "" })).toThrow("npm audit signatures failed: Failed to download");
    expect(() => signatureFindings({ exitCode: 1, stdout: '{"invalid":[],"missing":[]}', stderr: "npm error x" })).toThrow("npm audit signatures exited 1 and named no package");
    expect(() => signatureFindings({ exitCode: 0, stdout: "not json", stderr: "" })).toThrow("npm audit signatures printed no JSON");
  });

  it("names at most the first 200 characters of output that is not JSON", () => {
    expect(() => signatureFindings({ exitCode: 3, stdout: "x".repeat(300), stderr: "" })).toThrow(new Error(`npm audit signatures printed no JSON (exit 3: ${"x".repeat(200)})`));
  });
});

describe("the peer (Story 4 scenario 4; research.md R-11, R-12)", () => {
  const elements = (peer: unknown): Record<string, unknown> => ({ name: "@ocelle/elements", version, peerDependencies: peer });
  const tokens = (installed: string): Record<string, unknown> => ({ name: "@ocelle/tokens", version: installed });

  it("passes ^<version> with tokens installed at a version it admits", () => {
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^1.0.0" }), tokens("1.0.0"), false))).toEqual([]);
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^1.0.0" }), tokens("1.4.2"), false))).toEqual([]);
  });

  it("peer-unresolved for another declared range, a workspace: range or no peer", () => {
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^2.0.0" }), tokens("1.0.0"), false))).toEqual([
      "@ocelle/elements@1.0.0: install-check: peer-unresolved: declares the peer @ocelle/tokens at ^2.0.0, not ^1.0.0",
    ]);
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "workspace:^1.0.0" }), undefined, true))).toEqual([
      "@ocelle/elements@1.0.0: install-check: peer-unresolved: declares the peer @ocelle/tokens at workspace:^1.0.0, not ^1.0.0",
    ]);
    expect(returns(() => peerFindings(version, elements(undefined), tokens("1.0.0"), false))).toEqual(["@ocelle/elements@1.0.0: install-check: peer-unresolved: declares no peer @ocelle/tokens; expected ^1.0.0"]);
  });

  it("peer-unresolved when tokens is not installed, or at a version ^<version> does not admit", () => {
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^1.0.0" }), undefined, false))).toEqual(["@ocelle/elements@1.0.0: install-check: peer-unresolved: @ocelle/tokens is not installed beside it"]);
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^1.0.0" }), tokens("2.0.0"), false))).toEqual([
      "@ocelle/elements@1.0.0: install-check: peer-unresolved: @ocelle/tokens 2.0.0 is installed beside it, which ^1.0.0 does not admit",
    ]);
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^1.0.0" }), tokens("0.9.0"), false))).toEqual([
      "@ocelle/elements@1.0.0: install-check: peer-unresolved: @ocelle/tokens 0.9.0 is installed beside it, which ^1.0.0 does not admit",
    ]);
  });

  it("checks the declared peer only in --from-tarballs mode", () => {
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": "^1.0.0" }), undefined, true))).toEqual([]);
  });

  /** The peer findings of elements at `base`, declaring `^<base>`, with tokens installed beside it at `installed`. */
  const beside = (base: string, installed: string): string[] => peerFindings(base, elements({ "@ocelle/tokens": `^${base}` }), tokens(installed), false);
  const refused = (base: string, installed: string): string[] => [
    `@ocelle/elements@${base}: install-check: peer-unresolved: @ocelle/tokens ${installed} is installed beside it, which ^${base} does not admit`,
  ];

  it("^<version> admits the same major version at the same or a later minor and patch, each part compared as a whole number", () => {
    expect(returns(() => [beside("1.2.0", "1.3.0"), beside("1.2.5", "1.3.0"), beside("1.2.3", "1.2.4"), beside("10.0.0", "10.0.0"), beside("1.10.0", "1.10.0"), beside("1.0.10", "1.0.10")])).toEqual([
      [],
      [],
      [],
      [],
      [],
      [],
    ]);
  });

  it("^<version> does not admit an older minor version, an older patch, a pre-release or a version that is not <major>.<minor>.<patch>", () => {
    expect(returns(() => beside("1.2.0", "1.1.0"))).toEqual(refused("1.2.0", "1.1.0"));
    expect(returns(() => beside("1.2.0", "1.1.5"))).toEqual(refused("1.2.0", "1.1.5"));
    expect(returns(() => beside("1.2.0", "1.0.0"))).toEqual(refused("1.2.0", "1.0.0"));
    expect(returns(() => beside("1.2.3", "1.2.0"))).toEqual(refused("1.2.3", "1.2.0"));
    expect(returns(() => beside("1.0.0", "1.0.0-beta.1"))).toEqual(refused("1.0.0", "1.0.0-beta.1"));
    expect(returns(() => beside("1.0.0", "v1.0.0"))).toEqual(refused("1.0.0", "v1.0.0"));
  });

  it("names a declared peer that is a string as it is, quotes, backslashes and control characters included", () => {
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": '^1.0.0 "x" \\\t' }), undefined, true))).toEqual([
      '@ocelle/elements@1.0.0: install-check: peer-unresolved: declares the peer @ocelle/tokens at ^1.0.0 "x" \\\t, not ^1.0.0',
    ]);
  });

  it("names a declared peer that is not a string as its JSON", () => {
    expect(returns(() => peerFindings(version, elements({ "@ocelle/tokens": { range: "^1.0.0" } }), undefined, true))).toEqual([
      '@ocelle/elements@1.0.0: install-check: peer-unresolved: declares the peer @ocelle/tokens at {"range":"^1.0.0"}, not ^1.0.0',
    ]);
  });
});

describe("the page and the browser findings (FR-030; Constitution IV)", () => {
  it("the page links the token and base stylesheets and loads the browser build as a module, with no inline script or style", () => {
    expect(returns(() => pageHtml(["@ocelle/tokens/dist/tokens.css", "@ocelle/styles/dist/base.css", "@ocelle/elements/dist/browser/ocelle-elements.js"]))).toBe(
      '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>install-check</title>\n' +
        '<link rel="stylesheet" href="/@ocelle/tokens/dist/tokens.css">\n<link rel="stylesheet" href="/@ocelle/styles/dist/base.css">\n' +
        '<script type="module" src="/@ocelle/elements/dist/browser/ocelle-elements.js"></script>\n</head>\n<body>\n<ocelle-button>install-check</ocelle-button>\n</body>\n</html>\n',
    );
  });

  it("a clean page has no finding", () => {
    expect(returns(() => browserFindings(version, cleanPage))).toEqual([]);
  });

  it("names each violation, request and an undefined ocelle-button, a violation by the package it came from", () => {
    const report = {
      defined: false,
      violations: [
        { directive: "style-src-elem", blocked: "inline", source: "http://127.0.0.1:5/@ocelle/elements/dist/browser/ocelle-elements.js" },
        { directive: "font-src", blocked: "https://fonts.example/x.woff2", source: "http://127.0.0.1:5/@ocelle/tokens/dist/tokens.css" },
        { directive: "img-src", blocked: "https://example.invalid/a.png", source: "" },
      ],
      requests: ["https://example.invalid/a.png"],
    };
    expect(returns(() => browserFindings(version, report))).toEqual([
      "@ocelle/elements@1.0.0: install-check: csp-violation: style-src-elem blocked inline",
      "@ocelle/tokens@1.0.0: install-check: csp-violation: font-src blocked https://fonts.example/x.woff2",
      "@ocelle/elements@1.0.0: install-check: csp-violation: img-src blocked https://example.invalid/a.png",
      "@ocelle/elements@1.0.0: install-check: network-request: https://example.invalid/a.png, a request off the page's origin, aborted",
      "@ocelle/elements@1.0.0: install-check: element-undefined: ocelle-button is not defined after the page loaded browser.js",
    ]);
  });
});

describe("registry mode on a stub registry (FR-030, FR-032)", () => {
  it(
    "installs the three packages, resolves their entry points, imports tokens, loads the page, verifies and checks the peer: no finding",
    async () => {
      const registry = await stub(fixture());
      const children = spawned();
      const page = fakeBrowser();
      const verifier = fakeVerifier(ocelleAnswers());
      const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(children.run, page.browser, verifier.verifier));
      expect(result).toEqual({ exit: 0, lines: [`install-check: @ocelle/tokens, @ocelle/styles and @ocelle/elements ${version} from ${registry.url}: no finding`], errors: [] });
      expect(page.calls.map((call) => call.assets)).toEqual([["@ocelle/tokens/dist/tokens.css", "@ocelle/styles/dist/base.css", "@ocelle/elements/dist/browser/ocelle-elements.js"]]);
      expect(verifier.calls.map((call) => call.split(" ")[0])).toEqual(["audit", "attestations", "attestations", "attestations"]);
      expect(children.calls.map((call) => call.line)).toEqual(
        expect.arrayContaining([
          "npm install --ignore-scripts --no-audit --no-fund --no-update-notifier @ocelle/tokens@1.0.0 @ocelle/styles@1.0.0 @ocelle/elements@1.0.0",
          "npm install --ignore-scripts --no-audit --no-fund --no-update-notifier @ocelle/elements@1.0.0",
        ]),
      );
    },
    slow,
  );

  it(
    "no child process gets a variable outside the allow list, in particular not the planted auth-token variable",
    async () => {
      const registry = await stub(fixture());
      const children = spawned();
      await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(children.run, fakeBrowser().browser));
      expect(children.calls.length).toBeGreaterThan(3);
      expect(children.calls.flatMap((call) => Object.keys(call.env).filter((key) => !allowedKeys.includes(key)))).toEqual([]);
      expect(children.calls.flatMap((call) => Object.values(call.env).filter((value) => value === plantedValue))).toEqual([]);
      expect(children.calls.map((call) => call.env.npm_config_registry)).toEqual(children.calls.map(() => registry.url));
    },
    slow,
  );

  it(
    "not-visible for each package after the bound, retrying every 30 s",
    async () => {
      const registry = await stub(undefined);
      const clock = fakeClock();
      const page = fakeBrowser();
      const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 60_000 }, parentEnv(), workDir(), ports(spawned().run, page.browser, undefined, clock));
      expect(result.exit).toBe(1);
      expect(result.lines).toEqual([
        expect.stringMatching(new RegExp(`^@ocelle/tokens@1\\.0\\.0: install-check: not-visible: not visible on ${registry.url} after 60 s \\(`)),
        expect.stringMatching(new RegExp(`^@ocelle/styles@1\\.0\\.0: install-check: not-visible: not visible on ${registry.url} after 60 s \\(`)),
        expect.stringMatching(new RegExp(`^@ocelle/elements@1\\.0\\.0: install-check: not-visible: not visible on ${registry.url} after 60 s \\(`)),
        "install-check: 3 findings",
      ]);
      expect(clock.sleeps).toEqual([30_000, 30_000]);
      expect(page.calls).toEqual([]);
    },
    slow,
  );

  it("the default bound is 600 s at a 30 s interval, and nothing is installed when a version never shows", async () => {
    const clock = fakeClock();
    const children = scripted([["npm view", { exitCode: 1, stdout: "", stderr: "npm error code E404\nnpm error 404 Not Found" }]]);
    const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: "http://127.0.0.1:9/", timeout: 600_000 }, parentEnv(), workDir(), ports(children.run, fakeBrowser().browser, undefined, clock));
    expect(clock.sleeps).toEqual(Array.from({ length: 20 }, () => 30_000));
    expect(result.lines).toContain("@ocelle/tokens@1.0.0: install-check: not-visible: not visible on http://127.0.0.1:9/ after 600 s (npm view: exit 1: npm error code E404)");
    expect(children.calls.map((call) => call.line).filter((line) => line.startsWith("npm install"))).toEqual([]);
  });

  it("a version that shows after one retry is installed", async () => {
    let views = 0;
    const children = scripted([
      ["npm view", () => (views++ === 0 ? { exitCode: 1, stdout: "", stderr: "npm error code E404" } : { exitCode: 0, stdout: '"1.0.0"\n', stderr: "" })],
      ["npm install", { exitCode: 1, stdout: "", stderr: "npm error code ECONNREFUSED" }],
    ]);
    const clock = fakeClock();
    const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: "http://127.0.0.1:9/", timeout: 600_000 }, parentEnv(), workDir(), ports(children.run, fakeBrowser().browser, undefined, clock));
    expect(clock.sleeps).toEqual([30_000]);
    expect(result.lines).toContain("@ocelle/tokens@1.0.0: install-check: install-failed: npm install failed (exit 1: npm error code ECONNREFUSED)");
  });

  it(
    "install-failed when the registry will not hand out a tarball, and nothing after the install runs",
    async () => {
      const registry = await stub(fixture(), { tarballStatus: 500 });
      const page = fakeBrowser();
      const verifier = fakeVerifier(ocelleAnswers());
      const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, page.browser, verifier.verifier));
      expect(result.exit).toBe(1);
      expect(result.lines).toContainEqual(expect.stringMatching(/^@ocelle\/(tokens|styles|elements)@1\.0\.0: install-check: install-failed: npm install failed \(exit \d+: /));
      expect(page.calls).toEqual([]);
      expect(verifier.calls).toEqual([]);
    },
    slow,
  );

  it(
    "entry-point-unresolved naming the package and the entry point its installed manifest declares but does not hold",
    async () => {
      const packages = fixture();
      const registry = await stub({ ...packages, styles: without(packages.styles, "dist/base.css") });
      const page = fakeBrowser();
      const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, page.browser));
      expect(result.exit).toBe(1);
      expect(result.lines).toContain('@ocelle/styles@1.0.0: install-check: entry-point-unresolved: exports "./base.css" names dist/base.css, which the installed package does not hold');
      expect(page.calls).toEqual([]);
    },
    slow,
  );

  it(
    "peer-unresolved when the installed elements manifest declares no tokens peer",
    async () => {
      const packages = fixture();
      const registry = await stub({ ...packages, elements: withManifest(packages.elements, { peerDependencies: undefined }) });
      const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, fakeBrowser().browser));
      expect(result.lines).toEqual(["@ocelle/elements@1.0.0: install-check: peer-unresolved: declares no peer @ocelle/tokens; expected ^1.0.0", "install-check: 1 finding"]);
    },
    slow,
  );

  it(
    "the signature and provenance findings of the injected verifier, for each package",
    async () => {
      const registry = await stub(fixture());
      const answers = { ...ocelleAnswers(), "@ocelle/styles@1.0.0": { status: 200, body: attestationBody("@ocelle/styles", version, { ...ocelle, commit: "5".repeat(40) }) } };
      delete (answers as Record<string, unknown>)["@ocelle/elements@1.0.0"];
      const missing = JSON.stringify({ invalid: [], missing: [{ name: "@ocelle/tokens", version, registry: registry.url }] });
      const verifier = fakeVerifier(answers, { exitCode: 1, stdout: missing, stderr: "" });
      const result = await installCheck({ mode: "registry", version, expected: ocelle, registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, fakeBrowser().browser, verifier.verifier));
      expect(result.lines).toEqual([
        "@ocelle/tokens@1.0.0: install-check: signature-invalid: missing: the registry provides signing keys, but the package has no signature",
        `@ocelle/styles@1.0.0: install-check: commit-mismatch: the provenance names commit ${"5".repeat(40)}, expected ${sha}`,
        "@ocelle/elements@1.0.0: install-check: attestation-missing: the registry has no attestation for it (HTTP 404)",
        "install-check: 3 findings",
      ]);
    },
    slow,
  );
});

describe("registry mode with a fake npm: the projects, the peer step, entry-point patterns and install failures (FR-030, FR-032)", () => {
  it("installs in a fresh project and checks the peer in a second one, every child with an empty HOME and empty npm configs", async () => {
    const npm = fakeNpm(asNpm(fixture()));
    const result = await installCheck(registryRun, parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser));
    expect(result).toEqual({ exit: 0, lines: [registryClean], errors: [] });
    const installs = npm.calls.filter((call) => call.line.startsWith("npm install"));
    expect(installs.map((call) => call.entries)).toEqual([["package.json"], ["package.json"]]);
    expect(new Set(installs.map((call) => call.cwd)).size).toBe(2);
    expect(installs.map((call) => readFileSync(join(call.cwd, "package.json"), "utf8"))).toEqual(['{"private": true}\n', '{"private": true}\n']);
    expect(npm.calls.map((call) => call.home)).toEqual(npm.calls.map(() => []));
    expect(npm.calls.map((call) => call.configs)).toEqual(npm.calls.map(() => ["", ""]));
    expect(npm.calls.map((call) => call.cache)).toEqual(npm.calls.map(() => []));
  });

  it("peer-unresolved when the lone install of elements leaves tokens out (Story 4 scenario 4)", async () => {
    const packages = fixture();
    const npm = fakeNpm((specs) => (specs.length === 3 ? packages : { elements: packages.elements }));
    expect(await installCheck(registryRun, parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser))).toEqual({
      exit: 1,
      lines: ["@ocelle/elements@1.0.0: install-check: peer-unresolved: @ocelle/tokens is not installed beside it", "install-check: 1 finding"],
      errors: [],
    });
  });

  it("peer-unresolved when the lone install of elements puts tokens beside it at a version ^<version> does not admit (Story 4 scenario 4)", async () => {
    const packages = fixture();
    const npm = fakeNpm((specs) => (specs.length === 3 ? packages : { elements: packages.elements, tokens: fixture("2.0.0").tokens }));
    expect(await installCheck(registryRun, parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser))).toEqual({
      exit: 1,
      lines: ["@ocelle/elements@1.0.0: install-check: peer-unresolved: @ocelle/tokens 2.0.0 is installed beside it, which ^1.0.0 does not admit", "install-check: 1 finding"],
      errors: [],
    });
  });

  it("install-failed for elements alone when its lone install fails", async () => {
    const packages = fixture();
    const npm = fakeNpm((specs) => (specs.length === 3 ? packages : { exitCode: 1, stdout: "", stderr: "npm error code ERESOLVE\nnpm error could not resolve the peer" }));
    expect(await installCheck(registryRun, parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser))).toEqual({
      exit: 1,
      lines: ["@ocelle/elements@1.0.0: install-check: install-failed: npm install failed (exit 1: npm error code ERESOLVE)", "install-check: 1 finding"],
      errors: [],
    });
  });

  it("install-failed names only the packages npm's output names, in its stdout or its stderr", async () => {
    const npm = fakeNpm(() => ({ exitCode: 1, stdout: "@ocelle/tokens@1.0.0 could not be fetched", stderr: "npm error 404 '@ocelle/elements@1.0.0' is not in this registry." }));
    const detail = "npm install failed (exit 1: npm error 404 '@ocelle/elements@1.0.0' is not in this registry.)";
    expect(await installCheck(registryRun, parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser))).toEqual({
      exit: 1,
      lines: [`@ocelle/tokens@1.0.0: install-check: install-failed: ${detail}`, `@ocelle/elements@1.0.0: install-check: install-failed: ${detail}`, "install-check: 2 findings"],
      errors: [],
    });
  });

  it("resolves a wildcard export against the installed files: no finding when a file matches it", async () => {
    const packages = fixture();
    const elements = withManifest(
      { ...packages.elements, "dist/components/ocelle-button.js": "export {};\n" },
      { exports: { ".": "./dist/index.js", "./browser.js": "./dist/browser/ocelle-elements.js", "./components/*": "./dist/components/*.js" } },
    );
    const page = fakeBrowser();
    const result = await installCheck(registryRun, parentEnv(), workDir(), ports(fakeNpm(asNpm({ ...packages, elements })).run, page.browser));
    expect(result).toEqual({ exit: 0, lines: [registryClean], errors: [] });
    expect(page.calls).toHaveLength(1);
  });

  it("entry-point-unresolved for a wildcard export that matches no installed file", async () => {
    const packages = fixture();
    const elements = withManifest(packages.elements, { exports: { ".": "./dist/index.js", "./browser.js": "./dist/browser/ocelle-elements.js", "./components/*": "./dist/components/*.js" } });
    const result = await installCheck(registryRun, parentEnv(), workDir(), ports(fakeNpm(asNpm({ ...packages, elements })).run, fakeBrowser().browser));
    expect(result).toEqual({
      exit: 1,
      lines: [
        '@ocelle/elements@1.0.0: install-check: entry-point-unresolved: exports "./components/*" names the pattern dist/components/*.js, which matches no file of the installed package',
        "install-check: 1 finding",
      ],
      errors: [],
    });
  });

  it("refuses --rehearse, which runs through rehearse(), before any child process", async () => {
    const npm = fakeNpm(asNpm(fixture()));
    await expect(installCheck({ mode: "rehearse", registry: "http://127.0.0.1:9/", timeout: 600_000 }, parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser))).rejects.toThrow(
      new Error("installCheck: --rehearse runs through rehearse()"),
    );
    expect(npm.calls).toEqual([]);
  });
});

describe("--from-tarballs mode (FR-033; research.md R-12)", () => {
  it(
    "installs the tarballs with no provenance step and no registry read for tokens: no finding",
    async () => {
      const registry = await stub(undefined);
      const verifier = fakeVerifier({});
      const page = fakeBrowser();
      const result = await installCheck({ mode: "tarballs", dir: tarballDir(fixture()), registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, page.browser, verifier.verifier));
      expect(result).toEqual({
        exit: 0,
        lines: [`install-check: the tarballs of @ocelle/tokens, @ocelle/styles and @ocelle/elements ${version}: no finding (no provenance step; the peer step checks the declared peer only)`],
        errors: [],
      });
      expect(registry.requests.filter((path) => path.includes("tokens"))).toEqual([]);
      expect(verifier.calls).toEqual([]);
      expect(page.calls).toHaveLength(1);
    },
    slow,
  );

  it(
    "entry-point-unresolved for a tarball whose exports name a file it lacks",
    async () => {
      const packages = fixture();
      const elements = withManifest(packages.elements, { exports: { ".": "./dist/index.js", "./browser.js": "./dist/browser/ocelle-elements.js", "./ocelle-button.js": "./dist/ocelle-button.js" } });
      const registry = await stub(undefined);
      const result = await installCheck({ mode: "tarballs", dir: tarballDir({ ...packages, elements }), registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, fakeBrowser().browser));
      expect(result.lines).toEqual([
        '@ocelle/elements@1.0.0: install-check: entry-point-unresolved: exports "./ocelle-button.js" names dist/ocelle-button.js, which the installed package does not hold',
        "install-check: 1 finding",
      ]);
    },
    slow,
  );

  it(
    "entry-point-unresolved when the elements tarball declares no ./browser.js, and the page is not loaded",
    async () => {
      const packages = fixture();
      const elements = withManifest(packages.elements, { exports: { ".": "./dist/index.js" } });
      const registry = await stub(undefined);
      const page = fakeBrowser();
      const result = await installCheck({ mode: "tarballs", dir: tarballDir({ ...packages, elements }), registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, page.browser));
      expect(result.lines).toEqual(['@ocelle/elements@1.0.0: install-check: entry-point-unresolved: exports "./browser.js" is not declared; the browser load needs it', "install-check: 1 finding"]);
      expect(page.calls).toEqual([]);
    },
    slow,
  );

  it(
    "peer-unresolved for an elements tarball declaring another range, or a workspace: range",
    async () => {
      const packages = fixture();
      const registry = await stub(undefined);
      const other = await installCheck(
        { mode: "tarballs", dir: tarballDir({ ...packages, elements: withManifest(packages.elements, { peerDependencies: { "@ocelle/tokens": "^2.0.0" } }) }), registry: registry.url, timeout: 600_000 },
        parentEnv(),
        workDir(),
        ports(spawned().run, fakeBrowser().browser),
      );
      const workspace = await installCheck(
        { mode: "tarballs", dir: tarballDir({ ...packages, elements: withManifest(packages.elements, { peerDependencies: { "@ocelle/tokens": "workspace:^1.0.0" } }) }), registry: registry.url, timeout: 600_000 },
        parentEnv(),
        workDir(),
        ports(spawned().run, fakeBrowser().browser),
      );
      expect(other.lines).toEqual(["@ocelle/elements@1.0.0: install-check: peer-unresolved: declares the peer @ocelle/tokens at ^2.0.0, not ^1.0.0", "install-check: 1 finding"]);
      expect(workspace.lines).toEqual(["@ocelle/elements@1.0.0: install-check: peer-unresolved: declares the peer @ocelle/tokens at workspace:^1.0.0, not ^1.0.0", "install-check: 1 finding"]);
    },
    slow,
  );

  it(
    "import-failed when @ocelle/tokens throws on import in Node",
    async () => {
      const packages = fixture();
      const tokens = { ...packages.tokens, "dist/index.js": 'throw new Error("planted import failure");\n' };
      const registry = await stub(undefined);
      const result = await installCheck({ mode: "tarballs", dir: tarballDir({ ...packages, tokens }), registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, fakeBrowser().browser));
      expect(result.exit).toBe(1);
      expect(result.lines).toContainEqual(expect.stringMatching(/^@ocelle\/tokens@1\.0\.0: install-check: import-failed: import\("@ocelle\/tokens"\) failed in Node \(exit 1: .*planted import failure/));
    },
    slow,
  );

  it("cannot run when the tarballs directory does not hold one tarball per package", async () => {
    const dir = join(workDir(), "empty");
    mkdirSync(dir);
    await expect(installCheck({ mode: "tarballs", dir, registry: "http://127.0.0.1:9/", timeout: 600_000 }, parentEnv(), workDir(), ports(scripted([]).run, fakeBrowser().browser))).rejects.toThrow(
      "0 tarballs of @ocelle/tokens",
    );
  });
});

describe("the browser server serves only real files inside <root>/@ocelle/ (contracts/install-check.md, Steps; operator round O4-01)", () => {
  /** A work directory with node_modules/@ocelle/elements/ok.js, a sibling @ocelle-other/x.js, and files outside node_modules. */
  function tree(): { readonly dir: string; readonly root: string } {
    const dir = workDir();
    const root = join(dir, "node_modules");
    mkdirSync(join(root, "@ocelle", "elements", "dist"), { recursive: true });
    mkdirSync(join(root, "@ocelle-other"));
    writeFileSync(join(root, "@ocelle", "elements", "ok.js"), "export {};\n");
    writeFileSync(join(root, "@ocelle-other", "x.js"), "export {};\n");
    writeFileSync(join(root, "inside-root.js"), "export {};\n");
    writeFileSync(join(dir, "secret.js"), "export {};\n");
    return { dir, root };
  }

  it("answers a file of an @ocelle package with its real path, also when root itself is reached through a symlink", () => {
    const { dir, root } = tree();
    const linked = join(dir, "linked-node_modules");
    symlinkSync(root, linked);
    const real = join(realpathSync(root), "@ocelle", "elements", "ok.js");
    expect([servedFiles(root).get("@ocelle/elements/ok.js"), servedFiles(linked).get("@ocelle/elements/ok.js")]).toEqual([real, real]);
  });

  it("answers undefined for a missing file, a directory, a file outside @ocelle/ and a sibling whose name only starts with @ocelle", () => {
    const { root } = tree();
    const files = servedFiles(root);
    expect(["@ocelle/elements/missing.js", "@ocelle/elements/dist", "@ocelle", "inside-root.js", "@ocelle-other/x.js"].map((path) => files.get(path))).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it("answers undefined for a .. that leads out of @ocelle/, whatever the server's normalisation left", () => {
    const { root } = tree();
    const files = servedFiles(root);
    expect(["@ocelle/../inside-root.js", "@ocelle/elements/../../../secret.js", "@ocelle/../@ocelle-other/x.js"].map((path) => files.get(path))).toEqual([undefined, undefined, undefined]);
  });

  it("answers undefined for a symlink inside @ocelle/ to a file or a directory outside it, or to the sibling @ocelle-other", () => {
    const { dir, root } = tree();
    symlinkSync(join(dir, "secret.js"), join(root, "@ocelle", "elements", "leak.js"));
    symlinkSync(dir, join(root, "@ocelle", "escape"));
    symlinkSync(join(root, "@ocelle-other"), join(root, "@ocelle", "other"));
    const files = servedFiles(root);
    expect(["@ocelle/elements/leak.js", "@ocelle/escape/secret.js", "@ocelle/other/x.js"].map((path) => files.get(path))).toEqual([undefined, undefined, undefined]);
  });

  it("answers the target's real path for a symlink inside @ocelle/ to another file inside it", () => {
    const { root } = tree();
    symlinkSync(join(root, "@ocelle", "elements", "ok.js"), join(root, "@ocelle", "elements", "alias.js"));
    expect(servedFiles(root).get("@ocelle/elements/alias.js")).toBe(join(realpathSync(root), "@ocelle", "elements", "ok.js"));
  });

  it("maps exactly the regular files inside @ocelle/, keyed by their request paths, and maps nothing when root has no @ocelle/ or does not exist (operator round O6-01)", () => {
    const { dir, root } = tree();
    mkdirSync(join(dir, "empty"));
    expect([[...servedFiles(root)], [...servedFiles(join(dir, "empty"))], [...servedFiles(join(dir, "none"))]]).toEqual([[["@ocelle/elements/ok.js", join(realpathSync(root), "@ocelle", "elements", "ok.js")]], [], []]);
  });

  it("answers a file below a directory symlink inside @ocelle/ to another directory inside it by the file's real path (operator round O6-01)", () => {
    const { root } = tree();
    writeFileSync(join(root, "@ocelle", "elements", "dist", "ok.js"), "export {};\n");
    symlinkSync(join(root, "@ocelle", "elements", "dist"), join(root, "@ocelle", "elements", "build"));
    expect(servedFiles(root).get("@ocelle/elements/build/ok.js")).toBe(join(realpathSync(root), "@ocelle", "elements", "dist", "ok.js"));
  });

  it("leaves out a dangling symlink inside @ocelle/ (operator round O6-01)", () => {
    const { root } = tree();
    symlinkSync(join(root, "@ocelle", "elements", "gone.js"), join(root, "@ocelle", "elements", "dangling.js"));
    expect([...servedFiles(root).keys()]).toEqual(["@ocelle/elements/ok.js"]);
  });

  it("leaves out a symlink loop inside @ocelle/: a symlink to itself and a directory symlink back to its parent (operator round O6-01)", () => {
    const { root } = tree();
    symlinkSync(join(root, "@ocelle", "elements", "self.js"), join(root, "@ocelle", "elements", "self.js"));
    symlinkSync(join(root, "@ocelle", "elements"), join(root, "@ocelle", "elements", "loop"));
    expect([...servedFiles(root).keys()]).toEqual(["@ocelle/elements/ok.js"]);
  });

  it("leaves out a file inside @ocelle/ that is neither a regular file nor a directory, such as a named pipe (operator round O6-01)", () => {
    const { root } = tree();
    execFileSync("mkfifo", [join(root, "@ocelle", "elements", "pipe")]);
    expect([...servedFiles(root).keys()]).toEqual(["@ocelle/elements/ok.js"]);
  });
});

describe("the browser load under the strict CSP, in Chromium (FR-030; Constitution IV)", () => {
  async function load(change: (packages: Fixture) => Fixture): Promise<readonly string[]> {
    const registry = await stub(undefined);
    const result = await installCheck({ mode: "tarballs", dir: tarballDir(change(fixture())), registry: registry.url, timeout: 600_000 }, parentEnv(), workDir(), ports(spawned().run, browserCheck));
    return result.lines;
  }

  it(
    "a good browser build defines ocelle-button with no violation and no request off the origin",
    async () => {
      expect(await load((packages) => packages)).toEqual([expect.stringMatching(/: no finding/)]);
    },
    slow,
  );

  it(
    "csp-violation for a browser build that adds an inline style",
    async () => {
      expect(await load((packages) => ({ ...packages, elements: { ...packages.elements, "dist/browser/ocelle-elements.js": inlineStyle } }))).toContain(
        "@ocelle/elements@1.0.0: install-check: csp-violation: style-src-elem blocked inline",
      );
    },
    slow,
  );

  it(
    "network-request for a browser build that loads a remote resource",
    async () => {
      expect(await load((packages) => ({ ...packages, elements: { ...packages.elements, "dist/browser/ocelle-elements.js": remoteLoad } }))).toContain(
        "@ocelle/elements@1.0.0: install-check: network-request: https://example.invalid/pixel.png, a request off the page's origin, aborted",
      );
    },
    slow,
  );

  it(
    "element-undefined for a browser build that defines nothing",
    async () => {
      expect(await load((packages) => ({ ...packages, elements: { ...packages.elements, "dist/browser/ocelle-elements.js": "export {};\n" } }))).toEqual([
        "@ocelle/elements@1.0.0: install-check: element-undefined: ocelle-button is not defined after the page loaded browser.js",
        "install-check: 1 finding",
      ]);
    },
    slow,
  );

  it(
    "the token and base stylesheets apply before the browser build runs",
    async () => {
      const applied =
        'const space = getComputedStyle(document.documentElement).getPropertyValue("--ocelle-space-1").trim();\n' +
        "const margin = getComputedStyle(document.body).marginTop;\n" +
        'if (space === "4px" && margin === "0px") customElements.define("ocelle-button", class extends HTMLElement {});\n';
      expect(await load((packages) => ({ ...packages, elements: { ...packages.elements, "dist/browser/ocelle-elements.js": applied } }))).toEqual([expect.stringMatching(/: no finding/)]);
    },
    slow,
  );

  it(
    "csp-violation for an inline style added after the page's load event",
    async () => {
      const late = `${defineButton}setTimeout(() => {\n  const sheet = document.createElement("style");\n  sheet.textContent = "p { margin: 0; }";\n  document.head.append(sheet);\n}, 300);\n`;
      expect(await load((packages) => ({ ...packages, elements: { ...packages.elements, "dist/browser/ocelle-elements.js": late } }))).toEqual([
        "@ocelle/elements@1.0.0: install-check: csp-violation: style-src-elem blocked inline",
        "install-check: 1 finding",
      ]);
    },
    slow,
  );

  /** The server and child-process handles of this process, once pending closes have settled. */
  async function handles(): Promise<string[]> {
    await new Promise((done) => setTimeout(done, 100));
    return process.getActiveResourcesInfo().filter((kind) => kind === "TCPServerWrap" || kind === "ProcessWrap");
  }

  /** A node_modules directory holding `files`, by path below it. */
  function served(files: Readonly<Record<string, string>>): string {
    const root = join(workDir(), "node_modules");
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    return root;
  }

  it(
    "serves only the files of the @ocelle packages: anything else, a missing file and a directory are answered 404; Chromium and the server are closed after",
    async () => {
      const probe =
        'const outcome = (url) => import(url).then(() => "loaded", () => "refused");\n' +
        'const seen = await Promise.all(["/other/x.js", "/@ocelle/elements/missing.js", "/@ocelle/elements/dist/", "/@ocelle/elements/dist/ok.js"].map(outcome));\n' +
        'if (seen.join(" ") === "refused refused refused loaded") customElements.define("ocelle-button", class extends HTMLElement {});\n';
      const root = served({ "@ocelle/elements/probe.js": probe, "@ocelle/elements/dist/ok.js": "export {};\n", "other/x.js": "export {};\n" });
      const before = await handles();
      expect(await browserCheck(root, ["@ocelle/elements/probe.js"])).toEqual({ defined: true, violations: [], requests: [] });
      expect(await handles()).toEqual(before);
    },
    slow,
  );

  it(
    "serves nothing from outside <root>/@ocelle/: an encoded or doubled separator, an encoded .. and a symlink file or directory that points out of it are answered 404 (operator round O4-01)",
    async () => {
      // The probe reports what each import gave by a navigation off the origin, which the check records and aborts.
      const urls = [
        "/@ocelle/elements/..%2f..%2fsecret.js",
        "/@ocelle/elements/..%2f..%2f..%2fsecret.js",
        "/@ocelle//..//secret.js",
        "/@ocelle/%2e%2e/secret.js",
        "/@ocelle/elements/%2e%2e/%2e%2e/%2e%2e/secret.js",
        "/@ocelle/elements/leak.js",
        "/@ocelle/escape/secret.js",
        "/@ocelle/elements/dist/ok.js",
      ];
      const probe =
        'const outcome = (url) => import(url).then(() => "loaded", () => "refused");\n' +
        `const seen = await Promise.all(${JSON.stringify(urls)}.map(outcome));\n` +
        'location.href = `http://report.invalid/${seen.join("-")}`;\n';
      const root = served({ "@ocelle/elements/probe.js": probe, "@ocelle/elements/dist/ok.js": "export {};\n", "secret.js": "export {};\n" });
      const outside = join(dirname(root), "outside");
      mkdirSync(outside);
      writeFileSync(join(outside, "secret.js"), "export {};\n");
      writeFileSync(join(dirname(root), "secret.js"), "export {};\n");
      symlinkSync(join(outside, "secret.js"), join(root, "@ocelle/elements/leak.js"));
      symlinkSync(outside, join(root, "@ocelle/escape"));
      const seen = [...Array.from({ length: 7 }, () => "refused"), "loaded"].join("-");
      expect((await browserCheck(root, ["@ocelle/elements/probe.js"])).requests).toEqual([`http://report.invalid/${seen}`]);
    },
    slow,
  );

  it(
    "answers 404 for a path through a directory symlink loop inside <root>/@ocelle/, and still serves the file by its own path (operator round O6-01)",
    async () => {
      // The probe reports what each import gave by a navigation off the origin, which the check records and aborts.
      const urls = ["/@ocelle/elements/loop/dist/ok.js", "/@ocelle/elements/loop/loop/dist/ok.js", "/@ocelle/elements/dist/ok.js"];
      const probe =
        'const outcome = (url) => import(url).then(() => "loaded", () => "refused");\n' +
        `const seen = await Promise.all(${JSON.stringify(urls)}.map(outcome));\n` +
        'location.href = `http://report.invalid/${seen.join("-")}`;\n';
      const root = served({ "@ocelle/elements/probe.js": probe, "@ocelle/elements/dist/ok.js": "export {};\n" });
      symlinkSync(join(root, "@ocelle/elements"), join(root, "@ocelle/elements/loop"));
      expect((await browserCheck(root, ["@ocelle/elements/probe.js"])).requests).toEqual(["http://report.invalid/refused-refused-loaded"]);
    },
    slow,
  );

  it(
    "serves a file of a type it does not know as application/octet-stream, which Chromium refuses as a stylesheet or a module script",
    async () => {
      const probe =
        // Chromium fires load on a <link> whose stylesheet it refused for its type, so the probe reads the computed style.
        "const sheet = (href) => new Promise((done) => {\n" +
        '  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });\n' +
        '  link.addEventListener("load", done);\n' +
        '  link.addEventListener("error", done);\n' +
        "  document.head.append(link);\n" +
        "});\n" +
        'await Promise.all([sheet("/@ocelle/elements/dist/known.css"), sheet("/@ocelle/elements/dist/unknown.style")]);\n' +
        'const script = await import("/@ocelle/elements/dist/unknown.mjs").then(() => "loaded", () => "refused");\n' +
        "const style = getComputedStyle(document.body);\n" +
        'if (script === "refused" && style.paddingTop === "3px" && style.marginTop === "8px") customElements.define("ocelle-button", class extends HTMLElement {});\n';
      const root = served({
        "@ocelle/elements/probe.js": probe,
        "@ocelle/elements/dist/known.css": "body { padding-top: 3px; }\n",
        "@ocelle/elements/dist/unknown.style": "body { margin-top: 7px; }\n",
        "@ocelle/elements/dist/unknown.mjs": "export {};\n",
      });
      expect(await browserCheck(root, ["@ocelle/elements/probe.js"])).toEqual({ defined: true, violations: [], requests: [] });
    },
    slow,
  );

  it(
    "aborts a request off the page's origin, so a navigation to another local server never reaches it, and records it",
    async () => {
      let hits = 0;
      const other = createServer((_request, response) => {
        hits += 1;
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end("<!doctype html><title>other</title>\n");
      });
      await new Promise<void>((done) => other.listen(0, "127.0.0.1", done));
      cleanups.push(() => {
        other.close();
      });
      const url = `http://127.0.0.1:${String((other.address() as AddressInfo).port)}/away`;
      const root = served({ "@ocelle/elements/probe.js": `${defineButton}location.href = ${JSON.stringify(url)};\n` });
      // The aborted navigation leaves the page on Chromium's error page, so only the request record and the hits count.
      expect((await browserCheck(root, ["@ocelle/elements/probe.js"])).requests).toEqual([url]);
      expect(hits).toBe(0);
    },
    slow,
  );

  it(
    "launches the Chromium OCELLE_CHROMIUM_PATH names, and closes the server when it cannot",
    async () => {
      const saved = process.env.OCELLE_CHROMIUM_PATH;
      cleanups.push(() => {
        if (saved === undefined) delete process.env.OCELLE_CHROMIUM_PATH;
        else process.env.OCELLE_CHROMIUM_PATH = saved;
      });
      const missing = join(workDir(), "no-chromium");
      process.env.OCELLE_CHROMIUM_PATH = missing;
      const before = await handles();
      await expect(browserCheck(served({}), [])).rejects.toThrow(missing);
      expect(await handles()).toEqual(before);
    },
    slow,
  );
});

describe("--rehearse on the reference copy and the recorded responses (FR-034; research.md R-11)", () => {
  const answers = { "semver@7.7.2": semverAnswer, "lodash@4.17.21": lodashAnswer };
  const installed = (): ReturnType<typeof scripted> => scripted([["npm install", { exitCode: 0, stdout: "", stderr: "" }]]);

  it("the reference copy holds the two reference packages", () => {
    expect(returns(() => parseReference(readFileSync(referenceCopy, "utf8")))).toEqual({
      withProvenance: { name: "semver", version: "7.7.2", repository: "npm/node-semver", commit: "281055e7716ef0415a8826972471331989ede58c", workflow: ".github/workflows/release.yml", ref: "refs/heads/main" },
      withoutProvenance: { name: "lodash", version: "4.17.21" },
    });
  });

  it("refuses a reference without its entries", () => {
    expect(() => parseReference('{"withProvenance":{"name":"semver","version":"7.7.2"}}')).toThrow("withProvenance needs name, version, repository, commit, workflow and ref");
    expect(() => parseReference('{"withProvenance":{"name":"a","version":"1.0.0","repository":"a/b","commit":"c","workflow":"w","ref":"r"}}')).toThrow("withoutProvenance needs name and version");
    expect(() => parseReference("[")).toThrow("not valid JSON");
  });

  it("refuses an empty value, and keeps the JSON error as the cause", () => {
    expect(() => parseReference('{"withProvenance":{"name":"","version":"1.0.0","repository":"a/b","commit":"c","workflow":"w","ref":"r"},"withoutProvenance":{"name":"b","version":"1.0.0"}}')).toThrow(
      "withProvenance needs name, version, repository, commit, workflow and ref",
    );
    const error = (() => {
      try {
        parseReference("[");
        return undefined;
      } catch (thrown) {
        return thrown as Error;
      }
    })();
    expect(error?.cause).toBeInstanceOf(SyntaxError);
  });

  it("gates/release/provenance-reference.json holds exactly the values of the test-side copy (analysis K4)", () => {
    const production = new URL("../release/provenance-reference.json", import.meta.url);
    const text = existsSync(production) ? readFileSync(production, "utf8") : "";
    expect(text === "" ? undefined : JSON.parse(text)).toEqual(JSON.parse(readFileSync(referenceCopy, "utf8")));
  });

  it("all six cases behave: exit 0, each printed with its expected and actual rule", async () => {
    const children = installed();
    const verifier = fakeVerifier(answers);
    const result = await rehearse(reference, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(children.run, fakeBrowser().browser, verifier.verifier));
    expect(result).toEqual({
      exit: 0,
      lines: [
        "rehearse: pass case semver@7.7.2: expected pass, actual pass",
        "rehearse: wrong repository semver@7.7.2: expected repository-mismatch, actual repository-mismatch",
        "rehearse: wrong commit semver@7.7.2: expected commit-mismatch, actual commit-mismatch",
        "rehearse: wrong workflow semver@7.7.2: expected workflow-mismatch, actual workflow-mismatch",
        "rehearse: wrong ref semver@7.7.2: expected ref-mismatch, actual ref-mismatch",
        "rehearse: no provenance lodash@4.17.21: expected attestation-missing, actual attestation-missing",
        "install-check: rehearse: 6 of 6 cases behave",
      ],
      errors: [],
    });
    expect(children.calls.map((call) => call.line)).toEqual(["npm install --ignore-scripts --no-audit --no-fund --no-update-notifier semver@7.7.2 lodash@4.17.21"]);
    expect(verifier.calls).toEqual([`audit ${String(children.calls[0]?.cwd)}`, "attestations semver@7.7.2", "attestations lodash@4.17.21"]);
  });

  it("exit 1 when the package without provenance has one, naming the case that does not behave", async () => {
    const both: Reference = { ...reference, withoutProvenance: { name: "semver", version: "7.7.2" } };
    const result = await rehearse(both, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(installed().run, fakeBrowser().browser, fakeVerifier(answers).verifier));
    expect(result.exit).toBe(1);
    expect(result.lines).toContain("rehearse: no provenance semver@7.7.2: expected attestation-missing, actual pass: does not behave");
    expect(result.lines.at(-1)).toBe("install-check: rehearse: 5 of 6 cases behave");
  });

  it("exit 1 when a signature does not verify, which shows in the actual rules", async () => {
    const result = await rehearse(reference, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(installed().run, fakeBrowser().browser, fakeVerifier(answers, audit("audit-signatures-fail.json")).verifier));
    expect(result.exit).toBe(1);
    expect(result.lines).toContain("rehearse: no provenance lodash@4.17.21: expected attestation-missing, actual signature-invalid, attestation-missing: does not behave");
  });

  it("cannot run when the reference packages do not install", async () => {
    const failing = scripted([["npm install", { exitCode: 1, stdout: "", stderr: "npm error code E404" }]]);
    await expect(rehearse(reference, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(failing.run, fakeBrowser().browser, fakeVerifier(answers).verifier))).rejects.toThrow(
      "rehearse: npm install of semver@7.7.2 and lodash@4.17.21 failed (exit 1: npm error code E404)",
    );
  });

  it("names a failed install by the first line of its stderr, else of its stdout, at most 200 characters, else its exit code alone", async () => {
    const failed = (answer: CommandResult): Promise<unknown> => rehearse(reference, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(scripted([["npm install", answer]]).run, fakeBrowser().browser, fakeVerifier(answers).verifier));
    const message = (detail: string): Error => new Error(`rehearse: npm install of semver@7.7.2 and lodash@4.17.21 failed (${detail})`);
    await expect(failed({ exitCode: 1, stdout: "npm error from stdout\nsecond line", stderr: "" })).rejects.toThrow(message("exit 1: npm error from stdout"));
    await expect(failed({ exitCode: 1, stdout: "out", stderr: " \n " })).rejects.toThrow(message("exit 1: out"));
    await expect(failed({ exitCode: 1, stdout: "", stderr: "\nnpm error code E404\n" })).rejects.toThrow(message("exit 1: npm error code E404"));
    await expect(failed({ exitCode: 7, stdout: "", stderr: "" })).rejects.toThrow(message("exit 7"));
    await expect(failed({ exitCode: 1, stdout: "", stderr: "e".repeat(300) })).rejects.toThrow(message(`exit 1: ${"e".repeat(200)}`));
  });

  it("a signature finding counts only in its own package's cases", async () => {
    const result = await rehearse(reference, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(installed().run, fakeBrowser().browser, fakeVerifier(answers, audit("audit-signatures-fail.json")).verifier));
    expect(result).toEqual({
      exit: 1,
      lines: [
        "rehearse: pass case semver@7.7.2: expected pass, actual pass",
        "rehearse: wrong repository semver@7.7.2: expected repository-mismatch, actual repository-mismatch",
        "rehearse: wrong commit semver@7.7.2: expected commit-mismatch, actual commit-mismatch",
        "rehearse: wrong workflow semver@7.7.2: expected workflow-mismatch, actual workflow-mismatch",
        "rehearse: wrong ref semver@7.7.2: expected ref-mismatch, actual ref-mismatch",
        "rehearse: no provenance lodash@4.17.21: expected attestation-missing, actual signature-invalid, attestation-missing: does not behave",
        "install-check: rehearse: 5 of 6 cases behave",
      ],
      errors: [],
    });
  });

  it("the wrong-commit case plants a commit other than the reference's, also for an all-zero or all-one reference commit", async () => {
    const judged = async (commit: string): Promise<readonly string[]> => {
      const own = { repository: "a/b", commit, workflow: ".github/workflows/release.yml", ref: "refs/heads/main" };
      const synthetic: Reference = { withProvenance: { name: "pkg-a", version: "1.0.0", ...own }, withoutProvenance: { name: "lodash", version: "4.17.21" } };
      const verifier = fakeVerifier({ "pkg-a@1.0.0": { status: 200, body: attestationBody("pkg-a", "1.0.0", own) }, "lodash@4.17.21": lodashAnswer });
      return (await rehearse(synthetic, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(installed().run, fakeBrowser().browser, verifier.verifier))).lines;
    };
    expect(await judged("0".repeat(40))).toContain("rehearse: wrong commit pkg-a@1.0.0: expected commit-mismatch, actual commit-mismatch");
    expect(await judged("1".repeat(40))).toContain("rehearse: wrong commit pkg-a@1.0.0: expected commit-mismatch, actual commit-mismatch");
    expect(await judged("0".repeat(40))).toContain("install-check: rehearse: 6 of 6 cases behave");
    expect(await judged("1".repeat(40))).toContain("install-check: rehearse: 6 of 6 cases behave");
  });

  it("installs the reference packages in a fresh project holding only its manifest", async () => {
    const npm = fakeNpm(() => ({ exitCode: 0, stdout: "", stderr: "" }));
    await rehearse(reference, "https://registry.npmjs.org/", parentEnv(), workDir(), ports(npm.run, fakeBrowser().browser, fakeVerifier(answers).verifier));
    expect(npm.calls.map((call) => [call.line, call.entries])).toEqual([["npm install --ignore-scripts --no-audit --no-fund --no-update-notifier semver@7.7.2 lodash@4.17.21", ["package.json"]]]);
  });
});
