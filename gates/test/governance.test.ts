import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// SC-006 (spec US4, FR-030 to FR-035, research.md R-17): the repository's own licence and governance files. The text
// is read with runs of whitespace collapsed, so a phrase wrapped across lines still counts as the phrase.
const root = new URL("../../", import.meta.url);

/** The file's text, or "" when it does not exist (its absence is asserted separately, by name). */
function raw(path: string): string {
  const url = new URL(path, root);
  return existsSync(url) ? readFileSync(url, "utf8") : "";
}

function text(path: string): string {
  return raw(path).replace(/\s+/g, " ");
}

/** The CODEOWNERS rules: each non-blank, non-comment line split into its pattern and owners. */
function codeowners(): string[][] {
  return raw(".github/CODEOWNERS")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line) => line.split(/\s+/));
}

// SHA-256 of https://www.apache.org/licenses/LICENSE-2.0.txt, byte for byte (11358 bytes).
const apache20 = "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30";

describe("governance files (SC-006)", () => {
  it("has LICENSE, CONTRIBUTING.md, SECURITY.md and THIRD_PARTY_NOTICES at the root under exactly these names", () => {
    const names = readdirSync(root);
    expect(names).toEqual(expect.arrayContaining(["LICENSE", "CONTRIBUTING.md", "SECURITY.md", "THIRD_PARTY_NOTICES"]));
  });

  it("LICENSE is the unmodified Apache License 2.0 text (FR-030)", () => {
    expect(createHash("sha256").update(raw("LICENSE")).digest("hex")).toBe(apache20);
  });

  it("CONTRIBUTING.md states the sign-off rule (FR-031)", () => {
    const contributing = text("CONTRIBUTING.md");
    expect(contributing).toContain("Signed-off-by");
    expect(contributing).toContain("git commit -s");
  });

  it("CONTRIBUTING.md states there is no contributor licence agreement and points to Spec Kit and the constitution (FR-031)", () => {
    const contributing = text("CONTRIBUTING.md");
    expect(contributing).toContain("no contributor licence agreement");
    expect(contributing).toContain("Spec Kit");
    expect(contributing).toContain(".specify/memory/constitution.md");
  });

  it(".github/CODEOWNERS names @MOES-Media as the only owner of every path (FR-035)", () => {
    expect(codeowners()).toEqual([["*", "@MOES-Media"]]);
  });

  // FR-032 as amended by op 023 (#60; operator Q1 (a) and Q3 (a), triage/decisions/023-q1-q3-security-scope.md): the
  // repository is public and private vulnerability reporting is on, so it is the only channel; no owner handle, no
  // "until then" contact and no switch-on at 1.0.0 remain, and no public issue is asked for.
  it("SECURITY.md names GitHub private vulnerability reporting as the only channel, with no owner handle and no later switch-on (FR-032, op 023)", () => {
    const security = text("SECURITY.md");
    expect({
      channel: security.includes("Use GitHub private vulnerability reporting: \"Report a vulnerability\" on the repository's Security tab."),
      noPublicIssue: security.includes("Do not open a public issue"),
      left: ["@MOES-Media", "Until then", "Once the repository is public", "1.0.0"].filter((phrase) => security.toLowerCase().includes(phrase.toLowerCase())),
    }).toEqual({ channel: true, noPublicIssue: true, left: [] });
  });

  it("SECURITY.md promises an acknowledgement within 3 working days and a status update within 10 (FR-032)", () => {
    const security = text("SECURITY.md");
    expect(security).toContain("3 working days");
    expect(security).toContain("10 working days");
  });

  // Since #5 vendored the font (002 FR-014), the notice lists it with its licence beside the file instead of saying
  // that no third-party asset ships; packages/tokens/test/font.test.ts checks the entry against fonts/SOURCE.json.
  it("THIRD_PARTY_NOTICES lists the Schibsted Grotesk font with its SIL OFL 1.1 licence beside the file (FR-033, 002 FR-014)", () => {
    const notices = text("THIRD_PARTY_NOTICES");
    expect(notices).not.toContain("No third-party asset ships");
    expect(notices).toContain("Schibsted Grotesk");
    expect(notices).toContain("SIL Open Font License 1.1");
    expect(notices).toContain("packages/tokens/fonts/SchibstedGrotesk-wght.woff2");
    expect(notices).toContain("packages/tokens/fonts/OFL.txt");
  });

  // 030 US4 (T051; operator decision A1, reviews/analysis/operator-decisions.md; research.md R-11; constitution
  // § Technology, Licence and Supply Chain): the recorded registry responses of the install check's tests are other
  // projects' data that ship in no package. They get the font's treatment: a section of their own in
  // THIRD_PARTY_NOTICES, naming each file with its package, version and permissive licence.
  it("THIRD_PARTY_NOTICES has a section for repository-only assets and names every recorded registry response with its package, version and licence (030 T051)", () => {
    const notices = raw("THIRD_PARTY_NOTICES");
    const dir = "gates/test/fixtures/install-check/registry/";
    const files = readdirSync(new URL(dir, root)).sort();
    const entry = (file: string): { readonly pkg: string; readonly licence: string } | undefined => {
      const at = notices.indexOf(`  ${dir}${file}\n`);
      const block = at === -1 ? "" : notices.slice(at).split("\n").slice(1, 6).join("\n");
      const pkg = /^\s+Package:\s+(.+)$/m.exec(block)?.[1];
      const licence = /^\s+Licence:\s+(.+)$/m.exec(block)?.[1];
      return pkg === undefined || licence === undefined ? undefined : { pkg, licence };
    };
    expect(notices).toMatch(/^Repository-only third-party assets \(shipped in no package\)$/m);
    expect(files).toEqual(expect.arrayContaining(["semver-7.7.2.attestations.json", "lodash-4.17.21.attestations.404.json", "audit-signatures-pass.json", "audit-signatures-fail.json"]));
    expect(files.map(entry)).toEqual(
      files.map(() => ({
        pkg: expect.stringMatching(/^[a-z0-9-]+ \d+\.\d+\.\d+(, [a-z0-9-]+ \d+\.\d+\.\d+)*$/) as unknown,
        licence: expect.stringMatching(/^(MIT|ISC|BSD-2-Clause|BSD-3-Clause|Apache-2\.0)(, (MIT|ISC|BSD-2-Clause|BSD-3-Clause|Apache-2\.0))*$/) as unknown,
      })),
    );
  });
});

// 030 US5 (T059; FR-043, Story 5 scenario 3, data-model.md § Operator step, research.md R-01 (D1), R-15, R-16): the
// release procedure lives in RELEASING.md at the root, linked from CONTRIBUTING.md. It lists the operator-only steps O1
// to O8 in order, each marked operator-only with where, when and how the operator confirms it; names the release's
// settings and checks; states what the agents' GitHub identity is not; gives the D1 bootstrap with no stored token,
// the pre-tag pull request; and names the re-run and `1.0.1` in its failure procedure.
describe("the release procedure, RELEASING.md (030 US5)", () => {
  const releasing = raw("RELEASING.md");
  const flatReleasing = releasing.replace(/\s+/g, " ");
  /** The body of the heading that `heading` matches, up to the next heading of the same or a higher level. */
  const section = (heading: RegExp, level: number): string => {
    const hashes = "#".repeat(level);
    return new RegExp(`^${hashes} ${heading.source}.*\\n([\\s\\S]*?)(?=^#{1,${String(level)}} |(?![\\s\\S]))`, "m").exec(releasing)?.[1] ?? "";
  };
  const steps = ["O1", "O2", "O3", "O4", "O5", "O6", "O7", "O8"];

  it("CONTRIBUTING.md links RELEASING.md", () => {
    expect(raw("CONTRIBUTING.md")).toContain("](RELEASING.md)");
  });

  it("RELEASING.md exists at the root", () => {
    expect(readdirSync(root)).toContain("RELEASING.md");
  });

  it("lists O1 to O8 in this order, each marked operator-only with where, when and how the operator confirms it", () => {
    const listed = [...releasing.matchAll(/^### (O\d)\. /gm)].map((match) => match[1]);
    const marks = ["**Operator only.**", "**Where:**", "**When:**", "**Confirm:**"];
    const unmarked = steps.flatMap((step) => marks.filter((mark) => !section(new RegExp(`${step}\\. `), 3).includes(mark)).map((mark) => `${step} ${mark}`));
    expect({ listed, unmarked }).toEqual({ listed: steps, unmarked: [] });
  });

  it("keeps O1 listed and records it as already done by the operator", () => {
    expect(section(/O1\. /, 3).replace(/\s+/g, " ")).toContain("**Confirm:** Done: the operator claimed the npm org `ocelle` before triage");
  });

  it("names the environment, the workflow, the tag pattern, the new required checks and the Release dry run check", () => {
    const names = ["`npm-publish`", "`release.yml`", "`v*`", "Pack contents", "Release readiness", "Release workflow", "Release dry run"];
    expect(names.filter((name) => !flatReleasing.includes(name))).toEqual([]);
  });

  it("states that the agents' GitHub identity is not the operator's account, not a reviewer of the environment and not on the tag ruleset's bypass list, and O4 and O5 record how the operator confirmed it", () => {
    expect({
      statement: flatReleasing.includes(
        "The GitHub identity agents use is not the operator's account, is not a required reviewer of the `npm-publish` environment and is not on the bypass list of the `v*` tag ruleset.",
      ),
      confirmed: ["O4", "O5"].filter((step) => section(new RegExp(`${step}\\. `), 3).replace(/\s+/g, " ").includes("the agents' GitHub identity")),
    }).toEqual({ statement: true, confirmed: ["O4", "O5"] });
  });

  it("gives the D1 bootstrap from an interactive npm login, with no stored publish token", () => {
    const fragments = ["`0.0.0-bootstrap.0`", "--tag bootstrap", "npm login", "npm logout", "within 2 days"];
    expect({
      missing: fragments.filter((fragment) => !flatReleasing.includes(fragment)),
      stored: ["NPM_TOKEN", "NODE_AUTH_TOKEN"].filter((name) => releasing.includes(name)),
    }).toEqual({ missing: [], stored: [] });
  });

  it("gives the pre-tag pull request: the release date, an empty Unreleased, the first-release base and a green Release dry run", () => {
    const pretag = section(/Pre-tag pull request/, 2).replace(/\s+/g, " ");
    const fragments = ["`gates/release/first-release-base`", "\"Unreleased\"", "**Release dry run**"];
    expect({ section: pretag !== "", missing: fragments.filter((fragment) => !pretag.includes(fragment)) }).toEqual({ section: true, missing: [] });
  });

  it("names \"Re-run failed jobs\" and `1.0.1` in its failure procedure, with the version-bump pull request's files", () => {
    const failure = section(/Failure procedure/, 2).replace(/\s+/g, " ");
    const fragments = ["\"Re-run failed jobs\"", "`1.0.1`", "`pnpm-lock.yaml`", "`storybook/package.json`"];
    expect({ section: failure !== "", missing: fragments.filter((fragment) => !failure.includes(fragment)) }).toEqual({ section: true, missing: [] });
  });
});
