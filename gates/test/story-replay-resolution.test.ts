import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import {
  decodeGitNulRecords,
  decodeReplayDeclaration,
  matchesReplayLiveMainRecord,
  requireCommittedReplayBlob,
  requireCommittedReplayBlobSize,
  requireReplayConflictTranscript,
  requireReplayHttpsOrigin,
} from "../lib/story-replay-resolution.ts";

const phaseDir = "ops/071-reviewed-fix-parent-replay/reviews/phase-1";
const replacementDir = `${phaseDir}/replay-resolution-files`;
const path = "src/progress.ts";
const format = "sha1";
const id = (digit: string, objectFormat: "sha1" | "sha256" = format) => digit.repeat(objectFormat === "sha1" ? 40 : 64);
const bytes = (value: unknown) => Buffer.from(`${JSON.stringify(value)}\n`);

function pair(n = 1, objectFormat: "sha1" | "sha256" = format, paths = [path]) {
  const blob = id("b", objectFormat);
  return {
    label: `fix-${String(n)}`,
    producer: id(String(n), objectFormat),
    original: id(String(n + 3), objectFormat),
    rawTree: id("a", objectFormat),
    resolvedTree: id("e", objectFormat),
    stages: paths.flatMap((file) => [1, 2, 3].map((stage) => ({ mode: "100644", blob, stage, path: file }))),
    replacements: paths.map((file, index) => ({
      mode: "100644", blob, sha256: "d".repeat(64), path: file, file: `${replacementDir}/${String(index)}.txt`,
    })),
  };
}

const upstream = id("f");
const ordinary = pair();
const replacement = ordinary.replacements[0];
const ordinaryStage = ordinary.stages[0];
if (replacement === undefined || ordinaryStage === undefined) throw new Error("Missing declaration fixture data");

const manifest = { version: 1, upstream, fixes: [ordinary] };
const canonical = bytes(manifest);
const exactFields = "unexpected replay resolution fields";
const invalidManifest = "invalid replay resolution manifest";
const invalidPair = "invalid replay resolution pair";
const invalidReplacement = "invalid or duplicate replay resolution replacement";
const invalidStage = "invalid or duplicate replay resolution stage";

function decode(value: unknown) {
  return decodeReplayDeclaration(bytes(value), format, phaseDir);
}

function withFix(fix: unknown) {
  return { ...manifest, fixes: [fix] };
}

function withReplacement(value: unknown) {
  return withFix({ ...ordinary, replacements: [value] });
}

function withStage(value: unknown) {
  return withFix({ ...ordinary, stages: [value, ...ordinary.stages.slice(1)] });
}

describe("committed replay declaration decoding", () => {
  it.each(["sha1", "sha256"] as const)("returns the exact ordinary %s declaration payload", (objectFormat) => {
    const fixes = [pair(1, objectFormat)];
    const main = id("f", objectFormat);
    expect(decodeReplayDeclaration(bytes({ version: 1, upstream: main, fixes }), objectFormat, phaseDir))
      .toEqual({ upstream: main, fixes });
  });

  it("preserves input pair, replacement and stage order at the supported counts", () => {
    const fixes = [pair(3, format, ["src/last.ts", "src/first.ts", "src/extra.ts", "src/more.ts"]), pair(1), pair(2)];
    expect(decode({ ...manifest, fixes })).toEqual({ upstream, fixes });
  });

  it.each([
    { label: "missing terminal LF", input: canonical.subarray(0, -1) },
    { label: "extra space", input: Buffer.from(JSON.stringify(manifest, null, 2) + "\n") },
    { label: "repeated version key", input: Buffer.from(canonical.toString("utf8").replace(/^{/, '{"version":1,')) },
  ])("rejects a $label as noncanonical", ({ input }) => {
    expect(() => decodeReplayDeclaration(input, format, phaseDir))
      .toThrow(new Error("replay resolutions require canonical UTF-8 JSON with no repeated keys"));
  });

  it("rejects bytes that are not UTF-8 before parsing", () => {
    expect(() => decodeReplayDeclaration(Buffer.from([0xc3, 0x28, 0x0a]), format, phaseDir))
      .toThrow(new Error("replay resolutions must be UTF-8"));
  });

  it("preserves the JSON syntax failure for incomplete data", () => {
    expect(() => decodeReplayDeclaration(Buffer.from("{\n"), format, phaseDir)).toThrow(SyntaxError);
  });

  it.each([
    { label: "null", value: null, reason: exactFields },
    { label: "an ordered list instead of a declaration", value: [manifest], reason: exactFields },
    { label: "a scalar instead of a declaration", value: 1, reason: exactFields },
    { label: "missing fixes", value: { version: 1, upstream }, reason: exactFields },
    { label: "unknown top-level field", value: { ...manifest, note: "review" }, reason: exactFields },
    { label: "unknown field in place of fixes", value: { version: 1, upstream, items: [ordinary] }, reason: exactFields },
    { label: "unexpected version", value: { ...manifest, version: 2 }, reason: invalidManifest },
    { label: "wrong upstream ID format", value: { ...manifest, upstream: id("f", "sha256") }, reason: invalidManifest },
    { label: "nontext upstream", value: { ...manifest, upstream: 1 }, reason: invalidManifest },
    { label: "nonarray fixes", value: { ...manifest, fixes: ordinary }, reason: invalidManifest },
    { label: "zero fixes", value: { ...manifest, fixes: [] }, reason: invalidManifest },
    { label: "four fixes", value: { ...manifest, fixes: [pair(1), pair(2), pair(3), pair(4)] }, reason: invalidManifest },
    { label: "unexpected fix field", value: withFix({ ...ordinary, note: "review" }), reason: exactFields },
    { label: "nontext label", value: withFix({ ...ordinary, label: 1 }), reason: invalidPair },
    { label: "zero fix number", value: withFix({ ...ordinary, label: "fix-0" }), reason: invalidPair },
    { label: "wrong producer ID format", value: withFix({ ...ordinary, producer: id("1", "sha256") }), reason: invalidPair },
    { label: "no replacements", value: withFix({ ...ordinary, replacements: [], stages: [] }), reason: invalidPair },
    { label: "five replacements", value: withFix(pair(1, format, ["a", "b", "c", "d", "e"])), reason: invalidPair },
    { label: "missing stage", value: withFix({ ...ordinary, stages: ordinary.stages.slice(1) }), reason: invalidPair },
    { label: "unexpected replacement field", value: withReplacement({ ...replacement, note: "review" }), reason: exactFields },
    { label: "executable replacement", value: withReplacement({ ...replacement, mode: "100755" }), reason: invalidReplacement },
    { label: "wrong replacement blob format", value: withReplacement({ ...replacement, blob: id("b", "sha256") }), reason: invalidReplacement },
    { label: "nontext byte digest", value: withReplacement({ ...replacement, sha256: 1 }), reason: invalidReplacement },
    { label: "wrong byte digest", value: withReplacement({ ...replacement, sha256: id("d") }), reason: invalidReplacement },
    { label: "nonliteral path", value: withReplacement({ ...replacement, path: "./src/progress.ts" }), reason: invalidReplacement },
    { label: "file outside phase replacements", value: withReplacement({ ...replacement, file: "src/notes.txt" }), reason: invalidReplacement },
    { label: "unexpected stage field", value: withStage({ ...ordinaryStage, note: "review" }), reason: exactFields },
    { label: "nonregular stage mode", value: withStage({ ...ordinaryStage, mode: "120000" }), reason: invalidStage },
    { label: "wrong stage blob format", value: withStage({ ...ordinaryStage, blob: id("b", "sha256") }), reason: invalidStage },
    { label: "invalid stage number", value: withStage({ ...ordinaryStage, stage: 4 }), reason: invalidStage },
    { label: "stage names an undeclared file", value: withStage({ ...ordinaryStage, path: "src/other.ts" }), reason: invalidStage },
    { label: "duplicate stage", value: withStage({ ...ordinaryStage, stage: 2 }), reason: invalidStage },
  ])("rejects $label with the exact diagnostic", ({ value, reason }) => {
    expect(() => decode(value)).toThrow(new Error(reason));
  });

  it.each(["path", "file"] as const)("rejects a duplicated replacement %s in one pair", (field) => {
    const fix = pair(1, format, [path, "src/other.ts"]);
    const first = fix.replacements[0];
    const second = fix.replacements[1];
    if (first === undefined || second === undefined) throw new Error("Missing pair fixture data");
    expect(() => decode(withFix({ ...fix, replacements: [first, { ...second, [field]: first[field] }] })))
      .toThrow(new Error(invalidReplacement));
  });

  it.each(["label", "original", "producer"] as const)("rejects a duplicated pair %s", (field) => {
    const other = { ...pair(2), [field]: ordinary[field] };
    expect(() => decode({ ...manifest, fixes: [ordinary, other] })).toThrow(new Error("duplicate replay resolution pair"));
  });
});

describe("Git NUL record decoding", () => {
  it("preserves the order and interior empty records", () => {
    expect(decodeGitNulRecords(Buffer.from("second\0\0first\0"))).toEqual(["second", "", "first"]);
    expect(decodeGitNulRecords(Buffer.from("\0"))).toEqual([""]);
  });

  it.each([
    { label: "empty bytes", input: Buffer.alloc(0) },
    { label: "no terminal delimiter", input: Buffer.from("first\0second") },
    { label: "invalid UTF-8", input: Buffer.from([0xc3, 0x28, 0]) },
  ])("rejects $label", ({ input }) => {
    expect(() => decodeGitNulRecords(input)).toThrow(new Error("invalid Git NUL record"));
  });
});

describe("exact text boundaries in replay declarations", () => {
  it("rejects a replacement digest with text before or after its 64 hex digits", () => {
    const digest = replacement.sha256;
    expect(() => decode(withReplacement({ ...replacement, sha256: `x${digest}` })))
      .toThrow(new Error(invalidReplacement));
    expect(() => decode(withReplacement({ ...replacement, sha256: `${digest}x` })))
      .toThrow(new Error(invalidReplacement));
  });

  it("rejects a SHA-256 upstream object ID with text before or after its 64 hex digits", () => {
    const main = id("f", "sha256");
    const fixes = [pair(1, "sha256")];
    const decodeMain = (upstream: string) => decodeReplayDeclaration(bytes({ version: 1, upstream, fixes }), "sha256", phaseDir);
    expect(() => decodeMain(`x${main}`)).toThrow(new Error(invalidManifest));
    expect(() => decodeMain(`${main}x`)).toThrow(new Error(invalidManifest));
  });

  it("rejects list-valued IDs and digests even when the element is well formed", () => {
    expect(() => decode(withFix({ ...ordinary, producer: [ordinary.producer] }))).toThrow(new Error(invalidPair));
    expect(() => decode(withReplacement({ ...replacement, blob: [replacement.blob] })))
      .toThrow(new Error(invalidReplacement));
    expect(() => decode(withReplacement({ ...replacement, sha256: [replacement.sha256] })))
      .toThrow(new Error(invalidReplacement));
    expect(() => decode(withStage({ ...ordinaryStage, blob: [ordinaryStage.blob] }))).toThrow(new Error(invalidStage));
  });

  it("rejects nontext replacement path and file fields with the replacement diagnostic", () => {
    const nullPath = {
      ...ordinary,
      replacements: [{ ...replacement, path: null }],
      stages: ordinary.stages.map((stage) => ({ ...stage, path: null })),
    };
    expect(() => decode(withFix(nullPath))).toThrow(new Error(invalidReplacement));
    expect(() => decode(withReplacement({ ...replacement, file: [replacement.file] })))
      .toThrow(new Error(invalidReplacement));
  });

  it("rejects a list-valued upstream even when the element is a valid object ID", () => {
    expect(() => decode({ ...manifest, upstream: [upstream] })).toThrow(new Error(invalidManifest));
  });

  it("rejects fix labels with extra text or a nontext wrapper", () => {
    expect(() => decode(withFix({ ...ordinary, label: "other-fix-1" }))).toThrow(new Error(invalidPair));
    expect(() => decode(withFix({ ...ordinary, label: "fix-1-extra" }))).toThrow(new Error(invalidPair));
    expect(() => decode(withFix({ ...ordinary, label: [ordinary.label] }))).toThrow(new Error(invalidPair));
  });

  it("preserves an exact positive multi-digit fix label", () => {
    const fixes = [{ ...ordinary, label: "fix-12" }];
    expect(decode({ ...manifest, fixes })).toEqual({ upstream, fixes });
  });
});

describe("committed replay record validation", () => {
  const blob = id("b");
  const rawTree = id("a");
  const literalPath = "src/nested-path/literal.name.ts";
  const stages = [1, 2, 3].map((stage) => ({ mode: "100644", blob: id(String(stage)), stage, path: literalPath }));
  const records = (...values: string[]) => Buffer.from(`${values.join("\0")}\0`);
  const stageRecords = stages.map(({ mode, blob: objectId, stage, path: filename }) =>
    `${mode} ${objectId} ${String(stage)}\t${filename}`);
  const blobRecord = `100644 blob ${blob}\t${literalPath}`;
  const exactFileError = "replay resolution input must be an exact committed regular file";
  const conflictError = "declared raw merge tree or exact conflict stages disagree";

  it("returns the exact committed regular blob with or without a declared identity", () => {
    expect(requireCommittedReplayBlob(records(blobRecord), literalPath, blob)).toBe(blob);
    expect(requireCommittedReplayBlob(records(blobRecord), literalPath)).toBe(blob);
  });

  it("requires the literal path, declared blob identity, regular mode and blob type", () => {
    expect(() => requireCommittedReplayBlob(records(blobRecord), "src/other.ts", blob)).toThrow(exactFileError);
    expect(() => requireCommittedReplayBlob(records(blobRecord), literalPath, id("c"))).toThrow(exactFileError);
    expect(() => requireCommittedReplayBlob(records(`100755 blob ${blob}\t${literalPath}`), literalPath)).toThrow(exactFileError);
    expect(() => requireCommittedReplayBlob(records(`040000 tree ${blob}\t${literalPath}`), literalPath)).toThrow(exactFileError);
  });

  it("requires one well-framed committed blob record", () => {
    for (const output of [records(""), records(blobRecord, blobRecord), records(blobRecord, "")]) {
      expect(() => requireCommittedReplayBlob(output, literalPath)).toThrow(exactFileError);
    }
    for (const output of [Buffer.from(blobRecord), Buffer.from([0xff, 0])]) {
      expect(() => requireCommittedReplayBlob(output, literalPath)).toThrow("invalid Git NUL record");
    }
  });

  it("rejects extra text before or after a committed regular blob record", () => {
    expect(() => requireCommittedReplayBlob(records(`prefix ${blobRecord}`), literalPath)).toThrow(exactFileError);
    expect(() => requireCommittedReplayBlob(records(`${blobRecord}\ntrailing text`), literalPath)).toThrow(exactFileError);
  });

  it("admits only a nonnegative safe size at or below the supplied inclusive limit", () => {
    const limit = 128 * 1024;
    expect(() => {
      requireCommittedReplayBlobSize("0\n", limit);
    }).not.toThrow();
    expect(() => {
      requireCommittedReplayBlobSize(` ${String(limit)}\n`, limit);
    }).not.toThrow();
    for (const size of ["-1", "1.5", "not a size", String(Number.MAX_SAFE_INTEGER + 1), String(limit + 1)]) {
      expect(() => {
        requireCommittedReplayBlobSize(size, limit);
      }).toThrow("replay resolution input exceeds byte limit");
    }
    expect(() => {
      requireCommittedReplayBlobSize(String(Number.MAX_SAFE_INTEGER + 1), Number.MAX_SAFE_INTEGER + 1);
    })
      .toThrow("replay resolution input exceeds byte limit");
  });

  it("admits the exact raw tree and ordered conflict stages for the literal path", () => {
    expect(() => {
      requireReplayConflictTranscript(records(rawTree, ...stageRecords), rawTree, stages);
    }).not.toThrow();
  });

  it("requires the exact raw tree and every conflict stage in its declared order", () => {
    const [stageOne = "", stageTwo = "", stageThree = ""] = stageRecords;
    const variants = [
      records(id("e"), ...stageRecords),
      records(rawTree, stageOne, `100644 ${id("d")} 2\t${literalPath}`, stageThree),
      records(rawTree, stageTwo, stageOne, stageThree),
      records(rawTree, stageOne, stageTwo),
      records(rawTree, ...stageRecords, stageThree),
    ];
    for (const transcript of variants) {
      expect(() => {
        requireReplayConflictTranscript(transcript, rawTree, stages);
      }).toThrow(conflictError);
    }
  });

  it("checks the conflict transcript byte limit before decoding or comparing records", () => {
    const limit = 64 * 1024;
    expect(() => {
      requireReplayConflictTranscript(Buffer.alloc(limit + 1, 0xff), rawTree, stages);
    })
      .toThrow("raw merge transcript exceeds byte limit");
    expect(() => {
      requireReplayConflictTranscript(records("a".repeat(limit - 1)), rawTree, stages);
    }).toThrow(conflictError);
  });
});

describe("replay HTTPS origin validation", () => {
  const policyError = "replay resolutions require an HTTPS or exact local origin";

  it("accepts HTTPS origins with ordinary paths and the existing URL normalization", () => {
    const origins = [
      "https://example.test/owner/repository.git",
      "HTTPS://example.test:8443/nested/repository.git",
      "https://example.test/repository.git?",
      "https://example.test/repository.git#",
    ];
    for (const origin of origins) {
      expect(() => {
        requireReplayHttpsOrigin(origin);
      }).not.toThrow();
    }
  });

  it("rejects parsed non-HTTPS URL schemes with the existing policy diagnostic", () => {
    for (const origin of ["http://example.test/repository.git", "file:///tmp/origin.git"]) {
      expect(() => {
        requireReplayHttpsOrigin(origin);
      }).toThrow(policyError);
    }
  });

  it("rejects each parsed username, password, query and fragment independently", () => {
    const origins = [
      "https://fixture@example.test/repository.git",
      "https://:fixture@example.test/repository.git",
      "https://example.test/repository.git?fixture",
      "https://example.test/repository.git#fixture",
    ];
    for (const origin of origins) {
      expect(() => {
        requireReplayHttpsOrigin(origin);
      }).toThrow(policyError);
    }
  });

  it("preserves the URL parser TypeError for malformed syntax", () => {
    expect(() => {
      requireReplayHttpsOrigin("not a URL");
    }).toThrow(TypeError);
  });
});

describe("replay live main record matching", () => {
  it("matches the exact pinned main record for both supported object formats", () => {
    const sha1 = id("a", "sha1");
    const sha256 = id("b", "sha256");
    expect(matchesReplayLiveMainRecord(`${sha1}\trefs/heads/main\n`, sha1)).toBe(true);
    expect(matchesReplayLiveMainRecord(`${sha256}\trefs/heads/main\n`, sha256)).toBe(true);
  });

  it("rejects a different object or ref and any change to raw record framing", () => {
    const upstream = id("a");
    const exact = `${upstream}\trefs/heads/main\n`;
    const outputs = [
      `${id("b")}\trefs/heads/main\n`,
      `${upstream}\trefs/heads/other\n`,
      `${upstream} refs/heads/main\n`,
      exact.trimEnd(),
      `${upstream}\trefs/heads/main\r\n`,
      exact + exact,
    ];
    for (const output of outputs) {
      expect(matchesReplayLiveMainRecord(output, upstream)).toBe(false);
    }
  });
});
