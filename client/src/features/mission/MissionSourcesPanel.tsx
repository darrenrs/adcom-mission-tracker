import { Layers } from 'lucide-react';
import { useId, useMemo, type ReactNode } from 'react';
import type { AmountRange } from '@/domain/capsules';
import { capsuleName } from '@/domain/capsules';
import { formatAmount, rewardAmountText } from '@/domain/inputSteps';
import { missionSources, type SourceItem } from '@/domain/missionSources';
import type { Mission } from '@/domain/types';
import { AmountInput } from '@/features/game/AmountInput';
import { missionGoal } from '@/features/game/missionProgress';
import { airdropLabel } from '@/features/reference/OverviewPanel';
import { IconLabel, scienceOf, shortDuration } from '@/features/reference/referenceShared';
import { useSession, useTracker } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';

const groupHeading = 'text-sm font-semibold';
const listClass = 'mt-0.5';
const rowClass = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 border-t border-line py-1.5 text-sm first:border-t-0';

/** One source: what gives it on the left, the amount ("{icon} {number}x") on the right. */
function SourceRow({ icon, label, note, amount, each, testId }: { icon: string | null; label: ReactNode; note?: string; amount: ReactNode; each?: string; testId?: string }) {
  return (
    <li className={rowClass} data-source-item={testId}>
      <IconLabel src={icon}>
        {label}
        {note && <span className="text-muted"> · {note}</span>}
      </IconLabel>
      <span className="text-right tabular-nums">
        <span className="font-medium">{amount}</span>
        {each && <span className="block text-xs text-muted">{each}</span>}
      </span>
    </li>
  );
}

function Group({ id, title, help, children }: { id: string; title: string; help?: ReactNode; children: ReactNode }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} data-source-group={id}>
      <h3 id={headingId} className={groupHeading}>
        {title}
      </h3>
      {help && <p className="text-xs text-muted">{help}</p>}
      <ul className={listClass}>{children}</ul>
    </section>
  );
}

/**
 * Where cards or science come from, for Collect Cards and Collect Science missions, in place of the calculator. The
 * owner decided on 9 November against a time estimate: free capsules are not the main source of cards, so an estimate
 * from them would mislead. Each source shows what it gives at the player's current rank, as the Capsules tab does.
 */
export function MissionSourcesPanel({ mission }: { mission: Mission }) {
  const session = useSession();
  const setMissionProgress = useTracker((state) => state.setMissionProgress);
  const { text: ctx, assets, board, form, title, missionProgress, mode } = session;
  const { powers } = title;
  const sources = useMemo(() => missionSources(ctx, board, mission, form.ResearcherLevels), [ctx, board, mission, form.ResearcherLevels]);
  const progressId = useId();
  if (!sources) {
    return null;
  }

  const science = scienceOf(session);
  const kindIcon = sources.kind === 'cards' ? assets.active('shared/card.png') : science.iconUrl;
  // Science has no trailing "x"; cards keep it.
  const kindResource = sources.kind === 'cards' ? 'card' : 'science';
  const kindName = sources.kind === 'cards' ? 'cards' : science.name;
  const number = (value: number) => formatAmount(value, powers);
  const range = (value: AmountRange, times = 1) =>
    value.min === value.max ? number(value.min * times) : `${number(value.min * times)}–${number(value.max * times)}`;
  /** An amount as every reward reads: "{icon} {number}x" (owner, 9 November). */
  const amountOf = (value: AmountRange, times = 1) => (
    <IconLabel src={kindIcon}>{rewardAmountText(range(value, times), kindResource)}</IconLabel>
  );
  const itemLabel = (item: SourceItem) => {
    switch (item.kind) {
      case 'capsule':
        return { icon: assets.active(`shared/gacha/${item.capsuleId}.png`), label: capsuleName(ctx, item.capsuleId) };
      case 'scripted':
        return { icon: assets.active(`shared/gacha/${item.capsuleId}.png`), label: `${capsuleName(ctx, item.capsuleId)} (scripted)` };
      case 'resource':
        return { icon: science.iconUrl, label: science.name };
    }
  };

  const goal = missionGoal(mission);
  const progress = missionProgress[mission.Id] ?? 0;
  const left = Math.max(0, goal - progress);
  const evergreen = mode === 'evergreen';
  const { free } = sources;
  const pass = ctx.localization['supreme.pass'] ?? 'Supreme Pass';

  return (
    <section aria-labelledby="sources-heading" className="space-y-2 rounded-xl border border-line bg-surface p-3 pointer-fine:p-2.5">
      <div className="flex items-center gap-1">
        <h2 id="sources-heading" className="flex items-center gap-2 text-base font-semibold">
          <Layers aria-hidden size={18} className="text-muted" />
          {sources.kind === 'cards' ? 'Where cards come from' : `Where ${science.name} comes from`}
        </h2>
        <HelpTip label="About these sources" topic="capsules">
          <p>
            What each source gives at your current rank, worked out as on the Reference tab&apos;s Capsules table.
            {evergreen && ' Capsules include the capsule boosts at the levels on the Researchers tab.'} There is no time estimate: how fast these
            arrive depends on how you play.
          </p>
        </HelpTip>
      </div>
      <p className="text-sm text-muted">At Rank {sources.rank}.</p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor={progressId} className="text-sm font-medium">
          Progress
        </label>
        <AmountInput
          id={progressId}
          label="Mission progress"
          allowNegative
          powers={powers}
          value={progress}
          onValue={(value) => setMissionProgress(mission.Id, value)}
          className="w-32"
        />
        <span data-testid="sources-progress" className="text-sm text-muted tabular-nums">
          of {number(goal)} · {left > 0 ? `${number(left)} to go` : 'done'}
        </span>
      </div>

      <div className="grid items-start gap-x-6 gap-y-3 lg:grid-cols-2">
        <Group id="missions" title={`Missions left in Rank ${sources.rank}`} help="Their rewards, apart from this mission's own.">
          {sources.missions.length === 0 ? (
            <li className={`${rowClass} text-muted`}>No other mission left in this rank gives {kindName.toLowerCase()}.</li>
          ) : (
            <>
              {sources.missions.map((group) => {
                const { icon, label } = itemLabel(group.item);
                return (
                  <SourceRow
                    key={group.missionIds[0]}
                    testId={group.item.kind === 'resource' ? 'resource' : group.item.kind === 'scripted' ? group.item.scriptId : group.item.capsuleId}
                    icon={icon}
                    label={label}
                    note={group.missionIds.length > 1 ? `${group.missionIds.length} missions` : undefined}
                    amount={amountOf(group.item.amount, group.quantity)}
                    each={group.quantity > 1 ? `${rewardAmountText(range(group.item.amount), kindResource)} each` : undefined}
                  />
                );
              })}
              {sources.missions.length > 1 && (
                <li className={`${rowClass} font-semibold`} data-source-item="total">
                  <span>Total</span>
                  <span className="tabular-nums">{amountOf(sources.missionTotal)}</span>
                </li>
              )}
            </>
          )}
        </Group>

        {sources.rankUp && (
          <Group id="rankup" title="Next rank-up">
            <SourceRow
              testId={sources.rankUp.item.kind === 'scripted' ? sources.rankUp.item.scriptId : 'rankup'}
              {...itemLabel(sources.rankUp.item)}
              note={`Reaching Rank ${sources.rankUp.rank}`}
              amount={amountOf(sources.rankUp.item.amount)}
            />
          </Group>
        )}

        {free.capsules.length > 0 && (
          <Group
            id="free"
            title="Free capsules"
            help={[
              free.secondsBetween !== null && `One every ${shortDuration(free.secondsBetween)}`,
              free.stack !== null && `up to ${free.stack} waiting${free.stackWithPass !== null ? ` (${free.stackWithPass} with ${pass})` : ''}`
            ]
              .filter(Boolean)
              .join(', ')}
          >
            {free.capsules.map(({ item, inCycle }) => (
              <SourceRow
                key={item.capsuleId}
                testId={item.capsuleId}
                {...itemLabel(item)}
                note={`${inCycle} of ${free.cycleLength} in the cycle`}
                amount={amountOf(item.amount)}
              />
            ))}
          </Group>
        )}

        {sources.specOps && (
          <Group id="specops" title="Spec Ops">
            <SourceRow testId="operation" {...itemLabel(sources.specOps)} amount={amountOf(sources.specOps.amount)} />
          </Group>
        )}

        {sources.premium.length > 0 && (
          <Group id="premium" title="Premium capsules">
            {sources.premium.map((item) => (
              <SourceRow key={item.kind === 'capsule' ? item.capsuleId : ''} testId={item.kind === 'capsule' ? item.capsuleId : undefined} {...itemLabel(item)} amount={amountOf(item.amount)} />
            ))}
          </Group>
        )}

        {sources.kind === 'science' && (sources.airdrops.length > 0 || sources.rankAirdropScience !== null) && (
          <Group
            id="airdrops"
            title="Airdrops"
            help={sources.airdropAdSeconds !== null ? `Ads reset every ${shortDuration(sources.airdropAdSeconds)}.` : undefined}
          >
            {sources.airdrops.map((airdrop) => (
              <SourceRow
                key={airdrop.index}
                testId={`airdrop-${airdrop.index}`}
                icon={airdropLabel(session, 'SoftCurrency').iconUrl}
                label={`${science.name} airdrop`}
                note={`${airdrop.adsPerCycle !== null ? `ad, up to ${airdrop.adsPerCycle} per cycle` : 'no ad'} · ${airdrop.weight}% weight`}
                amount={amountOf({ min: airdrop.amount, max: airdrop.amount })}
              />
            ))}
            {sources.rankAirdropScience !== null && (
              <SourceRow
                testId="rank-airdrop"
                icon={science.iconUrl}
                label="The rank's airdrop value"
                note="in the balance; how the game uses it is not confirmed"
                amount={amountOf({ min: sources.rankAirdropScience, max: sources.rankAirdropScience })}
              />
            )}
          </Group>
        )}

        {sources.ad && (
          <Group id="ads" title="Ads">
            <SourceRow
              testId="science-ad"
              icon={science.iconUrl}
              label={`${science.name} ad`}
              note={`${sources.ad.views} per ${sources.ad.resetSeconds !== null ? shortDuration(sources.ad.resetSeconds) : 'reset'}`}
              amount={amountOf({ min: sources.ad.amount, max: sources.ad.amount })}
            />
          </Group>
        )}
      </div>
    </section>
  );
}
