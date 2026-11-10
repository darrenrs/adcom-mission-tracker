// Compares the Reference tab's airdrop values with the old tracker's getAirdropValue (Alyce's formula), for every
// airdrop of every balance of both titles at every rank.
import { describe, expect, it } from 'vitest';
import type { GameTextContext } from '@/domain/gameText';
import { airdropTable, airdrops } from '@/domain/reference';
import { TITLES, type TitleKey } from '@/domain/titles';
import { assetsAvailable, createLegacy, loadBalances, TITLE_KEYS } from './harness';

describe.skipIf(!assetsAvailable).each(TITLE_KEYS)('airdrops match legacy (%s)', (titleKey: TitleKey) => {
  const balances = loadBalances(titleKey);
  const legacy = createLegacy(titleKey);

  it('gives the same value for every airdrop at every rank', () => {
    let compared = 0;
    for (const [balanceId, balance] of Object.entries(balances)) {
      const ctx = { balance, mode: balanceId === 'evergreen' ? 'evergreen' : 'lte', title: TITLES[titleKey] } as unknown as GameTextContext;
      const raw = (balance['AirDrops'] ?? []) as object[];
      const list = airdrops(ctx);
      for (const row of airdropTable(ctx)) {
        row.values.forEach((value, index) => {
          compared++;
          expect(value, `${balanceId} airdrop ${index} rank ${row.rank}`).toBe(legacy.call<number>('getAirdropValue', raw[index], row.rank));
        });
      }
      expect(list.length).toBe(raw.length);
    }
    expect(compared).toBeGreaterThan(1000);
  });
});
