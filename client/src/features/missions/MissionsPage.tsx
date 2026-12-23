import { useMemo, useState } from 'react';
import { useSession, useTracker } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';
import { Banners } from './Banners';
import { CompleteEarlierDialog } from './CompleteEarlierDialog';
import type { RowShared } from './MissionRow';
import { CompletedSection, CurrentSection, UpcomingSection } from './MissionSections';

export function MissionsPage() {
  const session = useSession();
  const onToggle = useTracker((state) => state.clickMission);
  const onSwitchAb = useTracker((state) => state.switchAbGroup);

  const { text: ctx, assets, etas } = session;
  const [targetId, setTargetId] = useState<string | null>(null);
  const shared = useMemo<RowShared>(
    () => ({ ctx, assets, etas, onToggle, onRequestCompleteBefore: setTargetId, onSwitchAb }),
    [ctx, assets, etas, onToggle, onSwitchAb]
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">
        <h1 className="text-lg font-semibold">Missions</h1>
        <HelpTip label="Missions" topic="missions">
          <p>View every mission in one page. Completing a future mission will retroactively complete all previous missions.</p>
        </HelpTip>
      </div>
      <Banners session={session} />
      <CompletedSection session={session} shared={shared} />
      <CurrentSection session={session} shared={shared} />
      <UpcomingSection session={session} shared={shared} />
      <CompleteEarlierDialog session={session} missionId={targetId} onClose={() => setTargetId(null)} />
    </div>
  );
}
