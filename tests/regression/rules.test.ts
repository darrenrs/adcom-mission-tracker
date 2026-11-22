import { describe, expect, it } from 'vitest';
import { createAssetResolver, ensurePngFileName, looksLikeResearcherAsset, mapBalanceIdForAssetPath } from '@/domain/assets';
import { describeMission, getGenerator, getValueForResearcherLevel, researcherName, type GameTextContext } from '@/domain/gameText';
import { parseLocalization } from '@/domain/localization';
import { hasCalculator, missionTone, describeScheduleReward, parseRankInput } from '@/domain/missionView';
import { getResearchersByIndustry, researcherMaxLevel, sortResearchers } from '@/domain/researchers';
import { getCurrentLteInfo, getScheduleTimeMillis, getSoonestLteInfos, PriorityQueue } from '@/domain/schedule';
import { getTradesForCost, tradeLevelDelta } from '@/domain/trades';
import { TITLES } from '@/domain/titles';
import type { GameBalance, Mission, Researcher, LteScheduleData } from '@/domain/types';
import { derivedValues, emptyFormValues, industryTiers } from '@/engine/model';

const researcher = (id: string, mod: string, target: string, extra: Partial<Researcher> = {}): Researcher => ({
  Id: id,
  Name: id,
  ModType: mod,
  TargetIds: [target],
  Rarity: 'Common',
  ExpoMultiplier: 1,
  ExpoGrowth: 2,
  BasePower: 0,
  CurveModifier: 0,
  UpgradePower: 0,
  PlayerRankUnlock: 1,
  ...extra
});
const common = researcher('R1', 'GenManagerAndSpeedMult', 'farmer');
const rare = researcher('R2', 'GeneratorPayoutMultiplier', 'farming', { Rarity: 'Rare' });
const balance: GameBalance = {
  Missions: [],
  Industries: [{ Id: 'farming' }],
  Resources: [{ Id: 'potato', Singular: '', Plural: '' }],
  Generators: [
    {
      Id: 'farmer',
      Name: '',
      IndustryId: 'farming',
      BaseCompletionTime: 8,
      Generate: { Resource: 'potato', Qty: 3 },
      Cost: [
        { Resource: 'potato', Qty: 10 },
        { Resource: 'comrade', Qty: 1 }
      ]
    }
  ],
  Researchers: [common, rare],
  ResearcherRankCosts: [{ Rarity: 'Common', Quantity: [1, 2, 3] }],
  Trades: [{ Resource: 'potato', CostMultiplier: 500, CostExponent: 100, ComradeAdd: 2, MaxLevel: 149 }]
};
const ctx: GameTextContext = {
  balance,
  mode: 'evergreen',
  title: TITLES.adcom,
  localization: {
    'resource.potato.plural': 'Potatoes',
    'conditionmodel.own': 'Own',
    'gacha.wood.name': 'Wood Capsule',
    'researcher.R1.name': 'A "Farmer"'
  }
};
const assets = createAssetResolver({
  title: TITLES.adcom,
  mode: 'evergreen',
  assetBaseByTitleId: { '6bf5': '/assets/6bf5', dc4bb: '/assets/dc4bb' }
});
const mission = (kind: string, id = 'potato'): Mission => ({
  Id: 'm',
  Condition: { ConditionType: kind, ConditionId: id, Threshold: 1200 },
  Reward: { Reward: 'Gacha', RewardId: 'wood' }
});

describe('localization and text', () => {
  it('keeps later values, equals signs, Unicode and safe keys', () => {
    const input = 'a=one\na=two=three\r\nconstructor=safe\n__proto__=safe too\nname=é\nignored';
    const parsed = parseLocalization(Buffer.from(input).toString('base64'));
    expect({ ...parsed }).toEqual({
      a: 'two=three',
      constructor: 'safe',
      __proto__: undefined,
      name: 'é',
      ...Object.fromEntries([['__proto__', 'safe too']])
    });
    expect(Object.getPrototypeOf(parsed)).toBeNull();
  });
  it('isolates lookups between balances, and tolerates missing names', () => {
    expect(getGenerator(ctx, 'farmer')?.Id).toBe('farmer');
    expect(getGenerator({ ...ctx, balance: { Missions: [] } }, 'farmer')).toBeUndefined();
    expect(researcherName(ctx, 'R1')).toBe("A 'Farmer'");
    expect(researcherName(ctx, 'missing')).toBe('missing');
  });
  it('uses the approved amount format for mission text', () =>
    expect(describeMission(ctx, mission('ResourceQuantity')).text).toContain('(1,200)'));
});
describe('mission views', () => {
  it.each([
    ['ResourceQuantity', true, 'neutral'],
    ['TradesSinceSubscription', true, 'neutral'],
    ['IndustryUnlocked', true, 'neutral'],
    ['ResearcherCardsEarnedSinceSubscription', false, 'success'],
    ['ResourcesSpentSinceSubscription', false, 'danger'],
    ['ResearchersUpgradedSinceSubscription', false, 'danger']
  ] as const)('%s calculator and tone', (kind, calc, tone) => {
    expect(hasCalculator(mission(kind))).toBe(calc);
    expect(missionTone(mission(kind))).toBe(tone);
  });
  it('excludes science calculators', () => expect(hasCalculator(mission('ResourcesEarnedSinceSubscription', 'darkscience'))).toBe(false));
  it('shows a count on rank capsules', () =>
    expect(describeScheduleReward({ Reward: 'Gacha', RewardId: 'wood', Value: 1 }, ctx, assets, null, undefined).text).toBe(
      '1x Wood Capsule'
    ));
  it('validates rank inputs with the shared amount rules', () => {
    expect(parseRankInput('2.5', 10, TITLES.adcom.powers)).toBe(3);
    for (const bad of ['', '0', '11', '-1', 'abc']) expect(parseRankInput(bad, 10, TITLES.adcom.powers)).toBeNull();
  });
});
describe('asset routing', () => {
  it.each([
    ['main', 'evergreen'],
    ['evergreen', 'evergreen'],
    ['crusade-bal-3', 'crusade'],
    ['', '']
  ] as const)('maps %s', (id, expected) => expect(mapBalanceIdForAssetPath(id)).toBe(expected));
  it('routes title, capsule, effect and local shared paths', () => {
    expect(assets.active('shared/gacha/wood.png')).toBe('/assets/6bf5/common/gacha/wood.png');
    expect(assets.forTitle('ages', 'shared/gacha/wood.png')).toBe('/assets/dc4bb/common/gacha/wood.png');
    expect(assets.active('shared/card.png')).toBe('/assets/6bf5/evergreen/effects/cards.png');
    expect(assets.active('shared/calendar.png')).toBe('/img/calendar.png');
    expect(assets.legacyPath('other.png')).toBe('other.png');
  });
  it('handles researcher filenames and extensions', () => {
    expect(ensurePngFileName('RS001')).toBe('RS001.png');
    expect(ensurePngFileName('x.PNG')).toBe('x.PNG');
    expect(looksLikeResearcherAsset('RS001.png')).toBe(true);
    expect(looksLikeResearcherAsset('wood.png')).toBe(false);
  });
});
describe('research and generator model', () => {
  it('keeps unowned commons stopped while multiplicative rares default to one', () => {
    expect(getValueForResearcherLevel(common, 0)).toBe(0);
    expect(getValueForResearcherLevel(rare, 0)).toBe(1);
    expect(industryTiers(balance, 'farming', emptyFormValues())[0]?.cycleSeconds).toBe(Infinity);
  });
  it('applies speed, output and discounts without discounting comrades', () => {
    const form = emptyFormValues();
    form.ResearcherLevels = { R1: 2, R2: 3 };
    expect(derivedValues(balance, balance.Generators![0]!, form)).toEqual({
      speed: 4,
      power: 8,
      costReduction: 1,
      critPower: 1,
      critChance: 0
    });
    expect(industryTiers(balance, 'farming', form)[0]).toMatchObject({
      cycleSeconds: 2,
      outputPerCycle: 24,
      costs: [
        { resource: 'potato', qty: 10 },
        { resource: 'comrade', qty: 1 }
      ]
    });
  });
  it('sorts without mutating, selects industry research and reads max levels', () => {
    const list = [rare, common];
    expect(sortResearchers(ctx, list).map((r) => r.Id)).toEqual(['R1', 'R2']);
    expect(list[0]).toBe(rare);
    expect(getResearchersByIndustry(ctx, 'farming').map((r) => r.Id)).toEqual(['R1', 'R2']);
    expect(researcherMaxLevel(balance, common)).toBe(4);
  });
});
describe('trade steps', () => {
  const info = { Resource: 'potato', CostMultiplier: 500, CostExponent: 100, ComradeAdd: 2, MaxLevel: 149 };
  it.each([
    [500, 0],
    [50000, 1],
    [5000000, 2]
  ] as const)('reads cost %s', (cost, count) => expect(getTradesForCost(cost, info)).toBe(count));
  it('steps actual costs and leaves invalid input alone', () => {
    expect(tradeLevelDelta(balance, 'potato', '500', 1, TITLES.adcom.powers)).toBe('50,000');
    expect(tradeLevelDelta(balance, 'potato', '500', -1, TITLES.adcom.powers)).toBeNull();
  });
});
describe('schedule boundaries', () => {
  const empty: LteScheduleData = { LteBalanceData: [], LteOneOff: [], LteSchedule: [] };
  it('uses UTC with or without Z', () => expect(getScheduleTimeMillis('2026-11-21T00:00:00')).toBe(Date.UTC(2026, 10, 21)));
  it('returns nothing for empty schedules', () => {
    expect(getSoonestLteInfos(empty, 0, false)).toEqual([]);
    expect(getCurrentLteInfo(empty, 0, false)).toBeUndefined();
  });
  it('keeps the lowest priorities in a bounded queue', () => {
    const q = new PriorityQueue<number>(3, (x) => x);
    q.push(5, 1, 4, 2, 3);
    expect([q.pop(), q.pop(), q.pop(), q.pop()]).toEqual([3, 2, 1, undefined]);
  });
});

it('subpath mounts and Object-like asset names remain safe', () => {
  const mounted = createAssetResolver({ title: TITLES.adcom, mode: 'evergreen', assetBaseByTitleId: {}, localImageBase: '/tracker/img/' });
  expect(mounted.legacyPath('img/adcom/shared/calendar.png')).toBe('/tracker/img/calendar.png');
  expect(assets.legacyPath('img/adcom/shared/constructor')).toBe('/assets/6bf5/common/constructor');
});
it('replaces invalid UTF-8 instead of throwing', () => {
  const text = Buffer.concat([Buffer.from('a=ok\nb='), Buffer.from([255, 254])]).toString('base64');
  expect({ ...parseLocalization(text) }).toEqual({ a: 'ok', b: '��' });
});

describe('invalid schedules', () => {
  const empty: LteScheduleData = { LteBalanceData: [], LteOneOff: [], LteSchedule: [] };

  it('returns no event for an empty schedule instead of an undefined entry', () => {
    expect(getSoonestLteInfos(empty, 0, false)).toEqual([]);
    expect(getCurrentLteInfo(empty, 0, false)).toBeUndefined();
  });

  it('does not loop forever on a cycle whose StartTime does not parse', () => {
    const broken: LteScheduleData = {
      ...empty,
      LteBalanceData: [{ BalanceId: 'a-bal-1', DurationHours: 10, ThemeId: 'a' }],
      LteSchedule: [
        {
          StartDayOfTheWeek: 'Monday',
          StartHourUTC: 1,
          StartTime: 'garbage',
          EndTime: '2030-01-01T00:00:00',
          LteBalanceIds: ['a-bal-1'],
          LteRewardIds: ['r']
        }
      ]
    };
    expect(getSoonestLteInfos(broken, 0, false)).toEqual([]);
  });

  it('stops at a balance it has no duration for instead of crashing', () => {
    const missing: LteScheduleData = {
      ...empty,
      LteBalanceData: [{ BalanceId: 'a-bal-1', DurationHours: 10, ThemeId: 'a' }],
      LteSchedule: [
        {
          StartDayOfTheWeek: 'Monday',
          StartHourUTC: 1,
          StartTime: '2020-01-01T00:00:00',
          EndTime: '2030-01-01T00:00:00',
          LteBalanceIds: ['a-bal-1', 'ghost-bal-1'],
          LteRewardIds: ['r']
        }
      ]
    };
    expect(getSoonestLteInfos(missing, 0, false).map((event) => event.BalanceId)).toEqual(['a-bal-1']);
  });
});
