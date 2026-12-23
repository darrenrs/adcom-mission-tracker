import { amountValue } from '@/domain/inputSteps';
import type { GameBalance } from '@/domain/types';
import type { PlanAction, PlanSegment, WelcomeBonus } from '@/engine/planner';
import type { Goal } from '@/engine/simulate';
import { parseTimeLeft } from '@/features/calculator/timeLeft';
export interface SegmentDraft {
  mode: 'online' | 'offline';
  stop: 'duration' | 'target';
  duration: string;
  target: string;
  amount: string;
  action: 'nothing' | 'count' | 'deepest';
  tier: string;
  qty: string;
  ad: boolean;
}
export interface PlanDraft {
  segments: SegmentDraft[];
  total: string;
  logins: string;
  bestMode: 'online' | 'offline';
  bestAction: 'nothing' | 'deepest';
  bestAd: boolean;
  bonusSession: string;
  watched: string;
  reset: string;
}
export const newSegment = (): SegmentDraft => ({
  mode: 'offline',
  stop: 'duration',
  duration: '1h',
  target: 'resource',
  amount: '',
  action: 'nothing',
  tier: '0',
  qty: '',
  ad: false
});
export const defaultPlan = (): PlanDraft => ({
  segments: [newSegment()],
  total: '8h',
  logins: '4',
  bestMode: 'offline',
  bestAction: 'deepest',
  bestAd: false,
  bonusSession: '1',
  watched: '0',
  reset: '24h'
});
const short = (value: unknown): value is string => typeof value === 'string' && value.length <= 120;
export function readPlan(value: unknown): PlanDraft {
  const fallback = defaultPlan();
  if (!value || typeof value !== 'object') return fallback;
  const plan = value as PlanDraft;
  if (
    !Array.isArray(plan.segments) ||
    !plan.segments.length ||
    plan.segments.length > 48 ||
    !['online', 'offline'].includes(plan.bestMode) ||
    !['nothing', 'deepest'].includes(plan.bestAction) ||
    typeof plan.bestAd !== 'boolean' ||
    !['total', 'logins', 'bonusSession', 'watched', 'reset'].every((key) => short(plan[key as keyof PlanDraft]))
  )
    return fallback;
  for (const row of plan.segments)
    if (
      !row ||
      !['online', 'offline'].includes(row.mode) ||
      !['duration', 'target'].includes(row.stop) ||
      !['nothing', 'count', 'deepest'].includes(row.action) ||
      typeof row.ad !== 'boolean' ||
      !['duration', 'target', 'amount', 'tier', 'qty'].every((key) => short(row[key as keyof SegmentDraft]))
    )
      return fallback;
  return structuredClone(plan);
}
export const DURATION_FORMATS = '8h 30m or 8:30 (hours:minutes)';
/** Plan times read `8:30` as hours:minutes, unlike the calculator's "Time left", which copies a generator's timer. */
export function durationSeconds(text: string): number {
  const parsed = parseTimeLeft(text, 'hours');
  if ('error' in parsed || parsed.seconds === null || !Number.isFinite(parsed.seconds) || parsed.seconds < 0)
    throw new Error(`Use a time such as ${DURATION_FORMATS}.`);
  return parsed.seconds;
}
export function planGoal(target: string, qty: number): Goal {
  if (!Number.isFinite(qty) || qty < 0) throw new Error('Enter a valid target amount.');
  if (target === 'resource' || target === 'comrades' || target === 'earned') return { kind: target, qty };
  if (/^tier:\d+$/.test(target)) return { kind: 'tier', tier: Number(target.slice(5)), qty };
  throw new Error('Choose a valid target.');
}
export function planAction(row: SegmentDraft, powers: readonly string[]): PlanAction {
  return row.action === 'count' ? { kind: 'count', tier: Number(row.tier), qty: amountValue(row.qty, powers) } : { kind: row.action };
}
export function planSegments(plan: PlanDraft, powers: readonly string[]): PlanSegment[] {
  return plan.segments.map((row) => ({
    mode: row.mode,
    stop:
      row.stop === 'duration'
        ? { kind: 'duration', seconds: durationSeconds(row.duration) }
        : { kind: 'target', goal: planGoal(row.target, amountValue(row.amount, powers)) },
    action: planAction(row, powers),
    welcomeAd: row.ad
  }));
}
export interface WelcomeData {
  minimumSeconds: number;
  adsPerDay: number;
  resetEvery: number;
  sessions: { id: number; multiplier: number }[];
}
export function welcomeData(balance: GameBalance): WelcomeData | null {
  const raw = (
    balance.WelcomeBackAdWatchData as
      | { FatigueTime?: number; AdsPerDay?: number; SessionLength?: number; Sessions?: { Id: number; Multiplier: number }[] }[]
      | undefined
  )?.[0];
  if (
    !raw ||
    !Number.isFinite(raw.FatigueTime) ||
    !Number.isFinite(raw.AdsPerDay) ||
    !Number.isFinite(raw.SessionLength) ||
    !raw.Sessions?.length
  )
    return null;
  const sessions = raw.Sessions.filter(
    (session) => Number.isFinite(session.Id) && Number.isFinite(session.Multiplier) && session.Multiplier >= 0
  ).map((session) => ({ id: session.Id, multiplier: session.Multiplier }));
  return sessions.length
    ? { minimumSeconds: Math.max(1800, raw.FatigueTime!), adsPerDay: raw.AdsPerDay!, resetEvery: raw.SessionLength!, sessions }
    : null;
}
export function selectedBonus(plan: PlanDraft, balance: GameBalance, powers: readonly string[]): WelcomeBonus | null {
  const data = welcomeData(balance);
  if (!data) return null;
  const session = data.sessions.find((value) => String(value.id) === plan.bonusSession);
  if (!session) throw new Error('Choose your current welcome-back session.');
  return {
    multiplier: session.multiplier,
    minimumSeconds: data.minimumSeconds,
    adsPerDay: data.adsPerDay,
    resetEvery: data.resetEvery,
    watched: amountValue(plan.watched, powers),
    resetIn: durationSeconds(plan.reset)
  };
}
