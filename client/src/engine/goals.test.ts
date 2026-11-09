import { describe, expect, it } from 'vitest';
import type { Mission } from '@/domain/types';
import { missionGoals } from './goals';

const trade = { Id: 'M1', Condition: { ConditionType: 'TradesSinceSubscription', ConditionId: 'drumstick', Threshold: 3 } } as unknown as Mission;
const state = { counts: [0], earned: 0, comrades: 0, comradesPerSecond: 0 };

describe('trade mission goals', () => {
  it('needs the resource that the remaining trades cost', () => {
    expect(missionGoals(trade, [], state, 'drumstick', [], false, 50_505_000_000)).toEqual([{ kind: 'resource', qty: 50_505_000_000 }]);
  });

  it('is done when no trades are left, and cannot run without a total or on another chain', () => {
    expect(missionGoals(trade, [], state, 'drumstick', [], false, 0)).toEqual([]);
    expect(missionGoals(trade, [], state, 'drumstick', [], false, null)).toBeNull();
    expect(missionGoals(trade, [], state, 'potato', [], false, 100)).toBeNull();
  });
});
