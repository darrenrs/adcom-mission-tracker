import { useEffect, useRef } from 'react';
import { getEta } from '@/domain/format';
import { formatAmount } from '@/domain/inputSteps';
import { rankProgress } from '@/domain/missionView';
import { airdropIsDuration, airdropTable, airdrops } from '@/domain/reference';
import { useSession } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';
import { airdropLabel } from './OverviewPanel';
import { bodyCell, bodyRow, box, headCell, headRow, IconLabel, tableClass } from './referenceShared';

/**
 * What every airdrop gives at every rank (provisional, owner 9 November). Resource and comrade airdrops give seconds
 * of production; science and gold give an amount. The player's current rank is highlighted and scrolled to.
 */
export function AirdropsPanel() {
  const session = useSession();
  const { text: ctx, title, board } = session;
  const list = airdrops(ctx);
  const rows = airdropTable(ctx);
  const current = rankProgress(board).rank;
  const currentRow = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    const row = currentRow.current;
    const scroller = row?.closest('[data-scroll-box]');
    if (row && scroller instanceof HTMLElement) {
      scroller.scrollTop = row.offsetTop - scroller.clientHeight / 2;
    }
  }, [current]);

  if (rows.length === 0) {
    return <p className={`p-3 text-sm text-muted ${box}`}>This balance has no airdrops.</p>;
  }

  return (
    <section aria-labelledby="airdrop-table-heading" className="space-y-2">
      <div>
        <div className="flex items-center gap-1">
          <h2 id="airdrop-table-heading" className="text-base font-semibold">
            Airdrop rewards by rank
          </h2>
          <HelpTip label="Airdrops" topic="airdrops">
            <p>What each airdrop gives at each rank. Resource and comrade airdrops give production time; the others give an amount.</p>
          </HelpTip>
        </div>
        <p className="text-sm text-muted">Resource and comrade airdrops give that much production time; the others give the amount shown.</p>
      </div>
      <div data-scroll-box className={`max-h-[70dvh] overflow-auto ${box}`}>
        <table className={tableClass}>
          <thead className="sticky top-0 bg-surface">
            <tr className={headRow}>
              <th className={headCell}>Rank</th>
              {list.map((airdrop, index) => {
                const { name, iconUrl } = airdropLabel(session, airdrop.type);
                return (
                  <th key={index} className={headCell}>
                    <IconLabel src={iconUrl}>
                      {name}
                      {airdrop.isAd ? ' (ad)' : ''}
                    </IconLabel>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.rank}
                ref={row.rank === current ? currentRow : undefined}
                aria-current={row.rank === current ? 'true' : undefined}
                className={`${bodyRow} tabular-nums ${row.rank === current ? 'bg-accent-soft font-semibold' : ''}`}
              >
                <td className={bodyCell}>{row.rank}</td>
                {row.values.map((value, index) => (
                  <td key={index} className={bodyCell}>
                    {airdropIsDuration(list[index]!.type) ? getEta(value, title.powers) : formatAmount(value, title.powers)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
