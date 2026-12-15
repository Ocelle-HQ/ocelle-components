import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { composeTestHelperOverlay } from "../lib/story-test-overlay.ts";
import type { TestHelperDeclaration, TestHelperOverlayIdentity } from "../lib/story-test-overlay.ts";
import type { AssertionSource } from "../lib/test-evidence.ts";

const before = 'expect("before".length).toBe(6);';
const within = 'expect("legacy".length).toBe(6);';
const between = 'expect(bridge()).toBe("bridge");';
const after = 'expect(tail()).toBe("tail");';
const bridgeHeader = "function bridge(): string {";
const bridgeEnding = `  return value;
}
${between}`;

const sources = {
  producer: `${before}

${bridgeHeader}
  ${within}
  const value = "old bridge";
${bridgeEnding}

function tail(): string {
  return "old tail";
}
${after}
`,
  candidate: `${before}

${bridgeHeader}
  return "new bridge";
}
${between}

function tail(): string {
  const first = "new";
  const second = "tail";
  return first + " " + second;
}
${after}
// Retain the candidate comment.
`,
  effective: `${before}

${bridgeHeader}
  ${within}
  const value = "old bridge";
${bridgeEnding}

function tail(): string {
  return "old tail";
}
${after}
// Retain the candidate comment.
`,
};

const outsideAssertions = [
  { text: before, occurrence: 1, line: 1 },
  { text: between, occurrence: 1, line: 8 },
  { text: after, occurrence: 1, line: 13 },
] as const satisfies readonly AssertionSource[];
const changedLines = [
  { start: 1, end: 1 },
  { start: 3, end: 3 },
  { start: 4, end: 9 },
  { start: 11, end: 13 },
];

type Compose = (
  assertions: readonly AssertionSource[],
  overrides?: Partial<TestHelperDeclaration>,
) => ReturnType<typeof composeTestHelperOverlay>;

function withCommittedComposer(
  { producer: original, candidate, effective }: typeof sources,
  check: (compose: Compose, identity: TestHelperOverlayIdentity) => void,
): void {
  const repository = mkdtempSync(join(tmpdir(), "story-helper-compose-"));
  const path = "composition.test.ts";
  const git = (args: readonly string[], input?: string) =>
    execFileSync("git", ["-c", "user.name=Replay fixture", "-c", "user.email=replay-fixture@example.com",
      "-c", "commit.gpgsign=false", ...args], { cwd: repository, encoding: "utf8", input });
  const commit = (contents: string, message: string) => {
    writeFileSync(join(repository, path), contents);
    git(["add", "--", path]);
    git(["commit", "--quiet", "-s", "-m", message]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  try {
    git(["init", "--quiet"]);
    const producer = commit(original, "record the historical test");
    const final = commit(candidate, "record the candidate test");
    const declaration = {
      label: "phase", path, helpers: ["bridge", "tail"],
      producerBlob: git(["rev-parse", `${producer}:${path}`]).trim(),
      finalBlob: git(["rev-parse", `${final}:${path}`]).trim(),
      effectiveBlob: git(["hash-object", "--stdin"], effective).trim(),
    };
    check((assertions, overrides) => composeTestHelperOverlay(ts, { ...declaration, ...overrides }, producer, final, git, assertions, changedLines),
      { ...declaration, producer });
  } finally {
    rmSync(repository, { force: true, recursive: true });
  }
}

describe("historical helper assertion ranges", () => {
  it("retains ordered assertions through longer and shorter helper body replacements", () => {
    withCommittedComposer(sources, (compose, identity) => {
      const actual = compose(outsideAssertions);
      expect(actual).toEqual({
        overlay: { ...identity, contents: sources.effective },
        changedLines: [{ start: 1, end: 1 }, { start: 8, end: 9 }, { start: 13, end: 13 }],
      });
      const lines = actual.overlay.contents.split("\n");
      expect([lines[0], lines[7], lines[12]]).toEqual([before, between, after]);
    });
  });

  it("composes both bodies in source order when the declaration lists them in reverse", () => {
    withCommittedComposer(sources, (compose, identity) => {
      const helpers = ["tail", "bridge"];
      expect(compose(outsideAssertions, { helpers })).toEqual({
        overlay: { ...identity, helpers, contents: sources.effective },
        changedLines: [{ start: 1, end: 1 }, { start: 8, end: 9 }, { start: 13, end: 13 }],
      });
    });
  });

  it("refuses a destination that is not a runnable test path", () => {
    withCommittedComposer(sources, (compose) => {
      expect(() => compose(outsideAssertions, { path: "composition.ts" }))
        .toThrow(new Error("expected a literal repository-relative runnable TypeScript test path"));
    });
  });

  it("refuses a repeated helper before composing either body", () => {
    withCommittedComposer(sources, (compose) => {
      expect(() => compose(outsideAssertions, { helpers: ["bridge", "bridge"] }))
        .toThrow(new Error("duplicate test helper name"));
    });
  });

  it.each(["producerBlob", "finalBlob", "effectiveBlob"] as const)("refuses an incompatible %s identity", (field) => {
    withCommittedComposer(sources, (compose, identity) => {
      const blob = field === "effectiveBlob" ? `${identity.effectiveBlob}${"0".repeat(24)}` : identity.effectiveBlob;
      expect(() => compose(outsideAssertions, { [field]: blob }))
        .toThrow(new Error("historical or final test blob does not match the declaration"));
    });
  });

  it("refuses a same-width blob that does not identify the composed test bytes", () => {
    withCommittedComposer(sources, (compose, { finalBlob }) => {
      expect(() => compose(outsideAssertions, { effectiveBlob: finalBlob }))
        .toThrow(new Error("effective test blob does not match the declaration"));
    });
  });

  it("refuses a recorded assertion within a body while retaining the surrounding identities", () => {
    withCommittedComposer(sources, (compose) => {
      const inside = { text: within, occurrence: 1, line: 4 };
      const [first, ...later] = outsideAssertions;
      expect(compose(outsideAssertions).overlay.contents).toBe(sources.effective);
      expect(() => compose([first, inside, ...later])).toThrow("helper bridge intersects recorded assertion source");
      expect(() => compose([first, { ...inside, line: 5 }, ...later]))
        .toThrow("recorded assertion source differs from the producer test blob");
    });
  });

  it("refuses recorded assertion text repeated within an indented legacy body", () => {
    const repeated = {
      producer: sources.producer.replace(between, within),
      candidate: sources.candidate.replace(between, within),
      effective: sources.effective.replace(between, within),
    };
    const assertions = [outsideAssertions[0], { text: within, occurrence: 2, line: 8 }, outsideAssertions[2]];
    withCommittedComposer(repeated, (compose) => {
      expect(() => compose(assertions)).toThrow("helper bridge intersects recorded assertion source");
    });
  });

  it("includes the opening line even when the assertion source also contains the declaration", () => {
    const text = `${bridgeHeader} ${within}`;
    const opening = {
      ...sources,
      producer: sources.producer.replace(bridgeHeader, text),
      effective: sources.effective.replace(bridgeHeader, text),
    };
    withCommittedComposer(opening, (compose) => {
      expect(() => compose([...outsideAssertions, { text, occurrence: 1, line: 3 }]))
        .toThrow("helper bridge intersects recorded assertion source");
    });
  });

  it("includes the closing line even when the assertion source extends past the body", () => {
    const text = `} ${within}`;
    const closing = { ...sources, producer: sources.producer.replace(bridgeEnding, `  return value;\n${text}\n${between}`) };
    withCommittedComposer(closing, (compose) => {
      expect(() => compose([...outsideAssertions, { text, occurrence: 1, line: 7 }]))
        .toThrow("helper bridge intersects recorded assertion source");
    });
  });
});
