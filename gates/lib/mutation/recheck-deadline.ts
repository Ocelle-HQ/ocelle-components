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
  /** The trusted adapter calls authorize synchronously at the actual IPC send, and sends only on true. */
  readonly sendTarget: (requestId: string, authorize: () => boolean) => void;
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

const allowed = (remainingMs: number): DeadlineDecision => ({ kind: "allowed", remainingMs });
const refused = (reason: string): DeadlineDecision => ({ kind: "refused", reason });
const unverified = (reason: string): DeadlineDecision => ({ kind: "unverified", reason });
const nonnegative = (ms: number): boolean => Number.isFinite(ms) && ms >= 0;
const positive = (ms: number): boolean => Number.isFinite(ms) && ms > 0;

interface Window {
  readonly startMs: number;
  readonly cutoffMs: number;
  readonly stopMs: number;
}

function verifiedWindow({ scopes, origin, reserveMs }: DeadlineOptions): Window | undefined {
  const budgetMs = scopes.includes("elements") ? 4_500_000 : 600_000;
  const hosted = origin.kind === "hosted" ? origin.verifiedStart : undefined;
  const startMs = origin.kind === "local" ? origin.gateEntryMs : hosted?.monotonicStartMs;
  if (startMs === undefined || !Number.isFinite(startMs) || !positive(reserveMs)) return undefined;
  const ceiling = startMs + budgetMs;
  const cutoffMs = origin.kind === "local" ? ceiling : hosted?.monotonicCutoffMs;
  if (cutoffMs === undefined || !Number.isFinite(cutoffMs) || cutoffMs > ceiling || cutoffMs - reserveMs <= startMs) return undefined;
  return { startMs, cutoffMs, stopMs: cutoffMs - reserveMs };
}

type Stage = "admitted" | "queued" | "arming" | "armed" | "sending" | "sent" | "child" | "downstream" | "fencing" | "closing";

interface Attempt {
  readonly target: TargetTiming;
  readonly stage: Stage;
  readonly admittedAtMs: number;
  /** Latest authorized transition, on the trusted monotonic clock. */
  readonly atMs: number;
  readonly deadlineMs?: number;
}

function latestArm(current: Attempt, window: Window): number {
  return Math.min(current.admittedAtMs + current.target.admissionToArmMs, window.stopMs - current.target.timerMs);
}

export function createRecheckDeadline(options: DeadlineOptions, hooks: DeadlineHooks): RecheckDeadline {
  const window = verifiedWindow(options);
  const used = new Set<string>();
  let attempt: Attempt | undefined;
  let callbackRequest: string | undefined;
  let lastNowMs = window?.startMs ?? 0;
  let blocked = false;

  function fence(current: Attempt, atMs: number): void {
    if (current.stage === "fencing" || current.stage === "closing") return;
    attempt = { ...current, stage: "fencing", atMs };
    if (current.stage === "arming" || current.deadlineMs !== undefined) hooks.clearTimer(current.target.requestId);
    if (current.stage !== "admitted") hooks.settleRequest(current.target.requestId);
    attempt = { ...current, stage: "closing", atMs };
  }

  function duringCallback(requestId: string, operation: () => DeadlineDecision): DeadlineDecision {
    callbackRequest = requestId;
    try {
      return operation();
    } finally {
      callbackRequest = undefined;
    }
  }

  function sample(): number | undefined {
    if (window === undefined || blocked) return undefined;
    const now = hooks.nowMs();
    if (!Number.isFinite(now) || now < lastNowMs) {
      blocked = true;
      if (attempt !== undefined) fence(attempt, lastNowMs);
      return undefined;
    }
    lastNowMs = now;
    return now;
  }

  function awaiting(requestId: string, stage: Stage): Attempt | undefined {
    return attempt?.target.requestId === requestId && attempt.stage === stage ? attempt : undefined;
  }

  function prepare(estimate: PreparationEstimate): DeadlineDecision {
    const now = sample();
    if (now === undefined || window === undefined) return unverified("retry preparation has no verified clock or closed boundary");
    if (attempt !== undefined) return refused("an earlier retry has not closed");
    const { preparationMs, admissionToArmMs, timerMs } = estimate;
    if (!nonnegative(preparationMs) || !nonnegative(admissionToArmMs) || !positive(timerMs)) {
      return unverified("retry preparation bounds are invalid");
    }
    const remaining = window.stopMs - now;
    return preparationMs + admissionToArmMs + timerMs <= remaining ? allowed(remaining) : refused("retry preparation exceeds the remaining budget");
  }

  function admit(target: TargetTiming): DeadlineDecision {
    const now = sample();
    if (now === undefined || window === undefined) return unverified("retry admission has no verified clock or closed boundary");
    if (attempt !== undefined || used.has(target.requestId)) return refused("retry requires a new request and proved prior closure");
    const { requestId, timerMs, originalTimerMs, admissionToArmMs, sendToChildMs, originalChildRemainingUpperMs, originalDownstreamRemainingUpperMs } = target;
    if (requestId.trim() === "" || !positive(originalTimerMs) || !positive(originalChildRemainingUpperMs) || !positive(originalDownstreamRemainingUpperMs)
      || originalChildRemainingUpperMs > originalTimerMs || originalDownstreamRemainingUpperMs > originalTimerMs
      || !positive(timerMs) || !nonnegative(admissionToArmMs) || !nonnegative(sendToChildMs)) return unverified("retry timing bounds are invalid");
    const remaining = window.stopMs - now;
    if (timerMs <= originalTimerMs || admissionToArmMs + timerMs > remaining) return refused("retry cannot install a longer timer within budget");
    used.add(requestId);
    attempt = { target: { ...target }, stage: "admitted", admittedAtMs: now, atMs: now };
    return allowed(remaining);
  }

  function queue(requestId: string): DeadlineDecision {
    const current = awaiting(requestId, "admitted");
    const now = sample();
    if (current === undefined || now === undefined || window === undefined) return unverified("retry request has no live admission");
    if (now > latestArm(current, window)) {
      fence(current, now);
      return refused("retry request cannot queue outside the arm window");
    }
    attempt = { ...current, stage: "queued", atMs: now };
    return allowed(window.stopMs - now);
  }

  function arm(requestId: string, remainingInstallationBoundMs: number): DeadlineDecision {
    const current = awaiting(requestId, "queued");
    const now = sample();
    if (current === undefined || now === undefined || window === undefined) return unverified("retry request is not authorized to arm");
    const { timerMs } = current.target;
    const latest = now + remainingInstallationBoundMs;
    if (!nonnegative(remainingInstallationBoundMs) || latest > latestArm(current, window)) {
      fence(current, now);
      return refused("retry timer no longer fits before the arm boundary");
    }
    const arming = { ...current, stage: "arming", atMs: now } as const;
    attempt = arming;
    return duringCallback(requestId, () => {
      const timer = hooks.installTimer(requestId, timerMs);
      const verifiedAt = sample();
      if (verifiedAt === undefined) return unverified("retry timer observation has no verified clock");
      if (attempt !== arming) {
        hooks.clearTimer(requestId);
        return unverified("retry timer returned after its installation was fenced");
      }
      if (timer === undefined || !Number.isFinite(timer.armedAtMs) || timer.armedAtMs < now || timer.armedAtMs > Math.min(latest, verifiedAt)
        || timer.deadlineMs !== timer.armedAtMs + timerMs || timer.deadlineMs > window.stopMs || timer.deadlineMs <= verifiedAt) {
        fence(arming, verifiedAt);
        return unverified("observed timer does not match the authorized arm and envelope");
      }
      attempt = { ...current, stage: "armed", atMs: verifiedAt, deadlineMs: timer.deadlineMs };
      return allowed(timer.deadlineMs - verifiedAt);
    });
  }

  function send(requestId: string): DeadlineDecision {
    const current = awaiting(requestId, "armed");
    const now = sample();
    if (current?.deadlineMs === undefined || now === undefined) return unverified("retry request has no live armed timer");
    const { deadlineMs, target: { sendToChildMs, originalChildRemainingUpperMs } } = current;
    const remainingAt = (timeMs: number): number => deadlineMs - timeMs - sendToChildMs;
    const insufficient = "retry cannot reach the child with a longer remaining allowance";
    if (remainingAt(now) <= originalChildRemainingUpperMs) {
      fence(current, now);
      return refused(insufficient);
    }
    const sending = { ...current, stage: "sending", atMs: now } as const;
    attempt = sending;
    return duringCallback(requestId, () => {
      let decision = unverified("retry dispatch did not obtain actual-send authorization");
      hooks.sendTarget(requestId, () => {
        if (attempt !== sending) return false;
        const actual = sample();
        if (actual === undefined) return false;
        const remaining = remainingAt(actual);
        if (remaining <= originalChildRemainingUpperMs) {
          fence(sending, actual);
          decision = refused(insufficient);
          return false;
        }
        attempt = { ...sending, stage: "sent", atMs: actual };
        decision = allowed(remaining);
        return true;
      });
      const returnedAt = sample();
      if (returnedAt === undefined) return unverified("retry dispatch returned without a verified clock");
      if (attempt === sending) fence(sending, returnedAt);
      if (decision.kind === "allowed" && attempt !== undefined && (attempt.stage === "closing" || returnedAt >= deadlineMs)) {
        fence(attempt, returnedAt);
        return unverified("retry dispatch returned after being fenced or expiring");
      }
      return decision;
    });
  }

  function enter(entry: ProtectedEntry, boundary: "child" | "downstream"): DeadlineDecision {
    const child = boundary === "child";
    const current = awaiting(entry.requestId, child ? "sent" : "child");
    const now = sample();
    if (current?.deadlineMs === undefined || now === undefined) return unverified("retry has no matching prior boundary");
    const { originalChildRemainingUpperMs, originalDownstreamRemainingUpperMs, sendToChildMs } = current.target;
    const { contextId, earliestMs, latestMs } = entry;
    const ordered = contextId.trim() !== "" && Number.isFinite(earliestMs) && Number.isFinite(latestMs)
      && earliestMs >= current.atMs && earliestMs <= latestMs && latestMs <= now;
    const remaining = current.deadlineMs - now;
    if (!ordered || (child && latestMs > current.atMs + sendToChildMs)
      || remaining <= (child ? originalChildRemainingUpperMs : originalDownstreamRemainingUpperMs)) {
      fence(current, now);
      return unverified(`retry ${boundary} entry does not prove a longer authorized remaining allowance`);
    }
    attempt = { ...current, stage: boundary, atMs: now };
    return allowed(remaining);
  }

  function close(closure: AttemptClosure): DeadlineDecision {
    const current = attempt;
    const now = sample();
    if (current?.target.requestId !== closure.requestId || now === undefined || window === undefined) return unverified("retry closure has no matching live attempt and clock");
    if (current.stage === "fencing") return unverified("retry cannot close during unfinished cleanup");
    fence(current, now);
    if (callbackRequest === closure.requestId || current.stage === "arming" || current.stage === "sending") {
      return unverified("retry cannot close during an unfinished callback");
    }
    const afterCleanup = sample();
    if (afterCleanup === undefined || !closure.boundaryClosed || !Number.isFinite(closure.closedAtMs) || closure.closedAtMs < current.atMs
      || closure.closedAtMs > now || afterCleanup > window.cutoffMs) {
      blocked = true;
      return unverified("retry boundary closure was not proved within reserve");
    }
    attempt = undefined;
    return allowed(window.cutoffMs - afterCleanup);
  }

  return { cutoffMs: window?.cutoffMs, prepare, admit, queue, arm, send,
    enterChild: (entry) => enter(entry, "child"), enterDownstream: (entry) => enter(entry, "downstream"), close };
}
