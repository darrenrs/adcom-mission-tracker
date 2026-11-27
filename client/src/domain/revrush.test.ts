import { expect, it } from 'vitest';
import raw from '../../../tests/fixtures/revrush/events.json';
// @ts-expect-error The server parser is plain ESM JavaScript, tested directly as the API boundary.
import { parseRevRushEvents } from '../../../server/revrush/parse.js';
import {
  activeRushes,
  applyRushEffects,
  nextRush,
  upcomingRush,
  rushWords,
  selectedRushEffects,
  type AppliedRushEffect,
  type RevRushEvent
} from './revrush';
import { propagandaPower, derivedValues, emptyFormValues } from '@/engine/model';
import { airdrops, referenceTimers } from './reference';
import { missionSources } from './missionSources';
import { createBoard } from './missions';
import { TITLES } from './titles';
import type { GameTextContext } from './gameText';
import type { GameBalance, Mission } from './types';
const events = parseRevRushEvents(raw) as RevRushEvent[];
const propaganda = events.find((e) => e.name === 'Propaganda Boost')!;
const base = {
  Missions: [],
  Experiments: [
    { Id: 'EXAD6', Rewards: [{ Value: 2 }] },
    { Id: 'EX210', Rewards: [{ Value: 2 }] }
  ],
  Ads: [
    { Name: 'Propaganda Boost', Rewards: [{ RewardId: 'EXAD6' }] },
    { Name: 'Time Warp', ResetType: 'Hour', ResetValue: 4 }
  ],
  FreeGachaData: { TimeBetweenGachas: 14400, MaxStackCount: 2 },
  AirDrops: [
    {
      Id: 10004,
      AirDropRewardType: 'SoftCurrency',
      IsAd: true,
      Weight: 30,
      MaxAdsPerInterval: 5,
      RewardCalculation: { A: 0, B: 0, C: 0, D: 50 }
    }
  ]
} as unknown as GameBalance;
const effect = (type: string, values: Record<string, string | number | boolean>): AppliedRushEffect => ({
  rushId: 'test',
  end: 999999,
  premium: false,
  modification: {
    type,
    icon: '',
    localizationKey: '',
    conditions: [],
    overrides: Object.entries(values).map(([key, value]) => ({ key, value }))
  }
});
it('reads all sanitized feed entries and chooses active or next by wall-clock time', () => {
  expect(events).toHaveLength(21);
  expect(nextRush(events, 'evergreen', propaganda.start)?.id).toBe(propaganda.id);
  expect(nextRush(events, 'evergreen', Infinity)).toBeUndefined();
});
it('lists every active RevRush for a mode and the next upcoming one', () => {
  const second = { ...propaganda, id: 'second', start: propaganda.start - 10 };
  expect(activeRushes([propaganda, second], 'evergreen', propaganda.start).map((e) => e.id)).toEqual(['second', propaganda.id]);
  expect(activeRushes([propaganda], 'lte', propaganda.start)).toEqual([]);
  expect(activeRushes([propaganda], 'evergreen', propaganda.end)).toEqual([]);
  expect(upcomingRush([propaganda], 'evergreen', propaganda.start - 1)?.id).toBe(propaganda.id);
  expect(upcomingRush([propaganda], 'evergreen', propaganda.start)).toBeUndefined();
});
it('uses inclusive start and exclusive end, correct placement and rank gates', () => {
  expect(selectedRushEffects([propaganda], 'evergreen', 6, {}, propaganda.start)).toHaveLength(1);
  expect(selectedRushEffects([propaganda], 'evergreen', 5, {}, propaganda.start)).toEqual([]);
  expect(selectedRushEffects([propaganda], 'lte', 6, {}, propaganda.start)).toEqual([]);
  expect(selectedRushEffects([propaganda], 'evergreen', 6, {}, propaganda.end)).toEqual([]);
});
it('premium replaces its paired free effect only after purchase', () => {
  const free = applyRushEffects(base, selectedRushEffects([propaganda], 'evergreen', 6, {}, propaganda.start));
  const premium = applyRushEffects(base, selectedRushEffects([propaganda], 'evergreen', 6, { [propaganda.id]: true }, propaganda.start));
  expect(propagandaPower(free, emptyFormValues())).toBe(3);
  expect(propagandaPower(premium, emptyFormValues())).toBe(4);
  expect(propagandaPower(base, emptyFormValues())).toBe(2);
});
it('keeps unpaired free effects when buying premium, and fails closed on unknown conditions', () => {
  const event: RevRushEvent = {
    ...propaganda,
    pairs: [
      { free: effect('Variables', { calendar_free_gacha_cooldown: 3600 }).modification, premium: null },
      { free: null, premium: effect('Variables', { calendar_ad_timehack_cooldown: 0.5 }).modification }
    ]
  };
  expect(selectedRushEffects([event], 'evergreen', 6, { [event.id]: true }, event.start)).toHaveLength(2);
  event.pairs[0]!.free!.conditions = [{ type: 'Unknown', threshold: 1 }];
  expect(selectedRushEffects([event], 'evergreen', 6, {}, event.start)).toEqual([]);
});
it('does not stack alternative propaganda experiments, ignores a saved custom multiplier and respects off', () => {
  const changed = applyRushEffects(base, [
    effect('Experiments', { ExperimentId: 'EXAD6', 'rewards.0.value': 3 }),
    effect('Experiments', { ExperimentId: 'EX210', 'rewards.0.value': 3 })
  ]);
  const form = emptyFormValues();
  const generator = { Id: 'g', Name: 'g', IndustryId: 'food' };
  expect(derivedValues(changed, generator, form).power).toBe(3);
  form.Config.PropagandaMultiplier = 5;
  expect(derivedValues(changed, generator, form).power).toBe(3);
  form.ResearcherLevels.PropagandaBoost = 0;
  expect(derivedValues(changed, generator, form).power).toBe(1);
});
it('applies free capsule and warp cooldowns to the shared Reference reader without mutating the source', () => {
  const changed = applyRushEffects(base, [effect('Variables', { calendar_free_gacha_cooldown: 3600, calendar_ad_timehack_cooldown: 0.5 })]);
  expect(referenceTimers({ balance: changed } as GameTextContext)).toMatchObject({ freeSeconds: 3600, warpCooldownSeconds: 1800 });
  expect(referenceTimers({ balance: base } as GameTextContext)).toMatchObject({ freeSeconds: 14400, warpCooldownSeconds: 14400 });
});
it('updates airdrop amounts, weights, ad flags and counts in the shared Reference reader', () => {
  const changed = applyRushEffects(base, [
    effect('Airdrop', { AirdropId: 10004, MaxAdsPerInterval: 8, Weight: 40, 'RewardCalculation:D': 200 })
  ]);
  expect(airdrops({ balance: changed } as GameTextContext)[0]).toMatchObject({
    isAd: true,
    adsPerCycle: 8,
    weight: 40,
    calculation: { D: 200 }
  });
  const noAd = applyRushEffects(changed, [effect('Airdrop', { AirdropId: 10004, IsAd: false })]);
  expect(airdrops({ balance: noAd } as GameTextContext)[0]?.adsPerCycle).toBeNull();
});
it('the source hub reads the same modified free timer and science airdrops', () => {
  const mission: Mission = {
    Id: 's',
    Rank: 6,
    Condition: { ConditionType: 'ResourcesEarnedSinceSubscription', ConditionId: 'scientist', Threshold: 100 },
    Reward: { Reward: 'Resources', RewardId: 'gold', Value: 1 }
  };
  const changed = applyRushEffects(
    {
      ...base,
      Missions: [mission],
      Ranks: Array.from({ length: 6 }, (_, i) => ({ Rank: String(i + 1), Missions: '1', ActiveMissionCount: 3 }))
    },
    [
      effect('Variables', { calendar_free_gacha_cooldown: 3600 }),
      effect('Airdrop', { AirdropId: 10004, MaxAdsPerInterval: 8, 'RewardCalculation:D': 200 })
    ]
  );
  const ctx: GameTextContext = { balance: changed, title: TITLES.adcom, mode: 'evergreen', localization: {} };
  const sources = missionSources(ctx, createBoard('evergreen', changed, [], 6), mission, {});
  expect(sources?.free.secondsBetween).toBe(3600);
  expect(sources?.airdrops[0]).toMatchObject({ amount: 200, adsPerCycle: 8 });
});
it('leaves unsupported overrides display-only and strips game style tags', () => {
  const changed = applyRushEffects(base, [effect('Variables', { calendar_airdrop_frequency: 17, AdResearcherWatches: 3 })]);
  expect(changed).toEqual(base);
  expect(rushWords({ 'rr.info': 'Propaganda <style=ACGreen>3x</style>' }, 'rr.info')).toBe('Propaganda 3x');
});
