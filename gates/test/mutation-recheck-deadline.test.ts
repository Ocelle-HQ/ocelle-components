import { describe, expect, it } from "vitest";
import { createRecheckDeadline } from "../lib/mutation/recheck-deadline.ts";
import type { DeadlineOptions, InstalledTimer, ProtectedEntry, TargetTiming } from "../lib/mutation/recheck-deadline.ts";

const ordinaryBudgetMs = 600_000;
const elementBudgetMs = 4_500_000;
const reserveMs = 20;
const preparationMs = 10;
const promptSendOffsetMs = 10;
const local: DeadlineOptions = { scopes: ["ordinary"], origin: { kind: "local", gateEntryMs: 0 }, reserveMs };
const target: TargetTiming = {
  requestId: "retry-a",
  admissionToArmMs: 20,
  timerMs: 140,
  sendToChildMs: 10,
  originalTimerMs: 120,
  originalChildRemainingUpperMs: 99,
  originalDownstreamRemainingUpperMs: 94,
};
const fitAt = ordinaryBudgetMs - reserveMs - target.timerMs - target.admissionToArmMs;
const armAt = fitAt + target.admissionToArmMs;
const installedDeadline = ordinaryBudgetMs - reserveMs;
const prepareFor = { preparationMs, admissionToArmMs: target.admissionToArmMs, timerMs: target.timerMs };

function clock(
  options: DeadlineOptions = local,
  observeInstall: (requested: InstalledTimer) => InstalledTimer | undefined = (timer) => timer,
  effects: { readonly beforeSend?: () => void; readonly afterClear?: () => void } = {},
) {
  let now = 0;
  const installations: { readonly requestId: string; readonly requestedMs: number; readonly observed: InstalledTimer | undefined }[] = [];
  const sends: { readonly requestId: string; readonly atMs: number }[] = [];
  const cleared: string[] = [];
  const settled: string[] = [];
  const deadline = createRecheckDeadline(options, {
    nowMs: () => now,
    installTimer(requestId, timerMs) {
      const observed = observeInstall({ armedAtMs: now, deadlineMs: now + timerMs });
      installations.push({ requestId, requestedMs: timerMs, observed });
      return observed;
    },
    clearTimer: (requestId) => {
      cleared.push(requestId);
      effects.afterClear?.();
    },
    sendTarget: (requestId, authorize?: () => boolean) => {
      effects.beforeSend?.();
      if (authorize?.() ?? true) sends.push({ requestId, atMs: now });
    },
    settleRequest: (requestId) => { settled.push(requestId); },
  });
  return { deadline, installations, sends, cleared, settled, at: (ms: number) => { now = ms; } };
}

type Clock = ReturnType<typeof clock>;

function queueAfterPreparation(run: Clock, admittedAtMs: number, selected: TargetTiming = target) {
  run.at(admittedAtMs - preparationMs);
  const prepare = run.deadline.prepare(prepareFor);
  run.at(admittedAtMs);
  const admit = run.deadline.admit(selected);
  const queue = run.deadline.queue(selected.requestId);
  return { prepare: prepare.kind, admit: admit.kind, queue: queue.kind };
}

function armAtExactFit(run: Clock) {
  const queued = queueAfterPreparation(run, fitAt);
  run.at(armAt);
  const arm = run.deadline.arm(target.requestId, 0);
  return { ...queued, arm: arm.kind };
}

function enter(run: Clock, boundary: "enterChild" | "enterDownstream", contextId: string, earliestMs: number, latestMs: number = earliestMs) {
  const entry: ProtectedEntry = { requestId: target.requestId, contextId, earliestMs, latestMs };
  run.at(latestMs);
  return run.deadline[boundary](entry);
}

const queuedInTime = { prepare: "allowed", admit: "allowed", queue: "allowed" };
const armedInTime = { ...queuedInTime, arm: "allowed" };
const installedAtFit = [{ requestId: target.requestId, requestedMs: target.timerMs, observed: { armedAtMs: armAt, deadlineMs: installedDeadline } }];

describe("Mutation recheck deadline and launch admission", () => {
  it("accounts for both scope orders against the original gate-entry clock", () => {
    const gateEntryMs = 5_000;
    const origin = { kind: "local", gateEntryMs } as const;
    const ordinary = clock({ scopes: ["ordinary"], origin, reserveMs });
    const ordinaryThenElements = clock({ scopes: ["ordinary", "elements"], origin, reserveMs });
    const elementsThenOrdinary = clock({ scopes: ["elements", "ordinary"], origin, reserveMs });
    for (const run of [ordinary, ordinaryThenElements, elementsThenOrdinary]) run.at(gateEntryMs + ordinaryBudgetMs + 1);
    const ordinaryExpired = ordinary.deadline.prepare(prepareFor);
    const mixedStillLive = [ordinaryThenElements, elementsThenOrdinary].map(({ deadline }) => deadline.prepare(prepareFor).kind);
    ordinaryThenElements.at(gateEntryMs + elementBudgetMs + 1);
    const mixedExpired = ordinaryThenElements.deadline.prepare(prepareFor);

    expect({
      cutoffs: [ordinary.deadline.cutoffMs, ordinaryThenElements.deadline.cutoffMs, elementsThenOrdinary.deadline.cutoffMs],
      ordinaryExpired: ordinaryExpired.kind, mixedStillLive, mixedExpired: mixedExpired.kind,
    }).toEqual({
      cutoffs: [gateEntryMs + ordinaryBudgetMs, gateEntryMs + elementBudgetMs, gateEntryMs + elementBudgetMs],
      ordinaryExpired: "refused", mixedStillLive: ["allowed", "allowed"], mixedExpired: "refused",
    });
  });

  it("starts no retry after the ordinary first pass has spent the invocation budget", () => {
    const run = clock();
    run.at(ordinaryBudgetMs + 1);
    const preparation = run.deadline.prepare(prepareFor);
    const admission = run.deadline.admit(target);

    expect({ cutoff: run.deadline.cutoffMs, preparation: preparation.kind, canAdmit: admission.kind === "allowed", installs: run.installations, sends: run.sends }).toEqual({
      cutoff: ordinaryBudgetMs, preparation: "refused", canAdmit: false, installs: [], sends: [],
    });
  });

  it("uses the verified hosted cutoff and withholds preparation when start authority is absent", () => {
    const monotonicStartMs = 70_000;
    const monotonicCutoffMs = monotonicStartMs + ordinaryBudgetMs - 7;
    const verified = clock({ ...local, origin: { kind: "hosted", verifiedStart: { monotonicStartMs, monotonicCutoffMs } } });
    const denied = clock({ ...local, origin: { kind: "hosted" } });
    const now = monotonicCutoffMs - reserveMs - target.timerMs - target.admissionToArmMs - preparationMs;
    verified.at(now);
    denied.at(now);
    const verifiedPrep = verified.deadline.prepare(prepareFor);
    const deniedPrep = denied.deadline.prepare(prepareFor);
    const deniedAdmission = denied.deadline.admit(target);
    verified.at(now + 1);
    const verifiedAfterFit = verified.deadline.prepare(prepareFor);

    expect({
      cutoff: verified.deadline.cutoffMs, fits: verifiedPrep.kind, afterFit: verifiedAfterFit.kind,
      denied: deniedPrep.kind, deniedCutoff: denied.deadline.cutoffMs, deniedAdmission: deniedAdmission.kind === "allowed",
      deniedInstalls: denied.installations, deniedSends: denied.sends,
    }).toEqual({
      cutoff: monotonicCutoffMs, fits: "allowed", afterFit: "refused",
      denied: "unverified", deniedCutoff: undefined, deniedAdmission: false, deniedInstalls: [], deniedSends: [],
    });
  });

  it("refuses a hosted cutoff that would extend the existing service ceiling", () => {
    const monotonicStartMs = 20_000;
    const ceiling = monotonicStartMs + ordinaryBudgetMs;
    const assess = (monotonicCutoffMs: number) => {
      const run = clock({ ...local, origin: { kind: "hosted", verifiedStart: { monotonicStartMs, monotonicCutoffMs } } });
      run.at(monotonicStartMs + 100);
      return { cutoff: run.deadline.cutoffMs, prep: run.deadline.prepare(prepareFor).kind, admitted: run.deadline.admit(target).kind,
        installs: run.installations, sends: run.sends };
    };

    expect([assess(ceiling), assess(ceiling + 1)]).toEqual([
      { cutoff: ceiling, prep: "allowed", admitted: "allowed", installs: [], sends: [] },
      { cutoff: undefined, prep: "unverified", admitted: "unverified", installs: [], sends: [] },
    ]);
  });

  it("charges elapsed work and admits exact fit through an observed arm and both worker boundaries", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    const beforeSend = [...run.sends];
    run.at(armAt + promptSendOffsetMs);
    const send = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 19, armAt + 20);
    const downstream = enter(run, "enterDownstream", "node-worker", armAt + 24, armAt + 25);
    const closedAtMs = installedDeadline + 10;
    run.at(closedAtMs);
    const closure = run.deadline.close({ requestId: target.requestId, closedAtMs, boundaryClosed: true });

    expect({ setup, beforeSend, send: send.kind, child, downstream, closure: closure.kind, installs: run.installations, sends: run.sends }).toEqual({
      setup: armedInTime, beforeSend: [], send: "allowed",
      child: { kind: "allowed", remainingMs: 120 }, downstream: { kind: "allowed", remainingMs: 115 }, closure: "allowed",
      installs: installedAtFit, sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }],
    });
  });

  it("refuses one elapsed tick beyond exact fit before installing a timer and settles the queued callback", () => {
    const run = clock();
    const earlier = queueAfterPreparation(run, fitAt);
    run.at(armAt + 1);
    const arm = run.deadline.arm(target.requestId, 0);
    run.at(armAt + 2);
    const lateInitialization = run.deadline.send(target.requestId);
    const duplicateArm = run.deadline.arm(target.requestId, 0);

    expect({ earlier, arm: arm.kind, sendAllowed: lateInitialization.kind === "allowed", rearmAllowed: duplicateArm.kind === "allowed", installs: run.installations, sends: run.sends, settled: run.settled }).toEqual({
      earlier: queuedInTime, arm: "refused", sendAllowed: false, rearmAllowed: false, installs: [], sends: [], settled: [target.requestId],
    });
  });

  it("charges the outstanding installation bound before arming even at the last eligible clock tick", () => {
    const run = clock();
    const earlier = queueAfterPreparation(run, fitAt);
    run.at(armAt);
    const arm = run.deadline.arm(target.requestId, 1);
    const send = run.deadline.send(target.requestId);

    expect({ earlier, arm: arm.kind, sendAllowed: send.kind === "allowed", installs: run.installations, sends: run.sends, settled: run.settled }).toEqual({
      earlier: queuedInTime, arm: "refused", sendAllowed: false, installs: [], sends: [], settled: [target.requestId],
    });
  });

  it("refuses queueing after the admission-to-arm window even with service time left", () => {
    const run = clock();
    const admittedAtMs = 4_000;
    run.at(admittedAtMs - preparationMs);
    const prepared = run.deadline.prepare(prepareFor);
    run.at(admittedAtMs);
    const admitted = run.deadline.admit(target);
    run.at(admittedAtMs + target.admissionToArmMs + 1);
    const queued = run.deadline.queue(target.requestId);
    const armed = run.deadline.arm(target.requestId, 0);

    expect({ prepared: prepared.kind, admitted: admitted.kind, queued: queued.kind, armed: armed.kind === "allowed", installs: run.installations, sends: run.sends })
      .toEqual({ prepared: "allowed", admitted: "allowed", queued: "refused", armed: false, installs: [], sends: [] });
  });

  it("withholds sending when the injected timer actually armed a tick beyond the envelope", () => {
    const run = clock(local, ({ armedAtMs, deadlineMs }) => ({ armedAtMs: armedAtMs + 1, deadlineMs: deadlineMs + 1 }));
    const earlier = queueAfterPreparation(run, fitAt);
    run.at(armAt);
    const arm = run.deadline.arm(target.requestId, 0);
    run.at(armAt + promptSendOffsetMs);
    const send = run.deadline.send(target.requestId);

    expect({ earlier, arm: arm.kind, sendAllowed: send.kind === "allowed", installs: run.installations, sends: run.sends, cleared: run.cleared, settled: run.settled }).toEqual({
      earlier: queuedInTime, arm: "unverified", sendAllowed: false,
      installs: [{ requestId: target.requestId, requestedMs: target.timerMs, observed: { armedAtMs: armAt + 1, deadlineMs: installedDeadline + 1 } }],
      sends: [], cleared: [target.requestId], settled: [target.requestId],
    });
  });

  it("refuses an observed timer no longer than the original despite a longer requested duration", () => {
    const run = clock(local, ({ armedAtMs }) => ({ armedAtMs, deadlineMs: armedAtMs + target.originalTimerMs }));
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);

    expect(target.timerMs).toBeGreaterThan(target.originalTimerMs);
    expect(target.originalTimerMs - promptSendOffsetMs - target.sendToChildMs).toBeGreaterThan(target.originalChildRemainingUpperMs);
    expect({ setup, sent: sent.kind === "allowed", installs: run.installations, sends: run.sends, cleared: run.cleared, settled: run.settled }).toEqual({
      setup: { ...queuedInTime, arm: "unverified" }, sent: false,
      installs: [{ requestId: target.requestId, requestedMs: target.timerMs, observed: { armedAtMs: armAt, deadlineMs: armAt + target.originalTimerMs } }],
      sends: [], cleared: [target.requestId], settled: [target.requestId],
    });
  });

  it("refuses a timer whose installation observation arrives at expiry", () => {
    const run: Clock = clock(local, (timer) => {
      run.at(timer.deadlineMs);
      return timer;
    });
    const setup = armAtExactFit(run);
    const sent = run.deadline.send(target.requestId);

    expect({ setup, sent: sent.kind === "allowed", installs: run.installations, sends: run.sends, cleared: run.cleared, settled: run.settled }).toEqual({
      setup: { ...queuedInTime, arm: "unverified" }, sent: false, installs: installedAtFit,
      sends: [], cleared: [target.requestId], settled: [target.requestId],
    });
  });

  it("does not replace or revive an attempt during its synchronous installation callback", () => {
    const admittedAtMs = 4_000;
    const armingAtMs = admittedAtMs + target.admissionToArmMs;
    const another = { ...target, requestId: "retry-b" };
    const reentrant: string[] = [];
    const run: Clock = clock(local, (timer) => {
      const closure = run.deadline.close({ requestId: target.requestId, closedAtMs: armingAtMs, boundaryClosed: true });
      const admitted = run.deadline.admit(another);
      reentrant.push(closure.kind, admitted.kind);
      return timer;
    });
    const setup = queueAfterPreparation(run, admittedAtMs);
    run.at(armingAtMs);
    const arm = run.deadline.arm(target.requestId, 0);
    run.at(armingAtMs + 1);
    const send = run.deadline.send(target.requestId);

    expect({ setup, reentrant, arm: arm.kind, sent: send.kind === "allowed", installs: run.installations.length, sends: run.sends })
      .toEqual({ setup: queuedInTime, reentrant: ["unverified", "refused"], arm: "unverified", sent: false, installs: 1, sends: [] });
  });

  it("does not reinstall the timer or send the target twice when a live callback repeats", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    run.at(armAt + promptSendOffsetMs + 1);
    run.deadline.arm(target.requestId, 0);
    run.deadline.send(target.requestId);

    expect({ setup, sent: sent.kind, installs: run.installations, sends: run.sends }).toEqual({
      setup: armedInTime, sent: "allowed", installs: installedAtFit,
      sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }],
    });
  });

  it("refuses delayed initialization while the real longer timer is live but the send margin only equals the original", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    const delayedSendAt = armAt + 31;
    run.at(delayedSendAt);
    const send = run.deadline.send(target.requestId);
    run.at(delayedSendAt + 1);
    const lateCallback = run.deadline.send(target.requestId);
    const rearm = run.deadline.arm(target.requestId, 0);

    expect(installedDeadline - delayedSendAt).toBeGreaterThan(0);
    expect(installedDeadline - delayedSendAt - target.sendToChildMs).toBe(target.originalChildRemainingUpperMs);
    expect({ setup, send: send.kind, laterSendAllowed: lateCallback.kind === "allowed", rearmAllowed: rearm.kind === "allowed", installs: run.installations, sends: run.sends, cleared: run.cleared, settled: run.settled }).toEqual({
      setup: armedInTime, send: "refused", laterSendAllowed: false, rearmAllowed: false, installs: installedAtFit, sends: [], cleared: [target.requestId], settled: [target.requestId],
    });
  });

  it.each([30, 31])("uses the protected actual send clock after a %d ms dispatch callback delay", (sendOffsetMs) => {
    const sentAtMs = armAt + sendOffsetMs;
    const run: Clock = clock(local, undefined, { beforeSend: () => { run.at(sentAtMs); } });
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", sentAtMs + target.sendToChildMs);
    const remaining = installedDeadline - sentAtMs - target.sendToChildMs;
    const qualifies = remaining > target.originalChildRemainingUpperMs;

    expect(remaining).toBe(140 - sendOffsetMs - target.sendToChildMs);
    expect({ setup, sent: sent.kind, child: child.kind, installs: run.installations, sends: run.sends }).toEqual({
      setup: armedInTime, sent: qualifies ? "allowed" : "refused", child: qualifies ? "allowed" : "unverified", installs: installedAtFit,
      sends: qualifies ? [{ requestId: target.requestId, atMs: sentAtMs }] : [],
    });
  });

  it("withholds sending when a bounded send-to-child margin cannot be established", () => {
    const run = clock();
    const unknownTransit: TargetTiming = { ...target, sendToChildMs: Number.NaN };
    const earlier = queueAfterPreparation(run, fitAt, unknownTransit);
    run.at(armAt);
    run.deadline.arm(target.requestId, 0);
    run.at(armAt + promptSendOffsetMs);
    const send = run.deadline.send(target.requestId);

    expect({ preparation: earlier.prepare, sendAllowed: send.kind === "allowed", sends: run.sends }).toEqual({ preparation: "allowed", sendAllowed: false, sends: [] });
  });

  it("fences a late or insufficiently ordered child entry after an authorized send", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 39, armAt + 42);
    const downstream = enter(run, "enterDownstream", "node-worker", armAt + 43);

    expect(installedDeadline - (armAt + promptSendOffsetMs + target.sendToChildMs)).toBeGreaterThan(target.originalChildRemainingUpperMs);
    expect(installedDeadline - (armAt + 39)).toBeGreaterThan(target.originalChildRemainingUpperMs);
    expect(installedDeadline - (armAt + 42)).toBeLessThan(target.originalChildRemainingUpperMs);
    expect({ setup, sent: sent.kind, child: child.kind, downstreamAllowed: downstream.kind === "allowed", installs: run.installations, sends: run.sends, cleared: run.cleared }).toEqual({
      setup: armedInTime, sent: "allowed", child: "unverified", downstreamAllowed: false,
      installs: installedAtFit, sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }], cleared: [target.requestId],
    });
  });

  it("fences a child that enters after the authorized transit bound even with a larger residual", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    const sentAtMs = armAt + promptSendOffsetMs;
    run.at(sentAtMs);
    const sent = run.deadline.send(target.requestId);
    const childAtMs = sentAtMs + target.sendToChildMs + 1;
    const child = enter(run, "enterChild", "stryker-child", childAtMs);

    expect(installedDeadline - childAtMs).toBeGreaterThan(target.originalChildRemainingUpperMs);
    expect({ setup, sent: sent.kind, child: child.kind, installs: run.installations, sends: run.sends, cleared: run.cleared }).toEqual({
      setup: armedInTime, sent: "allowed", child: "unverified", installs: installedAtFit,
      sends: [{ requestId: target.requestId, atMs: sentAtMs }], cleared: [target.requestId],
    });
  });

  it.each(["node-worker", "chromium-renderer"])("fences delayed %s execution despite a larger admitted child residual", (contextId) => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 20);
    const downstream = enter(run, "enterDownstream", contextId, installedDeadline - 6, installedDeadline - 5);
    const rearm = run.deadline.arm(target.requestId, 0);
    const closedAtMs = installedDeadline + 10;
    run.at(closedAtMs);
    const closure = run.deadline.close({ requestId: target.requestId, closedAtMs, boundaryClosed: true });

    expect(installedDeadline - (armAt + 20)).toBeGreaterThan(target.originalChildRemainingUpperMs);
    expect(installedDeadline - (installedDeadline - 5)).toBeLessThan(target.originalDownstreamRemainingUpperMs);
    expect({ setup, sent: sent.kind, child, downstream: downstream.kind, closure: closure.kind, rearmAllowed: rearm.kind === "allowed", installs: run.installations, sends: run.sends, cleared: run.cleared }).toEqual({
      setup: armedInTime, sent: "allowed", child: { kind: "allowed", remainingMs: 120 }, downstream: "unverified", closure: "allowed", rearmAllowed: false,
      installs: installedAtFit, sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }], cleared: [target.requestId],
    });
  });

  it.each([0, 1])("requires the protected downstream residual to exceed the original by at least one tick (%d)", (extraMs) => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 20);
    const residual = target.originalDownstreamRemainingUpperMs + extraMs;
    const latestMs = installedDeadline - residual;
    const downstream = enter(run, "enterDownstream", "node-worker", latestMs - 1, latestMs);

    expect(installedDeadline - (armAt + 20)).toBeGreaterThan(target.originalChildRemainingUpperMs);
    expect(installedDeadline - latestMs).toBe(target.originalDownstreamRemainingUpperMs + extraMs);
    expect({ setup, sent: sent.kind, child, downstream: downstream.kind, installs: run.installations, sends: run.sends }).toEqual({
      setup: armedInTime, sent: "allowed", child: { kind: "allowed", remainingMs: 120 },
      downstream: extraMs === 0 ? "unverified" : "allowed", installs: installedAtFit,
      sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }],
    });
  });

  it("requires a usable protected downstream context even with ample measured time", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 20);
    const withoutContext = enter(run, "enterDownstream", "", armAt + 25);

    expect(installedDeadline - (armAt + 25)).toBeGreaterThan(target.originalDownstreamRemainingUpperMs);
    expect({ setup, sent: sent.kind, child, downstream: withoutContext.kind, installed: run.installations, sends: run.sends }).toEqual({
      setup: armedInTime, sent: "allowed", child: { kind: "allowed", remainingMs: 120 }, downstream: "unverified",
      installed: installedAtFit, sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }],
    });
  });

  it("charges delayed processing of an otherwise timely downstream entry before allowing execution", () => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 20);
    const enteredAtMs = armAt + 25;
    const observedAtMs = installedDeadline - target.originalDownstreamRemainingUpperMs;
    run.at(observedAtMs);
    const downstream = run.deadline.enterDownstream({ requestId: target.requestId, contextId: "node-worker", earliestMs: enteredAtMs, latestMs: enteredAtMs });

    expect(installedDeadline - enteredAtMs).toBeGreaterThan(target.originalDownstreamRemainingUpperMs);
    expect(installedDeadline - observedAtMs).toBe(target.originalDownstreamRemainingUpperMs);
    expect({ setup, sent: sent.kind, child, downstream: downstream.kind, installs: run.installations, sends: run.sends, cleared: run.cleared }).toEqual({
      setup: armedInTime, sent: "allowed", child: { kind: "allowed", remainingMs: 120 }, downstream: "unverified", installs: installedAtFit,
      sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }], cleared: [target.requestId],
    });
  });

  it.each([true, false])("allows later work only with proved closure in reserve (%s)", (boundaryClosed) => {
    const run = clock();
    const earlyAdmissionAt = 4_000;
    const earlyArmAt = earlyAdmissionAt + target.admissionToArmMs;
    const earlier = queueAfterPreparation(run, earlyAdmissionAt);
    run.at(earlyArmAt);
    const arm = run.deadline.arm(target.requestId, 0);
    run.at(earlyArmAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", earlyArmAt + 20);
    const downstream = enter(run, "enterDownstream", "node-worker", earlyArmAt + 25);
    const closedAtMs = earlyArmAt + target.timerMs + 10;
    run.at(closedAtMs);
    const closure = run.deadline.close({ requestId: target.requestId, closedAtMs, boundaryClosed });
    const later = { ...target, requestId: "retry-b" };
    run.at(closedAtMs + 1);
    const nextPreparation = run.deadline.prepare(prepareFor);
    run.at(closedAtMs + 1 + preparationMs);
    const next = run.deadline.admit(later);

    expect(ordinaryBudgetMs - closedAtMs).toBeGreaterThan(preparationMs + target.admissionToArmMs + target.timerMs + reserveMs);
    expect({ earlier, arm: arm.kind, sent: sent.kind, child, downstream, closure: closure.kind, nextAllowed: next.kind === "allowed", nextPrepared: nextPreparation.kind === "allowed", installs: run.installations, sends: run.sends }).toEqual({
      earlier: queuedInTime, arm: "allowed", sent: "allowed", child: { kind: "allowed", remainingMs: 120 }, downstream: { kind: "allowed", remainingMs: 115 },
      closure: boundaryClosed ? "allowed" : "unverified", nextAllowed: boundaryClosed, nextPrepared: boundaryClosed,
      installs: [{ requestId: target.requestId, requestedMs: target.timerMs, observed: { armedAtMs: earlyArmAt, deadlineMs: earlyArmAt + target.timerMs } }],
      sends: [{ requestId: target.requestId, atMs: earlyArmAt + promptSendOffsetMs }],
    });
  });

  it.each([0, 1])("judges proved closure at the invocation cutoff separately from closure one tick late (%d)", (lateMs) => {
    const run = clock();
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    const child = enter(run, "enterChild", "stryker-child", armAt + 20);
    const downstream = enter(run, "enterDownstream", "node-worker", armAt + 25);
    const closedAtMs = installedDeadline + reserveMs + lateMs;
    run.at(closedAtMs);
    const closure = run.deadline.close({ requestId: target.requestId, closedAtMs, boundaryClosed: true });
    const next = run.deadline.prepare(prepareFor);

    expect(closedAtMs - installedDeadline).toBe(reserveMs + lateMs);
    expect({ setup, sent: sent.kind, child, downstream, closure: closure.kind, nextAllowed: next.kind === "allowed", installs: run.installations, sends: run.sends }).toEqual({
      setup: armedInTime, sent: "allowed", child: { kind: "allowed", remainingMs: 120 }, downstream: { kind: "allowed", remainingMs: 115 },
      closure: lateMs === 0 ? "allowed" : "unverified", nextAllowed: false, installs: installedAtFit,
      sends: [{ requestId: target.requestId, atMs: armAt + promptSendOffsetMs }],
    });
  });

  it("does not credit closure whose cleanup crosses the reserve deadline", () => {
    const run: Clock = clock(local, undefined, { afterClear: () => { run.at(ordinaryBudgetMs + 1); } });
    const setup = armAtExactFit(run);
    run.at(armAt + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    run.at(ordinaryBudgetMs);
    const closure = run.deadline.close({ requestId: target.requestId, closedAtMs: ordinaryBudgetMs, boundaryClosed: true });
    const next = run.deadline.prepare(prepareFor);

    expect({ setup, sent: sent.kind, closure: closure.kind, nextAllowed: next.kind === "allowed", cleared: run.cleared, settled: run.settled }).toEqual({
      setup: armedInTime, sent: "allowed", closure: "unverified", nextAllowed: false, cleared: [target.requestId], settled: [target.requestId],
    });
  });

  it("keeps later admission fenced until synchronous cleanup has returned", () => {
    const admittedAtMs = 4_000;
    const armingAtMs = admittedAtMs + target.admissionToArmMs;
    const closedAtMs = armingAtMs + target.timerMs + 1;
    const closure = { requestId: target.requestId, closedAtMs, boundaryClosed: true };
    const another = { ...target, requestId: "retry-b" };
    const reentrant: string[] = [];
    const run: Clock = clock(local, undefined, { afterClear: () => {
      reentrant.push(run.deadline.close(closure).kind, run.deadline.admit(another).kind);
    } });
    const earlier = queueAfterPreparation(run, admittedAtMs);
    run.at(armingAtMs);
    const arm = run.deadline.arm(target.requestId, 0);
    run.at(armingAtMs + promptSendOffsetMs);
    const sent = run.deadline.send(target.requestId);
    run.at(closedAtMs);
    const closed = run.deadline.close(closure);
    const next = run.deadline.admit(another);

    expect({ earlier, arm: arm.kind, sent: sent.kind, reentrant, closed: closed.kind, next: next.kind, cleared: run.cleared }).toEqual({
      earlier: queuedInTime, arm: "allowed", sent: "allowed", reentrant: ["unverified", "refused"], closed: "allowed", next: "allowed",
      cleared: [target.requestId],
    });
  });
});
