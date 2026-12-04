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
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright";
import { main } from "../lib/cli.ts";
import type { Io } from "../lib/cli.ts";
import { installCheck, pageHtml, parseOptions, parseReference, rehearse } from "../lib/install-check.ts";
import type { BrowserReport, CheckResult, Ports, Violation } from "../lib/install-check.ts";
import { runTool } from "../lib/spawn.ts";

/** The page's policy: the constitution's strict policy plus `font-src 'self'` for the tokens' font (spec FR-030). */
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'";

/** The page's path on the server. */
// Stryker disable next-line StringLiteral: equivalent, the server answers the page at this path and the browser opens this same path, so any name loads the page
const pagePath = "install-check.html";

/** The host the server listens on and the page's origin names. */
const host = "127.0.0.1";

/** The Content-Type of each kind of file the page loads. */
const types: Readonly<Record<string, string>> = {
  // Stryker disable next-line StringLiteral: equivalent in Chromium, which sniffs a response with an empty Content-Type and finds the page's HTML
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  // Stryker disable next-line StringLiteral: equivalent in Chromium, which applies a stylesheet whose response has an empty Content-Type as it does text/css; covered by gates/test/install-check.test.ts "the token and base stylesheets apply before the browser build runs"
  ".css": "text/css; charset=utf-8",
  // Stryker disable next-line StringLiteral: equivalent in Chromium, which loads a font whatever its Content-Type
  ".woff2": "font/woff2",
};

/**
 * The files the browser server may answer, built once when it starts: each request path (`@ocelle/<package>/<file>`,
 * `/`-separated, as the normalised URL path without its leading /) mapped to the real path of a regular file whose real
 * path lies inside the real `<root>/@ocelle/`. A symlink that leads out, a dangling symlink and a symlink loop are left
 * out, so a request is answered by a lookup in this map only and no request path reaches the filesystem
 * (contracts/install-check.md, Steps; research.md R-11; operator rounds reviews/phase-4/round-4.md O4-01 and
 * round-6.md O6-01).
 */
export function servedFiles(root: string): Map<string, string> {
  const files = new Map<string, string>();
  // A root without @ocelle/, or none at all, serves nothing.
  if (!existsSync(join(root, "@ocelle"))) return files;
  const base = join(realpathSync(root), "@ocelle");
  // `chain` holds the real directories below base down to `dir`, so a directory symlink back into one is not walked again.
  const walk = (dir: string, key: string, chain: ReadonlySet<string>): void => {
    for (const name of readdirSync(dir)) {
      const entry = join(dir, name);
      if (!existsSync(entry)) continue;
      const real = realpathSync(entry);
      if (!real.startsWith(`${base}${sep}`)) continue;
      const stats = statSync(real);
      if (stats.isFile()) files.set(`${key}/${name}`, real);
      else if (stats.isDirectory() && !chain.has(real)) walk(real, `${key}/${name}`, new Set([...chain, real]));
    }
  };
  walk(base, "@ocelle", new Set<string>());
  return files;
}

/**
 * Loads the page of `pageHtml(assets)` in Chromium, served from 127.0.0.1 with the installed `@ocelle/` packages of
 * `root` (a node_modules directory) and nothing else, every response under the strict policy. Every request off the
 * page's origin is recorded and aborted; every CSP violation is recorded with its directive, blocked resource and source
 * file; then whether ocelle-button is defined. `OCELLE_CHROMIUM_PATH` overrides the executable, as in the test suites
 * (Playwright launches its own Chromium for an empty value). Chromium and the server are closed before it returns.
 */
export async function browserCheck(root: string, assets: readonly string[]): Promise<BrowserReport> {
  const page = pageHtml(assets);
  const files = servedFiles(root);
  const server = createServer((request, response) => {
    // A URL's pathname starts with one /, which normalize() keeps single.
    const path = normalize(new URL(String(request.url), "http://localhost").pathname).slice(1);
    const headers = { "Content-Security-Policy": policy };
    const file = files.get(path);
    if (path === pagePath) response.writeHead(200, { ...headers, "Content-Type": types[".html"] }).end(page);
    else if (file === undefined) response.writeHead(404, headers).end();
    else response.writeHead(200, { ...headers, "Content-Type": types[extname(path)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(0, host, done));
  const origin = `http://${host}:${String((server.address() as AddressInfo).port)}`;
  try {
    const browser = await chromium.launch({ executablePath: process.env.OCELLE_CHROMIUM_PATH ?? "" });
    try {
      const context = await browser.newContext();
      const opened = await context.newPage();
      const requests: string[] = [];
      const offOrigin = (url: string): boolean => !url.startsWith(`${origin}/`);
      opened.on("request", (request) => {
        const url = request.url();
        if (offOrigin(url) && !requests.includes(url)) requests.push(url);
      });
      // Stryker disable next-line StringLiteral: equivalent, Playwright (1.64.1, urlMatches) matches every URL for an empty pattern as it does for "**/*", so the route still sees every request
      await opened.route("**/*", async (route) => {
        await (offOrigin(route.request().url()) ? route.abort() : route.continue());
      });
      // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "csp-violation for a browser build that adds an inline style" and "a good browser build defines ocelle-button with no violation and no request off the origin"
      await opened.addInitScript(() => {
        // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "csp-violation for a browser build that adds an inline style" and "a good browser build defines ocelle-button with no violation and no request off the origin"
        const list: { directive: string; blocked: string; source: string }[] = [];
        // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "csp-violation for a browser build that adds an inline style" and "a good browser build defines ocelle-button with no violation and no request off the origin"
        Object.defineProperty(window, "__ocelleInstallCheck", { value: list });
        // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "csp-violation for a browser build that adds an inline style" and "a good browser build defines ocelle-button with no violation and no request off the origin"
        document.addEventListener("securitypolicyviolation", (event) => {
          // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "csp-violation for a browser build that adds an inline style" and "a good browser build defines ocelle-button with no violation and no request off the origin"
          list.push({ directive: event.violatedDirective, blocked: event.blockedURI, source: event.sourceFile });
        });
      });
      await opened.goto(`${origin}/${pagePath}`, { waitUntil: "networkidle" });
      // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "csp-violation for a browser build that adds an inline style"
      const violations = await opened.evaluate(() => [...((window as unknown as { __ocelleInstallCheck: Violation[] }).__ocelleInstallCheck)]);
      // Stryker disable next-line all: process boundary, run in the page by Chromium, where Stryker's instrumentation does not exist; covered by gates/test/install-check.test.ts "element-undefined for a browser build that defines nothing" and "a good browser build defines ocelle-button with no violation and no request off the origin"
      const defined = await opened.evaluate(() => customElements.get("ocelle-button") !== undefined);
      return { defined, violations, requests };
    } finally {
      await browser.close();
    }
  } finally {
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
// Stryker disable next-line all: process boundary (--rehearse needs the public registry and Sigstore's TUF CDN); proven by install-check --rehearse in the release dry run
const referencePath = new URL("../release/provenance-reference.json", import.meta.url);

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "exits 2 naming the missing value of a registry run"
export async function run(argv: readonly string[], io: Io): Promise<number> {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "exits 2 naming the missing value of a registry run"
  const options = parseOptions(argv);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const work = mkdtempSync(join(tmpdir(), "ocelle-install-check-"));
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const ports = realPorts(options.registry);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const check = async (): Promise<CheckResult> => (options.mode === "rehearse" ? rehearse(parseReference(readFileSync(referencePath, "utf8")), options.registry, io.env, work, ports) : installCheck(options.mode === "tarballs" ? { ...options, dir: resolve(io.cwd, options.dir) } : options, io.env, work, ports));
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
  const outcome = await check().finally(() => {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
    rmSync(work, { recursive: true, force: true });
  });
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export"
  for (const line of outcome.lines) io.out(line);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export"
  for (const line of outcome.errors) io.err(line);
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 1 with the finding line on a tarball that lacks a declared export"
  return outcome.exit;
}

// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/install-check.test.ts "--from-tarballs exits 0 on good tarballs with the one summary line"
if (import.meta.main) await main(run);
