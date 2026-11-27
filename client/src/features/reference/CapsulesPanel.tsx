import { useId, useState } from 'react';
import { capsuleName, capsuleRarities, capsuleRows, formatOutcomes, rarityName, type AmountRange } from '@/domain/capsules';
import { getValueForResearcherLevel, researcherName, resourceName } from '@/domain/gameText';
import { formatAmount } from '@/domain/inputSteps';
import { rankProgress } from '@/domain/missionView';
import { referenceTimers } from '@/domain/reference';
import { useSession } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';
import { bodyCell, bodyRow, box, headCell, headRow, IconLabel, RankSelect, scienceOf, sectionHeading, tableClass } from './referenceShared';

const percent = (fraction: number) => `+${Math.round(fraction * 100)}%`;

/**
 * Every capsule at a chosen rank, as in the owner's Gold and Goblins calculator: total cards, then each rarity's every
 * possible count with its chance, science, gold, and points or trophies. Motherland rows include the capsule boosts at
 * the player's levels. Below: the free capsule cycle and the boost researchers.
 */
export function CapsulesPanel() {
  const session = useSession();
  const { text: ctx, assets, title, board, form, mode } = session;
  const id = useId();
  const ranks = ctx.balance.Ranks?.length ?? 1;
  const [rank, setRank] = useState(() => Math.min(rankProgress(board).rank, ranks));
  const rows = capsuleRows(ctx, rank, form.ResearcherLevels);
  const rarities = capsuleRarities(ctx);
  const science = scienceOf(session);
  const amount = (range: AmountRange | null) =>
    range === null ? '—' : range.min === range.max ? formatAmount(range.min, title.powers) : `${formatAmount(range.min, title.powers)}–${formatAmount(range.max, title.powers)}`;
  const anyGold = rows.some((row) => row.gold !== null);
  const anyPoints = rows.some((row) => row.points !== null);
  const pointsLabel = mode === 'evergreen' ? 'Points' : String(resourceName(ctx, 'trophy') ?? 'Trophies');

  const timers = referenceTimers(ctx);
  const pass = ctx.localization['supreme.pass'] ?? 'Supreme Pass';
  const stack = (count: number) => formatAmount(count, title.powers);
  const cycle = ((ctx.balance.GachaFreeCycle?.[0]?.['Cycle'] ?? []) as string[]).filter(Boolean);
  const boosters = (ctx.balance.Researchers ?? []).filter((researcher) => researcher.ModType === 'GachaCardsPayoutMultiplier' || researcher.ModType === 'GachaSciencePayoutMultiplier');

  return (
    <div className="space-y-4">
      <section aria-labelledby="capsule-table-heading" className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex items-center gap-1">
            <h2 id="capsule-table-heading" className={sectionHeading}>
              Capsule contents
            </h2>
            <HelpTip label="Capsules" topic="capsules">
              <p>Every capsule at the chosen rank, with each rarity&apos;s possible counts and chances. Scripted capsules are on their own tab.</p>
            </HelpTip>
          </div>
          <RankSelect id={`${id}-rank`} rank={rank} ranks={ranks} onChange={setRank} />
        </div>
        <div className={`overflow-x-auto ${box}`}>
          <table className={tableClass}>
            <thead>
              <tr className={headRow}>
                <th className={headCell}>Capsule</th>
                <th className={headCell}>Cards</th>
                {rarities.map((rarity) => (
                  <th key={rarity} className={headCell}>
                    {rarityName(ctx, rarity)}
                  </th>
                ))}
                <th className={headCell}>
                  <IconLabel src={science.iconUrl}>{science.name}</IconLabel>
                </th>
                {anyGold && (
                  <th className={headCell}>
                    <IconLabel src={assets.active('shared/gold.png')}>{String(resourceName(ctx, 'gold') ?? 'Gold')}</IconLabel>
                  </th>
                )}
                {anyPoints && <th className={headCell}>{pointsLabel}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} data-capsule={row.id} className={`${bodyRow} tabular-nums`}>
                  <th scope="row" className={`${bodyCell} text-left font-medium`}>
                    <IconLabel src={assets.active(`shared/gacha/${row.id}.png`)}>{capsuleName(ctx, row.id)}</IconLabel>
                    {(row.boosts.cards > 0 || row.boosts.science > 0) && (
                      <span className="mt-0.5 block text-xs font-normal text-muted">
                        {[row.boosts.cards > 0 && `${percent(row.boosts.cards)} cards`, row.boosts.science > 0 && `${percent(row.boosts.science)} ${science.name.toLowerCase()}`]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    )}
                  </th>
                  <td className={`${bodyCell} font-semibold`}>{formatAmount(row.cards, title.powers)}</td>
                  {row.rarities.map((entry) => (
                    <td key={entry.rarity} data-rarity={entry.rarity} className={`${bodyCell} whitespace-nowrap`}>
                      {formatOutcomes(entry.outcomes, (count) => formatAmount(count, title.powers)).map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </td>
                  ))}
                  <td className={`${bodyCell} whitespace-nowrap`}>{amount(row.science)}</td>
                  {anyGold && <td className={bodyCell}>{amount(row.gold)}</td>}
                  {anyPoints && <td className={bodyCell}>{amount(row.points)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Full width, each capsule with its place in the cycle under it (owner, 21 November). */}
      {cycle.length > 0 && (
        <section aria-labelledby="free-cycle-heading" className={`p-3 ${box}`}>
          <div className="flex items-center gap-1">
            <h2 id="free-cycle-heading" className={sectionHeading}>
              Free capsule cycle
            </h2>
            <HelpTip label="Free capsule cycle" topic="capsules">
              <p>
                Free capsules appear in this order and then loop around to the beginning. The first free capsule is always a scripted capsule and is not
                listed here.
              </p>
            </HelpTip>
          </div>
          {timers.freeStack !== null && (
            <p data-testid="free-stack" className="mt-0.5 text-sm text-muted">
              You can stack up to {stack(timers.freeStack)} free capsules at once
              {timers.freeStackWithPass !== null && ` (${stack(timers.freeStackWithPass)} with ${pass}.)`}
              {timers.freeStackWithPass === null && '.'}
            </p>
          )}
          <ol aria-label="Free capsule cycle" className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-x-1 gap-y-2">
            {cycle.map((capsule, index) => (
              <li key={index} title={`${index + 1}. ${capsuleName(ctx, capsule)}`} className="flex flex-col items-center">
                <img src={assets.active(`shared/gacha/${capsule}.png`)} alt={capsuleName(ctx, capsule)} width={28} height={28} className="size-7 object-contain" />
                <span data-testid="cycle-index" className="text-xs text-muted tabular-nums">
                  {index + 1}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {boosters.length > 0 && (
          <section aria-labelledby="capsule-boosts-heading" className={`p-3 ${box}`}>
            <h2 id="capsule-boosts-heading" className={sectionHeading}>
              Capsule boosts
            </h2>
            <p className="mt-0.5 text-sm text-muted">At the levels set on the Researchers tab; the table above includes them.</p>
            <ul aria-label="Capsule boosts" className="mt-1">
              {boosters.map((researcher) => {
                const level = form.ResearcherLevels[researcher.Id] ?? 0;
                const value = getValueForResearcherLevel(researcher, level);
                const kind = researcher.ModType === 'GachaCardsPayoutMultiplier' ? 'cards' : science.name.toLowerCase();
                const target = (researcher.TargetIds[0] ?? '').split(/, ?/).map((capsule) => capsuleName(ctx, capsule)).join(', ');
                return (
                  <li key={researcher.Id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 border-t border-line py-2 text-sm first:border-t-0">
                    <IconLabel src={assets.iconUrl(`${researcher.Id}.png`)}>
                      {researcherName(ctx, researcher)}
                      <span className="text-muted"> · {target}</span>
                    </IconLabel>
                    <span className="tabular-nums">
                      {level > 0 ? `${percent(value)} ${kind}` : `No ${kind} boost yet`}
                      <span className="text-muted"> · Level {level}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
