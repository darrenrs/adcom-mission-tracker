import { Gift } from 'lucide-react';
import { hasCalculator, type missionRewardIcon } from '@/domain/missionView';
import type { BoardMission } from '@/domain/missions';
import { sourceHubKind } from '@/domain/missionSources';
import { navigate } from '@/state/navigation';
import { CalculatorBadge } from './CalculatorBadge';

interface Props {
  mission: BoardMission;
  /** The mission's text, for the button's label. */
  name: string;
  reward: ReturnType<typeof missionRewardIcon>;
  className: string;
}

/**
 * The capsule beside a mission. It opens the mission page, with the calculator when the mission has one, or the list
 * of card or science sources for Collect Cards and Collect Science. Both get the calculator badge.
 */
export function RewardButton({ mission, name, reward, className }: Props) {
  const calculator = hasCalculator(mission);
  const sources = !calculator && sourceHubKind(mission) !== null;
  const extra = calculator ? 'calculator' : sources ? 'sources' : null;

  return (
    <button
      type="button"
      onClick={() => navigate({ mission: mission.Id })}
      aria-label={`${extra ? `Reward and ${extra}` : 'Reward'} for ${name}${reward.scripted ? ' (scripted reward)' : ''}`}
      title={extra ? `Open ${extra} and reward` : 'Open reward'}
      className={className}
    >
      <span className="relative">
        {reward.url ? (
          <img
            src={reward.url}
            alt=""
            width={32}
            height={32}
            loading="lazy"
            decoding="async"
            className={`size-8 object-contain ${reward.scripted ? 'rounded-full ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''}`}
          />
        ) : (
          <Gift aria-hidden size={24} />
        )}
        {extra && <CalculatorBadge />}
      </span>
    </button>
  );
}
