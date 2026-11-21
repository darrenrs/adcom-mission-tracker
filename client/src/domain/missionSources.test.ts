import { describe, expect, it } from 'vitest';
import type { GameTextContext } from './gameText';
import { clickMission, createBoard } from './missions';
import { missionSources, sourceHubKind } from './missionSources';
import type { GameBalance, Mission } from './types';

const mission = (Id: string, Rank: number | undefined, ConditionType: string, ConditionId: string, Reward: string, RewardId: string, Value = 1): Mission =>
  ({ Id, ...(Rank === undefined ? {} : { Rank }), Condition: { ConditionType, ConditionId, Threshold: 10 }, Reward: { Reward, RewardId, Value } }) as Mission;

const cards = (Id: string, Rank: number | undefined, RewardId: string, Reward = 'Gacha', Value = 1) =>
  mission(Id, Rank, 'ResearcherCardsEarnedSinceSubscription', 'any', Reward, RewardId, Value);
const science = (Id: string, Rank: number | undefined, id: string, RewardId: string, Reward = 'Gacha', Value = 1) =>
  mission(Id, Rank, 'ResourcesEarnedSinceSubscription', id, Reward, RewardId, Value);
const own = (Id: string, Rank: number | undefined, RewardId: string, Reward = 'Gacha', Value = 1) =>
  mission(Id, Rank, 'ResourceQuantity', 'farmer', Reward, RewardId, Value);

// Motherland-like: rank 2 gives a scripted capsule on reaching it, rank 3 a rank-up capsule.
const rankRow = (Rank: number, extra: Record<string, unknown> = {}) => ({
  Rank: String(Rank),
  Missions: '0',
  ActiveMissionCount: 2,
  RewardType: 'None',
  NormalGachaMultiplier: Rank,
  PremiumGachaMultiplier: 1.5,
  NormalGachaMultiplierScience: Rank,
  PremiumGachaMultiplierScience: 1.5,
  AirDropScience: 10 * Rank,
  ...extra
});
const motherland = {
  Missions: [
    own('M1', 1, 'wood'),
    cards('M2', 1, 'wood'),
    science('M3', 1, 'scientist', 'sc_m01'),
    own('M4', 1, 'stone'),
    own('M5', 1, 'scientist', 'Resources', 500),
    own('M6', 1, 'wood'),
    own('M7', 1, 'gold', 'Resources', 10),
    own('M8', 2, 'stone')
  ],
  Ranks: [
    rankRow(1),
    rankRow(2, { RewardType: 'Gacha', RewardId: 'sc_r01' }),
    rankRow(3, { RewardType: 'Gacha', RewardId: 'rankup' })
  ],
  GachaLootTable: [
    { Id: 'wood', Type: 'Normal', CardWeight: 8, RareWeight: 8, EpicWeight: 400, SupremeWeight: 40000, ScienceMin: 45, ScienceMax: 55 },
    { Id: 'stone', Type: 'Normal', CardWeight: 15, RareWeight: 5, EpicWeight: 200, SupremeWeight: 15000, ScienceMin: 90, ScienceMax: 110 },
    { Id: 'rankup', Type: 'Normal', CardWeight: 25, RareWeight: 4, EpicWeight: 35, SupremeWeight: 5000, ScienceMin: 190, ScienceMax: 210 },
    { Id: 'operation', Type: 'Normal', CardWeight: 40, RareWeight: 5, EpicWeight: 175, SupremeWeight: 20000, ScienceMin: 190, ScienceMax: 210 },
    { Id: 'iron', Type: 'Premium', CardWeight: 80, RareWeight: 5, EpicWeight: 50, SupremeWeight: 4000, ScienceMin: 380, ScienceMax: 420 },
    { Id: 'epic', Type: 'Epic', CardWeight: 5, RareWeight: 0, EpicWeight: 1, SupremeWeight: 0, ScienceMin: 0, ScienceMax: 0 },
    { Id: 'sc_m01', Type: 'Scripted' }
  ],
  GachaScripts: [
    { GachaId: 'sc_m01', MimicGachaId: 'wood', Science: 19, Card: [{ Id: 'RS0001', Value: 1 }, { Id: 'RS0002', Value: 2 }] },
    { GachaId: 'sc_r01', MimicGachaId: 'stone', Science: 0, Card: [{ Id: 'RS0003', Value: 4 }] }
  ],
  GachaFreeCycle: [{ Cycle: ['stone', 'wood', 'wood', 'iron', 'wood'] }],
  FreeGachaData: { TimeBetweenGachas: 14_400, MaxStackCount: 2 },
  SupremePassConfig: { NumExtraFreeGachaCapsule: 0 },
  Researchers: [{ Id: 'RS0086', ModType: 'GachaCardsPayoutMultiplier', TargetIds: ['wood'], Rarity: 'Epic', BasePower: 0.5, CurveModifier: 0, UpgradePower: 0, ExpoMultiplier: 0, ExpoGrowth: 0 }],
  AirDrops: [
    { AirDropRewardType: 'CoreResource', IsAd: false, Weight: 15, MaxAdsPerInterval: -1, RewardCalculation: { A: 1000, B: 3, C: 0.1, D: -100 } },
    { AirDropRewardType: 'SoftCurrency', IsAd: true, Weight: 30, MaxAdsPerInterval: 5, RewardCalculation: { A: 0, B: 0, C: 0, D: 300 } },
    { AirDropRewardType: 'SoftCurrency', IsAd: false, Weight: 5, MaxAdsPerInterval: -1, RewardCalculation: { A: 0, B: 0, C: 0, D: 20 } }
  ],
  AirDropsConfig: [{ ClaimCountResetInterval: 3600, AdCountResetInterval: 43_200, StartCondition: { ConditionType: 'TutorialCompleted' } }]
} as unknown as GameBalance;

const ctx = (balance: GameBalance, mode: 'evergreen' | 'lte') => ({ balance, mode, localization: {} }) as unknown as GameTextContext;
const evergreen = ctx(motherland, 'evergreen');
const find = (balance: GameBalance, id: string) => balance.Missions.find((candidate) => candidate.Id === id)!;

describe('sourceHubKind', () => {
  it('picks Collect Cards and Collect Science, and nothing else', () => {
    expect(sourceHubKind(cards('A', 1, 'wood'))).toBe('cards');
    expect(sourceHubKind(science('B', 1, 'scientist', 'wood'))).toBe('science');
    expect(sourceHubKind(science('C', 1, 'darkscience', 'wood'))).toBe('science');
    expect(sourceHubKind(science('D', 1, 'science', 'wood'))).toBe('science');
    // Collecting a resource has the calculator; upgrading cards and spending science have nothing.
    expect(sourceHubKind(science('E', 1, 'potato', 'wood'))).toBeNull();
    expect(sourceHubKind(mission('F', 1, 'ResearchersUpgradedSinceSubscription', 'any', 'Gacha', 'wood'))).toBeNull();
    expect(sourceHubKind(mission('G', 1, 'ResourcesSpentSinceSubscription', 'scientist', 'Gacha', 'wood'))).toBeNull();
  });
});

describe('missionSources in Motherland', () => {
  it('gives nothing for other missions', () => {
    expect(missionSources(evergreen, createBoard('evergreen', motherland, []), find(motherland, 'M1'), {})).toBeNull();
  });

  it('groups the rank’s rewards still to come by capsule, without the mission on screen or other ranks', () => {
    const board = createBoard('evergreen', motherland, [], 1);
    const sources = missionSources(evergreen, board, find(motherland, 'M2'), {})!;
    expect(sources.kind).toBe('cards');
    expect(sources.rank).toBe(1);
    // Wood at rank 1 holds 8 cards; Stone 15; the scripted capsule its 3 fixed cards. M2 (on screen) and M8 (rank 2)
    // are left out; the gold and science rewards give no cards.
    expect(sources.missions).toEqual([
      { item: { kind: 'capsule', capsuleId: 'wood', amount: { min: 8, max: 8 } }, quantity: 2, missionIds: ['M1', 'M6'] },
      { item: { kind: 'scripted', scriptId: 'sc_m01', capsuleId: 'wood', amount: { min: 3, max: 3 } }, quantity: 1, missionIds: ['M3'] },
      { item: { kind: 'capsule', capsuleId: 'stone', amount: { min: 15, max: 15 } }, quantity: 1, missionIds: ['M4'] }
    ]);
    expect(sources.missionTotal).toEqual({ min: 34, max: 34 });
  });

  it('leaves out completed missions', () => {
    const board = createBoard('evergreen', motherland, [], 1);
    clickMission(board, 'M1');
    const sources = missionSources(evergreen, board, find(motherland, 'M2'), {})!;
    // Groups follow mission order, so Wood now comes after the scripted capsule (M3) and Stone (M4).
    expect(sources.missions.map((group) => group.missionIds)).toEqual([['M3'], ['M4'], ['M6']]);
    expect(sources.missionTotal).toEqual({ min: 26, max: 26 });
  });

  it('counts science rewards and scripted science for a science mission', () => {
    const board = createBoard('evergreen', motherland, [], 1);
    const sources = missionSources(evergreen, board, find(motherland, 'M3'), {})!;
    expect(sources.kind).toBe('science');
    // Wood from M1, M2 and M6, Stone from M4, and M5's 500 science; M7's gold gives none.
    expect(sources.missions.map((group) => [group.item.kind, group.item.amount, group.quantity, group.missionIds])).toEqual([
      ['capsule', { min: 45, max: 55 }, 3, ['M1', 'M2', 'M6']],
      ['capsule', { min: 90, max: 110 }, 1, ['M4']],
      ['resource', { min: 500, max: 500 }, 1, ['M5']]
    ]);
    expect(sources.missionTotal).toEqual({ min: 45 * 3 + 90 + 500, max: 55 * 3 + 110 + 500 });
  });

  it('takes the next rank row’s reward for the rank-up: scripted early on, then the rank-up capsule', () => {
    const atOne = missionSources(evergreen, createBoard('evergreen', motherland, [], 1), find(motherland, 'M2'), {})!;
    expect(atOne.rankUp).toEqual({ rank: 2, item: { kind: 'scripted', scriptId: 'sc_r01', capsuleId: 'stone', amount: { min: 4, max: 4 } } });
    const atTwo = missionSources(evergreen, createBoard('evergreen', motherland, [], 2), find(motherland, 'M2'), {})!;
    expect(atTwo.rankUp).toEqual({ rank: 3, item: { kind: 'capsule', capsuleId: 'rankup', amount: { min: 50, max: 50 } } });
    // The last rank has no rank-up; the scripted capsule holds no science, so a science mission skips it.
    expect(missionSources(evergreen, createBoard('evergreen', motherland, [], 3), find(motherland, 'M2'), {})!.rankUp).toBeNull();
    expect(missionSources(evergreen, createBoard('evergreen', motherland, [], 1), find(motherland, 'M3'), {})!.rankUp).toBeNull();
  });

  it('lists the free cycle in the balance’s capsule order with each one’s share, then Spec Ops and Premium', () => {
    const sources = missionSources(evergreen, createBoard('evergreen', motherland, [], 2), find(motherland, 'M2'), {})!;
    expect(sources.free).toEqual({
      capsules: [
        { item: { kind: 'capsule', capsuleId: 'wood', amount: { min: 16, max: 16 } }, inCycle: 3 },
        { item: { kind: 'capsule', capsuleId: 'stone', amount: { min: 30, max: 30 } }, inCycle: 1 },
        { item: { kind: 'capsule', capsuleId: 'iron', amount: { min: 120, max: 120 } }, inCycle: 1 }
      ],
      cycleLength: 5,
      secondsBetween: 14_400,
      stack: 2,
      stackWithPass: null
    });
    expect(sources.specOps).toEqual({ kind: 'capsule', capsuleId: 'operation', amount: { min: 80, max: 80 } });
    expect(sources.premium).toEqual([{ kind: 'capsule', capsuleId: 'iron', amount: { min: 120, max: 120 } }]);
  });

  it('includes the capsule boosts at the player’s levels, as the Capsules tab does', () => {
    // RS0086 at level 1 gives Wood +50% cards: 8 × 2 × 1.5 = 24 at rank 2.
    const sources = missionSources(evergreen, createBoard('evergreen', motherland, [], 2), find(motherland, 'M2'), { RS0086: 1 })!;
    expect(sources.free.capsules[0]!.item.amount).toEqual({ min: 24, max: 24 });
  });

  it('cards missions get no airdrops or ads; science missions get the science airdrops and the rank’s value', () => {
    const board = createBoard('evergreen', motherland, [], 2);
    const cardSources = missionSources(evergreen, board, find(motherland, 'M2'), {})!;
    expect(cardSources.airdrops).toEqual([]);
    expect(cardSources.rankAirdropScience).toBeNull();
    const scienceSources = missionSources(evergreen, board, find(motherland, 'M3'), {})!;
    expect(scienceSources.airdrops).toEqual([
      { index: 1, isAd: true, adsPerCycle: 5, weight: 30, amount: 300 },
      { index: 2, isAd: false, adsPerCycle: null, weight: 5, amount: 20 }
    ]);
    expect(scienceSources.rankAirdropScience).toBe(20);
    expect(scienceSources.airdropAdSeconds).toBe(43_200);
    // Motherland has no science ad.
    expect(scienceSources.ad).toBeNull();
  });

  it('epic capsules hold no science, so a science mission skips them', () => {
    const balance = { ...motherland, Missions: [science('S1', 1, 'scientist', 'wood'), own('S2', 1, 'epic')] } as unknown as GameBalance;
    const sources = missionSources(ctx(balance, 'evergreen'), createBoard('evergreen', balance, [], 1), find(balance, 'S1'), {})!;
    expect(sources.missions).toEqual([]);
    expect(sources.missionTotal).toEqual({ min: 0, max: 0 });
  });
});

describe('missionSources in an event', () => {
  // Rank 1 holds 2 missions plus 2 extras (ActiveMissionCount 3); rank 2 holds 2.
  const event = {
    Missions: [
      cards('E1', undefined, 'plastic'),
      science('E2', undefined, 'darkscience', 'armored'),
      own('E3', undefined, 'sc_m01'),
      own('E4', undefined, 'plastic'),
      own('E5', undefined, 'armored'),
      own('E6', undefined, 'darkscience', 'Resources', 45)
    ],
    Ranks: [
      { Rank: '1', Missions: '0', ActiveMissionCount: 3, RewardType: 'None', NormalGachaMultiplier: 0.4, NormalGachaMultiplierScience: 0.8, AirDropScience: 10, AdWatchScience: 60 },
      { Rank: '2', Missions: '2', ActiveMissionCount: 3, RewardType: 'None', NormalGachaMultiplier: 0.6, NormalGachaMultiplierScience: 0.9, AirDropScience: 10, AdWatchScience: 60 },
      { Rank: '3', Missions: '2', ActiveMissionCount: 3, RewardType: 'None', NormalGachaMultiplier: 1, NormalGachaMultiplierScience: 1, AirDropScience: 20, AdWatchScience: 75 }
    ],
    GachaLootTable: [
      { Id: 'plastic', Type: 'Normal', CardWeight: 10, LteRareWeight: 9, ScienceMin: 60, ScienceMax: 70 },
      { Id: 'armored', Type: 'Normal', CardWeight: 30, LteRareWeight: 10, ScienceMin: 90, ScienceMax: 100 },
      { Id: 'titanium', Type: 'Premium', CardWeight: 200, LteRareWeight: 5, ScienceMin: 1400, ScienceMax: 1600 }
    ],
    GachaScripts: [{ GachaId: 'sc_m01', MimicGachaId: 'plastic', Science: 45, Card: [{ Id: 'R1', Value: 5 }] }],
    GachaFreeCycle: [{ Cycle: ['plastic', 'plastic', 'armored', 'plastic'], ScriptId: 'sc3' }],
    FreeGachaData: { TimeBetweenGachas: 7200, MaxStackCount: 2 },
    SupremePassConfig: { NumExtraFreeGachaCapsule: 2 },
    Ads: [
      { Name: 'Time Warp', ViewLimit: 1, ResetType: 'Hour', ResetValue: 4, Rewards: [{ Reward: 'Experiment', RewardId: 'EXTH30' }] },
      { Name: 'Dark Science', ViewLimit: 4, ResetType: 'Hour', ResetValue: 4, Rewards: [{ Reward: 'VirtualCurrency', RewardId: 'SC' }] }
    ],
    AirDrops: [{ AirDropRewardType: 'SoftCurrency', IsAd: true, Weight: 25, MaxAdsPerInterval: 5, RewardCalculation: { A: 0, B: 0, C: 0, D: 65 } }],
    AirDropsConfig: [{ ClaimCountResetInterval: 5400, AdCountResetInterval: 43_200, StartCondition: { ConditionType: 'RankReached', Threshold: 2 } }]
  } as unknown as GameBalance;
  const lte = ctx(event, 'lte');

  it('works at the rank from completions, and keeps rank 1’s leftovers among the missions still to come', () => {
    const board = createBoard('lte', event, []);
    // Two completions finish rank 1 (size 2), so the player is at rank 2. E1 and E2 are rank 1's leftovers, and E5
    // has moved up into the active missions.
    clickMission(board, 'E3');
    clickMission(board, 'E4');
    const sources = missionSources(lte, board, find(event, 'E1'), {})!;
    expect(sources.rank).toBe(2);
    // Armored at rank 2 holds 30 × 0.6 = 18 cards; E6's dark science gives none.
    expect(sources.missions).toEqual([{ item: { kind: 'capsule', capsuleId: 'armored', amount: { min: 18, max: 18 } }, quantity: 2, missionIds: ['E2', 'E5'] }]);
    expect(sources.missionTotal).toEqual({ min: 36, max: 36 });
  });

  it('has no rank-up capsule, no Spec Ops, and the event’s Premium capsule', () => {
    const sources = missionSources(lte, createBoard('lte', event, []), find(event, 'E1'), {})!;
    expect(sources.rankUp).toBeNull();
    expect(sources.specOps).toBeNull();
    expect(sources.premium).toEqual([{ kind: 'capsule', capsuleId: 'titanium', amount: { min: 200, max: 200 } }]);
    expect(sources.free.stackWithPass).toBe(4);
  });

  it('gives a science mission the science ad and airdrops only from their start rank', () => {
    const atOne = missionSources(lte, createBoard('lte', event, []), find(event, 'E2'), {})!;
    expect(atOne.rank).toBe(1);
    expect(atOne.airdrops).toEqual([]);
    expect(atOne.rankAirdropScience).toBeNull();
    expect(atOne.ad).toEqual({ amount: 60, views: 4, resetSeconds: 14_400 });
    const board = createBoard('lte', event, []);
    clickMission(board, 'E3');
    clickMission(board, 'E4');
    const atTwo = missionSources(lte, board, find(event, 'E2'), {})!;
    expect(atTwo.airdrops).toEqual([{ index: 0, isAd: true, adsPerCycle: 5, weight: 25, amount: 65 }]);
    expect(atTwo.rankAirdropScience).toBe(10);
    // The science reward and the scripted capsule's science count; E2 itself does not.
    expect(atOne.missions.map((group) => group.item)).toEqual([
      { kind: 'capsule', capsuleId: 'plastic', amount: { min: 48, max: 56 } },
      { kind: 'scripted', scriptId: 'sc_m01', capsuleId: 'plastic', amount: { min: 45, max: 45 } }
    ]);
  });
});
