import type { collectFirstUseActions } from "../../../gates/lib/mutation/first-use-actions.ts";

export interface AcquisitionTools {
  readonly fetch: typeof globalThis.fetch;
  readonly collect: typeof collectFirstUseActions;
}

export async function runFirstUseVerifier(_input: unknown, _token: string | undefined, _tools: AcquisitionTools) {
  return { ok: false, reason: "unavailable" } as const;
}

if (import.meta.main) {
  console.error("mutation first-use acquire: unavailable");
  process.exitCode = 2;
}
