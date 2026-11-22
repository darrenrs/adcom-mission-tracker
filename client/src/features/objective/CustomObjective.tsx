import { useState } from 'react';
import { amountValue, formatAmount } from '@/domain/inputSteps';
import { objectiveChoices, objectiveMission } from '@/domain/objectives';
import { MissionCalculator } from '@/features/calculator/MissionCalculator';
import { useSession, useTracker } from '@/state/store';
export function CustomObjective() {
  const session = useSession();
  const updateSaved = useTracker((state) => state.updateSaved);
  const choices = objectiveChoices(session.text);
  const saved = session.saved.plans.customObjective as { id?: unknown; amount?: unknown } | undefined;
  const [id, setId] = useState(() => (choices.some((choice) => choice.id === saved?.id) ? String(saved!.id) : (choices[0]?.id ?? '')));
  const [text, setText] = useState(() => (typeof saved?.amount === 'string' ? saved.amount : ''));
  const choice = choices.find((value) => value.id === id);
  const amount = amountValue(text, session.title.powers);
  const mission = choice ? objectiveMission(choice, amount) : null;
  function save(nextId: string, nextText: string) {
    setId(nextId);
    setText(nextText);
    updateSaved((scope) => {
      scope.plans.customObjective = { id: nextId, amount: nextText };
    });
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Choose an amount to own; your counts and researchers are shared with mission calculators.</p>
      <div className="grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1 text-sm">
          Objective
          <select
            aria-label="Objective"
            className="min-h-control min-w-0 rounded-lg border border-line bg-raised px-2"
            value={id}
            onChange={(event) => save(event.target.value, text)}
          >
            {choices.map((value) => (
              <option key={value.id} value={value.id}>
                {value.name}
                {value.kind === 'generator' ? ' — generator count' : ''}
              </option>
            ))}
          </select>
        </label>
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
