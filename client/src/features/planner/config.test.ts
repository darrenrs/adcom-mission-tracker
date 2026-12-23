import { expect, it } from 'vitest';
import { defaultPlan, durationSeconds, planSegments, readPlan, selectedBonus, welcomeData } from './config';
import type { GameBalance } from '@/domain/types';
import { TITLES } from '@/domain/titles';
const balance = {
  Missions: [],
  WelcomeBackAdWatchData: [
    {
      FatigueTime: 1800,
      AdsPerDay: 10,
      SessionLength: 86400,
      Sessions: [
        { Id: 1, Multiplier: 0.5 },
        { Id: 2, Multiplier: 0.55 }
      ]
    }
  ]
} as GameBalance;
it.each([null, [], { segments: [] }, { ...defaultPlan(), segments: [{ mode: 'corrupt' }] }, { ...defaultPlan(), total: 42 }])(
  'safely replaces malformed saved plans',
  (value) => expect(readPlan(value)).toEqual(defaultPlan())
);
it('round-trips a draft and translates time text, targets and real purchase actions', () => {
  const draft = defaultPlan();
  draft.segments[0] = { ...draft.segments[0]!, stop: 'target', target: 'tier:2', amount: '1 M', action: 'count', tier: '1', qty: '5 K' };
  expect(readPlan(draft)).toEqual(draft);
  expect(planSegments(draft, TITLES.adcom.powers)[0]).toMatchObject({
    stop: { kind: 'target', goal: { kind: 'tier', tier: 2, qty: 1e6 } },
    action: { kind: 'count', tier: 1, qty: 5000 }
  });
  expect(durationSeconds('1h 5m')).toBe(3900);
  expect(durationSeconds('8:30')).toBe(30600);
  expect(durationSeconds('8:30:15')).toBe(30615);
  expect(() => durationSeconds('8:75')).toThrow('hours:minutes');
  expect(() => durationSeconds('')).toThrow('hours:minutes');
});
it('reads balance bonus rules and selects the player-provided session and reset', () => {
  const draft = defaultPlan();
  draft.bonusSession = '2';
  draft.watched = '3';
  draft.reset = '2h';
  expect(welcomeData(balance)?.sessions).toHaveLength(2);
  expect(selectedBonus(draft, balance, TITLES.adcom.powers)).toEqual({
    multiplier: 0.55,
    minimumSeconds: 1800,
    adsPerDay: 10,
    watched: 3,
    resetIn: 7200,
    resetEvery: 86400
  });
  expect(welcomeData({ Missions: [] })).toBeNull();
});
