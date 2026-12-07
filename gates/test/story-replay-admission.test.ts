import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, relative } from "node:path";
import { afterAll, expect, it, vi } from "vitest";
import { openFixReplay } from "../bin/story-evidence.ts";
import { storyEvidenceKey } from "../lib/test-evidence.ts";

type AdmissionCase = "admit" | "stale stage" | "changed material" | "moved live main"
  | "wrong replacement digest" | "wrong resolved tree" | "untracked protected scope" | "stale live tracking ref"
  | "moved live source HEAD"
  | "uncontrolled source objects" | "uncontrolled source attributes" | "ordinary without declaration"
  | "missing Git search path" | "empty Git search path" | "relative Git search path"
  | "Git unavailable on the search path" | "inherited Git index override" | "private object directory write fails"
  | "private object alternates already exist"
  | "Git command emits unexpected diagnostics" | "Git command reports a failed spawn" | "Git command reports a signal"
  | "Git command has no exit status" | "directory named Git on the search path" | "Git file has no execute permission"
  | "inherited exact Git configuration" | "admission starts on a different HEAD" | "stale tracking ref before admission"
  | "replacement Git ref" | "uncontrolled filter configuration" | "local origin is a symlink"
  | "local origin is a file" | "local origin is the source Git directory" | "local origin is a separate non-bare Git directory"
  | "local origin is a separate working tree" | "origin uses a forbidden transport" | "missing working material"
  | "working material has an aliased parent" | "working material size observation disagrees"
  | "working material type observation disagrees" | "Git attributes on resolved path" | "redundant resolved parent"
  | "inherited Git pager preference" | "SHA-256 Git repository" | "newline in object directory path"
  | "unsupported Git object format" | "reordered resolved paths" | "replacement keeps a raw conflict path";

vi.mock("node:child_process", { spy: true });
vi.mock("node:fs", { spy: true });

interface FixtureHistory {
  readonly base: string;
  readonly original: string;
  readonly producer: string;
  readonly resolvedTree: string;
  readonly replacementBlob: string;
  readonly upstream: string;
}

interface FixtureConflict {
  readonly rawTree: string;
  readonly transcript: string;
  readonly stages: readonly { readonly mode: string; readonly blob: string; readonly stage: number; readonly path: string }[];
}

interface FixtureTemplate {
  readonly root: string;
  readonly history: FixtureHistory;
  readonly conflict: FixtureConflict;
  readonly declaredHead: string;
  readonly fingerprint: string;
}

const undeclaredFixtureCases = new Set<AdmissionCase>([
  "ordinary without declaration",
  "stale stage",
  "wrong replacement digest",
  "wrong resolved tree",
  "replacement keeps a raw conflict path",
]);

let ordinaryTemplate: FixtureTemplate | undefined;

function fingerprintTemplate(root: string): string {
  const maxBytes = 2 * 1024 * 1024;
  const entries = readdirSync(root, { recursive: true, withFileTypes: true })
    .map((entry) => ({ entry, path: join(entry.parentPath, entry.name) }))
    .toSorted((left, right) => left.path.localeCompare(right.path));
  if (entries.length > 512) throw new Error("Git fixture template exceeds its entry limit");

  const hash = createHash("sha256");
  let size = 0;
  for (const { entry, path } of entries) {
    if (!entry.isFile() && !entry.isDirectory()) throw new Error("Git fixture template contains a link or special file");
    const name = relative(root, path);
    if (entry.isDirectory()) {
      hash.update(JSON.stringify([name, "directory"]));
      continue;
    }
    const length = statSync(path).size;
    size += length;
    if (size > maxBytes) throw new Error("Git fixture template exceeds its byte limit");
    const bytes = readFileSync(path);
    if (bytes.length !== length) throw new Error("Git fixture file size changed during fingerprinting");
    hash.update(JSON.stringify([name, length])).update(bytes);
  }
  return hash.digest("hex");
}

afterAll(() => {
  const template = ordinaryTemplate;
  if (template === undefined) return;
  try {
    if (fingerprintTemplate(template.root) !== template.fingerprint) {
      throw new Error("Git fixture template changed during admission tests");
    }
  } finally {
    rmSync(template.root, { recursive: true, force: true });
    ordinaryTemplate = undefined;
  }
});

function exerciseAdmission(
  admissionCase: AdmissionCase,
  admitReplay = openFixReplay,
  writeNative?: typeof writeFileSync,
): string {
  const temp = realpathSync(mkdtempSync(join(tmpdir(), "story-admission-")));
  const objectFormat = admissionCase === "SHA-256 Git repository" ? "sha256" : "sha1";
  const objectId = objectFormat === "sha256" ? /^[a-f0-9]{64}$/ : /^[a-f0-9]{40}$/;
  const phase = "specs/001-replay/reviews/phase-1";
  const progress = "src/progress.ts";
  const material = `${phase}/replay-resolution-files/0.txt`;
  const replacement = "reviewed resolution\n";
  const second = admissionCase === "reordered resolved paths" ? {
    path: "src/settings.ts", file: `${phase}/replay-resolution-files/1.txt`, contents: "reviewed settings\n",
  } : undefined;
  const conflictPaths = second === undefined ? [progress] : [progress, second.path];
  const env = {
    PATH: process.env.PATH, LC_ALL: "C", GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_NO_REPLACE_OBJECTS: "1",
  };
  const gitAt = (cwd: string, ...args: string[]) => execFileSync("git", args, {
    cwd, env, encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  function fixtureRepository(repositoryRoot: string, sourceDirectory = "source") {
    const source = join(repositoryRoot, sourceDirectory);
    const origin = join(repositoryRoot, "origin.git");
    const git = (...args: string[]) => gitAt(source, ...args);
    const write = (path: string, text: string) => {
      const file = join(source, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
    };
    const commit = (title: string) => {
      git("add", "--all");
      git("commit", "--quiet", "-s", "-m", title);
      return git("rev-parse", "HEAD");
    };
    return { source, origin, git, write, commit };
  }

  function buildHistory(repository: ReturnType<typeof fixtureRepository>): FixtureHistory {
    const { source: historySource, origin: historyOrigin, git: runGit, write: writeFile, commit: commitAll } = repository;
    const writeConflictPaths = (contents: string, secondaryContents: string) => {
      writeFile(progress, contents);
      if (second !== undefined) writeFile(second.path, secondaryContents);
    };
    const writeReviewedPaths = () => {
      writeConflictPaths(replacement, second?.contents ?? "");
    };

    mkdirSync(historySource);
    runGit("init", "--quiet", "--object-format=" + objectFormat, "--initial-branch=feature", "--template=");
    if (admissionCase === "SHA-256 Git repository") expect(runGit("rev-parse", "--show-object-format")).toBe("sha256");
    runGit("config", "user.name", "Replay Fixture");
    runGit("config", "user.email", "replay-fixture@example.test");
    runGit("config", "commit.gpgsign", "false");
    writeConflictPaths("base\n", "base settings\n");
    const base = commitAll("start replay fixture");
    writeConflictPaths("historical parent\n", "historical settings\n");
    if (admissionCase === "Git attributes on resolved path") writeFile(".gitattributes", progress + " text\n");
    const original = commitAll("retain historical fix parent");
    writeFile("test/fix.test.ts", "// Signed producer fixture\n");
    const producer = commitAll("record the historical fix producer");

    runGit("switch", "--quiet", "-c", "resolution", original);
    writeReviewedPaths();
    commitAll("record the expected resolved tree independently");
    const resolvedTree = runGit("rev-parse", "HEAD^{tree}");
    const replacementBlob = runGit("rev-parse", "HEAD:" + progress);

    runGit("switch", "--quiet", "-c", "upstream", base);
    writeConflictPaths("upstream\n", "upstream settings\n");
    const upstream = commitAll("change the same path on upstream");
    runGit("init", "--quiet", "--bare", "--object-format=" + objectFormat, "--template=", historyOrigin);
    gitAt(historyOrigin, "fetch", "--quiet", "--no-tags", historySource, upstream);
    gitAt(historyOrigin, "update-ref", "refs/heads/main", upstream);
    runGit("remote", "add", "origin", historyOrigin);
    runGit("update-ref", "refs/remotes/origin/main", upstream);

    runGit("switch", "--quiet", "feature");
    const merge = spawnSync("git", ["merge", "--no-commit", "--no-ff", upstream], {
      cwd: historySource, env, timeout: 5000, encoding: "utf8",
    });
    expect(merge.status).toBe(1);
    expect(runGit("diff", "--name-only", "--diff-filter=U").split("\n")).toEqual(conflictPaths);
    writeReviewedPaths();
    commitAll("integrate upstream into the tested head");
    return { base, original, producer, resolvedTree, replacementBlob, upstream };
  }

  function deriveConflict(repository: ReturnType<typeof fixtureRepository>, history: FixtureHistory): FixtureConflict {
    const { base, original, upstream } = history;
    const observed = spawnSync("git", ["merge-tree", "--write-tree", "--no-messages", "-z", original, upstream], {
      cwd: repository.source, env, timeout: 5000, maxBuffer: 64 * 1024,
    });
    expect(observed.status).toBe(1);
    const stages = conflictPaths.flatMap((path) => [base, original, upstream].map((revision, index) => ({
      mode: "100644", blob: repository.git("rev-parse", `${revision}:${path}`), stage: index + 1, path,
    })));
    const transcript = observed.stdout.toString("utf8");
    expect(Buffer.from(transcript)).toEqual(observed.stdout);
    const [rawTree, ...records] = transcript.split("\0");
    if (rawTree === undefined || !objectId.test(rawTree)) throw new Error("Missing raw conflict tree");
    expect(records).toEqual([...stages.map(({ mode, blob, stage, path }) => `${mode} ${blob} ${String(stage)}\t${path}`), ""]);
    return { rawTree, transcript, stages };
  }

  function fixtureDeclaration(
    repository: ReturnType<typeof fixtureRepository>,
    history: FixtureHistory,
    conflict: FixtureConflict,
  ) {
    const { producer, original, resolvedTree, replacementBlob } = history;
    const { rawTree, stages } = conflict;
    const primaryReplacement = {
      mode: "100644", blob: replacementBlob, sha256: createHash("sha256").update(replacement).digest("hex"),
      path: progress, file: material,
    };
    const replacements = second === undefined ? [primaryReplacement] : [{
      mode: "100644", blob: repository.git("rev-parse", `resolution:${second.path}`),
      sha256: createHash("sha256").update(second.contents).digest("hex"), path: second.path, file: second.file,
    }, primaryReplacement];
    const fix = { label: "fix-1", producer, original, rawTree, resolvedTree, stages, replacements };
    return { fix, primaryReplacement };
  }

  function commitDeclaration(
    repository: ReturnType<typeof fixtureRepository>,
    upstream: string,
    declaration: ReturnType<typeof fixtureDeclaration>["fix"],
    materialContents: string,
  ): string {
    repository.write(material, materialContents);
    if (second !== undefined) repository.write(second.file, second.contents);
    repository.write(`${phase}/replay-upstream.sha`, `${upstream}\n`);
    repository.write(`${phase}/replay-resolutions.json`, `${JSON.stringify({ version: 1, upstream, fixes: [declaration] })}\n`);
    return repository.commit("declare the reviewed replay resolution");
  }

  function copyOrdinaryFixture(repository: ReturnType<typeof fixtureRepository>, copyDeclared: boolean): FixtureTemplate {
    const options = { recursive: true, force: false, errorOnExist: true };
    if (ordinaryTemplate === undefined) {
      const root = mkdtempSync(join(tmpdir(), "story-admission-template-"));
      try {
        const templateRepository = fixtureRepository(root);
        const history = buildHistory(templateRepository);
        const conflict = deriveConflict(templateRepository, history);
        const declaredRepository = fixtureRepository(root, "declared-source");
        cpSync(templateRepository.source, declaredRepository.source, options);
        const { fix } = fixtureDeclaration(declaredRepository, history, conflict);
        const declaredHead = commitDeclaration(declaredRepository, history.upstream, fix, replacement);
        ordinaryTemplate = { root, history, conflict, declaredHead, fingerprint: fingerprintTemplate(root) };
      } catch (error) {
        rmSync(root, { recursive: true, force: true });
        throw error;
      }
    }
    const sourceDirectory = copyDeclared ? "declared-source" : "source";
    cpSync(join(ordinaryTemplate.root, sourceDirectory), repository.source, options);
    cpSync(join(ordinaryTemplate.root, "origin.git"), repository.origin, options);
    repository.git("remote", "set-url", "origin", repository.origin);
    return ordinaryTemplate;
  }

  const repository = fixtureRepository(temp);
  const { source, origin, git, write, commit } = repository;
  try {
    const useTemplate = objectFormat === "sha1" && second === undefined && admissionCase !== "Git attributes on resolved path";
    const copyDeclared = !undeclaredFixtureCases.has(admissionCase);
    const fixture = useTemplate ? copyOrdinaryFixture(repository, copyDeclared) : undefined;
    const history = fixture?.history ?? buildHistory(repository);
    const { base, original, producer, resolvedTree, replacementBlob, upstream } = history;

    if (admissionCase === "ordinary without declaration") {
      write(`${phase}/base.sha`, `${base}\n`);
      const head = commit("start the ordinary replay phase");
      const declarationFile = `${phase}/replay-resolutions.json`;
      expect(git("ls-tree", "--full-tree", "-z", head, "--", `:(literal)${declarationFile}`)).toBe("");
      expect(existsSync(join(source, declarationFile))).toBe(false);
      expect(git("status", "--porcelain")).toBe("");
      const worktrees = git("worktree", "list", "--porcelain");

      const replay = openFixReplay(source, join(source, phase), head);
      try {
        expect(replay).toBeUndefined();
      } finally {
        replay?.dispose();
      }
      expect(git("rev-parse", "HEAD")).toBe(head);
      expect(git("status", "--porcelain")).toBe("");
      expect(git("worktree", "list", "--porcelain")).toBe(worktrees);
      expect(existsSync(join(source, "reports", "story-evidence"))).toBe(false);
      return temp;
    }

    const conflict = fixture?.conflict ?? deriveConflict(repository, history);
    const { rawTree, transcript, stages } = conflict;
    if (fixture !== undefined) git("cat-file", "-e", `${rawTree}^{tree}`);
    const { fix, primaryReplacement } = fixtureDeclaration(repository, history, conflict);
    const { replacements } = fix;
    let declaration = fix;
    let materialContents = replacement;
    if (admissionCase === "stale stage") {
      declaration = { ...fix, stages: stages.map((stage) => stage.stage === 2 ? { ...stage, blob: replacementBlob } : stage) };
    } else if (admissionCase === "wrong replacement digest") {
      const wrongDigest = createHash("sha256").update("different reviewed bytes\n").digest("hex");
      expect(wrongDigest).not.toBe(fix.replacements[0]?.sha256);
      declaration = { ...fix, replacements: fix.replacements.map((item) => ({ ...item, sha256: wrongDigest })) };
    } else if (admissionCase === "wrong resolved tree") {
      const originalTree = git("rev-parse", `${original}^{tree}`);
      expect(originalTree).not.toBe(resolvedTree);
      declaration = { ...fix, resolvedTree: originalTree };
    } else if (admissionCase === "replacement keeps a raw conflict path") {
      const rawBlob = git("rev-parse", `${rawTree}:${progress}`);
      materialContents = execFileSync("git", ["cat-file", "blob", rawBlob], {
        cwd: source, env, encoding: "utf8", timeout: 5000,
      });
      expect(materialContents).toContain("<<<<<<<");
      declaration = {
        ...fix,
        resolvedTree: rawTree,
        replacements: [{ ...primaryReplacement, blob: rawBlob, sha256: createHash("sha256").update(materialContents).digest("hex") }],
      };
    }
    const head = copyDeclared && fixture !== undefined
      ? fixture.declaredHead
      : commitDeclaration(repository, upstream, declaration, materialContents);

    const rejectBeforeProjection = (message: string): void => {
      expect(() => {
        admitReplay(source, join(source, phase), head)?.dispose();
      }).toThrow(message);
      expect(git("rev-parse", "HEAD")).toBe(head);
      expect(git("status", "--porcelain")).toBe("");
      expect(existsSync(join(source, "reports", "story-evidence"))).toBe(false);
    };
    const environmentCases = {
      "missing Git search path": { key: "PATH", value: undefined, message: "replay resolutions require an absolute Git search path" },
      "empty Git search path": { key: "PATH", value: "", message: "replay resolutions require an absolute Git search path" },
      "relative Git search path": { key: "PATH", value: `./relative${delimiter}${process.env.PATH ?? ""}`,
        message: "replay resolutions require an absolute Git search path" },
      "Git unavailable on the search path": { key: "PATH", value: join(temp, "missing-bin"), message: "cannot identify Git for private replay" },
      "inherited Git index override": { key: "GIT_INDEX_FILE", value: join(temp, "unexpected-index"),
        message: "inherited Git overrides are not allowed for replay resolutions" },
    } as const;
    if (admissionCase === "missing Git search path" || admissionCase === "empty Git search path"
      || admissionCase === "relative Git search path" || admissionCase === "Git unavailable on the search path"
      || admissionCase === "inherited Git index override") {
      const { key, value, message } = environmentCases[admissionCase];
      try {
        vi.stubEnv(key, value);
        rejectBeforeProjection(message);
      } finally {
        vi.unstubAllEnvs();
      }
      return temp;
    }
    if (admissionCase === "unsupported Git object format") {
      rejectBeforeProjection("unsupported repository object format");
      return temp;
    }

    if (admissionCase === "newline in object directory path") {
      const objects = join(source, ".git", "objects");
      const relocated = join(temp, "relocated\nobjects");
      renameSync(objects, relocated);
      try {
        symlinkSync(relocated, objects, "dir");
        expect(git("rev-parse", "--path-format=absolute", "--git-path", "objects")).toBe(relocated);
        expect(statSync(relocated).isDirectory()).toBe(true);
        rejectBeforeProjection("uncontrolled source Git object or merge configuration");
      } finally {
        rmSync(objects, { force: true });
        renameSync(relocated, objects);
      }
      return temp;
    }

    if (admissionCase === "private object directory write fails" || admissionCase === "private object alternates already exist") {
      const projection = mkdtempSync(join(temp, "projection-"));
      const alternates = join(projection, ".git", "objects", "info", "alternates");
      const failure = new Error("fixture cannot write private object alternates");
      try {
        vi.mocked(mkdtempSync).mockReturnValueOnce(projection);
        vi.mocked(writeFileSync).mockImplementationOnce((path, data, options) => {
          expect(path).toBe(alternates);
          expect(existsSync(join(projection, ".git", "config"))).toBe(true);
          if (admissionCase === "private object directory write fails") throw failure;
          if (writeNative === undefined) throw new Error("Expected the native fixture writer");
          const preexisting = "fixture already owns these alternates\n";
          writeNative(alternates, preexisting, { flag: "wx" });
          try {
            writeNative(path, data, options);
          } finally {
            expect(readFileSync(alternates, "utf8")).toBe(preexisting);
          }
        });
        rejectBeforeProjection(admissionCase === "private object directory write fails" ? failure.message : "EEXIST");
        expect(existsSync(projection)).toBe(false);
      } finally {
        vi.mocked(mkdtempSync).mockReset();
        vi.mocked(writeFileSync).mockReset();
      }
      return temp;
    }

    const unexpectedSpawnResults = {
      "Git command emits unexpected diagnostics": { result: { stderr: Buffer.from("unexpected verification warning\n") }, received: "0" },
      "Git command reports a failed spawn": { result: { error: new Error("fixture could not start Git") }, received: "0" },
      "Git command reports a signal": { result: { signal: "SIGTERM" }, received: "0" },
      "Git command has no exit status": { result: { status: null }, received: "unavailable" },
    } as const;
    if (admissionCase === "Git command emits unexpected diagnostics" || admissionCase === "Git command reports a failed spawn"
      || admissionCase === "Git command reports a signal" || admissionCase === "Git command has no exit status") {
      const observed = spawnSync("git", ["rev-parse", "HEAD"], { cwd: source, env, timeout: 5000 });
      expect(observed.status).toBe(0);
      expect(observed.stdout.toString("utf8").trim()).toBe(head);
      const { result, received } = unexpectedSpawnResults[admissionCase];
      try {
        vi.mocked(spawnSync).mockReturnValueOnce({ ...observed, ...result });
        rejectBeforeProjection(`private replay Git rev-parse failed (expected exit 0, got ${received})`);
      } finally {
        vi.mocked(spawnSync).mockReset();
      }
      return temp;
    }

    if (admissionCase === "admission starts on a different HEAD") {
      expect(() => {
        openFixReplay(source, join(source, phase), base)?.dispose();
      }).toThrow("replay resolution HEAD does not match the controlled Git context");
      expect(git("rev-parse", "HEAD")).toBe(head);
      return temp;
    }
    if (admissionCase === "stale tracking ref before admission") {
      const laterTracking = git("commit-tree", `${upstream}^{tree}`, "-p", upstream, "-m", "advance tracking without changing source HEAD");
      git("update-ref", "refs/remotes/origin/main", laterTracking, upstream);
      try {
        expect(git("merge-base", "--all", "HEAD", "refs/remotes/origin/main")).toBe(upstream);
        rejectBeforeProjection("replay resolutions must pin current main integrated into HEAD");
      } finally {
        git("update-ref", "refs/remotes/origin/main", upstream, laterTracking);
      }
      return temp;
    }
    if (admissionCase === "replacement Git ref" || admissionCase === "uncontrolled filter configuration") {
      const replaceRef = `refs/replace/${producer}`;
      const filterKey = "filter.fixture.required";
      if (admissionCase === "replacement Git ref") git("update-ref", replaceRef, original);
      else git("config", filterKey, "false");
      try {
        rejectBeforeProjection("uncontrolled source Git object or merge configuration");
      } finally {
        if (admissionCase === "replacement Git ref") git("update-ref", "-d", replaceRef, original);
        else git("config", "--unset", filterKey);
      }
      return temp;
    }
    const invalidOrigins: Partial<Record<AdmissionCase, { url: string; message: string; bareChecks: number }>> = {
      "local origin is a symlink": { url: join(temp, "linked-origin.git"), message: "invalid local replay origin", bareChecks: 0 },
      "local origin is a file": { url: join(temp, "file-origin.git"), message: "invalid local replay origin", bareChecks: 0 },
      "local origin is the source Git directory": { url: join(source, ".git"), message: "local replay origin must be a distinct bare repository", bareChecks: 0 },
      "local origin is a separate non-bare Git directory": { url: join(temp, "non-bare-origin", ".git"), message: "local replay origin must be a distinct bare repository", bareChecks: 1 },
      "local origin is a separate working tree": { url: join(temp, "working-origin"), message: "local replay origin must be a distinct bare repository", bareChecks: 0 },
      "origin uses a forbidden transport": { url: "ssh://127.0.0.1:9/fixture", message: "replay resolutions require an HTTPS or exact local origin", bareChecks: 0 },
    };
    const invalidOrigin = invalidOrigins[admissionCase];
    if (invalidOrigin !== undefined) {
      if (admissionCase === "local origin is a symlink") symlinkSync(origin, invalidOrigin.url, "dir");
      if (admissionCase === "local origin is a file") writeFileSync(invalidOrigin.url, "fixture file\n");
      if (admissionCase === "local origin is a separate non-bare Git directory") {
        gitAt(temp, "init", "--quiet", "--initial-branch=main", "--template=", dirname(invalidOrigin.url));
      }
      if (admissionCase === "local origin is a separate working tree") {
        gitAt(temp, "init", "--quiet", "--initial-branch=main", "--template=", invalidOrigin.url);
      }
      git("remote", "set-url", "origin", invalidOrigin.url);
      try {
        vi.mocked(spawnSync).mockClear();
        rejectBeforeProjection(invalidOrigin.message);
        const bareChecks = vi.mocked(spawnSync).mock.calls.filter(([, args]) =>
          Array.isArray(args) && args.join(" ") === "rev-parse --is-bare-repository");
        expect(bareChecks).toHaveLength(invalidOrigin.bareChecks);
      } finally {
        git("remote", "set-url", "origin", origin);
      }
      return temp;
    }

    if (admissionCase === "moved live main") {
      gitAt(origin, "update-ref", "refs/heads/main", base, upstream);
      expect(() => {
        openFixReplay(source, join(source, phase), head)?.dispose();
      }).toThrow("replay resolutions must match the live origin main and exact source HEAD");
      expect(gitAt(origin, "rev-parse", "refs/heads/main")).toBe(base);
      expect(git("rev-parse", "refs/remotes/origin/main")).toBe(upstream);
      expect(git("rev-parse", "HEAD")).toBe(head);
      expect(git("status", "--porcelain")).toBe("");
      return temp;
    }

    if (admissionCase === "untracked protected scope") {
      const scope = `${phase}/test-scope.txt`;
      write(scope, "test/fix.test.ts\n");
      try {
        expect(git("ls-tree", "--full-tree", "-z", "HEAD", "--", `:(literal)${scope}`)).toBe("");
        expect(git("status", "--porcelain")).toBe(`?? ${scope}`);
        expect(() => {
          openFixReplay(source, join(source, phase), head)?.dispose();
        }).toThrow("invalid Git NUL record");
      } finally {
        rmSync(join(source, scope));
      }
      expect(gitAt(origin, "rev-parse", "refs/heads/main")).toBe(upstream);
      expect(git("rev-parse", "refs/remotes/origin/main")).toBe(upstream);
      expect(git("rev-parse", "HEAD")).toBe(head);
      expect(git("status", "--porcelain")).toBe("");
      return temp;
    }

    if (admissionCase === "uncontrolled source objects" || admissionCase === "uncontrolled source attributes") {
      const relativeMarker = admissionCase === "uncontrolled source objects" ? "objects/info/alternates" : "info/attributes";
      const marker = git("rev-parse", "--path-format=absolute", "--git-path", relativeMarker);
      expect(marker).toBe(join(source, ".git", relativeMarker));
      const markerParent = dirname(marker);
      mkdirSync(markerParent, { recursive: true });
      expect(realpathSync(markerParent)).toBe(markerParent);
      writeFileSync(marker, "", { flag: "wx" });
      try {
        expect(git("rev-parse", "HEAD")).toBe(head);
        expect(git("rev-parse", "refs/remotes/origin/main")).toBe(upstream);
        expect(gitAt(origin, "rev-parse", "refs/heads/main")).toBe(upstream);
        expect(git("status", "--porcelain")).toBe("");
        expect(() => {
          openFixReplay(source, join(source, phase), head)?.dispose();
        }).toThrow("uncontrolled source Git object or merge configuration");
      } finally {
        rmSync(marker);
      }
      expect(existsSync(marker)).toBe(false);
      expect(git("rev-parse", "HEAD")).toBe(head);
      expect(git("status", "--porcelain")).toBe("");
      return temp;
    }

    let replay: ReturnType<typeof openFixReplay>;
    try {
      if (admissionCase === "directory named Git on the search path" || admissionCase === "Git file has no execute permission") {
        const searchDir = join(temp, "first-bin");
        const falseExecutable = join(searchDir, "git");
        mkdirSync(searchDir);
        if (admissionCase === "directory named Git on the search path") mkdirSync(falseExecutable);
        else writeFileSync(falseExecutable, "fixture file without execute permission\n", { mode: 0o600 });
        vi.stubEnv("PATH", `${searchDir}${delimiter}${process.env.PATH ?? ""}`);
      }
      if (admissionCase === "inherited exact Git configuration") vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
      replay = admitReplay(source, join(source, phase), head);
    } finally {
      vi.unstubAllEnvs();
    }
    if (replay === undefined) throw new Error("Expected committed replay resolution admission");
    let privateGit: string | undefined;
    try {
      privateGit = replay.git(["rev-parse", "--absolute-git-dir"]).trim();
      expect(privateGit).not.toBe(join(source, ".git"));
      expect(replay.provenance.origin).toBe(origin);
      if (admissionCase === "SHA-256 Git repository") {
        expect(replay.git(["rev-parse", "--show-object-format"]).trim()).toBe("sha256");
      }
      if (admissionCase === "admit") {
        const executable = replay.provenance.executable;
        expect(realpathSync(executable)).toBe(executable);
        const provenance = {
          executable,
          origin,
          sha256: createHash("sha256").update(readFileSync(executable)).digest("hex"),
          version: git("version", "--build-options"),
        };
        expect(replay.provenance).toEqual(provenance);
        const declarationDigest = createHash("sha256").update(
          readFileSync(join(source, phase, "replay-resolutions.json")),
        ).digest("hex");
        expect(replay.context.identity).toBe(storyEvidenceKey({ head, upstream, provenance, declaration: declarationDigest }));
        const { workerEnvironment } = replay.context;
        expect(workerEnvironment).toMatchObject({ ...env, CI: "true" });
        expect(Object.keys(workerEnvironment).filter((key) => key.startsWith("GIT_")).sort())
          .toEqual(Object.keys(env).filter((key) => key.startsWith("GIT_")).sort());
        expect(() => replay.git([])).toThrow("private replay Git command failed");
      }
      expect(replay.upstream).toBe(upstream);
      expect(replay.fixes).toEqual([declaration]);
      if (admissionCase === "inherited Git pager preference") {
        expect(replay.context.workerEnvironment).not.toHaveProperty("GIT_PAGER");
      }

      const [entry] = replay.fixes;
      if (entry === undefined) throw new Error("Expected admitted fix declaration");
      if (admissionCase === "stale stage") {
        expect(() => replay.project(entry)).toThrow("declared raw merge tree or exact conflict stages disagree");
      } else if (admissionCase === "redundant resolved parent") {
        expect(() => replay.project({ ...entry, original: upstream })).toThrow("redundant fix-parent resolution");
      } else if (admissionCase === "Git attributes on resolved path") {
        expect(() => replay.project(entry)).toThrow("declared conflict path has Git attributes");
      } else if (admissionCase === "changed material") {
        const edited = "unlisted resolution\n";
        expect(Buffer.byteLength(edited)).toBe(Buffer.byteLength(replacement));
        write(material, edited);
        try {
          expect(() => replay.project(entry)).toThrow("working replay resolution input differs from committed HEAD");
        } finally {
          write(material, replacement);
        }
      } else if (admissionCase === "missing working material") {
        rmSync(join(source, material));
        try {
          expect(() => replay.project(entry)).toThrow("working replay resolution input differs from committed HEAD");
        } finally {
          write(material, replacement);
        }
      } else if (admissionCase === "working material has an aliased parent") {
        const materialDir = dirname(join(source, material));
        const displaced = join(source, phase, "displaced-material");
        renameSync(materialDir, displaced);
        symlinkSync(displaced, materialDir, "dir");
        try {
          expect(() => replay.project(entry)).toThrow("working replay resolution input differs from committed HEAD");
        } finally {
          rmSync(materialDir);
          renameSync(displaced, materialDir);
        }
      } else if (admissionCase === "working material size observation disagrees" || admissionCase === "working material type observation disagrees") {
        const observed = statSync(join(source, material));
        const change = admissionCase === "working material size observation disagrees" ? { size: observed.size + 1 } : { isFile: () => false };
        try {
          vi.mocked(lstatSync).mockReturnValueOnce(Object.assign(observed, change));
          expect(() => replay.project(entry)).toThrow("working replay resolution input differs from committed HEAD");
        } finally {
          vi.mocked(lstatSync).mockReset();
        }
      } else if (admissionCase === "wrong replacement digest") {
        expect(() => replay.project(entry)).toThrow("committed replacement byte digest disagrees");
      } else if (admissionCase === "wrong resolved tree") {
        expect(() => replay.project(entry)).toThrow("resolved tree or changed paths disagree");
      } else if (admissionCase === "replacement keeps a raw conflict path") {
        expect(() => replay.project(entry)).toThrow("resolved tree or changed paths disagree");
        const projection = dirname(privateGit);
        const observedTree = spawnSync("git", ["write-tree"], {
          cwd: projection, env: { ...env, GIT_INDEX_FILE: join(projection, "index") }, encoding: "utf8", timeout: 5000,
        });
        expect(observedTree.status).toBe(0);
        expect(observedTree.stdout.trim()).toBe(rawTree);
      } else {
        vi.mocked(spawnSync).mockClear();
        const projected = replay.project(entry);
        expect(projected).toMatchObject({
          ...fix, upstream, status: "admitted",
          conflict: { exit: 1, sha256: createHash("sha256").update(transcript).digest("hex") },
        });
        expect(replay.git(["show", "-s", "--format=%T %P", projected.snapshot]).trim()).toBe(
          `${resolvedTree} ${original} ${upstream}`,
        );
        expect(replay.git(["show", `${projected.snapshot}:${progress}`])).toBe(replacement);
        if (second !== undefined) {
          expect(entry.replacements.map(({ path }) => path)).toEqual([second.path, progress]);
          expect(replay.git(["show", `${projected.snapshot}:${second.path}`])).toBe(second.contents);
        }
        const indexCalls = vi.mocked(spawnSync).mock.calls.flatMap(([, args, options]) => {
          const verb: unknown = Array.isArray(args) ? args[0] : undefined;
          const index: unknown = options?.env?.GIT_INDEX_FILE;
          return verb === "read-tree" || verb === "update-index" || verb === "write-tree"
            ? [{ verb, index }] : [];
        });
        const expectedIndex = join(dirname(privateGit), "index");
        const expectedIndexCalls = ["read-tree", ...replacements.map(() => "update-index"), "write-tree"];
        expect(indexCalls).toEqual(expectedIndexCalls.map((verb) => ({ verb, index: expectedIndex })));
        const attributeCalls = vi.mocked(spawnSync).mock.calls.flatMap(([, args]) => {
          const argv: readonly unknown[] = Array.isArray(args) ? args : [];
          return argv[0] === "check-attr" ? [argv] : [];
        });
        expect(attributeCalls).toEqual(replacements.flatMap(({ path }) => [original, upstream].map(
          (revision) => ["check-attr", `--source=${revision}`, "--all", "-z", "--", path],
        )));
      }
      if (admissionCase === "moved live source HEAD") {
        const admittedTree = git("rev-parse", `${head}^{tree}`);
        const movedHead = git("commit-tree", admittedTree, "-p", head, "-m", "move the live source HEAD");
        git("update-ref", "HEAD", movedHead, head);
        try {
          expect(gitAt(origin, "rev-parse", "refs/heads/main")).toBe(upstream);
          expect(git("rev-parse", "refs/remotes/origin/main")).toBe(upstream);
          expect(git("rev-parse", "HEAD")).toBe(movedHead);
          expect(git("rev-parse", "HEAD^{tree}")).toBe(admittedTree);
          expect(replay.git(["rev-parse", "HEAD"]).trim()).toBe(head);
          expect(() => { replay.assertLive(); }).toThrow("replay resolutions must match the live origin main and exact source HEAD");
        } finally {
          git("update-ref", "HEAD", head, movedHead);
        }
      }
      if (admissionCase === "stale live tracking ref") {
        git("update-ref", "refs/remotes/origin/main", base, upstream);
        try {
          expect(gitAt(origin, "rev-parse", "refs/heads/main")).toBe(upstream);
          expect(git("rev-parse", "refs/remotes/origin/main")).toBe(base);
          expect(git("rev-parse", "HEAD")).toBe(head);
          expect(() => { replay.assertLive(); }).toThrow("replay resolutions must match the live origin main and exact source HEAD");
        } finally {
          git("update-ref", "refs/remotes/origin/main", upstream, base);
        }
      }
      replay.assertLive();
      expect(git("rev-parse", "HEAD")).toBe(head);
      expect(git("status", "--porcelain")).toBe("");
      expect(git("worktree", "list", "--porcelain").split("\n").filter((line) => line.startsWith("worktree "))).toEqual([
        `worktree ${source}`,
      ]);
      expect(existsSync(join(source, "reports", "story-evidence"))).toBe(false);
    } finally {
      replay.dispose();
    }
    expect(privateGit).toBeDefined();
    expect(existsSync(privateGit)).toBe(false);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return temp;
}

it("admits, projects and disposes an exact fix-parent conflict with real Git", () => {
  expect(existsSync(exerciseAdmission("admit"))).toBe(false);
}, 15_000);

it("admits and projects an exact conflict in a SHA-256 Git repository", () => {
  expect(existsSync(exerciseAdmission("SHA-256 Git repository"))).toBe(false);
}, 15_000);

it("refuses an unrecognized Git object format before projecting", async () => {
  const { spawnSync: spawnNative } = await vi.importActual<typeof import("node:child_process")>("node:child_process");
  let changedObservations = 0;
  const admitFutureFormat: typeof openFixReplay = (cwd, dir, head) => {
    const gitProcess = vi.mocked(spawnSync);
    gitProcess.mockImplementation((command, args, options) => {
      const result = spawnNative(command, args, options);
      if (options?.cwd !== cwd || args?.join(" ") !== "rev-parse --show-object-format") return result;
      expect(result.status).toBe(0);
      expect(result.stdout.toString().trim()).toBe("sha1");
      changedObservations++;
      return { ...result, stdout: Buffer.from("sha512\n") };
    });
    try {
      return openFixReplay(cwd, dir, head);
    } finally {
      gitProcess.mockReset();
    }
  };
  expect(existsSync(exerciseAdmission("unsupported Git object format", admitFutureFormat))).toBe(false);
  expect(changedObservations).toBe(1);
}, 15_000);

it("refuses a real object directory path with an embedded newline", () => {
  expect(existsSync(exerciseAdmission("newline in object directory path"))).toBe(false);
}, 15_000);

it("rejects a stale declared conflict stage before projecting the fix", () => {
  expect(existsSync(exerciseAdmission("stale stage"))).toBe(false);
}, 15_000);

it("rejects an equal-length working edit to the reviewed replacement", () => {
  expect(existsSync(exerciseAdmission("changed material"))).toBe(false);
}, 15_000);

it("rejects a moved live bare main while source pins still match", () => {
  expect(existsSync(exerciseAdmission("moved live main"))).toBe(false);
}, 15_000);

it("rejects a wrong digest for the exact committed replacement bytes", () => {
  expect(existsSync(exerciseAdmission("wrong replacement digest"))).toBe(false);
}, 15_000);

it("rejects an incorrect resolved tree with the exact replacement paths", () => {
  expect(existsSync(exerciseAdmission("wrong resolved tree"))).toBe(false);
}, 15_000);

it("projects two reviewed paths when their declaration order differs from Git's diff", () => {
  expect(existsSync(exerciseAdmission("reordered resolved paths"))).toBe(false);
}, 15_000);

it("rejects a declared path that keeps its raw bytes despite matching the expected tree", () => {
  expect(existsSync(exerciseAdmission("replacement keeps a raw conflict path"))).toBe(false);
}, 15_000);

it("rejects untracked protected test scope alongside the committed resolution", () => {
  expect(existsSync(exerciseAdmission("untracked protected scope"))).toBe(false);
}, 15_000);

it("rejects source HEAD drift after admission while the tracking ref and live bare main still match", () => {
  expect(existsSync(exerciseAdmission("moved live source HEAD"))).toBe(false);
}, 15_000);

it("rejects tracking ref drift after admission while source HEAD and live bare main still match", () => {
  expect(existsSync(exerciseAdmission("stale live tracking ref"))).toBe(false);
}, 15_000);

it("rejects an empty source alternate-object marker before replay projection", () => {
  expect(existsSync(exerciseAdmission("uncontrolled source objects"))).toBe(false);
}, 15_000);

it("rejects an empty source Git attributes file before replay projection", () => {
  expect(existsSync(exerciseAdmission("uncontrolled source attributes"))).toBe(false);
}, 15_000);

it("keeps an ordinary clean phase without a replay declaration unchanged", () => {
  expect(existsSync(exerciseAdmission("ordinary without declaration"))).toBe(false);
}, 15_000);

it.each([
  "missing Git search path",
  "empty Git search path",
  "relative Git search path",
  "Git unavailable on the search path",
  "inherited Git index override",
  "Git command emits unexpected diagnostics",
  "Git command reports a failed spawn",
  "Git command reports a signal",
  "Git command has no exit status",
] as const)("refuses an unsafe Git observation (%s) before projecting", (admissionCase) => {
  expect(existsSync(exerciseAdmission(admissionCase))).toBe(false);
}, 15_000);

it("removes the private Git directory if writing its object alternates fails", () => {
  expect(existsSync(exerciseAdmission("private object directory write fails"))).toBe(false);
}, 15_000);

it("preserves preexisting alternates bytes before disposing of the private Git directory", async () => {
  const { writeFileSync: writeNative } = await vi.importActual<typeof import("node:fs")>("node:fs");
  expect(existsSync(exerciseAdmission("private object alternates already exist", openFixReplay, writeNative))).toBe(false);
}, 15_000);

it.each([
  "directory named Git on the search path",
  "Git file has no execute permission",
  "inherited exact Git configuration",
] as const)("admits controlled Git despite %s", (admissionCase) => {
  expect(existsSync(exerciseAdmission(admissionCase))).toBe(false);
}, 15_000);

it("omits a Git pager inherited before the replay module loads", async () => {
  vi.stubEnv("GIT_PAGER", "fixture pager preference");
  vi.resetModules();
  try {
    const { openFixReplay: admitReplay } = await import("../bin/story-evidence.ts");
    expect(existsSync(exerciseAdmission("inherited Git pager preference", admitReplay))).toBe(false);
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
}, 15_000);

it.each([
  "admission starts on a different HEAD",
  "stale tracking ref before admission",
  "replacement Git ref",
  "uncontrolled filter configuration",
  "local origin is a symlink",
  "local origin is a file",
  "local origin is the source Git directory",
  "local origin is a separate non-bare Git directory",
  "local origin is a separate working tree",
  "origin uses a forbidden transport",
] as const)("refuses an unsafe source repository (%s) before projecting", (admissionCase) => {
  expect(existsSync(exerciseAdmission(admissionCase))).toBe(false);
}, 15_000);

it.each([
  "missing working material",
  "working material has an aliased parent",
  "working material size observation disagrees",
  "working material type observation disagrees",
  "Git attributes on resolved path",
  "redundant resolved parent",
] as const)("refuses inexact projection input (%s)", (admissionCase) => {
  expect(existsSync(exerciseAdmission(admissionCase))).toBe(false);
}, 15_000);
