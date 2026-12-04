import type { PlantCheckout } from "./plant-runner.ts";
import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

interface ManifestApproval {
  readonly upload: ExpectedHostedPlantUpload;
  readonly exporter: { readonly name: string; readonly number: number; readonly command: string };
  readonly preparationId: string;
  readonly caseId: string;
  readonly caseInputBytesDigest: string;
  readonly checkout: PlantCheckout;
}

interface ManifestInputs {
  readonly bytes: Uint8Array;
  readonly log: Uint8Array;
  readonly observations: unknown;
}

export function bindHostedPlantPreparationManifest(_approval: ManifestApproval, _inputs: ManifestInputs): unknown {
  return undefined;
}
