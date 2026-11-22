import { describe, expect, it } from 'vitest';
import { applySave, boardSections, clickMission, createBoard, normalizeAbGroups, serializeCompleted } from '@/domain/missions';
import { assetsAvailable, loadBalances, TITLE_KEYS } from '../support/liveAssets';

describe('live balance availability', () => {
  it('has both titles for the live rule checks (set ADCOM_ASSETS_DATA)', () => expect(assetsAvailable).toBe(true));
});
for (const title of TITLE_KEYS) {
  if (!assetsAvailable) continue;
  for (const [id, balance] of Object.entries(loadBalances(title))) {
    it(`${title}:${id} partitions missions, preserves balance order and survives reload`, () => {
      const groups = normalizeAbGroups([], balance);
      const mode = id === 'evergreen' ? 'evergreen' : 'lte';
      const ranks = mode === 'lte' ? [1] : [1, Math.max(...balance.Missions.map((m) => m.Rank ?? 1))];
      for (const rank of ranks) {
        const fresh = () => createBoard(mode, balance, groups, rank);
        const board = fresh();
        const initial = boardSections(board).flatMap((s) => s.missions);
        expect(new Set(initial.map((m) => m.Id)).size).toBe(initial.length);
        for (let i = 0; i < Math.min(10, initial.length); i++) {
          const target = board.current.at(-1);
          if (!target) break;
          clickMission(board, target.Id);
          const loaded = fresh();
          applySave(loaded, serializeCompleted(board));
          expect(boardSections(loaded)).toEqual(boardSections(board));
          const all = boardSections(board).flatMap((s) => s.missions);
          expect(all.map((m) => m.Id).sort()).toEqual(initial.map((m) => m.Id).sort());
          for (const section of boardSections(board).filter((s) => s.key !== 'Completed')) {
            expect(section.missions.map((m) => m.Index)).toEqual(section.missions.map((m) => m.Index).sort((a, b) => a - b));
          }
        }
      }
    });
  }
}
