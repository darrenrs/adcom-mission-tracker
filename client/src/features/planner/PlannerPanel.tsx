import { X } from 'lucide-react';
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { getEta } from '@/domain/format';
import { resourceName } from '@/domain/gameText';
import { formatAmount, settleAmount } from '@/domain/inputSteps';
import type { CalculationInput } from '@/engine/calculate';
import { requestBestSplit, requestPlan } from '@/engine/plannerClient';
import type { BestSplitResult, PlannerInput, PlanResult } from '@/engine/planner';
import { useSession, useTracker } from '@/state/store';
import { primaryButton } from '@/ui/buttonStyles';
import { HelpTip } from '@/ui/HelpTip';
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
import { DurationField } from './DurationField';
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
const control = 'min-h-control min-w-0 w-full rounded-lg border border-line bg-raised px-2 text-sm aria-invalid:border-danger';
/**
 * A step's row: what it is about, two choices, then a number and the thing it counts. Every control has its own column,
 * so choosing another option never moves the rest. Phones use two columns, in the same order.
 */
const row =
  'grid grid-cols-2 items-start gap-x-2 gap-y-1.5 sm:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]';
const rowLabel = 'col-span-2 text-sm font-medium text-muted sm:col-span-1 sm:flex sm:min-h-control sm:items-center';
const button = 'min-h-control rounded-lg border border-line px-3 text-sm enabled:hover:bg-raised disabled:opacity-50';

/** One labelled control in the settings sections; the label sits above it. */
function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 content-start gap-1 text-xs">
      {label}
      {children}
    </label>
  );
}

export function PlannerPanel({ ref, missionId, resourceId, industryId, fingerprint, open, onOpen, prepare }: Props) {
  const session = useSession();
  const updateSaved = useTracker((state) => state.updateSaved);
  const powers = session.title.powers;
  const [draft, setDraft] = useState(() => readPlan(session.saved.plans[missionId]));
  const [result, setResult] = useState<PlanResult | null>(null);
  const [best, setBest] = useState<BestSplitResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  /** Which button the answer belongs to, so it shows right under that button. */
  const [asked, setAsked] = useState<'plan' | 'best'>('plan');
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
    change({ ...draft, segments: draft.segments.map((step, i) => (i === index ? { ...step, ...value } : step)) });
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
    setAsked(findBest ? 'best' : 'plan');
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
  /** A bare number box; amounts settle into the game's number format when left. */
  const amountBox = (label: string, value: string, onChange: (value: string) => void, placeholder?: string) => (
    <input
      type="text"
      autoComplete="off"
      spellCheck={false}
      aria-label={label}
      placeholder={placeholder}
      className={control}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={() => {
        const settled = settleAmount(value, powers);
        if (settled) onChange(settled.text);
      }}
    />
  );
  const resource = String(resourceName(session.text, resourceId));
  const targetOptions = (
    <>
      <option value="resource">{resource}</option>
      <option value="comrades">{String(resourceName(session.text, 'comrade'))}</option>
      <option value="earned">{resource} earned</option>
      {names.map((name, index) => (
        <option key={name} value={`tier:${index}`}>
          {name}
        </option>
      ))}
    </>
  );
  const answer = (
    <>
      {busy && <p>Working out the plan…</p>}
      {error && <p className="text-danger">{error}</p>}
      {best && (
        <p>
          Best plan found from {formatAmount(best.evaluations, powers)} candidates; refinement to {getEta(best.resolutionSeconds, powers)}.
          This bounded search does not guarantee the global best.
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
              {Number.isFinite(result.remainingSeconds) ? getEta(result.remainingSeconds, powers) : 'unreachable from the final state'}.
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
    </>
  );
  return (
    <details open={open} onToggle={(event) => onOpen(event.currentTarget.open)} className="w-full border-t border-line py-1">
      <summary className="cursor-pointer py-2 text-sm font-medium">For power users</summary>
      {open && (
        <div className="space-y-3" aria-label="Planner">
          <div className="flex items-center gap-1">
            <p className="text-sm text-muted">Plan log-ins and purchases between periods of online or offline play.</p>
            <HelpTip label="Planner" topic="planner">
              <p>Steps run in order, starting from the numbers you entered above. Your numbers and your usual ETA are not changed.</p>
              <p>
                Uses average production and the current propaganda multiplier for every step. Cycle timing, crit ranges and future RevRush
                window changes are not simulated. Offline targets are credited at log-in. The selected industry is assumed unlocked.
              </p>
            </HelpTip>
          </div>
          <div className="space-y-2">
            {draft.segments.map((step, index) => {
              const name = `Step ${index + 1}`;
              return (
                <fieldset key={index} aria-label={name} className="min-w-0 space-y-2 rounded-lg border border-line p-2 sm:p-3">
                  <div className="flex min-h-control items-center justify-between">
                    <h4 className="text-sm font-semibold">Step {formatAmount(index + 1, powers)}</h4>
                    {draft.segments.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove step ${index + 1}`}
                        title="Remove this step"
                        className="inline-flex size-control items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink"
                        onClick={() => change({ ...draft, segments: draft.segments.filter((_, i) => i !== index) })}
                      >
                        <X aria-hidden size={18} />
                      </button>
                    )}
                  </div>
                  <div className={row}>
                    <span className={rowLabel}>Play</span>
                    <select
                      aria-label={`${name} mode`}
                      className={control}
                      value={step.mode}
                      onChange={(event) => rowChange(index, { mode: event.target.value as SegmentDraft['mode'] })}
                    >
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                    </select>
                    <select
                      aria-label={`${name} stop`}
                      className={control}
                      value={step.stop}
                      onChange={(event) => rowChange(index, { stop: event.target.value as SegmentDraft['stop'] })}
                    >
                      <option value="duration">for a set time</option>
                      <option value="target">until I have</option>
                    </select>
                    {step.stop === 'duration' ? (
                      <div className="col-span-2 min-w-0">
                        <DurationField
                          label={`${name} duration`}
                          hideLabel
                          className={`${control} sm:w-[calc(50%-0.25rem)]`}
                          value={step.duration}
                          onChange={(duration) => rowChange(index, { duration })}
                        />
                      </div>
                    ) : (
                      <>
                        {amountBox(`${name} amount`, step.amount, (amount) => rowChange(index, { amount }), 'Amount')}
                        <select
                          aria-label={`${name} target`}
                          className={control}
                          value={step.target}
                          onChange={(event) => rowChange(index, { target: event.target.value })}
                        >
                          {targetOptions}
                        </select>
                      </>
                    )}
                  </div>
                  <div className={row}>
                    <span className={rowLabel}>Then</span>
                    <select
                      aria-label={`${name} action`}
                      className={`${control} col-span-2`}
                      value={step.action}
                      onChange={(event) => rowChange(index, { action: event.target.value as SegmentDraft['action'] })}
                    >
                      <option value="nothing">buy nothing</option>
                      <option value="count">buy up to</option>
                      <option value="deepest">buy max deepest generator</option>
                    </select>
                    {step.action === 'count' && (
                      <>
                        {amountBox(`${name} buy up to`, step.qty, (qty) => rowChange(index, { qty }), 'Amount')}
                        <select
                          aria-label={`${name} generator`}
                          className={control}
                          value={step.tier}
                          onChange={(event) => rowChange(index, { tier: event.target.value })}
                        >
                          {names.map((generator, i) => (
                            <option key={generator} value={i}>
                              {generator}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>
                  {bonusData && step.mode === 'offline' && (
                    <label className="flex min-h-control items-center gap-2 text-sm sm:pl-[3.25rem]">
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-accent"
                        checked={step.ad}
                        onChange={(event) => rowChange(index, { ad: event.target.checked })}
                      />
                      Watch the welcome-back ad at this log-in
                    </label>
                  )}
                </fieldset>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={button}
              disabled={draft.segments.length >= 48}
              onClick={() => change({ ...draft, segments: [...draft.segments, newSegment()] })}
            >
              Add step
            </button>
            <button type="button" className={button} onClick={() => change(defaultPlan())}>
              Reset plan
            </button>
          </div>
          {bonusData ? (
            <details className="rounded-lg border border-line p-2">
              <summary className="cursor-pointer text-sm">Welcome-back bonus settings</summary>
              <p className="my-2 text-xs text-muted">
                For opted-in ads after at least {getEta(bonusData.minimumSeconds, powers)}: selected balance multiplier × comrades earned
                during the break. Choose your actual in-game session. Session progression is not inferred.
              </p>
              <div className="grid items-start gap-2 sm:grid-cols-3">
                <Labelled label="Current session">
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
                </Labelled>
                <Labelled label="Ads already watched">
                  {amountBox('Ads already watched', draft.watched, (watched) => change({ ...draft, watched }))}
                </Labelled>
                <DurationField
                  label="Time until ad reset"
                  className={control}
                  value={draft.reset}
                  onChange={(reset) => change({ ...draft, reset })}
                />
              </div>
            </details>
          ) : (
            <p className="text-xs text-muted">This balance has no welcome-back bonus data; no bonus is included.</p>
          )}
          <button type="submit" disabled={busy} className={primaryButton}>
            Run plan
          </button>
          <div role="status" aria-label="Planner result" className="space-y-2 text-sm">
            {asked === 'plan' && answer}
          </div>
          <details className="rounded-lg border border-line p-2">
            <summary className="cursor-pointer text-sm">Find best split</summary>
            <p className="my-2 text-xs text-muted">
              Find a plan with at least 30 minutes between log-ins, including the final log-in. Purchases spend real costs.
            </p>
            <div className="grid grid-cols-2 items-start gap-2">
              <DurationField label="Total time" className={control} value={draft.total} onChange={(total) => change({ ...draft, total })} />
              <Labelled label="Number of log-ins">
                {amountBox('Number of log-ins', draft.logins, (logins) => change({ ...draft, logins }))}
              </Labelled>
              <Labelled label="Play">
                <select
                  aria-label="Best split mode"
                  className={control}
                  value={draft.bestMode}
                  onChange={(event) => change({ ...draft, bestMode: event.target.value as PlanDraft['bestMode'] })}
                >
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                </select>
              </Labelled>
              <Labelled label="At each log-in">
                <select
                  aria-label="Best split action"
                  className={control}
                  value={draft.bestAction}
                  onChange={(event) => change({ ...draft, bestAction: event.target.value as PlanDraft['bestAction'] })}
                >
                  <option value="deepest">buy max deepest generator</option>
                  <option value="nothing">buy nothing</option>
                </select>
              </Labelled>
            </div>
            {bonusData && (
              <label className="flex min-h-control items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-accent"
                  checked={draft.bestAd}
                  onChange={(event) => change({ ...draft, bestAd: event.target.checked })}
                />
                Watch the welcome-back ad at each eligible log-in
              </label>
            )}
            <button type="button" disabled={busy} className={`${button} mt-2`} onClick={() => void run(true)}>
              Find best plan
            </button>
            <div role="status" aria-label="Best split result" className="mt-2 space-y-2 text-sm">
              {asked === 'best' && answer}
            </div>
          </details>
        </div>
      )}
    </details>
  );
}
