import { ChevronDown, ChevronUp } from 'lucide-react';
import { useId } from 'react';
import { upperCaseFirstLetter } from '@/domain/format';
import { resourceName } from '@/domain/gameText';
import { formatAmount } from '@/domain/inputSteps';
import type { Mission } from '@/domain/types';
import { getIndustryTradeBreakdown, tradeInfo, tradeMissionCosts, type TradeMissionCosts } from '@/domain/trades';
import { AmountInput } from '@/features/game/AmountInput';
import { useSession, useTracker } from '@/state/store';
import { inputClass } from '@/ui/inputStyles';
import type { TradeFields } from './useTradeFields';

const groupHeading = 'mb-1 text-xs font-semibold tracking-wide text-muted uppercase';
const fieldLabel = 'mb-0.5 block text-xs text-muted';
const arrowButton =
  'flex size-control shrink-0 items-center justify-center rounded-lg border border-line bg-surface enabled:hover:bg-raised';

/** A trade mission's numbers: trades made since it appeared, the trades made in all, and what is left to pay. */
export interface TradeMissionState {
  /** The next-trade cost field cannot be read, so the trade count is unknown. */
  invalid: boolean;
  costs: TradeMissionCosts | null;
}

/** Works out what a trade mission still needs from the player's trades. Used by the box and by Calculate. */
export function useTradeMissionState(mission: Mission): TradeMissionState {
  const { text: ctx, form, missionProgress } = useSession();
  const resourceId = mission.Condition.ConditionId;
  const row = getIndustryTradeBreakdown(ctx, form).find((candidate) => candidate.resourceId === resourceId);
  if (!row || row.isInvalid) {
    return { invalid: true, costs: null };
  }
  const made = missionProgress[mission.Id] ?? 0;
  return { invalid: false, costs: tradeMissionCosts(tradeInfo(ctx.balance, resourceId), row.count, mission.Condition.Threshold, made) };
}

/**
 * The extra numbers a trade mission needs. Its goal counts trades from when the mission appeared, so the cost
 * depends on the trades made before it too: the box asks for the trades made since the mission appeared (shared
 * with Game View) and the next trade's cost (the same field as the Trades tab), then shows each remaining trade's
 * cost and their total, which the calculator then works towards.
 */
export function TradeMissionBox({ mission, fields }: { mission: Mission; fields: TradeFields }) {
  const { text: ctx, assets, form, missionProgress, title } = useSession();
  const setMissionProgress = useTracker((state) => state.setMissionProgress);
  const id = useId();
  const { powers } = title;
  const resourceId = mission.Condition.ConditionId;
  const resource = String(resourceName(ctx, resourceId));
  const tradesWord = upperCaseFirstLetter(ctx.localization['conditionmodel.trade.plural'] ?? 'trades');
  const tradeWord = ctx.localization['conditionmodel.trade.singular'] ?? 'trade';
  const row = getIndustryTradeBreakdown(ctx, form).find((candidate) => candidate.resourceId === resourceId);
  const state = useTradeMissionState(mission);
  const shownCost = row ? fields.shown(resourceId, row.nextCost, row.isInvalid ? NaN : row.count) : '';

  let summary: string;
  if (state.invalid) {
    summary = `Fix the next ${tradeWord} cost to see what is left.`;
  } else if (!state.costs) {
    summary = `These ${tradesWord.toLowerCase()} would pass the last ${tradeWord} level, so this mission cannot be finished.`;
  } else if (state.costs.left === 0) {
    summary = `No ${tradesWord.toLowerCase()} left: this mission is done.`;
  } else {
    const each = state.costs.costs.map((cost) => formatAmount(cost, powers)).join(', then ');
    summary = `${state.costs.left} left, costing ${each}: ${formatAmount(state.costs.total, powers)} ${resource} in all.`;
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-1.5">
      <h4 id={`${id}-heading`} className={groupHeading}>
        {tradesWord}
      </h4>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-made`} className={fieldLabel}>
            {tradesWord} made since the mission appeared
          </label>
          <div className="flex items-center gap-1.5">
            <img src={assets.active('shared/comrades_per_second.png')} alt="" className="size-6 shrink-0 object-contain" />
            <AmountInput
              id={`${id}-made`}
              label={`${tradesWord} made since the mission appeared`}
              powers={powers}
              value={missionProgress[mission.Id] ?? 0}
              onValue={(value) => setMissionProgress(mission.Id, value)}
              className="w-full flex-1"
            />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-cost`} className={fieldLabel}>
            Next {tradeWord} cost
          </label>
          <div className="flex items-center gap-1.5">
            <img src={assets.iconUrl(`${resourceId}.png`)} alt="" className="size-6 shrink-0 object-contain" />
            <input
              id={`${id}-cost`}
              type="text"
              inputMode="text"
              autoComplete="off"
              aria-invalid={row?.isInvalid ? true : undefined}
              value={shownCost}
              data-field="tradeCost"
              data-field-key={resourceId}
              onChange={(event) => fields.type(resourceId, event.target.value)}
              onBlur={() => fields.finish(resourceId)}
              className={`${inputClass} w-full flex-1`}
            />
            <button type="button" tabIndex={-1} aria-label={`Increase ${resource} ${tradesWord.toLowerCase()}`} onClick={() => fields.step(resourceId, 1, shownCost)} className={arrowButton}>
              <ChevronUp aria-hidden size={16} className="text-success" />
            </button>
            <button type="button" tabIndex={-1} aria-label={`Decrease ${resource} ${tradesWord.toLowerCase()}`} onClick={() => fields.step(resourceId, -1, shownCost)} className={arrowButton}>
              <ChevronDown aria-hidden size={16} className="text-danger" />
            </button>
          </div>
        </div>
      </div>
      <p data-testid="trade-summary" className={`text-sm ${state.invalid || !state.costs ? 'text-danger' : 'text-muted'}`}>
        {summary}
      </p>
    </section>
  );
}
