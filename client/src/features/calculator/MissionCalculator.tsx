import { PlannerPanel, type PlannerHandle } from '@/features/planner/PlannerPanel';
import { RevRushCalculationNote } from '@/features/revrush/RevRushCalculationNote';
import * as Tabs from '@radix-ui/react-tabs';
import { Calculator } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getEta, getTimeStampLocaleString, upperCaseFirstLetter } from '@/domain/format';
import { getResourceByIndustry, resourceName } from '@/domain/gameText';
import { amountValue, formatAmount } from '@/domain/inputSteps';
import { hasCalculator } from '@/domain/missionView';
import { getResearchersByIndustry, industryGenerators, sortResearchers } from '@/domain/researchers';
import type { Mission } from '@/domain/types';
import {
  buildCalculation,
  calculatorIndustryId,
  type CalculationOptions,
  type CalculationInput,
  type MissionCounts
} from '@/engine/calculate';
import { requestCalculation } from '@/engine/client';
import { industryTiers } from '@/engine/model';
import type { SavedResult } from '@/storage/documents';
import { CALCULATION_DEBOUNCE_MS, calculatorFingerprint, cycleEndInstant, cycleRemainingText } from './timing';
import type { EtaRange } from '@/engine/simulate';
import { useSession, useTracker } from '@/state/store';
import { primaryButton } from '@/ui/buttonStyles';
import { HelpTip } from '@/ui/HelpTip';
import { CalculatorOptions, type OptionsState } from './CalculatorOptions';
import { COMRADES_KEY, CPS_KEY, generatorKey, PROGRESS_KEY, RESOURCE_KEY, isInvalidAmount } from './fields';
import { GeneratorsPanel } from './GeneratorsPanel';
import { ResearcherGrid } from './ResearcherGrid';
import { cycleProgress } from './timeLeft';
import { timeLeftCandidates, TimeLeftFields } from './TimeLeftFields';
import { TAB_LIST, TAB_TRIGGER } from './tabStyles';
import { TradeMissionBox, useTradeMissionState } from './TradeMissionBox';
import { TradesPanel } from './TradesPanel';
import { useCountFields } from './useCountFields';
import { useFieldKeyboard } from './useFieldKeyboard';
import { useTradeFields } from './useTradeFields';

type Outcome =
  | { kind: 'running' }
  | { kind: 'fix'; issues: number }
  | { kind: 'done'; seconds: number; range: EtaRange | null }
  | { kind: 'stuck' }
  | { kind: 'unsupported' }
  | { kind: 'tradeLimit' }
  | { kind: 'failed'; message: string };

/** Outcomes about the inputs themselves, which stop a plan as well as an ordinary calculation. */
const INPUT_PROBLEMS: ReadonlySet<Outcome['kind']> = new Set(['fix', 'unsupported', 'tradeLimit']);
const NO_CALCULATOR = 'There is no calculator for this kind of mission.';

export function MissionCalculator({ mission }: { mission: Mission }) {
  const { text: ctx } = useSession();
  const industryId = hasCalculator(mission) ? calculatorIndustryId(ctx, mission) : null;
  const resource = industryId ? getResourceByIndustry(ctx, industryId) : undefined;

  return (
    <section aria-labelledby="calculator-heading" className="space-y-1 rounded-xl border border-line bg-surface p-3 pointer-fine:p-2.5">
      <div className="flex items-center gap-1">
        <h2 id="calculator-heading" className="flex items-center gap-2 text-base font-semibold">
          <Calculator aria-hidden size={18} className="text-muted" />
          Calculator
        </h2>
        {industryId && resource && (
          <HelpTip label="Using the calculator" topic="calculator">
            <p>
              Enter your generators, researchers and trades from the game, then press Calculate to see when this mission will finish. Your
              numbers are saved as you type.
            </p>
          </HelpTip>
        )}
      </div>
      {industryId && resource ? (
        <CalculatorBody key={mission.Id} mission={mission} industryId={industryId} resourceId={resource.Id} />
      ) : (
        <p className="text-sm text-muted">{NO_CALCULATOR}</p>
      )}
    </section>
  );
}

interface BodyProps {
  mission: Mission;
  industryId: string;
  resourceId: string;
}

function CalculatorBody({ mission, industryId, resourceId }: BodyProps) {
  const session = useSession();
  const saveEta = useTracker((state) => state.saveEta);
  const updateSaved = useTracker((state) => state.updateSaved);
  const { text: ctx, assets, form } = session;
  const { powers } = ctx.title;

  const generators = useMemo(() => industryGenerators(ctx, industryId), [ctx, industryId]);
  const counts = useCountFields({ resourceId, generatorIds: generators.map((generator) => generator.Id), missionId: mission.Id });
  const tradeFields = useTradeFields();
  const [options, setOptions] = useState<OptionsState>(session.saved.calculator);
  const [now, setNow] = useState(Date.now);
  const [timeLeft, setTimeLeft] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(session.saved.cycleEnds).map(([id, end]) => [id, cycleRemainingText(end, Date.now(), powers)]))
  );
  const editingCycles = useRef(new Set<string>());
  const lastRequested = useRef('');
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const plannerRef = useRef<PlannerHandle>(null);
  const [tab, setTab] = useState('generators');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const latestRun = useRef(0);
  const root = useRef<HTMLFormElement>(null);

  const isCollect = mission.Condition.ConditionType === 'ResourcesEarnedSinceSubscription';
  const isOwn = mission.Condition.ConditionType === 'ResourceQuantity';
  const isTrade = mission.Condition.ConditionType === 'TradesSinceSubscription';
  const tradeState = useTradeMissionState(mission);
  const online = options.mode === 'online';
  const comradesOnly = online && options.comradesOnly && isOwn && mission.Condition.ConditionId !== 'comrade';

  const researchers = useMemo(() => sortResearchers(ctx, getResearchersByIndustry(ctx, industryId)), [ctx, industryId]);
  const tiers = useMemo(() => industryTiers(ctx.balance, industryId, form), [ctx.balance, industryId, form]);
  const owned = (index: number) => amountValue(counts.texts[generatorKey((tiers[index] as { id: string }).id)] ?? '', powers) > 0;
  const candidates = timeLeftCandidates(tiers, owned);

  const fingerprint = calculatorFingerprint({
    rush: session.rushSignature,
    mission: mission.Condition,
    missionProgress: session.missionProgress[mission.Id] ?? 0,
    counts: Object.fromEntries(
      Object.entries(counts.texts).map(([key, value]) => [
        key,
        Number.isNaN(amountValue(value, powers)) ? value : amountValue(value, powers)
      ])
    ),
    options,
    levels: form.ResearcherLevels,
    trades: form.Trades,
    config: form.Config,
    cycleEnds: Object.fromEntries(tiers.map((tier) => [tier.id, session.saved.cycleEnds[tier.id] ?? null])),
    invalidCycles: Object.fromEntries(
      Object.entries(timeLeft).filter(
        ([id, text]) => cycleProgress(text, tiers.find((t) => t.id === id)?.cycleSeconds ?? Infinity).error !== null
      )
    )
  });
  const priorFingerprint = useRef(fingerprint);
  useEffect(() => {
    latestRun.current++;
    setOutcome(null);
  }, [fingerprint]);
  useEffect(
    () => () => {
      latestRun.current++;
    },
    []
  );
  useEffect(() => {
    setTimeLeft((previous) => {
      const next = { ...previous };
      for (const [id, end] of Object.entries(session.saved.cycleEnds))
        if (
          !editingCycles.current.has(id) &&
          cycleProgress(previous[id] ?? '', tiers.find((tier) => tier.id === id)?.cycleSeconds ?? Infinity).error === null
        )
          next[id] = cycleRemainingText(end, now, powers);
      return JSON.stringify(next) === JSON.stringify(previous) ? previous : next;
    });
  }, [now, session.saved.cycleEnds, powers, tiers]);
  useEffect(() => {
    if (plannerOpen || priorFingerprint.current === fingerprint) return;
    priorFingerprint.current = fingerprint;
    const timer = setTimeout(() => {
      if (lastRequested.current !== fingerprint) calculate(counts.latest.current, true);
    }, CALCULATION_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [fingerprint, plannerOpen]);
  function changeOptions(next: OptionsState) {
    setOptions(next);
    updateSaved((saved) => {
      saved.calculator = next;
    });
  }
  function changeCycle(id: string, text: string) {
    setTimeLeft((previous) => ({ ...previous, [id]: text }));
    const tier = tiers.find((t) => t.id === id);
    if (!tier) return;
    const end = cycleEndInstant(text, Date.now(), tier.cycleSeconds);
    if (end !== undefined)
      updateSaved((saved) => {
        if (end === null) delete saved.cycleEnds[id];
        else saved.cycleEnds[id] = end;
      });
  }

  const disabledKeys = useMemo(() => {
    if (!comradesOnly) {
      return new Set<string>();
    }
    const keep = generatorKey(mission.Condition.ConditionId);
    return new Set([
      ...generators.map((generator) => generatorKey(generator.Id)).filter((key) => key !== keep),
      RESOURCE_KEY,
      PROGRESS_KEY
    ]);
  }, [comradesOnly, generators, mission.Condition.ConditionId]);

  function prepare(
    texts: Readonly<Record<string, string>> = counts.latest.current,
    automatic = false,
    forPlanner = false
  ): CalculationInput | null {
    const read = (key: string) => amountValue(texts[key] ?? '', powers);
    const keys = [
      ...generators.map((generator) => generatorKey(generator.Id)),
      RESOURCE_KEY,
      COMRADES_KEY,
      CPS_KEY,
      ...(isCollect ? [PROGRESS_KEY] : [])
    ];
    const progress = tiers.map((tier, index) => {
      const draft = candidates.includes(index) ? (timeLeft[tier.id] ?? '') : '';
      const end = candidates.includes(index) ? session.saved.cycleEnds[tier.id] : undefined;
      const text = cycleProgress(draft, tier.cycleSeconds).error || end === undefined ? draft : cycleRemainingText(end, Date.now(), powers);
      return cycleProgress(text, tier.cycleSeconds);
    });
    const issues =
      keys.filter((key) => isInvalidAmount(texts[key] ?? '', powers, key === PROGRESS_KEY) && (forPlanner || !disabledKeys.has(key)))
        .length +
      progress.filter((entry) => entry.error !== null).length +
      Object.values(form.Trades.Resource).filter((trade) => trade?.IsInvalid).length;
    if (issues > 0) {
      if (!automatic) setOutcome({ kind: 'fix', issues });
      return null;
    }
    // A trade mission works towards the resource its remaining trades cost; past the last trade level it cannot finish.
    if (isTrade && !tradeState.costs) {
      setOutcome(tradeState.invalid ? { kind: 'fix', issues: 1 } : { kind: 'tradeLimit' });
      return null;
    }

    const missionCounts: MissionCounts = {
      generators: tiers.map((tier) => read(generatorKey(tier.id)) || 0),
      resource: read(RESOURCE_KEY) || 0,
      earned: isCollect ? read(PROGRESS_KEY) || 0 : 0,
      comrades: read(COMRADES_KEY) || 0,
      comradesPerSecond: read(CPS_KEY) || 0,
      tradeTotal: isTrade ? (tradeState.costs?.total ?? null) : null
    };
    const calculationOptions: CalculationOptions = {
      mode: options.mode,
      autobuy: forPlanner || (online && options.autobuy),
      comradesOnly: forPlanner ? false : comradesOnly,
      progress: progress.map((entry) => entry.progress)
    };
    const input = buildCalculation(ctx, mission, resourceId, industryId, missionCounts, form, calculationOptions);
    if (!input) {
      setOutcome({ kind: 'unsupported' });
      return null;
    }
    return input;
  }

  function calculate(texts: Readonly<Record<string, string>> = counts.latest.current, automatic = false) {
    if (plannerOpen) {
      if (!automatic) plannerRef.current?.run();
      return;
    }
    const input = prepare(texts, automatic);
    if (!input) return;
    const run = ++latestRun.current;
    const submittedAt = Date.now();
    lastRequested.current = fingerprint;
    setOutcome({ kind: 'running' });
    requestCalculation(input).then(
      ({ seconds, range }) => {
        if (run !== latestRun.current) {
          return;
        }
        if (!Number.isFinite(seconds)) {
          saveEta(mission.Id, Infinity);
          setOutcome({ kind: 'stuck' });
          return;
        }
        saveEta(mission.Id, seconds, {
          calculatedAt: submittedAt,
          fingerprint,
          low: range && Number.isFinite(range.low) ? range.low : null,
          high: range && Number.isFinite(range.high) ? range.high : null
        });
        setOutcome({ kind: 'done', seconds, range });
      },
      (error: unknown) => {
        if (run === latestRun.current) {
          setOutcome({ kind: 'failed', message: error instanceof Error ? error.message : String(error) });
        }
      }
    );
  }

  useFieldKeyboard(root, {
    powers,
    setField: counts.setText,
    stepTrade: (resourceKey, delta, shown) => void tradeFields.step(resourceKey, delta, shown)
  });

  const comrade = String(resourceName(ctx, 'comrade'));
  const researchersWord = ctx.localization['gachapurchaseconfirmation.content.panel.go_researchers.txt_name'] ?? 'Researchers';
  const tradesWord = upperCaseFirstLetter(ctx.localization['conditionmodel.trade.plural'] ?? 'trades');
  const running = outcome?.kind === 'running';

  return (
    <form
      ref={root}
      noValidate
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!running) {
          calculate();
        }
      }}
    >
      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List aria-label="Calculator sections" className={TAB_LIST}>
          <Tabs.Trigger value="generators" className={TAB_TRIGGER}>
            <img src={assets.iconUrl(`${resourceId}.png`)} alt="" className="size-5 object-contain" />
            Generators
          </Tabs.Trigger>
          <Tabs.Trigger value="researchers" className={TAB_TRIGGER}>
            <img src={assets.active('shared/card.png')} alt="" className="size-5 object-contain" />
            {researchersWord}
          </Tabs.Trigger>
          <Tabs.Trigger value="trades" className={TAB_TRIGGER}>
            <img src={assets.active('shared/comrades_per_second.png')} alt="" className="size-5 object-contain" />
            {tradesWord}
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="generators" className="space-y-2 pt-2">
          {isTrade && <TradeMissionBox mission={mission} fields={tradeFields} />}
          <GeneratorsPanel mission={mission} industryId={industryId} fields={counts} disabled={disabledKeys} />
          <TimeLeftFields
            ctx={ctx}
            tiers={tiers}
            candidates={candidates}
            texts={timeLeft}
            onChange={changeCycle}
            onFocus={(id) => editingCycles.current.add(id)}
            onBlur={(id) => {
              editingCycles.current.delete(id);
              const end = session.saved.cycleEnds[id];
              if (
                end !== undefined &&
                cycleProgress(timeLeft[id] ?? '', tiers.find((tier) => tier.id === id)?.cycleSeconds ?? Infinity).error === null
              )
                setTimeLeft((previous) => ({ ...previous, [id]: cycleRemainingText(end, Date.now(), powers) }));
            }}
          />
        </Tabs.Content>
        <Tabs.Content value="researchers" className="pt-2">
          <ResearcherGrid researchers={researchers} propaganda label={researchersWord} />
        </Tabs.Content>
        <Tabs.Content value="trades" className="pt-2">
          <TradesPanel fields={tradeFields} />
        </Tabs.Content>
      </Tabs.Root>

      <CalculatorOptions
        value={options}
        onChange={changeOptions}
        comradeName={comrade}
        showComradesOnly={isOwn && mission.Condition.ConditionId !== 'comrade'}
        plannerOpen={plannerOpen}
      >
        <PlannerPanel
          ref={plannerRef}
          missionId={mission.Id}
          resourceId={resourceId}
          industryId={industryId}
          fingerprint={fingerprint}
          open={plannerOpen}
          onOpen={setPlannerOpen}
          prepare={() => prepare(counts.latest.current, false, true)}
        />
      </CalculatorOptions>

      {/* The Planner has its own "Run plan" button, with the plan's result under it. */}
      {!plannerOpen && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={running} className={primaryButton}>
            {running ? 'Calculating…' : 'Calculate'}
          </button>
        </div>
      )}

      <RevRushCalculationNote onOpenPlanner={() => setPlannerOpen(true)} />
      <div role="status" aria-live="polite" className="min-h-5 text-sm">
        {/* One answer at a time: the ordinary ETA is kept, but hidden while the Planner is open. */}
        {!plannerOpen && session.saved.results[mission.Id] && (
          <SavedOutcome
            result={session.saved.results[mission.Id]!}
            powers={powers}
            now={now}
            changed={session.saved.results[mission.Id]!.fingerprint !== fingerprint}
            eventEnd={session.mode === 'lte' ? session.lteInfo?.EndTimeMillis : undefined}
          />
        )}
        {outcome && (plannerOpen ? INPUT_PROBLEMS.has(outcome.kind) : !(outcome.kind === 'done' && session.saved.results[mission.Id])) && (
          <OutcomeText outcome={outcome} powers={powers} researchers={researchersWord.toLowerCase()} comrades={comrade.toLowerCase()} />
        )}
      </div>
    </form>
  );
}

function OutcomeText({
  outcome,
  powers,
  researchers,
  comrades
}: {
  outcome: Outcome;
  powers: readonly string[];
  researchers: string;
  comrades: string;
}) {
  switch (outcome.kind) {
    case 'running':
      return <p>Working out the ETA…</p>;
    case 'fix':
      return (
        <p className="text-danger">
          Please fix {formatAmount(outcome.issues, powers)} issue{outcome.issues > 1 ? 's' : ''}, and calculate again.
        </p>
      );
    case 'stuck':
      return (
        <p className="text-danger">
          This mission cannot finish with these inputs. Check your generators, {researchers} and {comrades}.
        </p>
      );
    case 'unsupported':
      return <p className="text-danger">This mission cannot be calculated from here.</p>;
    case 'tradeLimit':
      return <p className="text-danger">These trades would pass the last trade level, so this mission cannot be finished.</p>;
    case 'failed':
      return <p className="text-danger">The calculation failed: {outcome.message}</p>;
    case 'done':
      return (
        <div className="space-y-0.5">
          <p className="text-base font-semibold">ETA: {getEta(outcome.seconds, powers)}</p>
          {outcome.range && getEta(outcome.range.low, powers) !== getEta(outcome.range.high, powers) && (
            <p className="text-muted">
              Likely between {getEta(outcome.range.low, powers)} and {getEta(outcome.range.high, powers)}
            </p>
          )}
        </div>
      );
  }
}

function SavedOutcome({
  result,
  powers,
  now,
  changed,
  eventEnd
}: {
  result: SavedResult;
  powers: readonly string[];
  now: number;
  changed: boolean;
  eventEnd?: number;
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-base font-semibold">ETA: {result.finish <= now ? 'Complete?' : getEta((result.finish - now) / 1000, powers)}</p>
      <p>
        Finishes at {getTimeStampLocaleString(result.finish)}
        {result.finish > now ? `, in ${getEta((result.finish - now) / 1000, powers)}` : ''}
      </p>
      <p className="text-xs text-muted">Calculated {getTimeStampLocaleString(result.calculatedAt)}</p>
      {result.low !== null && result.high !== null && getEta(result.low, powers) !== getEta(result.high, powers) && (
        <p className="text-muted">
          Likely between {getEta(Math.max(0, result.low - (now - result.calculatedAt) / 1000), powers)} and{' '}
          {getEta(Math.max(0, result.high - (now - result.calculatedAt) / 1000), powers)}
        </p>
      )}
      {changed && <p className="text-xs text-muted">Inputs have changed since this calculation.</p>}
      {eventEnd !== undefined && result.finish > eventEnd && <p className="text-xs text-warning">This finish is after the event ends.</p>}
    </div>
  );
}
