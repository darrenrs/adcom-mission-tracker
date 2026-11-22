import { expect, it } from 'vitest';
import { bestSplit, runPlan, type PlannerInput, type PlanSegment } from './planner';
import type { Tier } from './model';
const tiers: Tier[] = [
  {
    id: 'first',
    cycleSeconds: 1,
    outputPerCycle: 1,
    critChance: 0,
    critMultiplier: 1,
    costs: [
      { resource: 'food', qty: 10 },
      { resource: 'comrade', qty: 2 }
    ],
    unlockQty: 0
  },
  {
    id: 'deep',
    cycleSeconds: 1,
    outputPerCycle: 1,
    critChance: 0,
    critMultiplier: 1,
    costs: [
      { resource: 'food', qty: 20 },
      { resource: 'comrade', qty: 3 },
      { resource: 'first', qty: 5 }
    ],
    unlockQty: 10
  }
];
const segment = (seconds = 10, mode: 'online' | 'offline' = 'offline'): PlanSegment => ({
  mode,
  stop: { kind: 'duration', seconds },
  action: { kind: 'nothing' },
  welcomeAd: false
});
const input = (): PlannerInput => ({
  model: {
    tiers: structuredClone(tiers),
    state: { counts: [1000, 100, 1], earned: 0, comrades: 100, comradesPerSecond: 1 },
    goals: [{ kind: 'resource', qty: 1e9 }]
  },
  resourceId: 'food',
  segments: [segment()],
  unlocks: { deep: { resource: 'first', qty: 10 } },
  bonus: null
});
it('projects ordered offline segments on the prior end state and leaves typed counts unchanged', () => {
  const plan = input();
  const original = structuredClone(plan);
  plan.segments = [segment(2), segment(3)];
  const result = runPlan(plan);
  expect(result.state.counts).toEqual([1519, 105, 1]);
  expect(result.state.earned).toBe(519);
  expect(plan.model).toEqual(original.model);
  expect(result.steps.map((step) => step.elapsed)).toEqual([2, 5]);
});
it('uses simultaneous online growth rather than offline top-down growth', () => {
  const plan = input();
  plan.segments = [segment(10, 'online')];
  expect(runPlan(plan).state.counts[0]).toBe(2050);
  plan.segments = [segment(10, 'offline')];
  expect(runPlan(plan).state.counts[0]).toBe(2100);
});
it('purchases only at log-in and subtracts every cost, preserving earned progress', () => {
  const plan = input();
  plan.segments = [{ ...segment(10), action: { kind: 'count', tier: 1, qty: 10 } }, segment(0)];
  const result = runPlan(plan);
  expect(result.steps[0]?.purchased).toEqual({ tier: 1, qty: 9 });
  expect(result.steps[0]?.state).toMatchObject({ counts: [1920, 65, 10], earned: 1100, comrades: 83 });
  expect(result.steps[1]?.state).toEqual(result.steps[0]?.state);
});
it('caps buy-max by comrades and lower generators as well as resource', () => {
  const plan = input();
  plan.model.state.counts = [10000, 11, 1];
  plan.model.state.comrades = 4;
  plan.segments = [{ ...segment(0), action: { kind: 'deepest' } }];
  const result = runPlan(plan);
  expect(result.steps[0]?.purchased?.qty).toBe(1);
  expect(result.state.counts).toEqual([9980, 6, 2]);
  expect(result.state.comrades).toBe(1);
});
it('does not buy during offline production and carries the paid state into the next segment', () => {
  const plan = input();
  plan.segments = [{ ...segment(10), action: { kind: 'deepest' } }, segment(10)];
  const result = runPlan(plan);
  expect(result.steps[0]?.state.earned).toBe(1100);
  expect(result.steps[1]?.state.earned).toBe(3400);
});
it('does not unlock free generators or spend an unknown cost from the industry resource', () => {
  const plan = input();
  plan.model.state.counts = [1000, 1, 0];
  plan.segments = [{ ...segment(0), action: { kind: 'count', tier: 1, qty: 5 } }];
  expect(runPlan(plan).steps[0]?.purchased).toBeNull();
  plan.model.tiers[0]!.costs = [{ resource: 'unknown', qty: 1 }];
  plan.segments = [{ ...segment(0), action: { kind: 'count', tier: 0, qty: 5 } }];
  expect(runPlan(plan).steps[0]?.purchased).toBeNull();
});
it('combines duplicate costs before deciding affordability', () => {
  const plan = input();
  plan.model.tiers = structuredClone(tiers);
  plan.model.tiers[0]!.costs = [
    { resource: 'comrade', qty: 3 },
    { resource: 'comrade', qty: 3 }
  ];
  plan.model.state.comrades = 10;
  plan.segments = [{ ...segment(0), action: { kind: 'count', tier: 0, qty: 110 } }];
  expect(runPlan(plan).state.comrades).toBe(4);
});
it('stops online at a target and reports the first mission finish within a segment', () => {
  const plan = input();
  plan.model.goals = [{ kind: 'comrades', qty: 110 }];
  plan.segments = [{ ...segment(), mode: 'online', stop: { kind: 'target', goal: { kind: 'comrades', qty: 120 } } }];
  const result = runPlan(plan);
  expect(result.steps[0]?.seconds).toBeCloseTo(20, 2);
  expect(result.targetSeconds).toBeCloseTo(10, 2);
});
it('credits offline mission completion at log-in, including a purchase target', () => {
  const plan = input();
  plan.model.goals = [{ kind: 'comrades', qty: 105 }];
  plan.segments = [segment(10)];
  expect(runPlan(plan).targetSeconds).toBe(10);
  plan.model.goals = [{ kind: 'tier', tier: 1, qty: 10 }];
  plan.segments = [{ ...segment(10), action: { kind: 'count', tier: 1, qty: 10 } }];
  expect(runPlan(plan).targetSeconds).toBe(10);
});
it('models only opted-in eligible welcome-back ads with caps and reset times', () => {
  const plan = input();
  plan.model.state.comrades = 0;
  plan.bonus = { multiplier: 0.5, minimumSeconds: 1800, adsPerDay: 1, watched: 0, resetIn: 7200, resetEvery: 86400 };
  plan.segments = [
    { ...segment(1799), welcomeAd: true },
    { ...segment(1800), welcomeAd: true },
    { ...segment(1800), welcomeAd: true },
    { ...segment(1801), welcomeAd: true }
  ];
  expect(runPlan(plan).steps.map((step) => step.bonus)).toEqual([0, 900, 0, 900.5]);
  plan.segments = [{ ...segment(1800, 'online'), welcomeAd: true }, segment(1800)];
  expect(runPlan(plan).steps.map((step) => step.bonus)).toEqual([0, 0]);
});
it('includes an eligible bonus in an until-comrades stop', () => {
  const plan = input();
  plan.model.state.comrades = 0;
  plan.bonus = { multiplier: 0.5, minimumSeconds: 1800, adsPerDay: 1, watched: 0, resetIn: 86400, resetEvery: 86400 };
  plan.segments = [{ ...segment(), stop: { kind: 'target', goal: { kind: 'comrades', qty: 2700 } }, welcomeAd: true }];
  expect(runPlan(plan).steps[0]?.seconds).toBeCloseTo(1800, 1);
});
it('finds a concrete split with the exact total and at least thirty minutes per log-in', () => {
  const plan = input();
  const found = bestSplit({ plan, totalSeconds: 14400, logins: 3, mode: 'offline', action: { kind: 'deepest' }, welcomeAd: false });
  const durations = found.plan.map((row) => (row.stop.kind === 'duration' ? row.stop.seconds : 0));
  expect(durations.reduce((a, b) => a + b, 0)).toBeCloseTo(14400, 4);
  expect(Math.min(...durations)).toBeGreaterThanOrEqual(1800);
  expect(found.evaluations).toBeGreaterThan(3);
  expect(found.result.steps.some((step) => step.purchased)).toBe(true);
  expect(found.evaluations).toBeLessThanOrEqual(1600);
});
it('selects a plan at least as good as equal splits for a reachable target', () => {
  const plan = input();
  plan.model.goals = [{ kind: 'resource', qty: 2e6 }];
  const equal = runPlan({
    ...plan,
    segments: Array.from({ length: 3 }, () => ({ ...segment(4800), action: { kind: 'deepest' as const } }))
  });
  const found = bestSplit({ plan, totalSeconds: 14400, logins: 3, mode: 'offline', action: { kind: 'deepest' }, welcomeAd: false });
  expect(found.result.targetSeconds ?? Infinity).toBeLessThanOrEqual(equal.targetSeconds ?? Infinity);
});
it.each([
  () => ({ ...input(), segments: [segment(-1)] }),
  () => ({ ...input(), segments: [{ ...segment(), stop: { kind: 'target', goal: { kind: 'resource', qty: 1e300 } } }] }),
  () => ({ ...input(), segments: [{ ...segment(), action: { kind: 'count', tier: 99, qty: 1 } }] })
])('rejects invalid or unreachable plans', (make) => {
  expect(() => runPlan(make() as PlannerInput)).toThrow();
});
it('rejects too many log-ins for the total time', () => {
  expect(() =>
    bestSplit({ plan: input(), totalSeconds: 3600, logins: 3, mode: 'offline', action: { kind: 'nothing' }, welcomeAd: false })
  ).toThrow(/30 minutes/);
});
