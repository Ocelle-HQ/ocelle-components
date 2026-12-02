// The install check's test fixtures (030 US4, T050; contracts/install-check.md § Tests): fixture packages of
// @ocelle/tokens, @ocelle/styles and @ocelle/elements written as gzipped tarballs at run time (a minimal ustar writer,
// no dependency), a stub registry (a Node `http` server that serves their packuments and tarballs, advertises no
// `dist.attestations` and records every request), the recorded real registry responses of
// fixtures/install-check/registry/ (third-party assets, THIRD_PARTY_NOTICES), and fakes of the check's ports.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import type { AttestationAnswer, BrowserReport, Clock, CommandResult, Expected, Ports, Verifier } from "../lib/install-check.ts";
import { runTool } from "../lib/spawn.ts";

/** The files of one package, by path below `package/`. */
export type Files = Readonly<Record<string, string>>;

/** The three fixture packages. */
export interface Fixture {
  readonly tokens: Files;
  readonly styles: Files;
  readonly elements: Files;
}

/** The package names of a fixture's keys. */
export const names: Readonly<Record<keyof Fixture, string>> = { tokens: "@ocelle/tokens", styles: "@ocelle/styles", elements: "@ocelle/elements" };

/** A gzipped ustar tarball holding `files` under `package/`, as npm packs one. */
export function tarball(files: Files): Buffer {
  const blocks: Buffer[] = [];
  for (const [path, text] of Object.entries(files)) {
    const data = Buffer.from(text);
    const header = Buffer.alloc(512);
    header.write(`package/${path}`, 0, 100);
    header.write("0000644\0", 100);
    header.write("0000000\0", 108);
    header.write("0000000\0", 116);
    header.write(`${data.length.toString(8).padStart(11, "0")}\0`, 124);
    header.write("00000000000\0", 136);
    header.write("        ", 148);
    header.write("0", 156);
    header.write("ustar\0", 257);
    header.write("00", 263);
    const sum = header.reduce((total, byte) => total + byte, 0);
    header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
    blocks.push(header, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks));
}

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

/** The browser build of a good fixture: it defines ocelle-button and does nothing else. */
export const defineButton = 'customElements.define("ocelle-button", class extends HTMLElement {});\n';

/** A browser build that adds an inline style element (a `style-src` violation) before defining ocelle-button. */
export const inlineStyle = 'const sheet = document.createElement("style");\nsheet.textContent = "p { margin: 0; }";\ndocument.head.append(sheet);\n' + defineButton;

/** A browser build that loads a remote image (a request off the page's origin) before defining ocelle-button. */
export const remoteLoad = 'const probe = new Image();\nprobe.src = "https://example.invalid/pixel.png";\n' + defineButton;

/** Three good fixture packages at `version`, each peer declared as `^<version>`. */
export function fixture(version = "1.0.0"): Fixture {
  const peer = { "@ocelle/tokens": `^${version}` };
  return {
    tokens: {
      "package.json": json({ name: "@ocelle/tokens", version, type: "module", exports: { ".": "./dist/index.js", "./tokens.css": "./dist/tokens.css" } }),
      "dist/index.js": "export const tokens = Object.freeze({});\n",
      "dist/tokens.css": ":root { --ocelle-space-1: 4px; }\n",
    },
    styles: {
      "package.json": json({ name: "@ocelle/styles", version, type: "module", exports: { ".": "./dist/index.js", "./base.css": "./dist/base.css" }, peerDependencies: peer }),
      "dist/index.js": "export {};\n",
      "dist/base.css": "body { margin: 0; }\n",
    },
    elements: {
      "package.json": json({
        name: "@ocelle/elements",
        version,
        type: "module",
        exports: { ".": "./dist/index.js", "./browser.js": "./dist/browser/ocelle-elements.js" },
        customElements: "custom-elements.json",
        peerDependencies: peer,
      }),
      "dist/index.js": "export {};\n",
      "dist/browser/ocelle-elements.js": defineButton,
      "custom-elements.json": json({ schemaVersion: "1.0.0", modules: [] }),
    },
  };
}

/** A package's manifest with some fields replaced (a field set to undefined is dropped). */
export function withManifest(files: Files, change: Readonly<Record<string, unknown>>): Files {
  const manifest = { ...(JSON.parse(String(files["package.json"])) as Record<string, unknown>), ...change };
  return { ...files, "package.json": json(manifest) };
}

/** A package's files without one path. */
export function without(files: Files, path: string): Files {
  return Object.fromEntries(Object.entries(files).filter(([key]) => key !== path));
}

function versionOf(files: Files): string {
  return String((JSON.parse(String(files["package.json"])) as { version: unknown }).version);
}

/** Writes the fixture's tarballs into `dir` under pnpm pack's names (`ocelle-<dir>-<version>.tgz`). */
export function writeTarballs(dir: string, packages: Fixture): void {
  for (const key of ["tokens", "styles", "elements"] as const) writeFileSync(join(dir, `ocelle-${key}-${versionOf(packages[key])}.tgz`), tarball(packages[key]));
}

/** A running stub registry. */
export interface Stub {
  /** `http://127.0.0.1:<port>/`. */
  readonly url: string;
  /** Every request's path, in order. */
  readonly requests: string[];
  readonly close: () => Promise<void>;
}

/**
 * A stub registry: for each package of `packages`, its packument at `/<name>` (npm escapes the scope's slash) with the
 * one version, `dist.tarball`, `dist.integrity` and `dist.shasum` and no `dist.attestations`, and its tarball at
 * `/tarballs/<file>` (answered `tarballStatus` instead when set); 404 for everything else, all of it with no
 * packages.
 */
export async function stubRegistry(packages: Fixture | undefined, options: { readonly tarballStatus?: number } = {}): Promise<Stub> {
  const requests: string[] = [];
  const served = new Map<string, { readonly packument: (url: string) => string; readonly file: string; readonly bytes: Buffer }>();
  for (const key of ["tokens", "styles", "elements"] as const) {
    const files = packages?.[key];
    if (files === undefined) continue;
    const bytes = tarball(files);
    const manifest = JSON.parse(String(files["package.json"])) as Record<string, unknown>;
    const version = String(manifest.version);
    const file = `ocelle-${key}-${version}.tgz`;
    const dist = (url: string): Record<string, string> => ({
      tarball: `${url}tarballs/${file}`,
      integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
      shasum: createHash("sha1").update(bytes).digest("hex"),
    });
    served.set(names[key], { file, bytes, packument: (url) => JSON.stringify({ name: names[key], "dist-tags": { latest: version }, versions: { [version]: { ...manifest, dist: dist(url) } } }) });
  }
  let url = "";
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    requests.push(path);
    const entry = served.get(path.slice(1));
    if (entry !== undefined) {
      response.writeHead(200, { "Content-Type": "application/json" }).end(entry.packument(url));
      return;
    }
    const byFile = [...served.values()].find((one) => path === `/tarballs/${one.file}`);
    if (byFile !== undefined && options.tarballStatus === undefined) {
      response.writeHead(200, { "Content-Type": "application/octet-stream" }).end(byFile.bytes);
      return;
    }
    response.writeHead(byFile === undefined ? 404 : (options.tarballStatus ?? 404), { "Content-Type": "application/json" }).end('{"error":"Not found"}');
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/`;
  return {
    url,
    requests,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      }),
  };
}

const registryDir = new URL("./fixtures/install-check/registry/", import.meta.url);

/** A recorded registry response of fixtures/install-check/registry/, as text. */
export function recorded(file: string): string {
  return readFileSync(new URL(file, registryDir), "utf8");
}

/** The test-side copy of the provenance reference (analysis K4). */
export const referenceCopy = new URL("./fixtures/install-check/provenance-reference.json", import.meta.url);

/** A recorded `npm audit signatures --json` run: its output and the exit code npm gave it. */
export function audit(file: "audit-signatures-pass.json" | "audit-signatures-fail.json"): CommandResult {
  return { exitCode: file === "audit-signatures-pass.json" ? 0 : 1, stdout: recorded(file), stderr: "" };
}

/** The attestations body of a SLSA provenance v1 statement naming `expected` for `pkg:npm/<name>@<version>` (purl-escaped scope). */
export function attestationBody(name: string, version: string, expected: Expected): string {
  const statement = {
    _type: "https://in-toto.io/Statement/v1",
    subject: [{ name: `pkg:npm/${name.replace(/^@/, "%40")}@${version}`, digest: { sha512: "0".repeat(128) } }],
    predicateType: "https://slsa.dev/provenance/v1",
    predicate: {
      buildDefinition: {
        buildType: "https://slsa-framework.github.io/github-actions-buildtypes/workflow/v1",
        externalParameters: { workflow: { ref: expected.ref, repository: `https://github.com/${expected.repository}`, path: expected.workflow } },
        resolvedDependencies: [{ uri: `git+https://github.com/${expected.repository}@${expected.ref}`, digest: { gitCommit: expected.commit } }],
      },
    },
  };
  const payload = Buffer.from(JSON.stringify(statement)).toString("base64");
  return JSON.stringify({ attestations: [{ predicateType: "https://slsa.dev/provenance/v1", bundle: { dsseEnvelope: { payload, payloadType: "application/vnd.in-toto+json" } } }] });
}

/** A fake verifier: the audit answer, and per `<name>@<version>` the attestations answer (404 when absent); calls recorded. */
export function fakeVerifier(answers: Readonly<Record<string, AttestationAnswer>>, auditAnswer: CommandResult = audit("audit-signatures-pass.json")): { readonly verifier: Verifier; readonly calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    verifier: {
      audit: (project) => {
        calls.push(`audit ${project}`);
        return Promise.resolve(auditAnswer);
      },
      attestations: (name, version) => {
        calls.push(`attestations ${name}@${version}`);
        return Promise.resolve(answers[`${name}@${version}`] ?? { status: 404, body: '{"error":"Not found"}' });
      },
    },
  };
}

/** What a clean page reports. */
export const cleanPage: BrowserReport = { defined: true, violations: [], requests: [] };

/** A fake browser: answers `report` and records each call's root and assets. */
export function fakeBrowser(report: BrowserReport = cleanPage): { readonly browser: Ports["browser"]; readonly calls: { readonly root: string; readonly assets: readonly string[] }[] } {
  const calls: { readonly root: string; readonly assets: readonly string[] }[] = [];
  return {
    calls,
    browser: (root, assets) => {
      calls.push({ root, assets });
      return Promise.resolve(report);
    },
  };
}

/** A fake clock: sleeping moves the time on, and every sleep is recorded. */
export function fakeClock(): Clock & { readonly sleeps: number[] } {
  let time = 1_000_000;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => time,
    sleep: (milliseconds) => {
      sleeps.push(milliseconds);
      time += milliseconds;
      return Promise.resolve();
    },
  };
}

/** One child process the check started: the command line, its working directory and its environment. */
export interface Call {
  readonly line: string;
  readonly cwd: string;
  readonly env: Readonly<Record<string, string>>;
}

/** Real child processes (gates/lib/spawn.ts), each call recorded. */
export function spawned(): { readonly run: Ports["run"]; readonly calls: Call[] } {
  const calls: Call[] = [];
  return {
    calls,
    run: async (command, args, cwd, env) => {
      calls.push({ line: [command, ...args].join(" "), cwd, env });
      const result = await runTool(command, args, cwd, env);
      return { exitCode: result.exitCode ?? 1, stdout: result.stdout, stderr: result.stderr };
    },
  };
}

/** Fake child processes: each call recorded and answered by the first rule whose prefix its command line starts with. */
export function scripted(rules: readonly (readonly [string, CommandResult | (() => CommandResult)])[]): { readonly run: Ports["run"]; readonly calls: Call[] } {
  const calls: Call[] = [];
  return {
    calls,
    run: (command, args, cwd, env) => {
      const line = [command, ...args].join(" ");
      calls.push({ line, cwd, env });
      const rule = rules.find(([prefix]) => line.startsWith(prefix));
      const answer = rule?.[1] ?? { exitCode: 127, stdout: "", stderr: `no scripted answer for ${line}` };
      return Promise.resolve(typeof answer === "function" ? answer() : answer);
    },
  };
}
