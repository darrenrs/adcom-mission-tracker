import { useEffect, useState } from 'react';
import { getEta, getTimeStampLocaleString } from '@/domain/format';
import { formatAmount } from '@/domain/inputSteps';
import { rankProgress } from '@/domain/missionView';
import { nextRush, rushWords } from '@/domain/revrush';
import { useSession, useTracker } from '@/state/store';
export function RevRushPanel() {
  const session = useSession();
  const setPremium = useTracker((state) => state.setRushPremium);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const event = nextRush(session.rushes, session.mode, now);
  const { powers } = session.title;
  if (!event)
    return (
      <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line px-3 text-center text-sm text-muted">
        {session.rushAvailable
          ? 'No active or upcoming RevRush'
          : session.rushFetchedAt
            ? 'RevRush schedule unavailable'
            : 'Checking RevRushes…'}
      </p>
    );
  const active = event.start <= now;
  const rank = rankProgress(session.board).rank;
  const name = rushWords(session.localization, event.titleKey) || event.name;
  const premium = Boolean(session.rushPremium[event.id]);
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-line bg-surface p-3 text-sm" aria-label="Revolutionary Rush">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">Revolutionary Rush</p>
          <h3 className="font-semibold">{name}</h3>
          <p className="text-xs text-muted">
            {active ? 'Ends in' : 'Starts in'} {getEta(((active ? event.end : event.start) - now) / 1000, powers)}
          </p>
        </div>
        {event.pairs.some((pair) => pair.premium) && (
          <label className="flex min-h-control items-center gap-2">
            <input type="checkbox" checked={premium} onChange={(change) => setPremium(event.id, change.target.checked)} />
            Premium purchased
          </label>
        )}
      </div>
      <details className="mt-1">
        <summary className="cursor-pointer text-muted">Effects</summary>
        <ul className="mt-2 space-y-1">
          {event.pairs.flatMap((pair, index) =>
            (['free', 'premium'] as const).flatMap((side) => {
              const effect = pair[side];
              if (!effect) return [];
              const words = rushWords(session.localization, effect.localizationKey);
              if (!words) return [];
              const selected = side === 'premium' ? premium : !premium || !pair.premium;
              const eligible = effect.conditions.every(
                (condition) => condition.type === 'RankReached' && condition.threshold !== null && rank >= condition.threshold
              );
              return (
                <li key={`${index}:${side}`} className={selected && eligible ? '' : 'text-muted'}>
                  {words}
                  {side === 'premium' ? ' · Premium' : ''}
                  {effect.conditions
                    .filter((condition) => condition.type === 'RankReached')
                    .map((condition, i) => (
                      <span key={i}> · Rank {formatAmount(condition.threshold ?? 0, powers)}</span>
                    ))}
                </li>
              );
            })
          )}
        </ul>
        <p className="mt-2 text-xs text-muted">
          {getTimeStampLocaleString(event.start)} – {getTimeStampLocaleString(event.end)}
        </p>
      </details>
    </div>
  );
}
