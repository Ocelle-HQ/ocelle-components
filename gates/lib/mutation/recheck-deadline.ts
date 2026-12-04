import type { MutationScope } from "./recheck-evidence.ts";

export interface DeadlineOptions {
  readonly scopes: readonly MutationScope[];
  readonly origin:
    | { readonly kind: "local"; readonly gateEntryMs: number }
    | { readonly kind: "hosted"; readonly verifiedStart?: { readonly monotonicStartMs: number; readonly monotonicCutoffMs: number } };
  readonly reserveMs: number;
}

export interface PreparationEstimate {
  readonly preparationMs: number;
  readonly admissionToArmMs: number;
  readonly timerMs: number;
}

export interface TargetTiming {
  readonly requestId: string;
  readonly admissionToArmMs: number;
  readonly timerMs: number;
  readonly sendToChildMs: number;
  readonly originalTimerMs: number;
  readonly originalChildRemainingUpperMs: number;
  readonly originalDownstreamRemainingUpperMs: number;
}

export interface InstalledTimer {
  readonly armedAtMs: number;
  readonly deadlineMs: number;
}

export interface ProtectedEntry {
  readonly requestId: string;
  readonly contextId: string;
  readonly earliestMs: number;
  readonly latestMs: number;
}

export interface AttemptClosure {
  readonly requestId: string;
  readonly closedAtMs: number;
  readonly boundaryClosed: boolean;
}

export interface DeadlineHooks {
  readonly nowMs: () => number;
  readonly installTimer: (requestId: string, timerMs: number) => InstalledTimer | undefined;
  readonly clearTimer: (requestId: string) => void;
  readonly sendTarget: (requestId: string) => void;
  readonly settleRequest: (requestId: string) => void;
}

export type DeadlineDecision =
  | { readonly kind: "allowed"; readonly remainingMs: number }
  | { readonly kind: "refused" | "unverified"; readonly reason: string };

export interface RecheckDeadline {
  readonly cutoffMs: number | undefined;
  readonly prepare: (estimate: PreparationEstimate) => DeadlineDecision;
  readonly admit: (target: TargetTiming) => DeadlineDecision;
  readonly queue: (requestId: string) => DeadlineDecision;
  readonly arm: (requestId: string, remainingInstallationBoundMs: number) => DeadlineDecision;
  readonly send: (requestId: string) => DeadlineDecision;
  readonly enterChild: (entry: ProtectedEntry) => DeadlineDecision;
  readonly enterDownstream: (entry: ProtectedEntry) => DeadlineDecision;
  readonly close: (closure: AttemptClosure) => DeadlineDecision;
}

const unavailable = (): DeadlineDecision => ({ kind: "unverified", reason: "scaffold" });

export const createRecheckDeadline: (options: DeadlineOptions, hooks: DeadlineHooks) => RecheckDeadline = () => ({
  cutoffMs: undefined,
  prepare: unavailable,
  admit: unavailable,
  queue: unavailable,
  arm: unavailable,
  send: unavailable,
  enterChild: unavailable,
  enterDownstream: unavailable,
  close: unavailable,
});
