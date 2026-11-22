import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { getEta } from '@/domain/format';
import { resourceName } from '@/domain/gameText';
import { formatAmount, settleAmount } from '@/domain/inputSteps';
import type { CalculationInput } from '@/engine/calculate';
import { requestBestSplit, requestPlan } from '@/engine/plannerClient';
import type { BestSplitResult, PlannerInput, PlanResult } from '@/engine/planner';
import { useSession, useTracker } from '@/state/store';
import {
  defaultPlan,
  durationSeconds,
  newSegment,
  planSegments,
  readPlan,
  selectedBonus,
  welcomeData,
  type PlanDraft,
  type SegmentDraft
} from './config';
export interface PlannerHandle {
  run(): void;
}
interface Props {
  ref: Ref<PlannerHandle>;
  missionId: string;
  resourceId: string;
  industryId: string;
  fingerprint: string;
  open: boolean;
  onOpen(open: boolean): void;
  prepare(): CalculationInput | null;
}
const control = 'min-h-control min-w-0 w-full rounded-lg border border-line bg-raised px-2 text-sm';
const button = 'min-h-control rounded-lg border border-line px-3 text-sm enabled:hover:bg-raised disabled:opacity-50';
export function PlannerPanel({ ref, missionId, resourceId, industryId, fingerprint, open, onOpen, prepare }: Props) {
  const session = useSession();
  const updateSaved = useTracker((state) => state.updateSaved);
  const powers = session.title.powers;
  const [draft, setDraft] = useState(() => readPlan(session.saved.plans[missionId]));
  const [result, setResult] = useState<PlanResult | null>(null);
  const [best, setBest] = useState<BestSplitResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const runId = useRef(0);
  const signature = JSON.stringify(draft);
  useEffect(() => {
    runId.current++;
    setResult(null);
    setBest(null);
    setError('');
    setBusy(false);
  }, [signature, fingerprint]);
  useEffect(
    () => () => {
      runId.current++;
    },
    []
  );
  function change(next: PlanDraft) {
    setDraft(next);
    updateSaved((scope) => {
      scope.plans[missionId] = next;
    });
  }
  function rowChange(index: number, value: Partial<SegmentDraft>) {
    change({ ...draft, segments: draft.segments.map((row, i) => (i === index ? { ...row, ...value } : row)) });
  }
  const bonusData = welcomeData(session.balance);
  const generators = (session.balance.Generators ?? []).filter((generator) => generator.IndustryId === industryId);
  // The calculation model is authoritative for tier order; the catalogue here follows that industry's balance order.
  const names = generators.map((generator) => String(resourceName(session.text, generator.Id)));
  function input(): PlannerInput {
    const calculation = prepare();
    if (!calculation) throw new Error('Fix the calculator inputs before running the plan.');
    const unlocks: PlannerInput['unlocks'] = {};
    for (const generator of session.balance.Generators ?? [])
      if (generator.Unlock?.ConditionType === 'ResourceQuantity' && generator.Unlock.ConditionId)
        unlocks[generator.Id] = { resource: generator.Unlock.ConditionId.toLowerCase(), qty: generator.Unlock.Threshold };
    return {
      model: calculation.model,
      resourceId,
      segments: planSegments(draft, powers),
      unlocks,
      bonus: selectedBonus(draft, session.balance, powers)
    };
  }
  async function run(findBest = false) {
    const id = ++runId.current;
    setBusy(true);
    setError('');
    setResult(null);
    setBest(null);
    try {
      const plan = input();
      if (findBest) {
        const logins = Number(draft.logins.replaceAll(',', ''));
        const found = await requestBestSplit({
          plan,
          totalSeconds: durationSeconds(draft.total),
          logins,
          mode: draft.bestMode,
          action: { kind: draft.bestAction },
          welcomeAd: draft.bestAd
        });
        if (id === runId.current) {
          setBest(found);
          setResult(found.result);
        }
      } else {
        const found = await requestPlan(plan);
        if (id === runId.current) setResult(found);
      }
    } catch (reason) {
      if (id === runId.current) setError(reason instanceof Error ? reason.message : 'Plan failed.');
    } finally {
      if (id === runId.current) setBusy(false);
    }
  }
  useImperativeHandle(ref, () => ({
    run: () => {
      void run();
    }
  }));
  const field = (label: string, value: string, onChange: (value: string) => void, amount = false) => (
    <label className="grid min-w-0 gap-1 text-xs">
      {label}
      <input
        aria-label={label}
        className={control}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => {
          if (amount) {
            const settled = settleAmount(value, powers);
            if (settled) onChange(settled.text);
          }
        }}
      />
    </label>
  );
  const targetOptions = (
    <>
      <option value="resource">{String(resourceName(session.text, resourceId))}</option>
      <option value="comrades">{String(resourceName(session.text, 'comrade'))}</option>
      <option value="earned">Resource earned</option>
      {names.map((name, index) => (
        <option key={name} value={`tier:${index}`}>
          {name}
        </option>
      ))}
    </>
  );
  return (
    <details open={open} onToggle={(event) => onOpen(event.currentTarget.open)} className="w-full border-t border-line py-1">
      <summary className="cursor-pointer py-2 text-sm font-medium">For power users</summary>
      {open && (
        <div className="space-y-3" aria-label="Planner">
          <p className="text-sm text-muted">Plan log-ins and purchases between periods of online or offline play.</p>
          <p className="text-xs text-muted">
            Uses average production and the current propaganda multiplier for every segment. Cycle timing, crit ranges and future RevRush
            window changes are not simulated. Offline targets are credited at log-in. The selected industry is assumed unlocked.
          </p>
          <div className="space-y-2">
            {draft.segments.map((row, index) => (
              <fieldset key={index} className="min-w-0 rounded-lg border border-line p-2">
                <legend className="px-1 text-sm font-semibold">Step {formatAmount(index + 1, powers)}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <label className="grid min-w-0 gap-1 text-xs">
                    Mode
                    <select
                      aria-label={`Step ${index + 1} mode`}
                      className={control}
                      value={row.mode}
                      onChange={(event) => rowChange(index, { mode: event.target.value as SegmentDraft['mode'] })}
                    >
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                    </select>
                  </label>
                  <label className="grid min-w-0 gap-1 text-xs">
                    Stop
                    <select
                      aria-label={`Step ${index + 1} stop`}
                      className={control}
                      value={row.stop}
                      onChange={(event) => rowChange(index, { stop: event.target.value as SegmentDraft['stop'] })}
                    >
                      <option value="duration">After a duration</option>
                      <option value="target">Until an amount</option>
                    </select>
                  </label>
                  {row.stop === 'duration' ? (
                    field(`Step ${index + 1} duration`, row.duration, (value) => rowChange(index, { duration: value }))
                  ) : (
                    <>
                      <label className="grid min-w-0 gap-1 text-xs">
                        Amount of
                        <select
                          aria-label={`Step ${index + 1} target`}
                          className={control}
                          value={row.target}
                          onChange={(event) => rowChange(index, { target: event.target.value })}
                        >
                          {targetOptions}
                        </select>
                      </label>
                      {field(`Step ${index + 1} amount`, row.amount, (value) => rowChange(index, { amount: value }), true)}
                    </>
                  )}
                  <label className="grid min-w-0 gap-1 text-xs">
                    End action
                    <select
                      aria-label={`Step ${index + 1} action`}
                      className={control}
                      value={row.action}
                      onChange={(event) => rowChange(index, { action: event.target.value as SegmentDraft['action'] })}
                    >
                      <option value="nothing">Nothing</option>
                      <option value="count">Buy up to a count</option>
                      <option value="deepest">Buy max deepest</option>
                    </select>
                  </label>
                  {row.action === 'count' && (
                    <>
                      <label className="grid min-w-0 gap-1 text-xs">
                        Generator
                        <select
                          aria-label={`Step ${index + 1} generator`}
                          className={control}
                          value={row.tier}
                          onChange={(event) => rowChange(index, { tier: event.target.value })}
                        >
                          {names.map((name, i) => (
                            <option key={name} value={i}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                      {field(`Step ${index + 1} buy up to`, row.qty, (value) => rowChange(index, { qty: value }), true)}
                    </>
                  )}
                  {bonusData && row.mode === 'offline' && (
                    <label className="col-span-2 flex min-h-control items-center gap-2 text-xs">
                      <input type="checkbox" checked={row.ad} onChange={(event) => rowChange(index, { ad: event.target.checked })} />
                      Welcome-back ad at this log-in
                    </label>
                  )}
                </div>
                {draft.segments.length > 1 && (
                  <button
                    type="button"
                    className={`${button} mt-2`}
                    onClick={() => change({ ...draft, segments: draft.segments.filter((_, i) => i !== index) })}
                  >
                    Remove step {formatAmount(index + 1, powers)}
                  </button>
                )}
              </fieldset>
            ))}
          </div>
          <button
            type="button"
            className={button}
            disabled={draft.segments.length >= 48}
            onClick={() => change({ ...draft, segments: [...draft.segments, newSegment()] })}
          >
            Add step
          </button>
          {bonusData ? (
            <details className="rounded-lg border border-line p-2">
              <summary className="cursor-pointer text-sm">Welcome-back bonus settings</summary>
              <p className="my-2 text-xs text-muted">
                For opted-in ads after at least {getEta(bonusData.minimumSeconds, powers)}: selected balance multiplier × comrades earned
                during the break. Choose your actual in-game session. Session progression is not inferred.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-xs">
                  Current session
                  <select
                    aria-label="Welcome-back session"
                    className={control}
                    value={draft.bonusSession}
                    onChange={(event) => change({ ...draft, bonusSession: event.target.value })}
                  >
                    {bonusData.sessions.map((value) => (
                      <option key={value.id} value={value.id}>
                        Session {formatAmount(value.id, powers)} — {formatAmount(value.multiplier * 100, powers)}%
                      </option>
                    ))}
                  </select>
                </label>
                {field('Ads already watched', draft.watched, (value) => change({ ...draft, watched: value }), true)}
                {field('Time until ad reset', draft.reset, (value) => change({ ...draft, reset: value }))}
              </div>
            </details>
          ) : (
            <p className="text-xs text-muted">This balance has no welcome-back bonus data; no bonus is included.</p>
          )}
          <details className="rounded-lg border border-line p-2">
            <summary className="cursor-pointer text-sm">Find best split</summary>
            <p className="my-2 text-xs text-muted">
              Find a plan with at least 30 minutes between log-ins, including the final log-in. Purchases spend real costs.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {field('Total time', draft.total, (value) => change({ ...draft, total: value }))}
              {field('Number of log-ins', draft.logins, (value) => change({ ...draft, logins: value }), true)}
              <label className="grid gap-1 text-xs">
                Mode
                <select
                  aria-label="Best split mode"
                  className={control}
                  value={draft.bestMode}
                  onChange={(event) => change({ ...draft, bestMode: event.target.value as PlanDraft['bestMode'] })}
                >
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                At each log-in
                <select
                  aria-label="Best split action"
                  className={control}
                  value={draft.bestAction}
                  onChange={(event) => change({ ...draft, bestAction: event.target.value as PlanDraft['bestAction'] })}
                >
                  <option value="deepest">Buy max deepest</option>
                  <option value="nothing">Nothing</option>
                </select>
              </label>
              {bonusData && (
                <label className="col-span-2 flex min-h-control items-center gap-2 text-xs">
                  <input type="checkbox" checked={draft.bestAd} onChange={(event) => change({ ...draft, bestAd: event.target.checked })} />
                  Welcome-back ad at each eligible log-in
                </label>
              )}
            </div>
            <button type="button" disabled={busy} className={`${button} mt-2`} onClick={() => void run(true)}>
              Find best plan
            </button>
          </details>
          <div role="status" aria-label="Planner result" className="space-y-2 text-sm">
            {busy && <p>Working out the plan…</p>}
            {error && <p className="text-danger">{error}</p>}
            {best && (
              <p>
                Best plan found from {formatAmount(best.evaluations, powers)} candidates; refinement to{' '}
                {getEta(best.resolutionSeconds, powers)}. This bounded search does not guarantee the global best.
              </p>
            )}
            {result && (
              <>
                <p className="font-semibold">
                  {result.targetSeconds === null
                    ? 'Target not reached during this plan.'
                    : `Target reached after ${getEta(result.targetSeconds, powers)}.`}
                </p>
                {result.targetSeconds === null && (
                  <p className="text-muted">
                    Remaining online estimate, without purchases:{' '}
                    {Number.isFinite(result.remainingSeconds)
                      ? getEta(result.remainingSeconds, powers)
                      : 'unreachable from the final state'}
                    .
                  </p>
                )}
                {result.steps.map((step, index) => (
                  <div key={index} className="rounded-lg border border-line p-2">
                    <p className="font-medium">
                      Step {formatAmount(index + 1, powers)}: {getEta(step.seconds, powers)}; log-in at {getEta(step.elapsed, powers)}
                    </p>
                    {step.purchased && (
                      <p>
                        Bought {formatAmount(step.purchased.qty, powers)} {names[step.purchased.tier] ?? 'generators'}.
                      </p>
                    )}
                    {step.bonus > 0 && (
                      <p>
                        Welcome-back bonus: {formatAmount(step.bonus, powers)} {String(resourceName(session.text, 'comrade'))}.
                      </p>
                    )}
                    {step.warning && <p className="text-muted">{step.warning}</p>}
                    <details>
                      <summary className="cursor-pointer text-muted">End counts</summary>
                      <dl className="mt-1 grid grid-cols-2 gap-x-2 text-xs">
                        {step.state.counts.map((value, i) => (
                          <div key={i} className="min-w-0">
                            <dt className="truncate">{i === 0 ? String(resourceName(session.text, resourceId)) : names[i - 1]}</dt>
                            <dd className="font-mono">{formatAmount(value, powers)}</dd>
                          </div>
                        ))}
                        <div>
                          <dt>{String(resourceName(session.text, 'comrade'))}</dt>
                          <dd className="font-mono">{formatAmount(step.state.comrades, powers)}</dd>
                        </div>
                      </dl>
                    </details>
                  </div>
                ))}
              </>
            )}
          </div>
          <button type="button" className={button} onClick={() => change(defaultPlan())}>
            Reset plan
          </button>
        </div>
      )}
    </details>
  );
}
