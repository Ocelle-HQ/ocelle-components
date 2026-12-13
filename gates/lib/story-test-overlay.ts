// Exact, phase-local composition of historical test helper bodies.
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, ftruncateSync, lstatSync, openSync, readFileSync, realpathSync, writeSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import type * as TypeScript from "typescript";
import type { AssertionSource } from "./test-evidence.ts";

export interface TestHelperDeclaration {
  readonly label: string;
  readonly path: string;
  readonly helpers: readonly string[];
  readonly producerBlob: string;
  readonly finalBlob: string;
  readonly effectiveBlob: string;
}

export interface TestHelperOverlayIdentity extends TestHelperDeclaration {
  readonly producer: string;
}

export interface TestHelperOverlay extends TestHelperOverlayIdentity {
  readonly contents: string;
}

type Git = (args: readonly string[]) => string;
type Parser = Pick<typeof TypeScript, "createSourceFile" | "ScriptTarget" | "ScriptKind" | "isFunctionDeclaration" | "forEachChild">;
interface Lines {
  readonly start: number;
  readonly end: number;
}

function object(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}

const declarationKeys = ["label", "path", "helpers", "producerBlob", "finalBlob", "effectiveBlob"];
const gitObjectId = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const helperName = /^[$_\p{ID_Start}](?:[$_\p{ID_Continue}]|\u200c|\u200d)*$/u;

function declaration(input: unknown): input is TestHelperDeclaration {
  return object(input) && Object.keys(input).length === declarationKeys.length && declarationKeys.every((key) => Object.hasOwn(input, key))
    && typeof input.label === "string" && /^(?:phase|fix-\d+)$/.test(input.label)
    && typeof input.path === "string" && Array.isArray(input.helpers) && input.helpers.length > 0
    && input.helpers.every((name: unknown) => typeof name === "string" && helperName.test(name))
    && typeof input.producerBlob === "string" && gitObjectId.test(input.producerBlob)
    && typeof input.finalBlob === "string" && gitObjectId.test(input.finalBlob)
    && typeof input.effectiveBlob === "string" && gitObjectId.test(input.effectiveBlob);
}

export function testHelperDeclarations(text: string): readonly TestHelperDeclaration[] {
  let data: unknown;
  try {
    data = JSON.parse(text) as unknown;
  } catch {
    throw new Error("expected valid test helper JSON");
  }
  if (!object(data) || Object.keys(data).length !== 2 || data.version !== 1 || !Array.isArray(data.entries)
    || data.entries.length === 0 || !data.entries.every(declaration)) throw new Error("expected version 1 and exact test helper entries");
  return data.entries;
}

function literalPath(path: string): boolean {
  return !isAbsolute(path) && !/^(?:[A-Za-z]:|:)/.test(path) && !path.includes("\\")
    && Array.from(path).every((character) => character >= " " && character !== "\x7f")
    && path.split("/").every((part) => part !== "" && part !== "." && part !== "..");
}

function helperPath(path: string): boolean {
  return literalPath(path) && /\.(?:test|spec)\.ts$/.test(path);
}

function blobId(bytes: Buffer, format: string): string {
  return createHash(format.length === 64 ? "sha256" : "sha1")
    .update(`blob ${String(bytes.length)}\0`).update(bytes).digest("hex");
}

export function committedStoryFile(git: Git, revision: string, path: string): { readonly id: string; readonly contents: string } | undefined {
  if (!literalPath(path)) throw new Error("expected a literal repository-relative path");
  const entry = git(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]);
  if (entry === "") return undefined;
  const [record, end, extra] = entry.split("\0");
  // Stryker disable next-line ArrayDeclaration: equivalent, splitting a string always returns at least its first string, which can be empty.
  const [header, filename] = record?.split("\t") ?? [];
  // Stryker disable next-line StringLiteral: equivalent, the tab split always supplies a first string for header.
  const id = /^100(?:644|755) blob ([a-f0-9]+)$/.exec(header ?? "")?.[1];
  if (id === undefined || !gitObjectId.test(id) || filename !== path || end !== "" || extra !== undefined) {
    throw new Error("expected an exact committed regular file");
  }
  const contents = git(["cat-file", "blob", id]);
  if (blobId(Buffer.from(contents), id) !== id) throw new Error("committed file is not valid UTF-8");
  return { id, contents };
}

interface Body {
  readonly start: number;
  readonly end: number;
  readonly header: string;
  readonly lines: Lines;
}

interface BodyReplacement extends Body {
  readonly replacement: string;
  readonly lineOffset: number;
}

function parse(parser: Parser, path: string, contents: string): TypeScript.SourceFile {
  const source = parser.createSourceFile(path, contents, parser.ScriptTarget.Latest, true, parser.ScriptKind.TS);
  const errors = (source as TypeScript.SourceFile & { readonly parseDiagnostics?: readonly TypeScript.Diagnostic[] }).parseDiagnostics;
  if (errors?.length !== 0) throw new Error("test source could not be parsed as TypeScript");
  return source;
}

function helperBody(parser: Parser, tree: TypeScript.SourceFile, name: string): Body {
  const matches: TypeScript.FunctionDeclaration[] = [];
  const visit = (node: TypeScript.Node): void => {
    if (parser.isFunctionDeclaration(node) && node.name?.text === name) matches.push(node);
    parser.forEachChild(node, visit);
  };
  visit(tree);
  const [fn] = matches;
  const body = fn?.body;
  if (matches.length !== 1 || fn?.parent !== tree || body === undefined) {
    throw new Error(`expected a unique top-level function body for ${name}`);
  }
  const start = body.getStart(tree);
  const end = body.end;
  return { start, end, header: tree.text.slice(fn.getStart(tree), start), lines: {
    start: tree.getLineAndCharacterOfPosition(start).line + 1,
    end: tree.getLineAndCharacterOfPosition(end - 1).line + 1,
  } };
}

function includesAssertion(span: Lines, assertions: readonly AssertionSource[], body: string): boolean {
  const lines = body.split(/\r?\n/).map((line) => line.trim());
  return assertions.some(({ text, line }) => (line >= span.start && line <= span.end) || lines.includes(text));
}

function adjustedLines(ranges: readonly Lines[], replacements: readonly BodyReplacement[]): Lines[] {
  return ranges.flatMap((range) => {
    const result: Lines[] = [];
    let start = range.start;
    let offset = 0;
    for (const { lines, lineOffset } of replacements) {
      if (lines.start > range.end) break;
      if (start < lines.start) result.push({ start: start + offset, end: lines.start - 1 + offset });
      start = Math.max(start, lines.end + 1);
      offset += lineOffset;
    }
    if (start <= range.end) result.push({ start: start + offset, end: range.end + offset });
    return result;
  });
}

export function composeTestHelperOverlay(
  parser: Parser,
  declared: TestHelperDeclaration,
  producer: string,
  candidate: string,
  git: Git,
  assertions: readonly AssertionSource[],
  changedLines: readonly Lines[],
): { readonly overlay: TestHelperOverlay; readonly changedLines: readonly Lines[] } {
  if (!helperPath(declared.path)) throw new Error("expected a literal repository-relative runnable TypeScript test path");
  if (new Set(declared.helpers).size !== declared.helpers.length) throw new Error("duplicate test helper name");
  const old = committedStoryFile(git, producer, declared.path);
  const final = committedStoryFile(git, candidate, declared.path);
  if (old?.id !== declared.producerBlob || final?.id !== declared.finalBlob || declared.effectiveBlob.length !== final.id.length) {
    throw new Error("historical or final test blob does not match the declaration");
  }
  const before = parse(parser, declared.path, old.contents);
  const after = parse(parser, declared.path, final.contents);
  const originalLines = before.text.split(/\r?\n/);
  if (assertions.some(({ line, text }) => originalLines[line - 1]?.trim() !== text)) {
    throw new Error("recorded assertion source differs from the producer test blob");
  }
  const replacements = declared.helpers.map((name): BodyReplacement => {
    const from = helperBody(parser, before, name);
    const to = helperBody(parser, after, name);
    const previous = before.text.slice(from.start, from.end);
    const next = after.text.slice(to.start, to.end);
    // The final assertion can move from its producer line. Check text inside the final body as well.
    if (includesAssertion(from.lines, assertions, previous)
      || assertions.some(({ text }) => next.split(/\r?\n/).some((line) => line.trim() === text))) {
      throw new Error(`helper ${name} intersects recorded assertion source`);
    }
    if (from.header !== to.header || previous === next) throw new Error(`expected the same declaration and a changed body for ${name}`);
    return { ...to, replacement: previous, lineOffset: (from.lines.end - from.lines.start) - (to.lines.end - to.lines.start) };
  }).sort((left, right) => left.start - right.start);

  let cursor = 0;
  const pieces: string[] = [];
  for (const { start, end, replacement } of replacements) {
    // Stryker disable next-line StringLiteral: equivalent, distinct top-level function declarations in the pinned parser have disjoint body spans.
    if (start < cursor) throw new Error("test helper bodies overlap");
    pieces.push(after.text.slice(cursor, start), replacement);
    cursor = end;
  }
  const contents = [...pieces, after.text.slice(cursor)].join("");
  if (blobId(Buffer.from(contents), declared.effectiveBlob) !== declared.effectiveBlob) {
    throw new Error("effective test blob does not match the declaration");
  }
  return { overlay: { ...declared, producer, contents }, changedLines: adjustedLines(changedLines, replacements) };
}

function replayFile(root: string, path: string): string {
  if (!helperPath(path)) throw new Error("invalid test helper destination");
  const parts = path.split("/");
  let parent = realpathSync(root);
  for (const part of parts.slice(0, -1)) {
    parent = join(parent, part);
    if (!lstatSync(parent).isDirectory()) throw new Error("test helper destination has a non-directory parent");
  }
  // Stryker disable next-line StringLiteral: equivalent, a valid path has a nonempty final segment.
  const filename = join(parent, parts.at(-1) ?? "");
  if (!lstatSync(filename).isFile()) throw new Error("test helper destination is not a regular file");
  return filename;
}

export function materializeTestHelpers(root: string, overlays: readonly TestHelperOverlay[]): void {
  for (const overlay of overlays) {
    const filename = replayFile(root, overlay.path);
    const contents = Buffer.from(overlay.contents);
    const fd = openSync(filename, constants.O_RDWR | constants.O_NOFOLLOW);
    try {
      const restored = fstatSync(fd);
      if (!restored.isFile() || restored.nlink !== 1) throw new Error("expected a single-link regular restored test helper file");
      if (blobId(readFileSync(fd), overlay.finalBlob) !== overlay.finalBlob
        || blobId(contents, overlay.effectiveBlob) !== overlay.effectiveBlob) throw new Error("restored test helper file has unexpected bytes");
      if (writeSync(fd, contents, 0, contents.length, 0) !== contents.length) throw new Error("incomplete test helper write");
      ftruncateSync(fd, contents.length);
    } finally {
      closeSync(fd);
    }
  }
}

export function verifyMaterializedTestHelpers(root: string, overlays: readonly TestHelperOverlay[]): void {
  for (const { path, effectiveBlob } of overlays) {
    const data = readFileSync(replayFile(root, path));
    if (blobId(data, effectiveBlob) !== effectiveBlob) throw new Error("effective test helper file changed during replay");
  }
}
