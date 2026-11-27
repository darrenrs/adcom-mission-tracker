import * as Tabs from '@radix-ui/react-tabs';
import { useState } from 'react';
import { TAB_LIST, TAB_TRIGGER } from '@/features/calculator/tabStyles';
import { useSearchParam } from '@/state/navigation';
import { useSession } from '@/state/store';
import { HelpTip } from '@/ui/HelpTip';
import { AirdropsPanel } from './AirdropsPanel';
import { CapsulesPanel } from './CapsulesPanel';
import { OverviewPanel } from './OverviewPanel';
import { ScriptedPanel } from './ScriptedPanel';

const TABS = ['overview', 'airdrops', 'capsules', 'scripted'];

/**
 * Facts about the balance on display: timers and airdrops, airdrop rewards by rank, capsule contents and scripted
 * capsules. The sub-tab layout is provisional (owner, 9 November). `?tab=` picks the sub-tab.
 */
export function ReferencePage() {
  const { assets } = useSession();
  const tabParam = useSearchParam('tab');
  const [tab, setTab] = useState(() => (tabParam && TABS.includes(tabParam) ? tabParam : 'overview'));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        <h1 className="text-lg font-semibold">Reference</h1>
        <HelpTip label="Reference" topic="reference">
          <p>Facts about the event or Motherland on display, read from the game&apos;s data. Capsule contents use the researcher levels you set.</p>
        </HelpTip>
      </div>

      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List aria-label="Reference sections" className={TAB_LIST}>
          <Tabs.Trigger value="overview" className={TAB_TRIGGER}>
            <img src={assets.active('shared/themeicons/main.png')} alt="" className="size-5 object-contain" />
            Overview
          </Tabs.Trigger>
          <Tabs.Trigger value="airdrops" className={TAB_TRIGGER}>
            <img src={assets.iconUrl('comrade.png')} alt="" className="size-5 object-contain" />
            Airdrops
          </Tabs.Trigger>
          <Tabs.Trigger value="capsules" className={TAB_TRIGGER}>
            <img src={assets.active('shared/card.png')} alt="" className="size-5 object-contain" />
            Capsules
          </Tabs.Trigger>
          <Tabs.Trigger value="scripted" className={TAB_TRIGGER}>
            <img src={assets.active('shared/card.png')} alt="" className="size-5 object-contain" />
            Scripted
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="overview" className="pt-2">
          <OverviewPanel />
        </Tabs.Content>
        <Tabs.Content value="airdrops" className="pt-2">
          <AirdropsPanel />
        </Tabs.Content>
        <Tabs.Content value="capsules" className="pt-2">
          <CapsulesPanel />
        </Tabs.Content>
        <Tabs.Content value="scripted" className="pt-2">
          <ScriptedPanel />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
