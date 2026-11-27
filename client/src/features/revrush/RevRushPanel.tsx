import { useEffect, useState } from 'react';
import { getEta } from '@/domain/format';
import { activeRushes, rushWords, upcomingRush, type RevRushEvent, type RushModification } from '@/domain/revrush';
import { dateRange } from '@/features/schedule/eventLabels';
import { useSession, useTracker } from '@/state/store';

const message =
  'flex flex-1 items-center justify-center rounded-xl border border-dashed border-line px-3 py-2 text-center text-sm text-muted';

/** The effects of one side (free or premium) of a RevRush that have game text, in the feed's order. */
function effectLines(event: RevRushEvent, side: 'free' | 'premium', words: (modification: RushModification) => string) {
  return event.pairs.flatMap((pair, index) => {
    const modification = pair[side];
    const text = modification ? words(modification) : '';
    return text ? [{ key: `${index}:${side}`, text }] : [];
  });
}

function RushBlock({ event, now }: { event: RevRushEvent; now: number }) {
  const session = useSession();
  const setPremium = useTracker((state) => state.setRushPremium);
  const { powers } = session.title;
  const words = (modification: RushModification) => rushWords(session.localization, modification.localizationKey);
  const premium = Boolean(session.rushPremium[event.id]);
  const row = 'flex min-h-control items-center gap-2 sm:min-h-0 sm:py-0.5';

  return (
    <div
      className="min-w-0 rounded-xl border border-line bg-surface p-3 text-sm"
      aria-label={rushWords(session.localization, event.titleKey) || event.name}
    >
      <h3 className="font-semibold">{rushWords(session.localization, event.titleKey) || event.name}</h3>
      <p data-testid="rush-dates" className="text-xs text-muted">
        {dateRange(event.start, event.end)} • ({getEta((event.end - now) / 1000, powers)} left)
      </p>
      <ul className="mt-1">
        {effectLines(event, 'free', words).map((line) => (
          <li key={line.key}>
            <label className={row}>
              <input type="checkbox" checked disabled className="size-4 shrink-0" />
              <span>{line.text}</span>
            </label>
          </li>
        ))}
        {effectLines(event, 'premium', words).map((line) => (
          <li key={line.key}>
            <label className={`${row} ${premium ? '' : 'text-muted'}`}>
              <input
                type="checkbox"
                checked={premium}
                onChange={(change) => setPremium(event.id, change.target.checked)}
                className="size-4 shrink-0"
              />
              <span>{line.text} (Premium)</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Every RevRush running now, with its free and premium effects, or when the next one starts. */
export function RevRushPanel() {
  const session = useSession();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const { powers } = session.title;

  if (session.title.isAges) {
    return <p className={message}>There are no RevRushes in this game.</p>;
  }
  const active = activeRushes(session.rushes, session.mode, now);
  if (active.length > 0) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {active.map((event) => (
          <RushBlock key={event.id} event={event} now={now} />
        ))}
      </div>
    );
  }
  const next = upcomingRush(session.rushes, session.mode, now);
  if (next) {
    return <p className={message}>Next RevRush starts in {getEta((next.start - now) / 1000, powers)}</p>;
  }
  return (
    <p className={message}>
      {session.rushAvailable
        ? 'No active or upcoming RevRush'
        : session.rushFetchedAt
          ? 'RevRush schedule unavailable'
          : 'Checking RevRushes…'}
    </p>
  );
}
