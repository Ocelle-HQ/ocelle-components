import type { Finding } from "../findings.ts";
import type { MutationScope } from "./recheck-evidence.ts";

export interface HostedJobIdentity {
  readonly repository: string;
  readonly workflow: string;
  readonly caller: "pull-request" | "release";
  readonly revision: string;
  readonly runId: number;
  readonly attempt: number;
  readonly jobId: number;
  readonly checkId: number;
}

export interface HostedStartHandoff {
  readonly identity: HostedJobIdentity;
  readonly startedAtMs: number;
  readonly sampledAtMs: number;
  readonly precisionMs: number;
  readonly expiresAtMs: number;
  readonly signature: string;
}

export interface HostedCompletion {
  readonly identity: HostedJobIdentity;
  readonly completedAtMs: number;
  readonly conclusion: string;
}

export interface HostedStartRequest {
  readonly expected: HostedJobIdentity;
  readonly scopes: readonly MutationScope[];
  readonly authority: "authenticated" | "denied";
  readonly handoff?: unknown;
  readonly clock: { readonly serviceNowMs: number; readonly monotonicNowMs: number; readonly uncertaintyMs: number };
  readonly verificationKey: string;
  readonly verifySignature: (handoff: HostedStartHandoff, verificationKey: string) => boolean;
  readonly findings: readonly Finding[];
}

export interface HostedTimingRequest extends HostedStartRequest {
  readonly completion?: unknown;
  readonly localElapsedMs: number;
}

export interface VerifiedHostedStart {
  readonly identity: HostedJobIdentity;
  readonly serviceStartMs: number;
  readonly monotonicStartMs: number;
  readonly monotonicCutoffMs: number;
}

export interface VerifiedHostedTiming extends VerifiedHostedStart {
  readonly serviceDurationMs: number;
  readonly headroomMs: number;
}

export interface HostedProducer {
  readonly identity: HostedJobIdentity;
  readonly shard: string;
  readonly role: string;
  readonly uploadStep: string;
}

export interface HostedUpload extends HostedProducer {
  readonly artifactId: number;
  readonly byteCount: number;
  readonly sha256: string;
}

export interface HostedArtifactLimits {
  readonly transferBytes: number;
  readonly archiveMembers: number;
  readonly decodedBytes: number;
  readonly parsedRecords: number;
}

export interface HostedArtifactMember {
  readonly name: string;
  readonly kind: "file" | "directory" | "symlink";
  readonly bytes: Uint8Array;
  readonly records: readonly unknown[];
}

export interface HostedArtifactRequest {
  readonly expected: HostedProducer;
  readonly authority: "authenticated" | "denied";
  readonly upload?: unknown;
  readonly artifactId: number;
  readonly expectedMembers: readonly string[];
  readonly limits: HostedArtifactLimits;
  readonly read: (artifactId: number, maximumBytes: number) => AsyncIterable<Uint8Array>;
  readonly decode: (bytes: Uint8Array, limits: HostedArtifactLimits) => Iterable<HostedArtifactMember>;
  readonly findings: readonly Finding[];
}

export interface VerifiedHostedArtifact {
  readonly upload: HostedUpload;
  readonly members: readonly HostedArtifactMember[];
}

interface UnavailableHostedEvidence {
  readonly kind: "unavailable";
  readonly reason: string;
  readonly findings: readonly Finding[];
}

export type HostedEvidence<T> = UnavailableHostedEvidence | {
  readonly kind: "verified";
  readonly evidence: T;
  readonly findings: readonly Finding[];
};

const unavailable = (): UnavailableHostedEvidence => ({ kind: "unavailable", reason: "scaffold", findings: [] });

export const validateHostedStart: (request: HostedStartRequest) => HostedEvidence<VerifiedHostedStart> = unavailable;

export const validateHostedTiming: (request: HostedTimingRequest) => HostedEvidence<VerifiedHostedTiming> = unavailable;

export const validateHostedArtifact: (request: HostedArtifactRequest) => Promise<HostedEvidence<VerifiedHostedArtifact>> =
  () => Promise.resolve(unavailable());
