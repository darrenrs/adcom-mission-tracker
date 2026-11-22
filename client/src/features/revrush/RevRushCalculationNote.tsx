import { getTimeStampLocaleString } from '@/domain/format';
import { formatAmount } from '@/domain/inputSteps';
import { propagandaPower } from '@/engine/model';
import { useSession } from '@/state/store';
export function RevRushCalculationNote({ onOpenPlanner }: { onOpenPlanner: () => void }) {
  const session = useSession();
  const effects = session.rushEffects.filter(
    (effect) =>
      effect.modification.type === 'Experiments' &&
      effect.modification.overrides.some((value) => value.key === 'ExperimentId' && ['EXAD6', 'EX210'].includes(String(value.value)))
  );
  if (!effects.length || !session.form.ResearcherLevels.PropagandaBoost) return null;
  const end = Math.min(...effects.map((effect) => effect.end));
  const custom = typeof session.form.Config.PropagandaMultiplier === 'number';
  return (
    <p data-testid="revrush-calculation-note" className="text-xs text-muted">
      Applied propaganda: {formatAmount(propagandaPower(session.balance, session.form), session.title.powers)}x
      {custom ? ' (custom override)' : ''}. RevRush ends {getTimeStampLocaleString(end)}.{' '}
      {custom
        ? 'Your custom multiplier stays in effect after the window.'
        : 'This ETA holds the current multiplier constant; a run crossing the window boundary can take longer.'}{' '}
      <button type="button" className="underline" onClick={onOpenPlanner}>
        Open Planner
      </button>
    </p>
  );
}
