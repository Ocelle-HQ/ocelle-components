import type { PlantCheckout } from "./plant-runner.ts";
import type { hostedPlantsPreparationActionsSource } from "./plants-hosted-actions.ts";
import type { ManifestApproval } from "./plants-hosted-preparation-manifest.ts";
import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

interface ProofRequest {
  readonly tested: {
    readonly checkout: PlantCheckout;
    readonly pr: { readonly number: number; readonly head: string; readonly base: string };
    readonly repositoryId: number;
    readonly workflow: string;
    readonly runId: number;
    readonly attempt: number;
    readonly apiPrHead: string;
  };
  readonly paths: { readonly staging: string; readonly extraction: string; readonly ready: string };
  readonly approval: ManifestApproval;
  readonly discovery: ExpectedHostedPlantUpload;
  readonly overlayDigest: string;
  readonly scheduledKeys: readonly string[];
  readonly manifest: Uint8Array;
}

type ActionsOptions = Parameters<typeof hostedPlantsPreparationActionsSource>[1];

export function collectPreparedPlantProof(_root: string, _request: ProofRequest, _options: ActionsOptions): Promise<unknown> {
  return Promise.resolve({ unresolved: "advisory proof runner not implemented" });
}
