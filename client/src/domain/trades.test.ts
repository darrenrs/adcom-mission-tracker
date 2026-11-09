import { describe, expect, it } from 'vitest';
import { tradeMissionCosts, type TradeInfo } from './trades';

// Crusade's Drumstick trades: 500 × 100^n, up to 149 trades.
const drumstick: TradeInfo = { Resource: 'drumstick', CostMultiplier: 500, CostExponent: 100, ComradeAdd: 2, MaxLevel: 149 };

describe('tradeMissionCosts', () => {
  it('adds up the remaining trades from the trades made in all', () => {
    // "Trade Drumsticks (3)" with none made yet, after 2 earlier trades: trades 3, 4 and 5.
    expect(tradeMissionCosts(drumstick, 2, 3, 0)).toEqual({ left: 3, costs: [5_000_000, 500_000_000, 50_000_000_000], total: 50_505_000_000 });
    // One of the three made since the mission appeared, so that trade is already counted in the total.
    expect(tradeMissionCosts(drumstick, 3, 3, 1)).toEqual({ left: 2, costs: [500_000_000, 50_000_000_000], total: 50_500_000_000 });
  });

  it('needs nothing once the mission has its trades', () => {
    expect(tradeMissionCosts(drumstick, 5, 3, 3)).toEqual({ left: 0, costs: [], total: 0 });
    expect(tradeMissionCosts(drumstick, 5, 3, 4)).toEqual({ left: 0, costs: [], total: 0 });
  });

  it('cannot pass the last trade level', () => {
    expect(tradeMissionCosts(drumstick, 147, 3, 0)).toBeNull();
    expect(tradeMissionCosts(drumstick, 146, 3, 0)?.left).toBe(3);
  });

  it('has no answer without trade data or with an invalid trade count', () => {
    expect(tradeMissionCosts(undefined, 0, 3, 0)).toBeNull();
    expect(tradeMissionCosts(drumstick, Number.NaN, 3, 0)).toBeNull();
    expect(tradeMissionCosts(drumstick, -1, 3, 0)).toBeNull();
  });
});
