import type { FirstUseProducerPins, FirstUseProducerResult } from "./first-use-provenance.ts";

export interface FirstUseActionsOptions {
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
}

export type FirstUseActionsResult = FirstUseProducerResult
  | { readonly ok: false; readonly reason: "repository" | "jobs" | "artifacts" | "log" };

export async function collectFirstUseActions(
  _pins: FirstUseProducerPins, _checkout: unknown, _options: FirstUseActionsOptions,
): Promise<FirstUseActionsResult> {
  return { ok: false, reason: "repository" };
}
