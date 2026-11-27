import { researcherName, resourceName } from '@/domain/gameText';
import { formatAmount, rewardAmountText } from '@/domain/inputSteps';
import type { GachaScript, Researcher } from '@/domain/types';
import { findResearcher, ResearcherPopover } from '@/features/calculator/ResearcherPopover';
import { scienceOf } from '@/features/reference/referenceShared';
import { useSession } from '@/state/store';

interface RewardEntry {
  key: string;
  iconUrl: string;
  /** "3x" (no "x" for science and gold), as every reward reads "{icon} {number}x" (owner, 9 November). */
  amount: string;
  name: string;
  researcher?: Researcher;
}

/** A scripted capsule's fixed contents: gold, science and trophies, then each guaranteed researcher. */
function useScriptEntries(script: GachaScript): RewardEntry[] {
  const session = useSession();
  const { text: ctx, assets, title } = session;
  const science = scienceOf(session);
  const amount = (value: number, resourceId?: string) => rewardAmountText(formatAmount(value, title.powers), resourceId);
  const entries: RewardEntry[] = [];
  if (script.Gold) {
    entries.push({ key: 'gold', iconUrl: assets.active('shared/gold.png'), amount: amount(script.Gold, 'gold'), name: String(resourceName(ctx, 'gold') ?? 'Gold') });
  }
  if (script.Science) {
    entries.push({ key: 'science', iconUrl: science.iconUrl, amount: amount(script.Science, 'science'), name: science.name });
  }
  if (script.Trophy) {
    entries.push({ key: 'trophy', iconUrl: assets.active('shared/trophy.png'), amount: amount(script.Trophy), name: String(resourceName(ctx, 'trophy') ?? 'Trophies') });
  }
  for (const card of script.Card) {
    entries.push({
      key: card.Id,
      iconUrl: assets.iconUrl(`${card.Id}.png`),
      amount: amount(card.Value),
      name: researcherName(ctx, card.Id),
      researcher: findResearcher(ctx.balance.Researchers, card.Id)
    });
  }
  return entries;
}

const portrait = 'aspect-[4/5] rounded-md object-fill';
const tappable = 'rounded-lg text-center hover:bg-raised data-[state=open]:bg-raised';

/** One line per reward, "{icon} 3x Name", for the mission page. A researcher's portrait and name open its popup. */
export function ScriptRewardList({ script }: { script: GachaScript }) {
  const entries = useScriptEntries(script);
  return (
    <ul aria-label="Rewards" className="flex flex-wrap gap-x-4 gap-y-1">
      {entries.map((entry) => {
        const content = (
          <>
            <img
              src={entry.iconUrl}
              alt=""
              width={24}
              height={entry.researcher ? 30 : 24}
              loading="lazy"
              className={entry.researcher ? `h-[30px] shrink-0 ${portrait}` : 'size-6 shrink-0 object-contain'}
            />
            <span className="text-center">
              {entry.amount} {entry.name}
            </span>
          </>
        );
        return (
          <li key={entry.key} data-reward={entry.key}>
            {entry.researcher ? (
              <ResearcherPopover researcher={entry.researcher} label={`${entry.amount} ${entry.name}: details`} className={`-mx-1 flex items-center gap-2 px-1 py-0.5 ${tappable}`}>
                {content}
              </ResearcherPopover>
            ) : (
              <span className="flex items-center gap-2 py-0.5">{content}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Each reward as a tile, a larger picture with "3x" and the name under it, for the Reference tab. */
export function ScriptRewardTiles({ script }: { script: GachaScript }) {
  const entries = useScriptEntries(script);
  return (
    <ul aria-label="Rewards" className="flex flex-wrap gap-1.5">
      {entries.map((entry) => {
        const content = (
          <>
            <img
              src={entry.iconUrl}
              alt=""
              width={48}
              height={entry.researcher ? 60 : 48}
              loading="lazy"
              className={entry.researcher ? `h-[60px] ${portrait}` : 'size-12 object-contain'}
            />
            <span className="font-semibold tabular-nums">{entry.amount}</span>
            <span className="text-xs leading-tight break-words">{entry.name}</span>
          </>
        );
        const tile = 'flex w-[5.5rem] flex-col items-center gap-0.5 p-1 text-center';
        return (
          <li key={entry.key} data-reward={entry.key}>
            {entry.researcher ? (
              <ResearcherPopover researcher={entry.researcher} label={`${entry.amount} ${entry.name}: details`} className={`${tile} ${tappable}`}>
                {content}
              </ResearcherPopover>
            ) : (
              <span className={tile}>{content}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
