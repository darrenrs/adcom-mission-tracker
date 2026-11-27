import { useEffect, useState } from 'react';
import { amountValue, formatAmount } from '@/domain/inputSteps';
import { objectiveChoices, objectiveMission } from '@/domain/objectives';
import { MissionCalculator } from '@/features/calculator/MissionCalculator';
import { navigate, useSearchParam } from '@/state/navigation';
import { useSession, useTracker } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';
import { ObjectivePicker } from './ObjectivePicker';

export function CustomObjective() {
  const session = useSession();
  const updateSaved = useTracker((state) => state.updateSaved);
  const choices = objectiveChoices(session.text);
  const saved = session.saved.plans.customObjective as { id?: unknown; amount?: unknown } | undefined;
  // `?objective=` (the generator's "Custom objective" link) preselects a choice, and is saved like a manual one.
  const linked = useSearchParam('objective');
  const linkedId = choices.find((choice) => choice.id === linked)?.id;
  const [id, setId] = useState(
    () => linkedId ?? (choices.some((choice) => choice.id === saved?.id) ? String(saved!.id) : (choices[0]?.id ?? ''))
  );
  const [text, setText] = useState(() => (typeof saved?.amount === 'string' ? saved.amount : ''));
  const choice = choices.find((value) => value.id === id);
  const amount = amountValue(text, session.title.powers);
  const mission = choice ? objectiveMission(choice, amount) : null;
  useEffect(() => {
    if (linked !== null) {
      if (linkedId) {
        setId(linkedId);
        updateSaved((scope) => {
          const previous = scope.plans.customObjective as { amount?: unknown } | undefined;
          scope.plans.customObjective = { id: linkedId, amount: typeof previous?.amount === 'string' ? previous.amount : '' };
        });
      }
      // Used once: a later reload keeps the player's own choice.
      navigate({ objective: null }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked]);
  function save(nextId: string, nextText: string) {
    setId(nextId);
    setText(nextText);
    updateSaved((scope) => {
      scope.plans.customObjective = { id: nextId, amount: nextText };
    });
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">
        <p className="text-sm text-muted">Choose an amount to own; your counts and researchers are shared with mission calculators.</p>
        <HelpTip label="Custom Objective" topic="custom-objective">
          <p>Pick any resource, generator count or comrades, and a target amount, to get an ETA outside the mission list.</p>
        </HelpTip>
      </div>
      <div className="grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-2">
        <div className="grid min-w-0 gap-1 text-sm">
          <span>Objective</span>
          <ObjectivePicker choices={choices} value={id} onChange={(next) => save(next, text)} />
        </div>
        <label className="grid min-w-0 gap-1 text-sm">
          Target amount
          <input
            aria-label="Target amount"
            className="min-h-control min-w-0 rounded-lg border border-line bg-raised px-2 font-mono"
            inputMode="decimal"
            value={text}
            aria-invalid={text !== '' && !mission}
            onChange={(event) => save(id, event.target.value)}
            onBlur={() => {
              if (mission) save(id, formatAmount(amount, session.title.powers));
            }}
          />
        </label>
      </div>
      {mission ? (
        <MissionCalculator mission={mission} />
      ) : (
        <p className="text-sm text-muted">Enter a positive target amount to open the calculator.</p>
      )}
    </div>
  );
}
