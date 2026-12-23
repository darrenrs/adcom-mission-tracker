import { getEta } from '@/domain/format';
import { resourceName } from '@/domain/gameText';
import { useSession } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';
import { cycleProgress, durationWords, parseTimeLeft } from './timeLeft';
import { NumberField } from './NumberField';
import type { GameTextContext } from '@/domain/gameText';
import type { Tier } from '@/engine/model';

/** Generators worth asking about: the deepest owned ones with a long enough cycle to matter. */
export function timeLeftCandidates(tiers: readonly Tier[], owned: (index: number) => boolean): number[] {
  const long = tiers.flatMap((tier, index) =>
    owned(index) && tier.cycleSeconds >= 60 && Number.isFinite(tier.cycleSeconds) ? [index] : []
  );
  return long.slice(-2);
}

interface Props {
  ctx: GameTextContext;
  tiers: readonly Tier[];
  candidates: readonly number[];
  texts: Readonly<Record<string, string>>;
  onChange(generatorId: string, text: string): void;
  onFocus?(id: string): void;
  onBlur?(id: string): void;
}

export function TimeLeftFields({ ctx, tiers, candidates, texts, onChange, onFocus, onBlur }: Props) {
  const { assets } = useSession();
  if (candidates.length === 0) {
    return null;
  }
  return (
    <section className="space-y-1 rounded-xl border border-line bg-surface p-2" aria-label="Time left">
      <div className="flex items-center gap-1">
        <h3 className="text-sm font-semibold">Time left (optional)</h3>
        <HelpTip label="Time left" topic="calculator">
          <p>If you can see how long a long cycle has left in the game, enter it. This tightens the result. Examples: 24m, 1h 5m, 90s.</p>
        </HelpTip>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {candidates.map((index) => {
          const tier = tiers[index] as Tier;
          const text = texts[tier.id] ?? '';
          const { error } = cycleProgress(text, tier.cycleSeconds);
          // `5:30` and `10` do not say their own units; leaving the field spells them out, so this shows while typing.
          const parsed = parseTimeLeft(text);
          const unclear = error === null && /^[\d:.\s]+$/.test(text.trim()) && 'seconds' in parsed && parsed.seconds !== null;
          return (
            <div key={tier.id} className="min-w-0">
              <NumberField
                label={`Time left on ${String(resourceName(ctx, tier.id))}`}
                iconUrl={assets.iconUrl(`${tier.id}.png`)}
                value={text}
                onChange={(next) => onChange(tier.id, next)}
                invalid={error !== null}
                error={error ?? undefined}
                placeholder={`Time left, up to ${getEta(tier.cycleSeconds, ctx.title.powers)}`}
                settleOnBlur={false}
                onFocus={() => onFocus?.(tier.id)}
                onBlur={() => onBlur?.(tier.id)}
                inputMode="text"
              />
              {unclear && (
                <p data-testid="time-left-read" className="pt-1 pl-[1.875rem] text-xs text-muted">
                  = {durationWords(parsed.seconds as number)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
