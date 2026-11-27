import * as Tabs from '@radix-ui/react-tabs';
import { useMemo } from 'react';
import { describeMission, getResearcherBasicDetails, researcherName, researcherRarityName } from '@/domain/gameText';
import { missionIconUrl } from '@/domain/missionView';
import { scriptedByResearcher, scriptedSources, type ScriptedSource } from '@/domain/reference';
import { useSession } from '@/state/store';
import { ResearcherPopover } from '@/features/calculator/ResearcherPopover';
import { ScriptRewardTiles } from '@/features/mission/ScriptRewards';
import { bodyCell, bodyRow, box, headCell, headRow, IconLabel, tableClass } from './referenceShared';

const VIEW_TRIGGER =
  'min-h-control rounded-lg px-3 text-sm font-medium text-muted hover:text-ink data-[state=active]:bg-raised data-[state=active]:text-ink';

/** Where a scripted capsule comes from, as a label with its icon. */
function SourceLabel({ source }: { source: ScriptedSource }) {
  const { text: ctx, assets } = useSession();
  const capsuleIcon = assets.active(`shared/gacha/${source.script.MimicGachaId}.png`);
  switch (source.kind) {
    case 'free':
      return <IconLabel src={capsuleIcon}>First Free Capsule</IconLabel>;
    case 'rank':
      return <IconLabel src={capsuleIcon}>Completing Rank {source.rank}</IconLabel>;
    case 'mission': {
      const description = describeMission(ctx, source.mission);
      return <IconLabel src={missionIconUrl(description, assets)}>{description.text}</IconLabel>;
    }
  }
}

/** The scripted capsules, by where they come from or by researcher (provisional, owner 9 November). */
export function ScriptedPanel() {
  const { text: ctx, assets, abGroups } = useSession();
  const sources = useMemo(() => scriptedSources(ctx, abGroups), [ctx, abGroups]);
  const byResearcher = useMemo(() => scriptedByResearcher(ctx, sources), [ctx, sources]);
  const showRank = sources.some((source) => source.kind === 'mission' && source.rank !== null);

  if (sources.length === 0) {
    return <p className={`p-3 text-sm text-muted ${box}`}>This balance has no scripted capsules.</p>;
  }

  return (
    <Tabs.Root defaultValue="capsules" className="space-y-2">
      <Tabs.List aria-label="Scripted capsules view" className="flex gap-1">
        <Tabs.Trigger value="capsules" className={VIEW_TRIGGER}>
          By capsule
        </Tabs.Trigger>
        <Tabs.Trigger value="researchers" className={VIEW_TRIGGER}>
          By researcher
        </Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="capsules" className={`overflow-x-auto ${box}`}>
        <table className={tableClass} aria-label="Scripted capsules by capsule">
          <thead>
            <tr className={headRow}>
              <th className={headCell}>Source</th>
              {showRank && <th className={headCell}>Rank</th>}
              <th className={headCell}>Rewards</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source, index) => (
              <tr key={index} className={bodyRow}>
                <td className={bodyCell}>
                  <SourceLabel source={source} />
                </td>
                {showRank && <td className={`${bodyCell} tabular-nums`}>{source.kind === 'mission' ? (source.rank ?? '—') : ''}</td>}
                <td className={bodyCell}>
                  <ScriptRewardTiles script={source.script} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tabs.Content>

      <Tabs.Content value="researchers" className={`overflow-x-auto ${box}`}>
        <table className={tableClass} aria-label="Scripted capsules by researcher">
          <thead>
            <tr className={headRow}>
              <th className={headCell}>Researcher</th>
              <th className={headCell}>Guaranteed from</th>
            </tr>
          </thead>
          <tbody>
            {byResearcher.map(({ researcher, sources: from }) => (
              <tr key={researcher.Id} className={bodyRow}>
                <td className={bodyCell}>
                  {/* The portrait at the generator panel's automator size; it opens the researcher popup. */}
                  <ResearcherPopover researcher={researcher} className="flex items-center gap-2 rounded-lg p-1 text-left hover:bg-raised data-[state=open]:bg-raised">
                    <img src={assets.iconUrl(`${researcher.Id}.png`)} alt="" loading="lazy" className="aspect-[3/4] h-20 shrink-0 rounded-lg object-fill" />
                    <span className="text-left">
                      <span className="block font-medium">{researcherName(ctx, researcher)}</span>
                      <span className="block text-xs text-muted" data-testid="scripted-rarity">
                        {researcherRarityName(ctx, researcher)}
                      </span>
                      <span className="block max-w-36 text-xs sm:max-w-56 text-muted" data-testid="scripted-description">
                        {getResearcherBasicDetails(ctx, researcher)}
                      </span>
                    </span>
                  </ResearcherPopover>
                </td>
                <td className={bodyCell}>
                  {from.length === 0 ? (
                    <span className="text-muted">No guaranteed copies</span>
                  ) : (
                    <ul className="space-y-0.5">
                      {from.map((source, index) => (
                        <li key={index} className="flex flex-wrap items-center gap-x-1.5">
                          <SourceLabel source={source} />
                          {source.kind === 'mission' && source.rank !== null && <span className="whitespace-nowrap text-muted">· Rank {source.rank}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tabs.Content>
    </Tabs.Root>
  );
}
