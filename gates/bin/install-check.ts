// The install check's process boundary (030 FR-030 to FR-034; research.md R-11, R-12; contracts/install-check.md):
// `node gates/bin/install-check.ts` with `--version`, `--repository`, `--commit`, `--workflow`, `--ref`,
// `--registry`, `--from-tarballs`, `--rehearse` and `--timeout`. Not a merge gate (no gates.json entry); the release
// workflows run it, and the operator may. The decisions are gates/lib/install-check.ts; this entry gives them their
// ports: child processes through gates/lib/spawn.ts (with the allow-list environment the library builds), Chromium
// through Playwright on a 127.0.0.1 server whose every response carries the constitution's strict policy plus
// `font-src 'self'` (the pattern of packages/elements/test/browser/serve.ts, reimplemented here because a gate does
// not import package test code), the signature adapter (`npm audit signatures --json` in the installed project, and the
// registry's attestations endpoint), and the wall clock. The browser adapter is tested in process with real Chromium
// (gates/test/install-check.test.ts); the entry by gates/test/integration/install-check.test.ts.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright";
import { main } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { installCheck, pageHtml, parseOptions, parseReference, rehearse } from "../lib/install-check.ts";
import type { BrowserReport, CheckResult, Ports, Violation } from "../lib/install-check.ts";
import { runTool } from "../lib/spawn.ts";

/** The page's policy: the constitution's strict policy plus `font-src 'self'` for the tokens' font (spec FR-030). */
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'";

/** The page's path on the server. */
const pagePath = "install-check.html";

const types: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

/**
 * Loads the page of `pageHtml(assets)` in Chromium, served from 127.0.0.1 with the installed `@ocelle/` packages of
 * `root` (a node_modules directory) and nothing else, every response under the strict policy. Every request off the
 * page's origin is recorded and aborted; every CSP violation is recorded with its directive, blocked resource and source
 * file; then whether ocelle-button is defined. `OCELLE_CHROMIUM_PATH` overrides the executable, as in the test suites.
 */
export async function browserCheck(root: string, assets: readonly string[]): Promise<BrowserReport> {
  const page = pageHtml(assets);
  const server = createServer((request, response) => {
    const path = normalize(new URL(request.url ?? "/", "http://localhost").pathname).replace(/^[/\\]+/, "");
    const headers = { "Content-Security-Policy": policy };
    if (path === pagePath) {
      response.writeHead(200, { ...headers, "Content-Type": types[".html"] }).end(page);
      return;
    }
    let body: Buffer;
    try {
      if (!path.startsWith("@ocelle/")) throw new Error("outside the served packages");
      body = readFileSync(join(root, path));
    } catch {
      response.writeHead(404, headers).end();
      return;
    }
    response.writeHead(200, { ...headers, "Content-Type": types[extname(path)] ?? "application/octet-stream" }).end(body);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  const executablePath = process.env.OCELLE_CHROMIUM_PATH;
  const browser = await chromium.launch(executablePath === undefined || executablePath === "" ? {} : { executablePath });
  try {
    const context = await browser.newContext();
    const opened = await context.newPage();
    const requests: string[] = [];
    const offOrigin = (url: string): boolean => !url.startsWith(`${origin}/`);
    opened.on("request", (request) => {
      const url = request.url();
      if (offOrigin(url) && !requests.includes(url)) requests.push(url);
    });
    await opened.route("**/*", async (route) => {
      await (offOrigin(route.request().url()) ? route.abort() : route.continue());
    });
    await opened.addInitScript(() => {
      const list: { directive: string; blocked: string; source: string }[] = [];
      Object.defineProperty(window, "__ocelleInstallCheck", { value: list });
      document.addEventListener("securitypolicyviolation", (event) => {
        list.push({ directive: event.violatedDirective, blocked: event.blockedURI, source: event.sourceFile });
      });
    });
    await opened.goto(`${origin}/${pagePath}`, { waitUntil: "networkidle" });
    const violations = await opened.evaluate(() => [...((window as unknown as { __ocelleInstallCheck: Violation[] }).__ocelleInstallCheck)]);
    const defined = await opened.evaluate(() => customElements.get("ocelle-button") !== undefined);
    return { defined, violations, requests };
  } finally {
    await browser.close();
    await new Promise<void>((done) => {
      server.close(() => {
        done();
      });
    });
  }
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
export function realPorts(registry: string): Ports {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const run: Ports["run"] = async (command, args, cwd, env) => {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
    const ran = await runTool(command, args, cwd, env);
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
    return { exitCode: ran.exitCode ?? 1, stdout: ran.stdout, stderr: ran.stderr };
  };
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  return {
    run,
    browser: browserCheck,
    verifier: {
      // Stryker disable next-line all: process boundary (npm audit signatures needs the public registry and Sigstore's TUF CDN); proven by install-check --rehearse in the release dry run
      audit: (project, env) => run("npm", ["audit", "signatures", "--json"], project, env),
      // Stryker disable next-line all: process boundary (the public registry's attestations endpoint); proven by install-check --rehearse in the release dry run
      attestations: async (name, version) => {
        // Stryker disable next-line all: process boundary (the public registry's attestations endpoint); proven by install-check --rehearse in the release dry run
        const response = await fetch(`${registry}-/npm/v1/attestations/${name.replace("/", "%2f")}@${version}`);
        // Stryker disable next-line all: process boundary (the public registry's attestations endpoint); proven by install-check --rehearse in the release dry run
        return { status: response.status, body: await response.text() };
      },
    },
    clock: {
      // Stryker disable next-line all: process boundary, the wall clock; the retry schedule is tested with an injected clock in gates/test/install-check.test.ts
      now: () => Date.now(),
      // Stryker disable next-line all: process boundary, the wall clock; the retry schedule is tested with an injected clock in gates/test/install-check.test.ts
      sleep: (milliseconds) => new Promise((done) => setTimeout(done, milliseconds)),
    },
  };
}

/** gates/release/provenance-reference.json, which `--rehearse` reads. */
const referencePath = new URL("../release/provenance-reference.json", import.meta.url);

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "exits 2 naming the missing value of a registry run"
export async function run(argv: readonly string[], io: Io): Promise<number> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "exits 2 naming the missing value of a registry run"
  const options = parseOptions(argv);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const work = mkdtempSync(join(tmpdir(), "ocelle-install-check-"));
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const ports = realPorts(options.registry);
  let outcome: CheckResult;
  try {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
    outcome = options.mode === "rehearse" ? await rehearse(parseReference(readFileSync(referencePath, "utf8")), options.registry, io.env, work, ports) : await installCheck(options.mode === "tarballs" ? { ...options, dir: resolve(io.cwd, options.dir) } : options, io.env, work, ports);
  } finally {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
    rmSync(work, { recursive: true, force: true });
  }
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export"
  for (const line of outcome.lines) io.out(line);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export"
  for (const line of outcome.errors) io.err(line);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export"
  return outcome.exit;
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
if (import.meta.main) await main(run);
