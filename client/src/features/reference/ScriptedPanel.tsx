import * as Tabs from '@radix-ui/react-tabs';
import { useMemo } from 'react';
import { capsuleName } from '@/domain/capsules';
import { describeMission, researcherName, resourceName } from '@/domain/gameText';
import { formatAmount } from '@/domain/inputSteps';
import { missionIconUrl } from '@/domain/missionView';
import { scriptedByResearcher, scriptedSources, type ScriptedSource } from '@/domain/reference';
import type { GachaScript } from '@/domain/types';
import { useSession } from '@/state/store';
import { bodyCell, bodyRow, box, headCell, headRow, IconLabel, scienceOf, tableClass } from './referenceShared';

const VIEW_TRIGGER =
  'min-h-control rounded-lg px-3 text-sm font-medium text-muted hover:text-ink data-[state=active]:bg-raised data-[state=active]:text-ink';

/** Where a scripted capsule comes from, as a label with its icon. */
function SourceLabel({ source }: { source: ScriptedSource }) {
  const { text: ctx, assets } = useSession();
  const capsuleIcon = assets.active(`shared/gacha/${source.script.MimicGachaId}.png`);
  switch (source.kind) {
    case 'free':
      return <IconLabel src={capsuleIcon}>First free capsule</IconLabel>;
    case 'rank':
      return <IconLabel src={capsuleIcon}>Completing Rank {source.rank}</IconLabel>;
    case 'mission': {
      const description = describeMission(ctx, source.mission);
      return <IconLabel src={missionIconUrl(description, assets)}>{description.text}</IconLabel>;
    }
  }
}

/** A scripted capsule's fixed contents: science, gold and trophies, then each guaranteed researcher. */
function ScriptRewards({ script }: { script: GachaScript }) {
  const session = useSession();
  const { text: ctx, assets, title } = session;
  const science = scienceOf(session);
  const lines: { key: string; icon: string; text: string }[] = [];
  if (script.Science) {
    lines.push({ key: 'science', icon: science.iconUrl, text: `${formatAmount(script.Science, title.powers)}x ${science.name}` });
  }
  if (script.Gold) {
    lines.push({ key: 'gold', icon: assets.active('shared/gold.png'), text: `${formatAmount(script.Gold, title.powers)}x ${String(resourceName(ctx, 'gold') ?? 'Gold')}` });
  }
  if (script.Trophy) {
    lines.push({ key: 'trophy', icon: assets.active('shared/trophy.png'), text: `${formatAmount(script.Trophy, title.powers)}x ${String(resourceName(ctx, 'trophy') ?? 'Trophies')}` });
  }
  for (const card of script.Card) {
    lines.push({ key: card.Id, icon: assets.iconUrl(`${card.Id}.png`), text: `${formatAmount(card.Value, title.powers)}x ${researcherName(ctx, card.Id)}` });
  }
  return (
    <ul className="space-y-0.5">
      {lines.map((line) => (
        <li key={line.key}>
          <IconLabel src={line.icon}>{line.text}</IconLabel>
        </li>
      ))}
    </ul>
  );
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
                  <span className="mt-0.5 block text-xs text-muted">{capsuleName(ctx, source.script.MimicGachaId)}</span>
                </td>
                {showRank && <td className={`${bodyCell} tabular-nums`}>{source.kind === 'mission' ? (source.rank ?? '—') : ''}</td>}
                <td className={bodyCell}>
                  <ScriptRewards script={source.script} />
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
                  <IconLabel src={assets.iconUrl(`${researcher.Id}.png`)}>{researcherName(ctx, researcher)}</IconLabel>
                </td>
                <td className={bodyCell}>
                  {from.length === 0 ? (
                    <span className="text-muted">No guaranteed copies</span>
                  ) : (
                    <ul className="space-y-0.5">
                      {from.map((source, index) => (
                        <li key={index}>
                          <SourceLabel source={source} />
                          {source.kind === 'mission' && source.rank !== null && <span className="text-muted"> · Rank {source.rank}</span>}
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
