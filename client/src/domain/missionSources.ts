// Where cards and science come from, for Collect Cards and Collect Science missions. The owner decided on 9 November
// that these missions get no time estimate and no free capsule estimate, because free capsules are not the main source
// of cards. Instead the mission page lists each source with what it gives at the player's current rank.
// Capsule contents come from capsuleRows, so every number matches the Reference tab's Capsules table, Motherland's
// capsule boosts included. Airdrop values come from reference.ts, as on the Airdrops tab.

import { capsuleRows, type AmountRange, type CapsuleRow } from './capsules';
import type { GameTextContext } from './gameText';
import type { MissionBoard } from './missions';
import { rankProgress } from './missionView';
import { airdropCycles, airdrops, airdropValue, referenceTimers } from './reference';
import type { GachaScript, Mission } from './types';

export type SourceKind = 'cards' | 'science';

const SCIENCE_IDS = new Set(['science', 'scientist', 'darkscience']);

/** Whether a mission gets the source hub, and for which reward: Collect Cards or Collect Science. */
export function sourceHubKind(mission: Mission): SourceKind | null {
  const { ConditionType: type, ConditionId: id } = mission.Condition;
  if (type === 'ResearcherCardsEarnedSinceSubscription') {
    return 'cards';
  }
  if (type === 'ResourcesEarnedSinceSubscription' && SCIENCE_IDS.has(id.toLowerCase())) {
    return 'science';
  }
  return null;
}

/** One thing that gives cards or science, and how much one of it gives. */
export type SourceItem =
  | {
      kind: 'capsule';
      /** The capsule's id in `GachaLootTable`, which is also its icon. */
      capsuleId: string;
      amount: AmountRange;
    }
  | {
      kind: 'scripted';
      /** The script's id, such as `sc_m03`. */
      scriptId: string;
      /** The capsule it looks like, for its icon and name. */
      capsuleId: string;
      amount: AmountRange;
    }
  | {
      kind: 'resource';
      resourceId: string;
      amount: AmountRange;
    };

export interface MissionRewardSource {
  item: SourceItem;
  /** How many of it the missions give. */
  quantity: number;
  /** The missions that give it, in mission order. */
  missionIds: string[];
}

export interface FreeCapsuleSource {
  item: SourceItem & { kind: 'capsule' };
  /** How many places of the free cycle it takes. */
  inCycle: number;
}

export interface AirdropSource {
  /** The airdrop's place in the balance's `AirDrops`. */
  index: number;
  isAd: boolean;
  /** Ads that can be watched per ad cycle, or null without an ad. */
  adsPerCycle: number | null;
  weight: number;
  amount: number;
}

export interface ScienceAdSource {
  amount: number;
  /** Views allowed per reset. */
  views: number;
  /** Seconds before the views reset. */
  resetSeconds: number | null;
}

export interface MissionSources {
  kind: SourceKind;
  /** The player's current rank, which every amount is worked out at. */
  rank: number;
  /** Rewards of the missions still to come in this rank, apart from the mission on screen, grouped by reward. */
  missions: MissionRewardSource[];
  /** All of `missions` together. */
  missionTotal: AmountRange;
  /** The reward for reaching the next rank, or null at the last rank or when it gives none of this. */
  rankUp: { rank: number; item: SourceItem } | null;
  free: {
    capsules: FreeCapsuleSource[];
    /** The length of the free cycle. */
    cycleLength: number;
    secondsBetween: number | null;
    stack: number | null;
    stackWithPass: number | null;
  };
  /** Motherland's Spec Ops capsule, or null in a balance without one. */
  specOps: SourceItem | null;
  premium: SourceItem[];
  /** Science only: the science airdrops at this rank, in the balance's order. Empty before airdrops start. */
  airdrops: AirdropSource[];
  /** Science only: the rank's `AirDropScience`. The game's use of it is not confirmed, and the old tracker never showed it. */
  rankAirdropScience: number | null;
  /** Science only: the event's science ad, or null in a balance without one. */
  ad: ScienceAdSource | null;
  /** Seconds of the airdrops' ad cycle, after which the ad count resets. */
  airdropAdSeconds: number | null;
}

const NONE: AmountRange = { min: 0, max: 0 };
const fixed = (value: number): AmountRange => ({ min: value, max: value });
const add = (a: AmountRange, b: AmountRange, times = 1): AmountRange => ({ min: a.min + b.min * times, max: a.max + b.max * times });
const isEmpty = (range: AmountRange) => range.max <= 0;

/** What one capsule of a row gives: its card total, or its science range. */
function capsuleAmount(row: CapsuleRow, kind: SourceKind): AmountRange {
  return kind === 'cards' ? fixed(row.cards) : (row.science ?? NONE);
}

function scriptAmount(script: GachaScript, kind: SourceKind): AmountRange {
  return kind === 'cards' ? fixed(script.Card.reduce((sum, card) => sum + card.Value, 0)) : fixed(script.Science ?? 0);
}

interface RankRow {
  RewardType?: string;
  RewardId?: string;
  AirDropScience?: number;
  AdWatchScience?: number;
}

interface AdEntry {
  ViewLimit?: number;
  ResetType?: string;
  ResetValue?: number;
  Rewards?: { Reward?: string; RewardId?: string }[];
}

/**
 * Every source of cards or science for a Collect Cards or Collect Science mission, at the player's current rank.
 * `levels` are the researcher levels, for Motherland's capsule boosts. Returns null for any other mission.
 */
export function missionSources(
  ctx: GameTextContext,
  board: MissionBoard,
  mission: Mission,
  levels: Readonly<Record<string, number>>
): MissionSources | null {
  const kind = sourceHubKind(mission);
  if (!kind) {
    return null;
  }
  const { balance } = ctx;
  const ranks = (balance.Ranks ?? []) as unknown as RankRow[];
  const rank = Math.min(Math.max(rankProgress(board).rank, 1), Math.max(ranks.length, 1));
  const rows = capsuleRows(ctx, rank, levels);
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const scripts = new Map((balance.GachaScripts ?? []).map((script) => [script.GachaId, script]));

  /** What a reward of a capsule or resource gives of this kind, or null when it gives none. */
  const rewardItem = (type: string | undefined, id: string | undefined): SourceItem | null => {
    if (!id) {
      return null;
    }
    if (type === 'Gacha') {
      const script = scripts.get(id);
      if (script) {
        const amount = scriptAmount(script, kind);
        return isEmpty(amount) ? null : { kind: 'scripted', scriptId: id, capsuleId: script.MimicGachaId, amount };
      }
      const row = rowById.get(id);
      const amount = row ? capsuleAmount(row, kind) : NONE;
      return row && !isEmpty(amount) ? { kind: 'capsule', capsuleId: id, amount } : null;
    }
    return null;
  };

  // Missions still to come in this rank: the active ones and those waiting in the rank. Event boards can already hold
  // the next rank's missions among the active ones, so those are left out.
  const waiting = board.ranks.get(rank) ?? [];
  const toCome = [...board.current.filter((candidate) => candidate.Rank <= rank), ...waiting]
    .filter((candidate) => candidate.Id !== mission.Id)
    .sort((a, b) => a.Rank - b.Rank || a.Index - b.Index);
  const grouped = new Map<string, MissionRewardSource>();
  for (const candidate of toCome) {
    const { Reward: type, RewardId: id, Value } = candidate.Reward;
    const quantity = Number(Value) || 1;
    let item = rewardItem(type, id);
    if (!item && kind === 'science' && type === 'Resources' && SCIENCE_IDS.has(id.toLowerCase())) {
      // A science reward of any size is one item, so each amount is its own group.
      item = { kind: 'resource', resourceId: id, amount: fixed(quantity) };
    }
    if (!item) {
      continue;
    }
    const key = item.kind === 'resource' ? `resource:${item.amount.min}` : `${item.kind}:${id}`;
    const times = item.kind === 'resource' ? 1 : quantity;
    const group = grouped.get(key);
    if (group) {
      group.quantity += times;
      group.missionIds.push(candidate.Id);
    } else {
      grouped.set(key, { item, quantity: times, missionIds: [candidate.Id] });
    }
  }
  const missions = [...grouped.values()];
  const missionTotal = missions.reduce((sum, group) => add(sum, group.item.amount, group.quantity), NONE);

  // Each rank row describes reaching that rank (rank 1 has no reward), so the next rank-up gives the next row's reward.
  const next = ranks[rank] as RankRow | undefined;
  const rankUpItem = next && next.RewardType === 'Gacha' ? rewardItem('Gacha', next.RewardId) : null;

  const cycle = ((balance.GachaFreeCycle?.[0]?.['Cycle'] ?? []) as string[]).filter(Boolean);
  const timers = referenceTimers(ctx);
  const free: FreeCapsuleSource[] = rows
    .filter((row) => cycle.includes(row.id))
    .map((row): FreeCapsuleSource => ({ item: { kind: 'capsule', capsuleId: row.id, amount: capsuleAmount(row, kind) }, inCycle: cycle.filter((id) => id === row.id).length }))
    // Epic and Supreme free capsules hold no science.
    .filter((source) => !isEmpty(source.item.amount));

  const asItem = (row: CapsuleRow): SourceItem => ({ kind: 'capsule', capsuleId: row.id, amount: capsuleAmount(row, kind) });
  const specOpsRow = rowById.get('operation');
  const specOps = specOpsRow && !isEmpty(capsuleAmount(specOpsRow, kind)) ? asItem(specOpsRow) : null;
  const premium = rows.filter((row) => row.type === 'Premium' && !isEmpty(capsuleAmount(row, kind))).map(asItem);

  const cycles = airdropCycles(ctx);
  const science = kind === 'science';
  const scienceAirdrops: AirdropSource[] =
    science && rank >= cycles.startRank
      ? airdrops(ctx).flatMap((airdrop, index) =>
          airdrop.type === 'SoftCurrency'
            ? [{ index, isAd: airdrop.isAd, adsPerCycle: airdrop.adsPerCycle, weight: airdrop.weight, amount: airdropValue(airdrop, rank) }]
            : []
        )
      : [];

  const rankRow = ranks[rank - 1];
  const scienceAd = ((balance['Ads'] ?? []) as AdEntry[]).find((ad) =>
    (ad.Rewards ?? []).some((reward) => reward.Reward === 'VirtualCurrency' && reward.RewardId === 'SC')
  );
  const adAmount = Number(rankRow?.AdWatchScience) || 0;

  return {
    kind,
    rank,
    missions,
    missionTotal,
    rankUp: rankUpItem ? { rank: rank + 1, item: rankUpItem } : null,
    free: {
      capsules: free,
      cycleLength: cycle.length,
      secondsBetween: timers.freeSeconds,
      stack: timers.freeStack,
      stackWithPass: timers.freeStackWithPass
    },
    specOps,
    premium,
    airdrops: scienceAirdrops,
    rankAirdropScience: science && rank >= cycles.startRank && rankRow?.AirDropScience ? rankRow.AirDropScience : null,
    ad:
      science && scienceAd && adAmount > 0
        ? {
            amount: adAmount,
            views: scienceAd.ViewLimit ?? 1,
            resetSeconds: scienceAd.ResetType === 'Hour' && scienceAd.ResetValue !== undefined ? scienceAd.ResetValue * 3600 : null
          }
        : null,
    airdropAdSeconds: cycles.adSeconds
  };
}
