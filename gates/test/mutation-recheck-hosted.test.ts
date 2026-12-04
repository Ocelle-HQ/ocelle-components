import { createHash, generateKeyPairSync, sign, verify } from "node:crypto";
import { setImmediate } from "node:timers/promises";
import { gunzipSync, gzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import type { Finding } from "../lib/findings.ts";
import type { MutationScope } from "../lib/mutation/recheck-evidence.ts";
import { validateHostedArtifact, validateHostedStart, validateHostedTiming } from "../lib/mutation/recheck-hosted.ts";
import type {
  HostedArtifactMember, HostedArtifactRequest, HostedCompletion, HostedJobIdentity, HostedProducer, HostedStartHandoff,
  HostedStartRequest, HostedTimingRequest, HostedUpload,
} from "../lib/mutation/recheck-hosted.ts";

const findings: readonly Finding[] = [
  { location: { path: "packages/tokens/src/example.ts", line: 7 }, gate: "mutation", rule: "StringLiteral", message: "original survivor" },
];
const unavailable = { kind: "unavailable", findings } as const;
const expected: HostedJobIdentity = {
  repository: "Ocelle-HQ/ocelle-components", workflow: "mutation-recheck-shadow.yml", caller: "pull-request",
  revision: "7".repeat(40), runId: 101, attempt: 2, jobId: 301, checkId: 401,
};
const startedAtMs = 1_700_000_000_000;
const clock = { serviceNowMs: startedAtMs + 1_500, monotonicNowMs: 12_000, uncertaintyMs: 4 };
const signer = generateKeyPairSync("ed25519");
const verificationKey = signer.publicKey.export({ type: "spki", format: "pem" });
const signedFields = {
  identity: expected, startedAtMs, sampledAtMs: startedAtMs + 1_000, precisionMs: 1, expiresAtMs: startedAtMs + 5_000,
};

function signedHandoff(fields: Partial<Omit<HostedStartHandoff, "signature">> = {}): HostedStartHandoff {
  const body = { ...signedFields, ...fields };
  const signature = sign(null, Buffer.from(JSON.stringify(body)), signer.privateKey).toString("base64");
  return { ...body, signature };
}

function startRequest(fields: Partial<HostedStartRequest> = {}): HostedStartRequest {
  return {
    expected, scopes: ["ordinary"], authority: "authenticated", handoff: signedHandoff(), clock, verificationKey, findings,
    verifySignature: ({ signature, ...record }, key) => verify(null, Buffer.from(JSON.stringify(record)), key, Buffer.from(signature, "base64")),
    ...fields,
  };
}

function timingRequest(scopes: readonly MutationScope[], ceilingMs: number, serviceDurationMs: number): HostedTimingRequest {
  // The live clock sample belongs to admission. The independent completion is collected afterward.
  const completion: HostedCompletion = { identity: expected, completedAtMs: startedAtMs + serviceDurationMs, conclusion: "success" };
  return { ...startRequest({ scopes }), localElapsedMs: ceilingMs - 200, completion };
}

describe("signed hosted Mutation job start", () => {
  it("bounds the ordinary monotonic cutoff using the authenticated start and full clock uncertainty", () => {
    const result = validateHostedStart(startRequest());
    expect(result).toMatchObject({ kind: "verified", evidence: { identity: expected, serviceStartMs: startedAtMs }, findings });
    const cutoff = result.kind === "verified" ? result.evidence.monotonicCutoffMs : undefined;
    const nominalCutoff = clock.monotonicNowMs - (clock.serviceNowMs - startedAtMs) + 600_000;
    expect(cutoff).toBeLessThanOrEqual(nominalCutoff - clock.uncertaintyMs);
    expect(cutoff).toBeGreaterThan(clock.monotonicNowMs);
  });

  it("accepts a caller-matched release with its own signed job identity", () => {
    const release: HostedJobIdentity = { ...expected, caller: "release", jobId: 302, checkId: 402 };
    const result = validateHostedStart(startRequest({ expected: release, handoff: signedHandoff({ identity: release }) }));
    expect(result).toMatchObject({ kind: "verified", evidence: { identity: release, serviceStartMs: startedAtMs }, findings });
  });

  it.each([
    { label: "repository", fields: { repository: "example/receipt-fixture" } },
    { label: "workflow", fields: { workflow: "other.yml" } },
    { label: "caller", fields: { caller: "release" } },
    { label: "revision", fields: { revision: "8".repeat(40) } },
    { label: "run", fields: { runId: 102 } },
    { label: "attempt", fields: { attempt: 3 } },
    { label: "job", fields: { jobId: 302 } },
    { label: "check", fields: { checkId: 402 } },
  ] as const)("rejects a valid signature over a different $label", ({ fields }) => {
    const handoff = signedHandoff({ identity: { ...expected, ...fields } });
    expect(validateHostedStart(startRequest({ handoff }))).toMatchObject(unavailable);
  });

  it.each([
    { label: "expired signature", handoff: signedHandoff({ expiresAtMs: clock.serviceNowMs - 1 }) },
    { label: "postdated start", handoff: signedHandoff({ startedAtMs: signedFields.sampledAtMs + 1 }) },
    { label: "invalid clock precision", handoff: signedHandoff({ precisionMs: -1 }) },
    { label: "altered signed timestamp", handoff: { ...signedHandoff(), startedAtMs: startedAtMs - 1 } },
    { label: "absent signed handoff", handoff: undefined },
    { label: "incomplete signed handoff", handoff: { identity: expected } },
  ])("retains known findings for $label", ({ handoff }) => {
    expect(validateHostedStart(startRequest({ handoff }))).toMatchObject(unavailable);
  });

  it("keeps the legacy result authoritative when metadata read access is denied despite a valid handoff", () => {
    const request = startRequest({ authority: "denied" });
    expect(validateHostedStart(request)).toMatchObject(unavailable);
    expect(validateHostedTiming({ ...timingRequest(["ordinary"], 600_000, 598_000), authority: "denied" })).toMatchObject(unavailable);
  });

  it("rejects a matching start record signed by an unrelated fixture key", () => {
    const anotherSigner = generateKeyPairSync("ed25519");
    const signature = sign(null, Buffer.from(JSON.stringify(signedFields)), anotherSigner.privateKey).toString("base64");
    const handoff = { ...signedFields, signature };
    expect(verify(null, Buffer.from(JSON.stringify(signedFields)), anotherSigner.publicKey, Buffer.from(signature, "base64"))).toBe(true);
    const result = validateHostedStart(startRequest({ handoff }));
    expect(result).toMatchObject(unavailable);
    expect(result).not.toHaveProperty("evidence");
  });
});

describe("independent hosted Mutation completion time", () => {
  it.each([
    { scopes: ["ordinary"], cap: 600_000 }, { scopes: ["elements"], cap: 4_500_000 },
    { scopes: ["ordinary", "elements"], cap: 4_500_000 },
  ] as const)("accepts exactly $cap ms of authenticated service time for $scopes", ({ scopes, cap }) => {
    const result = validateHostedTiming(timingRequest(scopes, cap, cap));
    expect(result).toMatchObject({ kind: "verified", evidence: { identity: expected, serviceStartMs: startedAtMs,
      serviceDurationMs: cap, headroomMs: 0 }, findings });
  });

  it.each([
    { scopes: ["ordinary"], cap: 600_000 }, { scopes: ["elements"], cap: 4_500_000 },
    { scopes: ["ordinary", "elements"], cap: 4_500_000 },
  ] as const)("refuses service time one 1 ms tick above $cap for $scopes even with gate-local time inside the cap", ({ scopes, cap }) => {
    const result = validateHostedTiming(timingRequest(scopes, cap, cap + signedFields.precisionMs));
    expect(result).toMatchObject(unavailable);
    expect(result).not.toHaveProperty("evidence");
  });

  it("derives positive headroom from service duration, including time before gate entry", () => {
    const result = validateHostedTiming({ ...timingRequest(["ordinary"], 600_000, 599_750), localElapsedMs: 570_000 });
    expect(result).toMatchObject({ kind: "verified", evidence: { serviceDurationMs: 599_750, headroomMs: 250 }, findings });
  });

  it.each([
    { scopes: ["ordinary"], cap: 600_000 }, { scopes: ["ordinary", "elements"], cap: 4_500_000 },
  ] as const)("keeps in-budget $cap ms timing unavailable when independent authority is denied", ({ scopes, cap }) => {
    const request = timingRequest(scopes, cap, cap - 1);
    const allowed = validateHostedTiming(request);
    const denied = validateHostedTiming({ ...request, authority: "denied" });
    expect([allowed, denied]).toMatchObject([
      { kind: "verified", evidence: { identity: expected, serviceDurationMs: cap - 1, headroomMs: 1 }, findings },
      unavailable,
    ]);
    expect(denied).not.toHaveProperty("evidence");
  });

  it.each([
    { label: "missing completion", completion: undefined },
    { label: "timestamp missing", completion: { identity: expected, conclusion: "success" } },
    { label: "non-numeric timestamp", completion: { identity: expected, completedAtMs: "finished", conclusion: "success" } },
    { label: "completion before start", completion: { identity: expected, completedAtMs: startedAtMs - 1, conclusion: "success" } },
    { label: "cancelled job", completion: { identity: expected, completedAtMs: startedAtMs + 5_000, conclusion: "cancelled" } },
    { label: "different attempt", completion: { identity: { ...expected, attempt: 3 }, completedAtMs: startedAtMs + 5_000, conclusion: "success" } },
    { label: "different check", completion: { identity: { ...expected, checkId: 402 }, completedAtMs: startedAtMs + 5_000, conclusion: "success" } },
    { label: "different caller", completion: { identity: { ...expected, caller: "release" }, completedAtMs: startedAtMs + 5_000, conclusion: "success" } },
    { label: "different workflow", completion: { identity: { ...expected, workflow: "other.yml" }, completedAtMs: startedAtMs + 5_000, conclusion: "success" } },
  ])("keeps $label unavailable despite an authenticated start and valid local time", ({ completion }) => {
    expect(validateHostedTiming({ ...timingRequest(["ordinary"], 600_000, 5_000), completion })).toMatchObject(unavailable);
  });
});

const producer: HostedProducer = { identity: expected, shard: "ordinary-1", role: "recheck-receipt", uploadStep: "upload-recheck-evidence" };
const record = { observed: "completed fixture", values: ["alpha", "beta"] };
const decoded = Buffer.from(JSON.stringify(record));
const wire = gzipSync(decoded);
const expectedMember: HostedArtifactMember = { name: "receipt.json", kind: "file", bytes: decoded, records: [record] };
const upload: HostedUpload = { ...producer, artifactId: 501, byteCount: wire.length, sha256: createHash("sha256").update(wire).digest("hex") };
const limits = { transferBytes: wire.length, archiveMembers: 1, decodedBytes: decoded.length, parsedRecords: 1 };

async function* transfer(chunks: readonly Uint8Array[]): AsyncIterable<Uint8Array> {
  for (const chunk of chunks) {
    await setImmediate();
    yield chunk;
  }
}

function artifactFixture() {
  const midpoint = Math.floor(wire.length / 2);
  const read = vi.fn<HostedArtifactRequest["read"]>(() => transfer([wire.subarray(0, midpoint), wire.subarray(midpoint)]));
  const decode = vi.fn<HostedArtifactRequest["decode"]>((bytes) => {
    const data = gunzipSync(bytes);
    return [{ ...expectedMember, bytes: data, records: [JSON.parse(data.toString("utf8")) as unknown] }];
  });
  const request: HostedArtifactRequest = {
    expected: producer, upload, authority: "authenticated", artifactId: upload.artifactId,
    expectedMembers: [expectedMember.name], limits, findings, read, decode,
  };
  return { request, read, decode };
}

function expectExactDecoderInput(decode: ReturnType<typeof artifactFixture>["decode"], declared: HostedArtifactRequest["limits"]): void {
  expect(decode).toHaveBeenCalledTimes(1);
  const [bytes, providedLimits] = decode.mock.calls[0] ?? [];
  expect(bytes === undefined ? undefined : [...bytes]).toEqual([...wire]);
  expect(providedLimits).toEqual(declared);
}

describe("hosted Mutation artifact admission", () => {
  it("admits authenticated upload provenance and exact transfer, digest, decoded size and records at their limits", async () => {
    const { request, read, decode } = artifactFixture();
    const result = await validateHostedArtifact(request);
    expect(result).toMatchObject({ kind: "verified", evidence: { upload }, findings });
    const members = result.kind === "verified" ? result.evidence.members : [];
    expect(members.map(({ bytes, ...member }) => ({ ...member, bytes: [...bytes] }))).toEqual([{ ...expectedMember, bytes: [...decoded] }]);
    expect(read).toHaveBeenCalledExactlyOnceWith(upload.artifactId, limits.transferBytes);
    expectExactDecoderInput(decode, limits);
  });

  it.each([
    { label: "same-run same-attempt wrong producer job", change: { identity: { ...expected, jobId: 302 } } },
    { label: "wrong producer check", change: { identity: { ...expected, checkId: 402 } } },
    { label: "wrong attempt", change: { identity: { ...expected, attempt: 1 } } },
    { label: "wrong role", change: { role: "initial-run-report" } },
    { label: "wrong upload step", change: { uploadStep: "upload-test-output" } },
    { label: "wrong shard", change: { shard: "ordinary-2" } },
    { label: "wrong immutable artifact ID", change: { artifactId: 502 } },
    { label: "malformed upload count", change: { byteCount: "many" } },
  ])("refuses $label before fetching the otherwise identical bytes", async ({ change }) => {
    const { request, read, decode } = artifactFixture();
    const result = await validateHostedArtifact({ ...request, upload: { ...upload, ...change } });
    expect(result).toMatchObject(unavailable);
    expect(read).not.toHaveBeenCalled();
    expect(decode).not.toHaveBeenCalled();
  });

  it("refuses artifact transfer when independent read-only authority is denied", async () => {
    const { request, read, decode } = artifactFixture();
    expect(await validateHostedArtifact({ ...request, authority: "denied" })).toMatchObject(unavailable);
    expect(read).not.toHaveBeenCalled();
    expect(decode).not.toHaveBeenCalled();
  });

  it("cannot substitute readable identical bytes for an absent independent upload record", async () => {
    const { request, read, decode } = artifactFixture();
    const result = await validateHostedArtifact({ ...request, upload: undefined });
    expect(result).toMatchObject(unavailable);
    expect(result).not.toHaveProperty("evidence");
    expect(read).not.toHaveBeenCalled();
    expect(decode).not.toHaveBeenCalled();
  });

  it.each([
    { label: "validly formatted but incorrect byte digest", change: { sha256: "0".repeat(64) } },
    { label: "byte count shorter than the delivered object", change: { byteCount: wire.length - 1 } },
  ])("refuses authenticated $label before decoding", async ({ change }) => {
    const { request, read, decode } = artifactFixture();
    expect(await validateHostedArtifact({ ...request, upload: { ...upload, ...change } })).toMatchObject(unavailable);
    expect(read).toHaveBeenCalledTimes(1);
    expect(decode).not.toHaveBeenCalled();
  });

  it("refuses excess declared transfer size before opening the bounded stream", async () => {
    const { request, read, decode } = artifactFixture();
    expect(await validateHostedArtifact({ ...request, limits: { ...limits, transferBytes: wire.length - 1 } })).toMatchObject(unavailable);
    expect(read).not.toHaveBeenCalled();
    expect(decode).not.toHaveBeenCalled();
  });

  it("stops a transfer that crosses its wire-byte cap while the planned decoded result remains in bounds", async () => {
    const { request, decode } = artifactFixture();
    const delivered: number[] = [];
    const read = vi.fn<HostedArtifactRequest["read"]>(async function* () {
      for await (const chunk of transfer([wire, Uint8Array.of(0), Uint8Array.of(0)])) {
        delivered.push(chunk.length);
        yield chunk;
      }
    });
    expect(await validateHostedArtifact({ ...request, read })).toMatchObject(unavailable);
    expect(read).toHaveBeenCalledExactlyOnceWith(upload.artifactId, limits.transferBytes);
    expect(delivered).toEqual([wire.length, 1]);
    expect(decode).not.toHaveBeenCalled();
  });

  it("refuses a decoded-byte overflow after independently accepting the exact in-bounds transfer", async () => {
    const { request, read, decode } = artifactFixture();
    const bounded = { ...limits, decodedBytes: decoded.length - 1 };
    expect(await validateHostedArtifact({ ...request, limits: bounded })).toMatchObject(unavailable);
    expect(read).toHaveBeenCalledExactlyOnceWith(upload.artifactId, limits.transferBytes);
    expectExactDecoderInput(decode, bounded);
  });

  it.each([
    { label: "missing expected member", members: [] },
    { label: "unrecognized member", members: [{ ...expectedMember, name: "unexpected.json" }] },
    { label: "nonregular member", members: [{ ...expectedMember, kind: "directory" }] },
    { label: "decoded record limit", members: [{ ...expectedMember, records: [record, record] }] },
  ] satisfies readonly { readonly label: string; readonly members: readonly HostedArtifactMember[] }[])(
    "rejects $label after successful transfer verification", async ({ members }) => {
      const { request, read, decode } = artifactFixture();
      decode.mockReturnValue(members);
      expect(await validateHostedArtifact(request)).toMatchObject(unavailable);
      expect(read).toHaveBeenCalledTimes(1);
      expect(decode).toHaveBeenCalledTimes(1);
    },
  );

  it("rejects duplicate regular members even when the declared count, byte and record bounds allow both", async () => {
    const { request, read, decode } = artifactFixture();
    decode.mockReturnValue([expectedMember, expectedMember]);
    const bounded = { ...limits, archiveMembers: 2, decodedBytes: 2 * decoded.length, parsedRecords: 2 };
    expect(await validateHostedArtifact({ ...request, limits: bounded })).toMatchObject(unavailable);
    expect(read).toHaveBeenCalledTimes(1);
    expectExactDecoderInput(decode, bounded);
  });
});
