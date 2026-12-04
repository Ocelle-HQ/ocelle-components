import type { MutantVerdict, RunEntry, StrykerRun } from "./report.ts";

export type MutationScope = "ordinary" | "elements";

export interface MutationConfiguration {
  readonly scope: MutationScope;
  readonly sha256: string;
}

interface MutationPosition {
  readonly line: number;
  readonly column: number;
}

export interface MutantIdentity {
  readonly configuration: MutationConfiguration;
  readonly path: string;
  readonly location: { readonly start: MutationPosition; readonly end: MutationPosition };
  readonly mutator: string;
  readonly replacement?: string;
}

interface ConsumedInput {
  readonly path: string;
  readonly resolvedPath: string;
  readonly sha256: string;
}

export interface OriginalInputs {
  readonly invocationId: string;
  readonly base: string;
  readonly head: string;
  readonly tree?: string;
  readonly configuration: MutationConfiguration;
  readonly selection: readonly RunEntry[];
  readonly reads: readonly ConsumedInput[];
  readonly runtimeSha256: string;
  readonly launchSha256: string;
}

export interface OriginalObservation {
  readonly inputs: OriginalInputs;
  readonly run: StrykerRun;
  readonly generated: readonly MutantIdentity[];
  readonly completion?: {
    readonly invocationId: string;
    readonly stage: "reporter" | "after-disposal";
    readonly outcome: "normal" | "quality-threshold" | "failed";
    readonly reportSha256: string;
  };
  readonly childClosure?: {
    readonly invocationId: string;
    readonly exitCode: number | null;
    readonly closed: boolean;
  };
}

interface UnavailableEvidence {
  readonly kind: "unavailable";
  readonly reason: string;
}

export type OriginalEvidence = UnavailableEvidence | {
  readonly kind: "verified";
  readonly verdict: Extract<MutantVerdict, { readonly ok: true }>;
  readonly retryTargets: readonly MutantIdentity[];
};

export interface RetryExpectation {
  readonly target: MutantIdentity;
  readonly generated: readonly MutantIdentity[];
}

export interface RetryInventory {
  readonly discovered: readonly MutantIdentity[];
  readonly evaluated: readonly MutantIdentity[];
  readonly results: readonly { readonly target: MutantIdentity; readonly status: string }[];
}

export type RetryEvidence = UnavailableEvidence | {
  readonly kind: "verified";
  readonly result: RetryInventory["results"][number];
};

export const validateOriginalEvidence: (expected: OriginalInputs, observed?: OriginalObservation) => OriginalEvidence =
  () => ({ kind: "unavailable", reason: "scaffold" });

export const reconcileRetryEvidence: (expected: RetryExpectation, observed: RetryInventory) => RetryEvidence =
  () => ({ kind: "unavailable", reason: "scaffold" });
