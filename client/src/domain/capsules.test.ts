import { describe, expect, it } from 'vitest';
import { capsuleBoosts, capsuleRows, formatOutcomes, rarityDistribution } from './capsules';
import type { GameTextContext } from './gameText';
import type { GameBalance } from './types';

// The Motherland capsules and boost researchers the owner checked in game, with rank 186's multipliers.
const rank186 = { Rank: '186', NormalGachaMultiplier: 9, PremiumGachaMultiplier: 1.8, EpicGachaMultiplier: 4.33, NormalGachaMultiplierScience: 9.8, PremiumGachaMultiplierScience: 1.8, GachaMultiplierPoints: 5 };
const motherland = {
  Missions: [],
  Ranks: [rank186],
  GachaLootTable: [
    { Id: 'wood', Type: 'Normal', CardWeight: 8, RareWeight: 8, EpicWeight: 400, SupremeWeight: 40000, ScienceMin: 45, ScienceMax: 55, PointsMin: 1, PointsMax: 1 },
    { Id: 'stone', Type: 'Normal', CardWeight: 15, RareWeight: 5, EpicWeight: 200, SupremeWeight: 15000, ScienceMin: 90, ScienceMax: 110, PointsMin: 1, PointsMax: 1 },
    { Id: 'present', Type: 'Premium', CardWeight: 40, RareWeight: 5, EpicWeight: 40, SupremeWeight: 225, ScienceMin: 285, ScienceMax: 315, SupremeWeightModifier: 1.5 },
    { Id: 'epic', Type: 'Epic', CardWeight: 5, RareWeight: 0, EpicWeight: 1, SupremeWeight: 0, ScienceMin: 0, ScienceMax: 0 },
    { Id: 'champion', Type: 'Fixed', CardWeight: 500, RareWeight: 2, EpicWeight: 10, SupremeWeight: 500, ScienceMin: 50000, ScienceMax: 50000, GoldMin: 1000, GoldMax: 1000 },
    { Id: 'sc_m01', Type: 'Scripted' },
    { Id: 'starter', OperativeGachaPoolId: 'starter' }
  ],
  Researchers: [
    { Id: 'RS0086', ModType: 'GachaCardsPayoutMultiplier', TargetIds: ['wood'], Rarity: 'Epic', BasePower: 0.0625, CurveModifier: 0, UpgradePower: 0.0075, ExpoMultiplier: 0, ExpoGrowth: 0 },
    { Id: 'RS0087', ModType: 'GachaCardsPayoutMultiplier', TargetIds: ['stone'], Rarity: 'Epic', BasePower: 0.055, CurveModifier: 0, UpgradePower: 0.005, ExpoMultiplier: 0, ExpoGrowth: 0 },
    { Id: 'RS0088', ModType: 'GachaSciencePayoutMultiplier', TargetIds: ['wood'], Rarity: 'Epic', BasePower: 0.045, CurveModifier: 0, UpgradePower: 0.005, ExpoMultiplier: 0, ExpoGrowth: 0 },
    { Id: 'RS0089', ModType: 'GachaSciencePayoutMultiplier', TargetIds: ['stone'], Rarity: 'Epic', BasePower: 0.035, CurveModifier: 0.0025, UpgradePower: 0.0025, ExpoMultiplier: 0, ExpoGrowth: 0 }
  ]
} as unknown as GameBalance;
const ctx = (balance: GameBalance, mode: 'evergreen' | 'lte') => ({ balance, mode, localization: {} }) as unknown as GameTextContext;
const levels8 = { RS0086: 8, RS0087: 8, RS0088: 8, RS0089: 8 };
const row = (id: string, levels: Record<string, number> = levels8) => capsuleRows(ctx(motherland, 'evergreen'), 186, levels).find((candidate) => candidate.id === id)!;
const outcomes = (capsule: ReturnType<typeof row>, rarity: string) => capsule.rarities.find((entry) => entry.rarity === rarity)!.outcomes;

describe('capsules the owner checked in game (rank 186, boost cards at level 8)', () => {
  it('Wood: 601–735 science, 111 researchers, at least 13 Rares', () => {
    const wood = row('wood');
    expect(wood.boosts.cards).toBeCloseTo(0.5425, 10);
    expect(wood.cards).toBe(111);
    expect(wood.science).toEqual({ min: 601, max: 735 });
    expect(wood.points).toEqual({ min: 5, max: 5 });
    expect(outcomes(wood, 'Rare').map((outcome) => outcome.count)).toEqual([14, 13]);
  });

  it('Stone: 1,071–1,309 science, 185 researchers, at least 37 Rares', () => {
    const stone = row('stone');
    expect(stone.cards).toBe(185);
    expect(stone.science).toEqual({ min: 1071, max: 1309 });
    expect(outcomes(stone, 'Rare')).toEqual([{ count: 37, probability: 1 }]);
  });

  it('Gift: 513–567 science, 72 cards, at least 14 Rares and 1 Epic, a 32% chance of a Supreme', () => {
    const gift = row('present');
    expect(gift.cards).toBe(72);
    expect(gift.science).toEqual({ min: 513, max: 567 });
    expect(outcomes(gift, 'Rare').map((outcome) => outcome.count)).toEqual([15, 14]);
    expect(outcomes(gift, 'Epic').map((outcome) => outcome.count)).toEqual([2, 1]);
    expect(outcomes(gift, 'Supreme')[0]).toEqual({ count: 1, probability: expect.closeTo(0.32, 10) });
    // The owner's own Gift held 54 Common, 15 Rare, 2 Epic and 1 Supreme: a possible outcome.
    expect(outcomes(gift, 'Common').map((outcome) => outcome.count)).toContain(54);
  });
});

describe('capsuleRows', () => {
  it('leaves out scripted capsules and Operative pools, in the balance order', () => {
    expect(capsuleRows(ctx(motherland, 'evergreen'), 186, {}).map((capsule) => capsule.id)).toEqual(['wood', 'stone', 'present', 'epic', 'champion']);
  });

  it('applies no boost at level 0, and none to capsules without one', () => {
    expect(row('wood', {}).cards).toBe(72);
    expect(capsuleBoosts(ctx(motherland, 'evergreen'), 'present', levels8)).toEqual({ cards: 0, science: 0 });
  });

  it('never holds more than one Supreme, however many cards', () => {
    const diamondAt186 = rarityDistribution(432, [['Supreme', 240, 1], ['Epic', 15], ['Rare', 5]], 'Common');
    expect(diamondAt186.find((entry) => entry.rarity === 'Supreme')).toMatchObject({ expected: 1, outcomes: [{ count: 1, probability: 1 }] });
    // Champion's 500 cards over a Supreme weight of 500: still exactly one.
    expect(outcomes(row('champion'), 'Supreme')).toEqual([{ count: 1, probability: 1 }]);
  });

  it('scales Epic capsules by the Epic multiplier and never scales Fixed ones', () => {
    expect(row('epic').cards).toBe(21);
    expect(outcomes(row('epic'), 'Epic')).toEqual([{ count: 21, probability: 1 }]);
    const champion = row('champion');
    expect([champion.cards, champion.science, champion.gold]).toEqual([500, { min: 50000, max: 50000 }, { min: 1000, max: 1000 }]);
  });

  it('uses Common and Rare in events, with trophies', () => {
    const event = {
      Missions: [],
      Ranks: [{ Rank: '21', NormalGachaMultiplier: 5, PremiumGachaMultiplier: 1, NormalGachaMultiplierScience: 3.6, PremiumGachaMultiplierScience: 1, GachaMultiplierTrophy: '50' }],
      GachaLootTable: [
        { Id: 'armored', Type: 'Normal', CardWeight: 30, LteRareWeight: 15, ScienceMin: 140, ScienceMax: 160, TrophyMin: 2, TrophyMax: 2 },
        { Id: 'titanium', Type: 'Premium', CardWeight: 200, LteRareWeight: 5, ScienceMin: 1400, ScienceMax: 1600, TrophyMin: 0, TrophyMax: 0 }
      ]
    } as unknown as GameBalance;
    const [armored, titanium] = capsuleRows(ctx(event, 'lte'), 21, {});
    expect(armored!.rarities.map((entry) => entry.rarity)).toEqual(['LteCommon', 'LteRare']);
    expect([armored!.cards, armored!.science, armored!.points]).toEqual([150, { min: 504, max: 576 }, { min: 100, max: 100 }]);
    expect(titanium!.rarities.map((entry) => entry.outcomes)).toEqual([[{ count: 160, probability: 1 }], [{ count: 40, probability: 1 }]]);
    expect(titanium!.points).toBeNull();
  });
});

describe('rarityDistribution and formatOutcomes', () => {
  it('gives Common every combination of the rarer counts', () => {
    const [common, rare, epic, supreme] = rarityDistribution(111, [['Supreme', 40000], ['Epic', 400], ['Rare', 8]], 'Common');
    expect([rare!.rarity, epic!.rarity, supreme!.rarity]).toEqual(['Rare', 'Epic', 'Supreme']);
    expect(common!.outcomes.map((outcome) => outcome.count)).toEqual([98, 97, 96, 95]);
    expect(common!.outcomes.reduce((sum, outcome) => sum + outcome.probability, 0)).toBeCloseTo(1, 12);
  });

  it('shows whole percents, with decimals only where a chance would not show', () => {
    expect(formatOutcomes([{ count: 14, probability: 0.875 }, { count: 13, probability: 0.125 }])).toEqual(['14 (88%)', '13 (13%)']);
    // As in the Gold and Goblins spec: just enough decimals for the smallest chance to show, on every line.
    expect(formatOutcomes([{ count: 1, probability: 0.002775 }, { count: 0, probability: 0.997225 }])).toEqual(['1 (0.3%)', '0 (99.7%)']);
    expect(formatOutcomes([{ count: 96, probability: 0.2393 }, { count: 95, probability: 0.0007 }])).toEqual(['96 (23.9%)', '95 (0.1%)']);
    // Common's many outcomes keep their own decimals, so a near-impossible count does not stretch the rest.
    expect(formatOutcomes([
      { count: 3, probability: 0.6202860 },
      { count: 2, probability: 0.3768933 },
      { count: 1, probability: 0.0028406 },
      { count: 0, probability: 0.0000002 }
    ])).toEqual(['3 (62%)', '2 (38%)', '1 (0.3%)', '0 (0.00002%)']);
    expect(formatOutcomes([{ count: 37, probability: 1 }])).toEqual(['37 (100%)']);
  });
});
