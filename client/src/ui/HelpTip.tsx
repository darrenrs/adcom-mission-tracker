import * as Popover from '@radix-ui/react-popover';
import { CircleHelp } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate } from '@/state/navigation';

const content = 'z-40 max-w-xs rounded-lg border border-line bg-surface p-3 text-sm shadow-lg';

/**
 * A "?" beside a heading that shows its explanation in a small popover, so the text costs no space until wanted.
 * Every popover ends with "More help…", which opens the Help page at `topic` (a Help topic id), or at its top.
 * Tab skips it, so moving between fields stays quick.
 */
export function HelpTip({ label, topic, children }: { label: string; topic?: string; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        tabIndex={-1}
        aria-label={`Help: ${label}`}
        className="inline-flex size-control shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink data-[state=open]:text-ink"
      >
        <CircleHelp aria-hidden size={16} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={4} collisionPadding={8} className={content}>
          <div className="space-y-2">
            {children}
            <p>
              <Popover.Close asChild>
                <button
                  type="button"
                  data-testid="more-help"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                  onClick={() => navigate({ view: 'help', mission: null, tab: null, topic: topic ?? null })}
                >
                  More help…
                </button>
              </Popover.Close>
            </p>
          </div>
          <Popover.Arrow className="fill-surface" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
