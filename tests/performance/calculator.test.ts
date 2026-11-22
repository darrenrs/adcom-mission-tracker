import { writeFileSync } from 'node:fs';
import { afterAll, expect, it } from 'vitest';
import { calculate } from '@/engine/calculate';
import { emptyFormValues, industryTiers } from '@/engine/model';
import { loadBalances, TITLE_KEYS } from '../support/liveAssets';
const measurements: { title: string; balance: string; depth: number; milliseconds: number; seconds: number }[] = [];
for (const title of TITLE_KEYS) {
  it(`solves a long offline ETA on the deepest live ${title} event chain`, () => {
    const candidates = Object.entries(loadBalances(title))
      .filter(([id]) => id !== 'evergreen')
      .flatMap(([id, balance]) =>
        (balance.Industries ?? []).map((industry) => ({
          id,
          balance,
          industry: industry.Id,
          depth: (balance.Generators ?? []).filter((g) => g.IndustryId === industry.Id).length
        }))
      )
      .sort((a, b) => b.depth - a.depth);
    const deepest = candidates[0]!;
    expect(deepest.depth).toBeGreaterThanOrEqual(4);
    const form = emptyFormValues();
    for (const r of deepest.balance.Researchers ?? []) form.ResearcherLevels[r.Id] = 1;
    const tiers = industryTiers(deepest.balance, deepest.industry, form);
    const start = performance.now();
    const result = calculate(
      {
        model: {
          tiers,
          state: { counts: [...Array(tiers.length).fill(0), 1], earned: 0, comrades: 0, comradesPerSecond: 1 },
          goals: [{ kind: 'resource', qty: 1e250 }]
        },
        options: { mode: 'offline', autobuy: false, comradesOnly: false, progress: tiers.map(() => 0) }
      },
      () => 0.5
    );
    measurements.push({
      title,
      balance: deepest.id,
      depth: tiers.length,
      milliseconds: performance.now() - start,
      seconds: result.seconds
    });
    expect(result.seconds).toBeGreaterThan(86400);
    expect(Number.isFinite(result.seconds)).toBe(true);
    expect(result.range).not.toBeNull();
  });
}
afterAll(() => {
  const output = process.env.ADCOM_CALCULATOR_BENCHMARK;
  if (output) writeFileSync(output, JSON.stringify(measurements, null, 2));
});
