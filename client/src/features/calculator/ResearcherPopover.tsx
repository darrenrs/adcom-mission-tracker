import * as Popover from '@radix-ui/react-popover';
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { researcherName } from '@/domain/gameText';
import { firstGuaranteedText } from '@/domain/researcherInfo';
import { researcherDetails } from '@/domain/researchers';
import type { Researcher } from '@/domain/types';
import { useSession } from '@/state/store';

interface Props {
  researcher: Researcher;
  /** What the button shows, such as the portrait. */
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** The button's accessible name; "Details for <name>" by default. */
  label?: string;
  /** Leave the button out of the Tab order, as the researcher cards' helper buttons are. */
  skipTab?: boolean;
  testId?: string;
}

/**
 * A researcher's details in a small popover: name, unlock rank, the first guaranteed copies and the quote. The portrait
 * on researcher cards opens it, and so do researcher rewards on the mission page and the Reference tab.
 */
export function ResearcherPopover({ researcher, children, className = '', style, label, skipTab = false, testId }: Props) {
  const { text: ctx, abGroups } = useSession();
  const name = researcherName(ctx, researcher);
  const details = useMemo(() => researcherDetails(ctx, researcher, abGroups), [ctx, researcher, abGroups]);
  const guaranteed = firstGuaranteedText(ctx, details.firstGuaranteed, abGroups);
  const quote = ctx.title.isAges ? undefined : ctx.localization[`researcher.${researcher.Id}.flavor`];

  return (
    <Popover.Root>
      <Popover.Trigger tabIndex={skipTab ? -1 : undefined} aria-label={label ?? `Details for ${name}`} data-testid={testId} className={className} style={style}>
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={4}
          collisionPadding={8}
          aria-label={`${name} details`}
          className="z-40 max-w-xs space-y-1 rounded-lg border border-line bg-surface p-3 text-sm shadow-lg"
        >
          <p className="font-semibold">{name}</p>
          <p>Unlocks at Rank {details.unlockRank}</p>
          {guaranteed && <p>{guaranteed}</p>}
          {quote && <p className="text-muted italic">&ldquo;{quote}&rdquo;</p>}
          <Popover.Arrow className="fill-surface" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The researcher with this id, or undefined when the balance has none. */
export function findResearcher(researchers: readonly Researcher[] | undefined, id: string): Researcher | undefined {
  return (researchers ?? []).find((candidate) => candidate.Id === id);
}
