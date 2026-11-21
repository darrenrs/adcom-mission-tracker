// Jumping an event to a rank lands at the start of that rank: 0 of its missions done, with exactly the earlier ranks'
// missions completed. Checked on every event balance of both titles, at every rank. Legacy's jump completed every
// earlier mission instead, so rank 1's extra missions spilled into the target rank (owner, 9 November).
import { describe, expect, it } from 'vitest';
import { advanceLteToRank, createBoard, normalizeAbGroups } from '@/domain/missions';
import { rankProgress } from '@/domain/missionView';
import { assetsAvailable, loadBalances, TITLE_KEYS } from '../support/liveAssets';

describe.skipIf(!assetsAvailable).each(TITLE_KEYS)('jumping to a rank (%s)', (titleKey) => {
  const balances = Object.entries(loadBalances(titleKey)).filter(([id]) => id !== 'evergreen');

  it('starts the target rank at 0 done, at every rank of every event', () => {
    let jumps = 0;
    for (const [balanceId, balance] of balances) {
      const fresh = () => createBoard('lte', balance, normalizeAbGroups([], balance));
      const board = fresh();
      for (let target = 2; target <= board.rankCount; target++) {
        const jumped = fresh();
        advanceLteToRank(jumped, target);
        let needed = 0;
        for (let rank = 1; rank < target; rank++) {
          needed += jumped.rankSizes.get(rank) ?? 0;
        }
        const progress = rankProgress(jumped);
        const label = `${balanceId} to rank ${target}`;
        if (!progress.finished) {
          expect([progress.rank, progress.done], label).toEqual([target, 0]);
        }
        expect(jumped.completed.length, label).toBe(needed);
        expect(jumped.current.length, label).toBe(Math.min(jumped.currentSize, jumped.current.length + [...jumped.ranks.values()].flat().length));
        jumps++;
      }
    }
    expect(jumps).toBeGreaterThan(100);
  });

  it('keeps going from a rank already part done, and never undoes completed missions', () => {
    const [balanceId, balance] = balances[0]!;
    const board = createBoard('lte', balance, normalizeAbGroups([], balance));
    advanceLteToRank(board, 3);
    const before = board.completed.length;
    advanceLteToRank(board, 2);
    expect(board.completed.length, balanceId).toBe(before);
    advanceLteToRank(board, 4);
    expect(rankProgress(board), balanceId).toMatchObject({ rank: 4, done: 0 });
  });
});
