import type { collectPreparedPlantProof } from "./plants-hosted-proof-collector.ts";

type ProofRequest = Parameters<typeof collectPreparedPlantProof>[1];
type ProofActions = Parameters<typeof collectPreparedPlantProof>[2];

interface RepositoryIdentity {
  readonly name: string;
  readonly id: number;
}

interface VerifiedEvent {
  readonly event: string;
  readonly repository: RepositoryIdentity;
  readonly headRepository: RepositoryIdentity;
  readonly baseRepository: RepositoryIdentity;
  readonly headRef: string;
  readonly baseRef: string;
  readonly ref: string;
  readonly pullRequest: ProofRequest["tested"]["pr"];
  readonly checkout: ProofRequest["tested"]["checkout"];
  readonly runId: number;
  readonly attempt: number;
  readonly workflow: { readonly id: number; readonly path: string; readonly ref: string; readonly sha: string };
}

interface ProofReadiness {
  readonly event: VerifiedEvent;
  readonly review: {
    readonly headRef: string;
    readonly baseRef: string;
    readonly workflowRef: string;
    readonly workflowSha: string;
    readonly workflowBlob: string;
    readonly overlayRoot: string;
    readonly overlayFiles: readonly { readonly path: string; readonly bytes: number; readonly digest: string }[];
    readonly resources: { readonly minFreeBytes: number; readonly overlay: { readonly files: number; readonly expandedBytes: number; readonly fileBytes: number } };
  };
}

export function collectReadyPreparedPlantProof(_root: string, _request: ProofRequest, _options: ProofActions, _ready: ProofReadiness): Promise<unknown> {
  return Promise.resolve({ unresolved: "proof readiness is not implemented" });
}
