import { getResourceByIndustry, resourceName, type GameTextContext } from './gameText';
import type { Mission } from './types';
export interface ObjectiveChoice {
  id: string;
  kind: 'resource' | 'generator' | 'comrades';
  name: string;
  industryId: string;
}
/** Industry order, then each industry's generator order, as supplied by the balance. */
export function objectiveChoices(ctx: GameTextContext): ObjectiveChoice[] {
  const choices: ObjectiveChoice[] = [];
  for (const industry of ctx.balance.Industries ?? []) {
    const resource = getResourceByIndustry(ctx, industry.Id);
    if (resource && !['scientist', 'darkscience', 'gold'].includes(resource.Id.toLowerCase()))
      choices.push({ id: resource.Id, kind: 'resource', name: String(resourceName(ctx, resource.Id)), industryId: industry.Id });
    for (const generator of ctx.balance.Generators ?? [])
      if (generator.IndustryId === industry.Id)
        choices.push({ id: generator.Id, kind: 'generator', name: String(resourceName(ctx, generator.Id)), industryId: industry.Id });
  }
  const first = ctx.balance.Industries?.[0];
  if (first) choices.push({ id: 'comrade', kind: 'comrades', name: String(resourceName(ctx, 'comrade')), industryId: first.Id });
  return choices;
}
export function objectiveMission(choice: ObjectiveChoice, amount: number): Mission | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    Id: `custom:${choice.kind}:${choice.id}`,
    Condition: { ConditionType: 'ResourceQuantity', ConditionId: choice.id, Threshold: amount },
    Reward: { Reward: 'None', RewardId: '' }
  };
}
