// The Reference tab's facts: timers, airdrops and scripted capsules, read from the balance. Capsule contents by rank
// live in capsules.ts. Ported from the old tracker's Balance Information, Airdrop Tables and Scripted Capsules
// pop-ups; the owner dropped the balance version, the separate propaganda line, the golden airdrop and packs.

import type { GameTextContext } from './gameText';
import { createBoard } from './missions';
import { sortResearchers } from './researchers';
import type { GachaScript, Mission, Researcher } from './types';

interface AdEntry {
  Name?: string;
  ViewLimit?: number;
  ResetType?: string;
  ResetValue?: number;
}

export interface ReferenceTimers {
  /** Seconds before the 30m warp ad can be watched again, or null when the balance has no such ad. */
  warpCooldownSeconds: number | null;
  /** How many 30m warp ads fit in one cooldown: 1 in most balances, 5 per 24 hours in Ages events. */
  warpViews: number;
  /** Seconds between free capsules. */
  freeSeconds: number | null;
  /** How many free capsules can wait unclaimed. */
  freeStack: number | null;
  /** The same with the Supreme Pass, or null when the pass adds none. */
  freeStackWithPass: number | null;
}

export function referenceTimers(ctx: GameTextContext): ReferenceTimers {
  const { balance } = ctx;
  const ads = (balance['Ads'] ?? []) as AdEntry[];
  const warp = ads.find((ad) => ad.Name === 'Time Warp');
  const free = balance['FreeGachaData'] as { TimeBetweenGachas?: number; MaxStackCount?: number } | undefined;
  const extra = (balance['SupremePassConfig'] as { NumExtraFreeGachaCapsule?: number } | undefined)?.NumExtraFreeGachaCapsule ?? 0;
  const hours = warp?.ResetType === 'Hour' ? warp.ResetValue : undefined;
  return {
    warpCooldownSeconds: hours === undefined ? null : hours * 3600,
    warpViews: warp?.ViewLimit ?? 1,
    freeSeconds: free?.TimeBetweenGachas ?? null,
    freeStack: free?.MaxStackCount ?? null,
    freeStackWithPass: free?.MaxStackCount !== undefined && extra > 0 ? free.MaxStackCount + extra : null
  };
}

export type AirdropType = 'CoreResource' | 'PrimaryCurrency' | 'SoftCurrency' | 'HardCurrency';

interface AirdropEntry {
  AirDropRewardType: AirdropType;
  IsAd: boolean;
  Weight: number;
  MaxAdsPerInterval: number;
  RewardCalculation: { A: number; B: number; C: number; D: number };
}

export interface Airdrop {
  type: AirdropType;
  isAd: boolean;
  /** Ads that can be watched per ad cycle, or null for an airdrop with no ad. */
  adsPerCycle: number | null;
  /** The airdrop's weight; the weights of a balance add up to 100. */
  weight: number;
  calculation: AirdropEntry['RewardCalculation'];
}

export function airdrops(ctx: GameTextContext): Airdrop[] {
  return ((ctx.balance['AirDrops'] ?? []) as AirdropEntry[]).map((entry) => ({
    type: entry.AirDropRewardType,
    isAd: entry.IsAd,
    adsPerCycle: entry.IsAd && entry.MaxAdsPerInterval > 0 ? entry.MaxAdsPerInterval : null,
    weight: entry.Weight,
    calculation: entry.RewardCalculation
  }));
}

export interface AirdropCycles {
  /** Seconds of the primary cycle, after which the claim count resets. */
  claimSeconds: number | null;
  /** Seconds of the ad cycle, after which the ad count resets. */
  adSeconds: number | null;
  /** The first rank with airdrops: a RankReached condition's rank, else 1 (Motherland starts them after a tutorial). */
  startRank: number;
}

export function airdropCycles(ctx: GameTextContext): AirdropCycles {
  const config = ((ctx.balance['AirDropsConfig'] ?? []) as Record<string, unknown>[])[0];
  const condition = config?.['StartCondition'] as { ConditionType?: string; Threshold?: number } | undefined;
  return {
    claimSeconds: (config?.['ClaimCountResetInterval'] as number | undefined) ?? null,
    adSeconds: (config?.['AdCountResetInterval'] as number | undefined) ?? null,
    // Airdrops never start before rank 2, whatever the condition says (owner, 26 November).
    startRank: Math.max(2, condition?.ConditionType === 'RankReached' && condition.Threshold ? condition.Threshold : 1)
  };
}

/**
 * What an airdrop gives at a rank, from Alyce's formula: −A × B^(−C × rank) + D + A, rounded to the nearest 5 as
 * the game does. Resource and comrade airdrops give this many seconds of production; science and gold give the amount.
 */
export function airdropValue(airdrop: Pick<Airdrop, 'calculation'>, rank: number): number {
  const { A, B, C, D } = airdrop.calculation;
  return Math.round((-A * Math.pow(B, -C * rank) + D + A) / 5) * 5;
}

/** Whether an airdrop's value is seconds of production rather than an amount. */
export function airdropIsDuration(type: AirdropType): boolean {
  return type === 'CoreResource' || type === 'PrimaryCurrency';
}

/** Every rank with airdrops, with what each airdrop gives there, in the balance's airdrop order. */
export function airdropTable(ctx: GameTextContext): { rank: number; values: number[] }[] {
  const list = airdrops(ctx);
  const { startRank } = airdropCycles(ctx);
  const ranks = ctx.balance.Ranks?.length ?? 0;
  const rows: { rank: number; values: number[] }[] = [];
  for (let rank = startRank; rank <= ranks; rank++) {
    rows.push({ rank, values: list.map((airdrop) => airdropValue(airdrop, rank)) });
  }
  return rows;
}

export type ScriptedSource =
  | { kind: 'free'; script: GachaScript }
  | { kind: 'mission'; script: GachaScript; mission: Mission; rank: number | null }
  | { kind: 'rank'; script: GachaScript; rank: number };

/**
 * Where each scripted capsule comes from: the first free capsule, then missions with a scripted reward in mission
 * order, then rank completions. Event missions get their rank from the board of the player's A/B groups.
 */
export function scriptedSources(ctx: GameTextContext, abGroups: readonly string[]): ScriptedSource[] {
  const { balance } = ctx;
  const scripts = new Map((balance.GachaScripts ?? []).map((script) => [script.GachaId, script]));
  const sources: ScriptedSource[] = [];

  const freeScript = scripts.get(balance.GachaFreeCycle?.[0]?.ScriptId ?? '');
  if (freeScript) {
    sources.push({ kind: 'free', script: freeScript });
  }

  const eventRanks = new Map<string, number>();
  if (ctx.mode === 'lte') {
    const board = createBoard('lte', balance, [...abGroups]);
    board.current.forEach((mission) => eventRanks.set(mission.Id, 1));
    for (const [rank, missions] of board.ranks) {
      missions.forEach((mission) => eventRanks.set(mission.Id, rank));
    }
  }
  for (const mission of balance.Missions) {
    const script = scripts.get(mission.Reward?.RewardId ?? '');
    if (script) {
      const rank = ctx.mode === 'evergreen' ? (mission.Rank ?? null) : (eventRanks.get(mission.Id) ?? null);
      sources.push({ kind: 'mission', script, mission, rank });
    }
  }

  for (const rank of (balance.Ranks ?? []) as unknown as { Rank: string; RewardId?: string }[]) {
    const script = scripts.get(rank.RewardId ?? '');
    if (script) {
      sources.push({ kind: 'rank', script, rank: Number(rank.Rank) });
    }
  }
  return sources;
}

/** Every researcher in the game's order, with each scripted source that guarantees copies of it. */
export function scriptedByResearcher(ctx: GameTextContext, sources: readonly ScriptedSource[]): { researcher: Researcher; sources: ScriptedSource[] }[] {
  return sortResearchers(ctx, ctx.balance.Researchers ?? []).map((researcher) => ({
    researcher,
    sources: sources.filter((source) => source.script.Card.some((card) => card.Id === researcher.Id))
  }));
}
