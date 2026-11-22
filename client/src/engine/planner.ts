import { solveTime } from './core';
import { tierRate, type Tier } from './model';
import { online, offline, onlineEta, type Goal, type Model, type ProductionState } from './simulate';
export const MIN_LOGIN_GAP = 1800;
const MAX_PLAN_SECONDS = 365 * 86400;
export type PlanAction = { kind: 'nothing' } | { kind: 'count'; tier: number; qty: number } | { kind: 'deepest' };
export interface PlanSegment {
  mode: 'online' | 'offline';
  stop: { kind: 'duration'; seconds: number } | { kind: 'target'; goal: Goal };
  action: PlanAction;
  welcomeAd: boolean;
}
export interface WelcomeBonus {
  multiplier: number;
  minimumSeconds: number;
  adsPerDay: number;
  watched: number;
  resetIn: number;
  resetEvery: number;
}
export interface PlannerInput {
  model: Model;
  resourceId: string;
  segments: PlanSegment[];
  unlocks: Record<string, { resource: string; qty: number }>;
  bonus: WelcomeBonus | null;
}
export interface SegmentResult {
  seconds: number;
  elapsed: number;
  state: ProductionState;
  purchased: { tier: number; qty: number } | null;
  bonus: number;
  warning: string | null;
}
export interface PlanResult {
  steps: SegmentResult[];
  targetSeconds: number | null;
  remainingSeconds: number;
  state: ProductionState;
  complete: boolean;
}
export interface BestSplitInput {
  plan: PlannerInput;
  totalSeconds: number;
  logins: number;
  mode: 'online' | 'offline';
  action: PlanAction;
  welcomeAd: boolean;
}
export interface BestSplitResult {
  plan: PlanSegment[];
  result: PlanResult;
  evaluations: number;
  resolutionSeconds: number;
}
export function goalsMet(goals: readonly Goal[], state: ProductionState): boolean {
  return goals.every((goal) =>
    goal.kind === 'resource'
      ? state.counts[0]! >= goal.qty
      : goal.kind === 'earned'
        ? state.earned >= goal.qty
        : goal.kind === 'comrades'
          ? state.comrades >= goal.qty
          : state.counts[goal.tier + 1]! >= goal.qty
  );
}
function validAmount(value: number) {
  return Number.isFinite(value) && value >= 0;
}
function validateGoal(goal: Goal, tiers: readonly Tier[]) {
  if (
    !goal ||
    !validAmount(goal.qty) ||
    !['resource', 'earned', 'comrades', 'tier'].includes(goal.kind) ||
    (goal.kind === 'tier' && (!Number.isInteger(goal.tier) || !tiers[goal.tier]))
  )
    throw new Error('Invalid plan target.');
}
function validateAction(action: PlanAction, tiers: readonly Tier[]) {
  if (
    !action ||
    !['nothing', 'count', 'deepest'].includes(action.kind) ||
    (action.kind === 'count' && (!Number.isInteger(action.tier) || !tiers[action.tier] || !validAmount(action.qty)))
  )
    throw new Error('Invalid purchase action.');
}
/** Locate actual stocks; an unknown cost never falls back to the industry's resource. */
function stockSlot(input: PlannerInput, resource: string): number | null {
  if (resource === input.resourceId) return 0;
  const index = input.model.tiers.findIndex((tier) => tier.id === resource);
  return index < 0 ? null : index + 1;
}
function stock(input: PlannerInput, state: ProductionState, resource: string): number {
  if (resource === 'comrade') return state.comrades;
  const slot = stockSlot(input, resource);
  return slot === null ? 0 : (state.counts[slot] ?? 0);
}
function purchase(input: PlannerInput, state: ProductionState, action: PlanAction): SegmentResult['purchased'] {
  if (action.kind === 'nothing') return null;
  const tiers = input.model.tiers;
  const index = action.kind === 'count' ? action.tier : tiers.findLastIndex((tier, i) => state.counts[i + 1]! > 0 && tierRate(tier) > 0);
  const tier = tiers[index];
  if (!tier) return null;
  const unlock = input.unlocks[tier.id];
  if (!(state.counts[index + 1]! > 0) && unlock && stock(input, state, unlock.resource) < unlock.qty) return null;
  // Combine duplicate costs before finding the affordable quantity.
  const costs = new Map<string, number>();
  for (const cost of tier.costs) {
    if (!validAmount(cost.qty)) throw new Error('Invalid generator cost.');
    if (cost.qty > 0) costs.set(cost.resource, (costs.get(cost.resource) ?? 0) + cost.qty);
  }
  if (!costs.size) return null;
  const affordable = Math.floor(Math.min(...[...costs].map(([resource, qty]) => stock(input, state, resource) / qty)));
  const needed = action.kind === 'count' ? Math.max(0, Math.ceil(action.qty - state.counts[index + 1]!)) : Infinity;
  const qty = Math.min(needed, affordable);
  if (!Number.isFinite(qty) || qty <= 0) return null;
  for (const [resource, cost] of costs) {
    if (resource === 'comrade') state.comrades = Math.max(0, state.comrades - cost * qty);
    else {
      const slot = stockSlot(input, resource);
      if (slot === null) throw new Error('Unknown purchase stock.');
      state.counts[slot] = Math.max(0, state.counts[slot]! - cost * qty);
    }
  }
  state.counts[index + 1] = state.counts[index + 1]! + qty;
  return { tier: index, qty };
}
/** Expected production. Spending is a distinct log-in action, never part of an offline segment. */
export function runPlan(input: PlannerInput): PlanResult {
  const { model } = input;
  const { tiers } = model;
  if (
    !input.resourceId ||
    !Array.isArray(input.segments) ||
    !input.segments.length ||
    input.segments.length > 48 ||
    model.state.counts.length !== tiers.length + 1 ||
    ![...model.state.counts, model.state.comrades, model.state.comradesPerSecond].every(validAmount) ||
    !Number.isFinite(model.state.earned)
  )
    throw new Error('Invalid starting counts or plan length.');
  for (const goal of model.goals) validateGoal(goal, tiers);
  const bonus = input.bonus;
  if (
    bonus &&
    (![bonus.multiplier, bonus.minimumSeconds, bonus.adsPerDay, bonus.watched, bonus.resetIn, bonus.resetEvery].every(validAmount) ||
      bonus.resetEvery <= 0)
  )
    throw new Error('Invalid welcome-back settings.');
  let state = structuredClone(model.state);
  let elapsed = 0;
  let targetSeconds: number | null = goalsMet(model.goals, state) ? 0 : null;
  let watched = bonus?.watched ?? 0;
  let resetAt = bonus?.resetIn ?? Infinity;
  const steps: SegmentResult[] = [];
  for (const segment of input.segments) {
    if (!segment || !['online', 'offline'].includes(segment.mode) || !segment.stop || !['duration', 'target'].includes(segment.stop.kind))
      throw new Error('Invalid segment.');
    validateAction(segment.action, tiers);
    if (segment.stop.kind === 'target') validateGoal(segment.stop.goal, tiers);
    const start = state;
    const startElapsed = elapsed;
    const advance = (seconds: number): { state: ProductionState; bonus: number } => {
      const counts = (segment.mode === 'online' ? online : offline)(tiers, start.counts, seconds);
      const earned = start.earned + counts[0]! - start.counts[0]!;
      const earnedComrades = start.comradesPerSecond * seconds;
      const watchedAtEnd = startElapsed + seconds >= resetAt ? 0 : watched;
      const extra =
        bonus &&
        segment.welcomeAd &&
        segment.mode === 'offline' &&
        seconds >= Math.max(MIN_LOGIN_GAP, bonus.minimumSeconds) &&
        watchedAtEnd < bonus.adsPerDay
          ? earnedComrades * bonus.multiplier
          : 0;
      return {
        state: { counts, earned, comrades: start.comrades + earnedComrades + extra, comradesPerSecond: start.comradesPerSecond },
        bonus: extra
      };
    };
    const seconds =
      segment.stop.kind === 'duration'
        ? segment.stop.seconds
        : solveTime(
            (time) =>
              goalsMet([segment.stop.kind === 'target' ? segment.stop.goal : { kind: 'resource', qty: Infinity }], advance(time).state),
            MAX_PLAN_SECONDS - elapsed
          );
    if (!validAmount(seconds) || elapsed + seconds > MAX_PLAN_SECONDS) throw new Error('A segment cannot reach its stop within one year.');
    const next = advance(seconds);
    state = next.state;
    if (![...state.counts, state.earned, state.comrades].every(Number.isFinite))
      throw new Error('Production exceeds the supported number range.');
    if (targetSeconds === null && goalsMet(model.goals, state))
      targetSeconds =
        segment.mode === 'offline' ? elapsed + seconds : elapsed + solveTime((time) => goalsMet(model.goals, advance(time).state), seconds);
    elapsed += seconds;
    if (bonus && elapsed >= resetAt) {
      watched = 0;
      resetAt += Math.floor((elapsed - resetAt) / bonus.resetEvery + 1) * bonus.resetEvery;
    }
    if (next.bonus > 0) watched++;
    const purchased = purchase(input, state, segment.action);
    if (targetSeconds === null && goalsMet(model.goals, state)) targetSeconds = elapsed;
    steps.push({
      seconds,
      elapsed,
      state: structuredClone(state),
      purchased,
      bonus: next.bonus,
      warning: segment.action.kind !== 'nothing' && !purchased ? 'Nothing to buy, or the purchase was not affordable or unlocked.' : null
    });
  }
  return {
    steps,
    targetSeconds,
    remainingSeconds: targetSeconds === null ? onlineEta({ ...model, state }) : 0,
    state,
    complete: targetSeconds !== null
  };
}
/** Bounded deterministic search; reports its best found plan, not a claimed global optimum. */
export function bestSplit(input: BestSplitInput): BestSplitResult {
  const { totalSeconds, logins } = input;
  if (
    !Number.isInteger(logins) ||
    logins < 1 ||
    logins > 16 ||
    !Number.isFinite(totalSeconds) ||
    totalSeconds < logins * MIN_LOGIN_GAP ||
    totalSeconds > MAX_PLAN_SECONDS
  )
    throw new Error('Allow at least 30 minutes per log-in, with one to sixteen log-ins and at most one year.');
  const segments = (times: number[]): PlanSegment[] =>
    times.map((seconds) => ({ mode: input.mode, stop: { kind: 'duration', seconds }, action: input.action, welcomeAd: input.welcomeAd }));
  let evaluations = 0;
  let best: BestSplitResult | null = null;
  let bestTimes: number[] = [];
  const evaluate = (times: number[]) => {
    const plan = segments(times);
    const result = runPlan({ ...input.plan, segments: plan });
    evaluations++;
    const score = (value: PlanResult) =>
      value.targetSeconds ?? (Number.isFinite(value.remainingSeconds) ? totalSeconds + value.remainingSeconds : Infinity);
    const value = score(result),
      prior = best ? score(best.result) : Infinity;
    // If unreachable, favor the largest fraction of every target that was met.
    const progress = (state: ProductionState) =>
      input.plan.model.goals.reduce(
        (sum, goal) =>
          sum +
          Math.min(
            1,
            (goal.kind === 'resource'
              ? state.counts[0]!
              : goal.kind === 'earned'
                ? state.earned
                : goal.kind === 'comrades'
                  ? state.comrades
                  : state.counts[goal.tier + 1]!) / Math.max(goal.qty, 1)
          ),
        0
      );
    if (!best || value < prior - 0.001 || (value === prior && progress(result.state) > progress(best.result.state))) {
      best = { plan, result, evaluations: 0, resolutionSeconds: 1 };
      bestTimes = [...times];
    }
  };
  evaluate(Array(logins).fill(totalSeconds / logins));
  const spare = totalSeconds - logins * MIN_LOGIN_GAP;
  for (let index = 0; index < logins; index++) {
    const times = Array<number>(logins).fill(MIN_LOGIN_GAP);
    times[index]! += spare;
    evaluate(times);
  }
  let resolution = Math.max(1, spare / 4);
  while (resolution >= 1 && evaluations < 1600) {
    let improved = true;
    let rounds = 0;
    while (improved && rounds++ < 3 && evaluations < 1600) {
      const before = bestTimes.join(',');
      const from = [...bestTimes];
      for (let a = 0; a < logins && evaluations < 1600; a++)
        for (let b = 0; b < logins && evaluations < 1600; b++)
          if (a !== b && from[a]! - resolution >= MIN_LOGIN_GAP) {
            const times = [...from];
            times[a]! -= resolution;
            times[b]! += resolution;
            evaluate(times);
          }
      improved = before !== bestTimes.join(',');
    }
    if (resolution === 1) break;
    resolution = Math.max(1, Math.floor(resolution / 2));
  }
  const found = best as BestSplitResult | null;
  if (!found) throw new Error('No valid plan found.');
  return { ...found, evaluations, resolutionSeconds: resolution };
}
