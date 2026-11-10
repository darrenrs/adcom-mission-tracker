// What each capsule holds at a rank: total cards, every possible count of each rarity with its chance, science, gold,
// and points or trophies. The rarity model is the one from the owner's Gold and Goblins calculator; the owner checked
// it in game on 9 November (Motherland rank 186, boost cards at level 8):
// - Wood: 601–735 science, 111 researchers, "at least 13 Rares".
// - Stone: 1,071–1,309 science, 185 researchers, "at least 37 Rares".
// - Gift: 513–567 science, 72 cards, at least 14 Rares and 1 Epic, a 32% chance of a Supreme.
// So card totals and science round down, boosts multiply as (1 + value), and the Supreme weight is used as is
// (`SupremeWeightModifier` and `WeightDivider` change nothing the game shows). No capsule ever holds more than one
// Supreme, a rule hard-coded in the game (owner, 9 November), as Gold and Goblins caps its Legendary.

import { getValueForResearcherLevel, type GameTextContext } from './gameText';

export type CapsuleType = 'Normal' | 'Premium' | 'Epic' | 'Fixed';

const CAPSULE_TYPES: readonly string[] = ['Normal', 'Premium', 'Epic', 'Fixed'];

/** No capsule holds more than one Supreme: a rule hard-coded in the game (owner, 9 November). */
export const MAX_SUPREME = 1;

export interface CountOutcome {
  count: number;
  probability: number;
}

export interface RarityOutcomes {
  /** The rarity as the data names it: Common, Rare, Epic, Supreme in Motherland; LteCommon, LteRare in events. */
  rarity: string;
  /** Copies expected: total cards ÷ weight, or what is left for Common. */
  expected: number;
  /** Every possible count, most first, with its chance. */
  outcomes: CountOutcome[];
}

/** A possible range, as the game shows it: `min` to `max`, equal for a fixed amount. */
export interface AmountRange {
  min: number;
  max: number;
}

export interface CapsuleRow {
  id: string;
  type: CapsuleType;
  cards: number;
  /** In column order: Common first, then the rarer ones. */
  rarities: RarityOutcomes[];
  science: AmountRange | null;
  gold: AmountRange | null;
  /** Motherland points, or event trophies. */
  points: AmountRange | null;
  /** The capsule boosts at the player's levels, as fractions (0.5425 for +54.25%). */
  boosts: { cards: number; science: number };
}

interface LootEntry {
  Id: string;
  Type?: string;
  CardWeight?: number;
  RareWeight?: number;
  EpicWeight?: number;
  SupremeWeight?: number;
  LteRareWeight?: number;
  ScienceMin?: number;
  ScienceMax?: number;
  GoldMin?: number;
  GoldMax?: number;
  PointsMin?: number;
  PointsMax?: number;
  TrophyMin?: number;
  TrophyMax?: number;
}

type RankRow = Record<string, unknown>;

/** Rounds down, ignoring floating point dust just below a whole number. */
const floor = (value: number) => Math.floor(value + 1e-9);

/** The rarities a balance's capsules use, in column order. */
export function capsuleRarities(ctx: GameTextContext): string[] {
  return ctx.mode === 'evergreen' ? ['Common', 'Rare', 'Epic', 'Supreme'] : ['LteCommon', 'LteRare'];
}

/** A rarity's name in the game's words: Ages calls Epic "Legendary" and Supreme "Historic". */
export function rarityName(ctx: GameTextContext, rarity: string): string {
  return ctx.localization[`researcher.rarity.${rarity.toLowerCase()}.name`] ?? rarity.replace(/^Lte/, '');
}

export function capsuleName(ctx: GameTextContext, id: string): string {
  return ctx.localization[`gacha.${id}.name.simple`] ?? ctx.localization[`gacha.${id}.name`] ?? id;
}

/**
 * Every possible count of each rarity in a capsule of `total` cards. Rarest first, each rarity expects
 * total ÷ weight copies, up to the rarity's cap: that rounded down, or one more with the chance of the fraction.
 * Common gets the rest, so its outcomes combine the others'. A weight of 0 or less means the rarity is not in the capsule.
 */
export function rarityDistribution(
  total: number,
  rarest: readonly (readonly [string, number, number?])[],
  common: string
): RarityOutcomes[] {
  let scenarios: { counts: Record<string, number>; probability: number }[] = [{ counts: {}, probability: 1 }];
  const expected: Record<string, number> = {};

  for (const [rarity, weight, cap = Number.POSITIVE_INFINITY] of rarest) {
    const mean = weight > 0 ? Math.min(cap, total / weight) : 0;
    expected[rarity] = mean;
    const low = floor(mean);
    const fraction = Math.max(0, mean - low);
    const branches = fraction < 1e-9 ? [{ count: low, probability: 1 }] : [
      { count: low, probability: 1 - fraction },
      { count: low + 1, probability: fraction }
    ];
    scenarios = scenarios.flatMap((scenario) =>
      branches.map((branch) => ({ counts: { ...scenario.counts, [rarity]: branch.count }, probability: scenario.probability * branch.probability }))
    );
  }

  const collect = (countOf: (counts: Record<string, number>) => number): CountOutcome[] => {
    const totals = new Map<number, number>();
    for (const scenario of scenarios) {
      const count = countOf(scenario.counts);
      totals.set(count, (totals.get(count) ?? 0) + scenario.probability);
    }
    return [...totals]
      .map(([count, probability]) => ({ count, probability: Math.abs(probability - 1) < 1e-12 ? 1 : probability }))
      .filter((outcome) => outcome.probability > 1e-12)
      .sort((a, b) => b.count - a.count);
  };

  const rarer = rarest.map(([rarity]) => rarity);
  const commonOutcomes = collect((counts) => Math.max(0, total - rarer.reduce((sum, rarity) => sum + (counts[rarity] ?? 0), 0)));
  const commonExpected = Math.max(0, total - rarer.reduce((sum, rarity) => sum + (expected[rarity] ?? 0), 0));
  return [
    { rarity: common, expected: commonExpected, outcomes: commonOutcomes },
    ...[...rarest].reverse().map(([rarity]) => ({ rarity, expected: expected[rarity] ?? 0, outcomes: collect((counts) => counts[rarity] ?? 0) }))
  ];
}

/**
 * Each outcome as "14 (88%)", one per line, as in the Gold and Goblins calculator. A chance gets whole percents unless
 * it would not show (under 0.5%) or would read as 100% without being certain; then it gets just enough decimals. A
 * pair of outcomes shares its decimals, so "1 (0.3%)" pairs with "0 (99.7%)". With more outcomes (Common), each line
 * keeps its own, so one very unlikely count does not stretch the likely ones.
 */
export function formatOutcomes(outcomes: readonly CountOutcome[], formatCount: (count: number) => string = String): string[] {
  const needed = (probability: number) => {
    let decimals = 0;
    while (decimals < 8 && probability < 1) {
      const shown = Number((probability * 100).toFixed(decimals));
      if (shown !== 0 && shown !== 100) {
        break;
      }
      decimals++;
    }
    return decimals;
  };
  const shared = outcomes.length === 2 ? Math.max(...outcomes.map((outcome) => needed(outcome.probability))) : null;
  return outcomes.map((outcome) => `${formatCount(outcome.count)} (${(outcome.probability * 100).toFixed(shared ?? needed(outcome.probability))}%)`);
}

/** The capsule boosts that apply to a capsule, at the player's levels, as fractions. Several of one kind multiply. */
export function capsuleBoosts(ctx: GameTextContext, capsuleId: string, levels: Readonly<Record<string, number>>): { cards: number; science: number } {
  let cards = 1;
  let science = 1;
  for (const researcher of ctx.balance.Researchers ?? []) {
    const targets = (researcher.TargetIds[0] ?? '').split(/, ?/);
    if (!targets.includes(capsuleId)) {
      continue;
    }
    const value = getValueForResearcherLevel(researcher, levels[researcher.Id] ?? 0);
    if (researcher.ModType === 'GachaCardsPayoutMultiplier') {
      cards *= 1 + value;
    } else if (researcher.ModType === 'GachaSciencePayoutMultiplier') {
      science *= 1 + value;
    }
  }
  return { cards: cards - 1, science: science - 1 };
}

/** The rank multipliers a capsule type uses for cards and science. Fixed capsules never change with rank. */
function typeMultipliers(type: CapsuleType, rank: RankRow): { cards: number; science: number } {
  const read = (key: string) => Number(rank[key] ?? 1) || 0;
  switch (type) {
    case 'Normal':
      return { cards: read('NormalGachaMultiplier'), science: read('NormalGachaMultiplierScience') };
    case 'Premium':
      return { cards: read('PremiumGachaMultiplier'), science: read('PremiumGachaMultiplierScience') };
    case 'Epic':
      // Epic capsules hold no science, so their science multiplier never matters.
      return { cards: read('EpicGachaMultiplier'), science: 1 };
    case 'Fixed':
      return { cards: 1, science: 1 };
  }
}

const range = (min: number | undefined, max: number | undefined, multiplier: number): AmountRange | null => {
  if (!min && !max) {
    return null;
  }
  return { min: floor((min ?? 0) * multiplier), max: floor((max ?? min ?? 0) * multiplier) };
};

/**
 * Every capsule of the balance at a rank (1-based), in the balance's order: Normal, Premium, Epic and Fixed ones.
 * Scripted capsules have fixed contents (scripted tables) and Operative pools are not capsules, so both are left out.
 */
export function capsuleRows(ctx: GameTextContext, rankNumber: number, levels: Readonly<Record<string, number>>): CapsuleRow[] {
  const ranks = (ctx.balance.Ranks ?? []) as unknown as RankRow[];
  const rank = ranks[Math.min(Math.max(rankNumber, 1), ranks.length) - 1] ?? {};
  const evergreen = ctx.mode === 'evergreen';
  const entries = ((ctx.balance.GachaLootTable ?? []) as unknown as LootEntry[]).filter((entry) => CAPSULE_TYPES.includes(entry.Type ?? ''));

  return entries.map((entry) => {
    const type = entry.Type as CapsuleType;
    const multipliers = typeMultipliers(type, rank);
    const boosts = evergreen ? capsuleBoosts(ctx, entry.Id, levels) : { cards: 0, science: 0 };
    const cards = floor((entry.CardWeight ?? 0) * multipliers.cards * (1 + boosts.cards));
    const rarest: [string, number, number?][] = evergreen
      ? [['Supreme', entry.SupremeWeight ?? 0, MAX_SUPREME], ['Epic', entry.EpicWeight ?? 0], ['Rare', entry.RareWeight ?? 0]]
      : [['LteRare', entry.LteRareWeight ?? 0]];
    const pointsMultiplier = Number(rank[evergreen ? 'GachaMultiplierPoints' : 'GachaMultiplierTrophy'] ?? 1) || 0;
    return {
      id: entry.Id,
      type,
      cards,
      rarities: rarityDistribution(cards, rarest, evergreen ? 'Common' : 'LteCommon'),
      science: range(entry.ScienceMin, entry.ScienceMax, multipliers.science * (1 + boosts.science)),
      gold: range(entry.GoldMin, entry.GoldMax, 1),
      points: evergreen
        ? range(entry.PointsMin, entry.PointsMax, type === 'Fixed' ? 1 : pointsMultiplier)
        : range(entry.TrophyMin, entry.TrophyMax, type === 'Fixed' ? 1 : pointsMultiplier),
      boosts
    };
  });
}
