import type { GameBalance, TrackerMode } from './types';
export interface RushModification {
  type: string;
  icon: string;
  localizationKey: string;
  conditions: { type: string; threshold: number | null }[];
  overrides: { key: string; value: string | number | boolean }[];
}
export interface RevRushEvent {
  id: string;
  name: string;
  start: number;
  end: number;
  placement: TrackerMode;
  titleKey: string;
  icon: string;
  pairs: { free: RushModification | null; premium: RushModification | null }[];
}
export interface AppliedRushEffect {
  rushId: string;
  end: number;
  premium: boolean;
  modification: RushModification;
}
export function selectedRushEffects(
  events: readonly RevRushEvent[],
  mode: TrackerMode,
  rank: number,
  bought: Readonly<Record<string, boolean>>,
  now: number
): AppliedRushEffect[] {
  return events
    .filter((e) => e.placement === mode && e.start <= now && now < e.end)
    .flatMap((event) =>
      event.pairs.flatMap((pair) => {
        const premium = Boolean(bought[event.id] && pair.premium);
        const modification = premium ? pair.premium : pair.free;
        return modification && modification.conditions.every((c) => c.type === 'RankReached' && c.threshold !== null && rank >= c.threshold)
          ? [{ rushId: event.id, end: event.end, premium, modification }]
          : [];
      })
    );
}
export function rushEffectSignature(effects: readonly AppliedRushEffect[]): string {
  return JSON.stringify(effects);
}
export function nextRush(events: readonly RevRushEvent[], mode: TrackerMode, now: number): RevRushEvent | undefined {
  return events
    .filter((e) => e.placement === mode && e.end > now)
    .sort((a, b) => (a.start <= now ? 0 : 1) - (b.start <= now ? 0 : 1) || a.start - b.start)[0];
}
/** Every RevRush running now in this mode, earliest start first. */
export function activeRushes(events: readonly RevRushEvent[], mode: TrackerMode, now: number): RevRushEvent[] {
  return events.filter((e) => e.placement === mode && e.start <= now && now < e.end).sort((a, b) => a.start - b.start);
}

/** The soonest RevRush in this mode that has not started yet. */
export function upcomingRush(events: readonly RevRushEvent[], mode: TrackerMode, now: number): RevRushEvent | undefined {
  return events.filter((e) => e.placement === mode && e.start > now).sort((a, b) => a.start - b.start)[0];
}

/** Only documented overrides change balance readers; everything else remains display-only. */
export function applyRushEffects(base: GameBalance, effects: readonly AppliedRushEffect[]): GameBalance {
  if (!effects.length) return base;
  const balance = structuredClone(base);
  for (const { modification: m } of effects) {
    const values = Object.fromEntries(m.overrides.map((o) => [o.key, o.value]));
    if (m.type === 'Experiments' && ['EXAD6', 'EX210'].includes(String(values.ExperimentId))) {
      const experiment = balance.Experiments?.find((e) => e.Id === values.ExperimentId) as { Rewards?: { Value?: number }[] } | undefined;
      const power = values['rewards.0.value'];
      if (typeof power === 'number' && power > 0 && experiment?.Rewards?.[0]) experiment.Rewards[0].Value = power;
    }
    if (m.type === 'Variables') {
      const cooldown = values.calendar_free_gacha_cooldown;
      if (typeof cooldown === 'number' && cooldown > 0) {
        const free = balance.FreeGachaData as { TimeBetweenGachas?: number } | undefined;
        if (free) free.TimeBetweenGachas = cooldown;
      }
      const warp = values.calendar_ad_timehack_cooldown;
      if (typeof warp === 'number' && warp > 0) {
        const ad = (balance.Ads as { Name: string; ResetType: string; ResetValue: number }[] | undefined)?.find(
          (a) => a.Name === 'Time Warp'
        );
        if (ad) {
          ad.ResetType = 'Hour';
          ad.ResetValue = warp;
        }
      }
    }
    if (m.type === 'Airdrop') {
      const drop = (
        balance.AirDrops as
          | { Id: number; IsAd?: boolean; MaxAdsPerInterval?: number; Weight?: number; RewardCalculation?: { D: number } }[]
          | undefined
      )?.find((a) => String(a.Id) === String(values.AirdropId));
      if (!drop) continue;
      if (typeof values.IsAd === 'boolean') drop.IsAd = values.IsAd;
      if (typeof values.MaxAdsPerInterval === 'number' && values.MaxAdsPerInterval >= 0) drop.MaxAdsPerInterval = values.MaxAdsPerInterval;
      if (typeof values.Weight === 'number' && values.Weight >= 0) drop.Weight = values.Weight;
      if (typeof values['RewardCalculation:D'] === 'number' && drop.RewardCalculation)
        drop.RewardCalculation.D = values['RewardCalculation:D'];
    }
  }
  return balance;
}
export const rushWords = (localization: Readonly<Record<string, string>>, key: string): string =>
  (localization[key] ?? '').replace(/<[^>]*>/g, '');
