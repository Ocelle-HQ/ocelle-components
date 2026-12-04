import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { baseEnv, cleanUp, repo, tempDir } from "./workspace.ts";

const knowledge = "knowledge/speckit-flows";
const runs = `${knowledge}/runs`;
const index = `${runs}/index.md`;
const mission = { feature: "specs/099-sample-mission", summary: "099-sample-mission.md" };
const op = { feature: "ops/099-sample-op", summary: "op-099-sample-op.md" };
const review = "reviews/phase-1/round-1.md";
const reviewContents = "---\nverdict: approved\n---\n\n# Reviewed phase\n";
const authorName = "Run Summary Fixture";
const authorEmail = "run-summary-fixture@example.com";

function fixtureEnv(): Record<string, string> {
  return {
    ...baseEnv(),
    GIT_AUTHOR_NAME: authorName,
    GIT_AUTHOR_EMAIL: authorEmail,
    GIT_COMMITTER_NAME: authorName,
    GIT_COMMITTER_EMAIL: authorEmail,
  };
}

function git(root: string, args: readonly string[]): string {
  return execFileSync("git", args, { cwd: root, env: fixtureEnv(), encoding: "utf8" }).trim();
}

function fixture(extension: string): { readonly root: string; readonly catalog: string } {
  const root = tempDir("run-summary");
  git(root, ["init", "--quiet", "-b", "main"]);
  git(root, ["config", "core.hooksPath", "/dev/null"]);
  git(root, ["config", "commit.gpgsign", "false"]);
  cpSync(join(repo, ".specify/scripts/bash"), join(root, ".specify/scripts/bash"), { recursive: true });
  cpSync(join(repo, ".specify/.gitignore"), join(root, ".specify/.gitignore"));
  for (const script of ["summary.sh", "common.sh"]) {
    const file = join(extension, "scripts", script);
    cpSync(join(repo, file), join(root, file));
  }
  writeFileSync(join(root, extension, "story-config.yml"), `knowledge_dir: "${knowledge}"\n`);
  for (const { feature } of [mission, op]) {
    const dir = join(root, feature);
    mkdirSync(join(dir, "reviews/phase-1"), { recursive: true });
    writeFileSync(join(dir, "spec.md"), "# Specification\n");
    writeFileSync(join(dir, "plan.md"), "# Plan\n");
    writeFileSync(join(dir, "tasks.md"), "## Phase 1: Publish a summary\n\n- [X] T001 Complete the phase\n");
    writeFileSync(join(dir, review), reviewContents);
    writeFileSync(join(dir, "reviews/phase-1/tdd-check.json"), '{"status":"pass"}\n');
  }
  mkdirSync(join(root, runs), { recursive: true });
  const entries = ["001-existing-mission", "op-100-existing-op"];
  for (const name of entries) {
    writeFileSync(join(root, runs, `${name}.md`), `---\ndescription: Existing record for ${name}\n---\n`);
  }
  const catalog = ["# Run summaries", "", ...entries.map((name) => `* [${name}](${name}.md) - Existing record for ${name}`), ""].join("\n");
  writeFileSync(join(root, index), catalog);
  git(root, ["add", "."]);
  git(root, ["commit", "--quiet", "-s", "-m", "Prepare adjacent run summary positions"]);
  return { root, catalog };
}

function summarize(root: string, extension: string, feature: string, args: readonly string[]): unknown {
  const stdout = execFileSync("bash", [join(extension, "scripts/summary.sh"), ...args], {
    cwd: root,
    env: { ...fixtureEnv(), SPECIFY_FEATURE_DIRECTORY: feature },
    encoding: "utf8",
  });
  return JSON.parse(stdout) as unknown;
}

afterEach(cleanUp);

describe.each([".specify/extensions/story", "tooling/speckit/extensions/story"])("run-summary publication via %s", (extension) => {
  it("merges independent signed mission and op summaries at adjacent catalog positions", () => {
    const { root, catalog } = fixture(extension);
    git(root, ["switch", "--quiet", "-c", "mission"]);
    expect(summarize(root, extension, mission.feature, ["--commit"])).toEqual({ file: `${runs}/${mission.summary}`, phases: 1 });
    const missionPublication = git(root, ["rev-parse", "HEAD"]);
    git(root, ["switch", "--quiet", "-c", "op", "main"]);
    expect(summarize(root, extension, op.feature, ["--commit"])).toEqual({ file: `${runs}/${op.summary}`, phases: 1 });
    const opPublication = git(root, ["rev-parse", "HEAD"]);
    const merged = spawnSync("git", ["merge", "--no-edit", "mission"], {
      cwd: root, env: fixtureEnv(), encoding: "utf8",
    });
    expect(merged.status, `Git should merge both published summaries.\n${merged.stdout}${merged.stderr}`).toBe(0);
    expect(git(root, ["diff", "--name-only", "main", "HEAD"])).toBe(`${runs}/${mission.summary}\n${runs}/${op.summary}`);
    expect(readFileSync(join(root, index), "utf8")).toBe(catalog);
    expect(readFileSync(join(root, runs, "001-existing-mission.md"), "utf8")).toContain("Existing record for 001-existing-mission");
    for (const [publication, run] of [[missionPublication, mission], [opPublication, op]] as const) {
      expect(git(root, ["show", "--format=", "--name-only", publication])).toBe(`${runs}/${run.summary}`);
      expect(git(root, ["show", "--format=%B", "--no-patch", publication])).toContain(`Signed-off-by: ${authorName} <${authorEmail}>`);
      const summary = readFileSync(join(root, runs, run.summary), "utf8");
      expect(summary).toContain("| 1 | Publish a summary | 1/1 | 1 | 0 | approved | pass |");
      const source = `../../../${run.feature}/${review}`;
      expect(summary).toContain(`resource: ${source}`);
      expect(readFileSync(resolve(root, runs, source), "utf8")).toBe(reviewContents);
    }
  });

  it("writes the run file without creating a commit or rewriting the catalog when invoked without --commit", () => {
    const { root, catalog } = fixture(extension);
    const head = git(root, ["rev-parse", "HEAD"]);
    expect(summarize(root, extension, mission.feature, [])).toEqual({ file: `${runs}/${mission.summary}`, phases: 1 });
    expect(git(root, ["rev-parse", "HEAD"])).toBe(head);
    expect(readFileSync(join(root, index), "utf8")).toBe(catalog);
    expect(git(root, ["status", "--short", "--untracked-files=all"])).toBe(`?? ${runs}/${mission.summary}`);
  });
});
