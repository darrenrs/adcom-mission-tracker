import { getPropagandaBoost } from '@/domain/researchers';
import { formatAmount } from '@/domain/inputSteps';
import { propagandaPower } from '@/engine/model';
import { InfoPopover } from '@/ui/InfoPopover';
import { AmountInput } from '@/features/game/AmountInput';
import { useSession, useTracker } from '@/state/store';
import { useResearcherActions } from './useResearcherActions';

/** The propaganda boost, which is not a researcher but is handled like one: on or off. */
export function PropagandaCard() {
  const { text: ctx, assets, form } = useSession();
  const { setPropaganda } = useResearcherActions();
  const updateForm = useTracker((state) => state.updateForm);
  const boost = getPropagandaBoost(ctx, assets);
  if (!boost) {
    return null;
  }
  const on = Boolean(form.ResearcherLevels['PropagandaBoost']);

  // Laid out like a researcher card: the same portrait box (4:5, same size), with the boost art (about 8:7) drawn at
  // its own shape inside rather than stretched; the name, the effect and the switch beside it.
  return (
    <li className="flex min-w-0 items-stretch gap-2 rounded-xl border-2 border-line bg-surface p-1">
      <div
        data-testid="propaganda-portrait"
        className="relative flex aspect-[4/5] w-[5.6rem] shrink-0 items-center justify-center self-start overflow-hidden rounded-lg bg-raised pointer-fine:w-[4.8rem]"
      >
        <img src={on ? boost.onIconUrl : boost.offIconUrl} alt="" loading="lazy" className="max-h-full w-full object-contain" />
        <img
          src={boost.targetIconUrl}
          alt=""
          loading="lazy"
          className="absolute top-0 right-0 size-5 rounded-bl-md bg-black/50 object-contain p-px"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
        <div className="flex items-center gap-1">
          <p className="text-sm leading-tight font-medium break-words" title={boost.name}>
            {boost.name}
          </p>
          <InfoPopover label="Custom propaganda multiplier">
            <label className="grid gap-1">
              Custom propaganda multiplier
              <AmountInput
                label="Custom propaganda multiplier"
                powers={ctx.title.powers}
                value={typeof form.Config.PropagandaMultiplier === 'number' ? form.Config.PropagandaMultiplier : 0}
                placeholder={formatAmount(boost.power, ctx.title.powers)}
                onValue={(value) =>
                  updateForm((next) => {
                    if (value > 0) next.Config.PropagandaMultiplier = value;
                    else delete next.Config.PropagandaMultiplier;
                  })
                }
              />
            </label>
            <button
              type="button"
              className="mt-2 min-h-control rounded-lg border border-line px-3"
              onClick={() =>
                updateForm((next) => {
                  delete next.Config.PropagandaMultiplier;
                })
              }
            >
              Use balance value
            </button>
          </InfoPopover>
        </div>
        <p className="flex items-center gap-1 text-xs" data-testid="propaganda-power">
          <img src={assets.active('shared/boost_power.png')} alt="" className="size-4 object-contain" />
          <span>{on ? `x${formatAmount(propagandaPower(ctx.balance, form), ctx.title.powers)}` : 'x1'}</span>
        </p>
        <button
          type="button"
          aria-pressed={on}
          aria-label={`${boost.name}: ${on ? 'on' : 'off'}`}
          onClick={() => setPropaganda(!on)}
          className="mt-auto h-control min-w-24 self-start rounded-lg border border-line px-3 text-sm font-medium aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent enabled:hover:bg-raised"
        >
          {on ? 'Active' : 'Boost'}
        </button>
      </div>
    </li>
  );
}
