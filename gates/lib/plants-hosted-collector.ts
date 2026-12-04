import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

type Fields = Readonly<Record<string, unknown>>;

interface DiscoveryRequest {
  readonly tested: unknown;
  readonly discovery: ExpectedHostedPlantUpload;
  readonly preparation: Fields;
  readonly preparationJobs: unknown;
  readonly casePlan: Fields;
  readonly caseInputBytesDigest: string;
}

/** The trusted adapter owns real API pagination, job-log retrieval and safe data-only ZIP decoding. */
interface DiscoverySource {
  readonly metadata: (expected: ExpectedHostedPlantUpload) => Promise<unknown>;
  readonly download: (source: { readonly repositoryId: number; readonly artifactId: number }) => AsyncIterable<Uint8Array>;
  readonly decodeDataArchive: (compressed: Uint8Array) => unknown;
}

export function collectPreparedPlantDiscovery(_request: DiscoveryRequest, _source: DiscoverySource): Promise<unknown> {
  return Promise.resolve({ unresolved: "discovery collection is not implemented" });
}
