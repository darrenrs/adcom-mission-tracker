import { expect, it } from 'vitest';
import { objectiveChoices, objectiveMission } from './objectives';
import { TITLES } from './titles';
import type { GameTextContext } from './gameText';
import { buildCalculation, calculatorIndustryId, calculate } from '@/engine/calculate';
import { emptyFormValues } from '@/engine/model';
const ctx: GameTextContext = {
  title: TITLES.adcom,
  mode: 'evergreen',
  localization: {},
  balance: {
    Missions: [],
    Industries: [{ Id: 'farming' }, { Id: 'land' }],
    Resources: [
      { Id: 'potato', Singular: 'Potato', Plural: 'Potatoes' },
      { Id: 'land', Singular: 'Land', Plural: 'Land' },
      { Id: 'scientist', Singular: 'Science', Plural: 'Science' },
      { Id: 'gold', Singular: 'Gold', Plural: 'Gold' }
    ],
    Generators: [
      {
        Id: 'farmer',
        Name: 'Farmers',
        IndustryId: 'farming',
        Generate: { Resource: 'Potato', Qty: 1 },
        Cost: [
          { Resource: 'potato', Qty: 10 },
          { Resource: 'comrade', Qty: 1 }
        ]
      },
      { Id: 'road', Name: 'Roads', IndustryId: 'land', Generate: { Resource: 'Land', Qty: 1 } }
    ]
  }
};
const options = { mode: 'online' as const, autobuy: false, comradesOnly: false, progress: [] };
it('offers resources and generators in balance order, then comrades, excluding science and gold', () => {
  expect(objectiveChoices(ctx).map((choice) => choice.id)).toEqual(['potato', 'farmer', 'land', 'road', 'comrade']);
});
it.each(['potato', 'farmer', 'comrade'])('creates %s as a stable temporary mission using shared counts and goals', (id) => {
  const choice = objectiveChoices(ctx).find((value) => value.id === id)!;
  const mission = objectiveMission(choice, 100)!;
  expect(objectiveMission(choice, 200)?.Id).toBe(mission.Id);
  expect(calculatorIndustryId(ctx, mission)).toBe(choice.industryId);
  const input = buildCalculation(
    ctx,
    mission,
    'potato',
    'farming',
    { generators: [10], resource: 0, earned: 0, comrades: 0, comradesPerSecond: 2 },
    emptyFormValues(),
    options
  )!;
  expect(input.model.goals).toEqual(
    id === 'comrade'
      ? [{ kind: 'comrades', qty: 100 }]
      : id === 'potato'
        ? [{ kind: 'resource', qty: 100 }]
        : [
            { kind: 'resource', qty: 900 },
            { kind: 'comrades', qty: 90 }
          ]
  );
  if (id === 'comrade') expect(calculate(input).seconds).toBeCloseTo(50, 2);
});
it.each([0, -1, NaN, Infinity])('rejects invalid objective amount %s', (amount) => {
  expect(objectiveMission(objectiveChoices(ctx)[0]!, amount)).toBeNull();
});
