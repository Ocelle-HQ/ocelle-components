export interface FirstUseProducerPins {
  readonly repository: string;
  readonly repositoryId: number;
  readonly workflowId: number;
  readonly workflow: string;
  readonly workflowBlob: string;
  readonly run: number;
  readonly attempt: number;
  readonly pr: number;
  readonly prHead: string;
  readonly prBase: string;
  readonly merge: string;
  readonly mergeTree: string;
  readonly sourceHead: string;
  readonly sourceBase: string;
  readonly sourceTree: string;
  readonly runtime: string;
  readonly arm: string;
  readonly jobName: string;
  readonly uploadStep: number;
  readonly uploadAction: string;
  readonly artifactName: string;
}

export interface FirstUseProducerEvidence {
  readonly run: unknown;
  readonly checkout: unknown;
  readonly job: unknown;
  readonly uploadLog: string;
  readonly artifact: unknown;
  readonly archive: Uint8Array;
}

export type FirstUseProducerResult =
  | { readonly ok: false; readonly reason: "run" | "checkout" | "job" | "upload" | "artifact" | "archive" | "receipt" }
  | { readonly ok: true; readonly run: number; readonly attempt: number; readonly job: number; readonly artifact: number;
    readonly artifactDigest: string; readonly receipt: Readonly<Record<string, unknown>> };

export function checkFirstUseProducer(_pins: FirstUseProducerPins, _evidence: FirstUseProducerEvidence): FirstUseProducerResult {
  return { ok: false, reason: "run" };
}
