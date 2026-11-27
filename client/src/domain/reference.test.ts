import { describe, expect, it } from 'vitest';
import type { GameTextContext } from './gameText';
import { airdropCycles, airdropIsDuration, airdropValue, referenceTimers, scriptedByResearcher, scriptedSources } from './reference';
import type { GameBalance } from './types';

const ctx = (balance: Partial<GameBalance> & Record<string, unknown>, mode: 'lte' | 'evergreen' = 'evergreen') =>
  ({ balance: { Missions: [], ...balance }, mode }) as unknown as GameTextContext;

describe('referenceTimers', () => {
  it('reads the free warp cooldown, the free capsule timer and the stack, with the Supreme Pass where it adds any', () => {
    const event = ctx({
      Ads: [{ Name: 'Time Warp', ViewLimit: 1, ResetType: 'Hour', ResetValue: 4 }],
      FreeGachaData: { TimeBetweenGachas: 7200, MaxStackCount: 2 },
      SupremePassConfig: { NumExtraFreeGachaCapsule: 2 }
    });
    expect(referenceTimers(event)).toEqual({ warpCooldownSeconds: 14_400, warpViews: 1, freeSeconds: 7200, freeStack: 2, freeStackWithPass: 4 });
    const motherland = ctx({ FreeGachaData: { TimeBetweenGachas: 14_400, MaxStackCount: 2 }, SupremePassConfig: { NumExtraFreeGachaCapsule: 0 } });
    expect(referenceTimers(motherland)).toMatchObject({ warpCooldownSeconds: null, freeStackWithPass: null });
  });
});

describe('airdrops', () => {
  it('rounds the formula to the nearest 5, and a flat airdrop gives its D', () => {
    // Crusade's resource airdrop at rank 2.
    expect(airdropValue({ calculation: { A: 1800, B: 5, C: 0.125, D: 25 } }, 2)).toBe(Math.round((-1800 * 5 ** -0.25 + 25 + 1800) / 5) * 5);
    expect(airdropValue({ calculation: { A: 0, B: 0, C: 0, D: 5 } }, 40)).toBe(5);
    expect(airdropIsDuration('CoreResource')).toBe(true);
    expect(airdropIsDuration('HardCurrency')).toBe(false);
  });

  it('starts at the RankReached rank, never before rank 2', () => {
    const config = (StartCondition: object) => ctx({ AirDropsConfig: [{ ClaimCountResetInterval: 5400, AdCountResetInterval: 43_200, StartCondition }] });
    expect(airdropCycles(config({ ConditionType: 'RankReached', Threshold: 2 }))).toEqual({ claimSeconds: 5400, adSeconds: 43_200, startRank: 2 });
    expect(airdropCycles(config({ ConditionType: 'TutorialCompleted' })).startRank).toBe(2);
    expect(airdropCycles(config({ ConditionType: 'RankReached', Threshold: 1 })).startRank).toBe(2);
    expect(airdropCycles(config({ ConditionType: 'RankReached', Threshold: 5 })).startRank).toBe(5);
  });
});

describe('scripted capsules', () => {
  const free = { GachaId: 'sc3', MimicGachaId: 'plastic', Science: 45, Card: [{ Id: 'R2', Value: 3 }] };
  const missionScript = { GachaId: 'sc_m01', MimicGachaId: 'armored', Card: [{ Id: 'R1', Value: 5 }] };
  const balance = {
    GachaScripts: [free, missionScript],
    GachaFreeCycle: [{ ScriptId: 'sc3' }],
    Missions: [
      { Id: 'M1', Rank: 4, Condition: {}, Reward: { Reward: 'Gacha', RewardId: 'sc_m01' } },
      { Id: 'M2', Rank: 4, Condition: {}, Reward: { Reward: 'Gacha', RewardId: 'plastic' } }
    ],
    Ranks: [{ Rank: '1', Missions: '1', ActiveMissionCount: 1, RewardId: 'sc_m01' }],
    Researchers: [
      { Id: 'R1', Rarity: 'Common', ModType: 'GenManagerAndSpeedMult', TargetIds: ['a'] },
      { Id: 'R2', Rarity: 'Common', ModType: 'GenManagerAndSpeedMult', TargetIds: ['b'] },
      { Id: 'R3', Rarity: 'Common', ModType: 'GenManagerAndSpeedMult', TargetIds: ['c'] }
    ]
  } as unknown as GameBalance;

  it('lists the first free capsule, then scripted mission rewards with their rank, then rank completions', () => {
    const sources = scriptedSources(ctx(balance), []);
    expect(sources.map((source) => [source.kind, source.script.GachaId, 'rank' in source ? source.rank : null])).toEqual([
      ['free', 'sc3', null],
      ['mission', 'sc_m01', 4],
      ['rank', 'sc_m01', 1]
    ]);
  });

  it('gives every researcher its guaranteed sources, including none', () => {
    const rows = scriptedByResearcher(ctx(balance), scriptedSources(ctx(balance), []));
    expect(Object.fromEntries(rows.map((row) => [row.researcher.Id, row.sources.map((source) => source.kind)]))).toEqual({
      R1: ['mission', 'rank'],
      R2: ['free'],
      R3: []
    });
  });
});
