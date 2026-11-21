import { describe, expect, it } from 'vitest';
import { tierRate, type Tier } from './model';
import { projectComrades, projectForward } from './project';

const tier = (id: string, output: number, cycle: number, extra: Partial<Tier> = {}): Tier => ({
  id,
  cycleSeconds: cycle,
  outputPerCycle: output,
  critChance: 0,
  critMultiplier: 1,
  costs: [],
  unlockQty: 0,
  ...extra
});

/** Legacy's loop: tiers shallow to deep, each adding to the one below from the counts it has right now. */
function steps(rates: readonly number[], counts: readonly number[], seconds: number, delta: number): number[] {
  const state = [...counts];
  for (let time = 0; time < seconds; time += delta) {
    rates.forEach((rate, index) => {
      state[index] = (state[index] as number) + (state[index + 1] as number) * rate * delta;
    });
  }
  return state;
}

const chain = [tier('a', 3, 2), tier('b', 4, 4), tier('c', 5, 8)];
const rates = chain.map(tierRate);

describe('projectForward', () => {
  it('leaves counts alone for no time, negative time and bad time', () => {
    const counts = [5, 1, 2, 3];
    for (const seconds of [0, -10, NaN, Infinity]) {
      expect(projectForward(chain, counts, seconds)).toEqual(counts);
    }
  });

  it('does not change the input', () => {
    const counts = [5, 1, 2, 3];
    projectForward(chain, counts, 60);
    expect(counts).toEqual([5, 1, 2, 3]);
  });

  it('adds one tier at a time when a single generator is owned', () => {
    // 10 generators of tier 0 make 1.5 a second each.
    expect(projectForward(chain, [100, 10, 0, 0], 60)[0]).toBeCloseTo(100 + 10 * 1.5 * 60, 9);
  });

  it('agrees with a very fine one-step-per-instant run', () => {
    const counts = [1000, 50, 20, 7];
    const fine = steps(rates, counts, 600, 0.002);
    const projected = projectForward(chain, counts, 600);
    projected.forEach((value, index) => expect(value / (fine[index] as number)).toBeCloseTo(1, 2));
  });

  it('is never below legacy, which stepped a whole second at a time and so undershot', () => {
    const counts = [1000, 50, 20, 7];
    for (const seconds of [10, 100, 3600]) {
      const legacy = steps(rates, counts, seconds, 1);
      const projected = projectForward(chain, counts, seconds);
      projected.forEach((value, index) => expect(value).toBeGreaterThanOrEqual((legacy[index] as number) * (1 - 1e-12)));
      // ... and not by much for a short wait.
      if (seconds === 10) {
        expect((projected[0] as number) / (legacy[0] as number)).toBeLessThan(1.2);
      }
    }
  });

  it('keeps counts of tiers that do not run', () => {
    const stalled = [tier('a', 3, Infinity), tier('b', 4, Infinity)];
    expect(projectForward(stalled, [10, 4, 9], 100)).toEqual([10, 4, 9]);
    // Only the deeper tier runs: the resource stands still while tier a grows.
    expect(projectForward([tier('a', 3, Infinity), tier('b', 4, 4)], [10, 4, 9], 100)).toEqual([10, 904, 9]);
  });

  it('is fast for a month of waiting', () => {
    const started = performance.now();
    projectForward(chain, [0, 10, 10, 10], 30 * 24 * 3600);
    expect(performance.now() - started).toBeLessThan(20);
  });
});

describe('projectComrades', () => {
  it('adds the steady rate for the time since the numbers were typed', () => {
    expect(projectComrades(100, 2.5, 60)).toBe(250);
    expect(projectComrades(100, 2.5, -5)).toBe(100);
  });
});

