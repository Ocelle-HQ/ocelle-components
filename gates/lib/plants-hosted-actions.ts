import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

interface ActionsOptions {
  readonly repository: string;
  readonly workflowId: number;
  readonly uploader: string;
  readonly uploadStepNumber: number;
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
}

export function hostedPlantsActionsSource(_expected: ExpectedHostedPlantUpload, _options: ActionsOptions) {
  return {
    metadata: (_request: ExpectedHostedPlantUpload): Promise<unknown> => Promise.resolve(undefined),
    async *download(_upload: { readonly repositoryId: number; readonly artifactId: number }): AsyncIterable<Uint8Array> {
      await Promise.resolve();
      throw new Error("discovery data acquisition is not implemented");
    },
  };
}
