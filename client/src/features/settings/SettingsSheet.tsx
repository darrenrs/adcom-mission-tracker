import { navigate } from '@/state/navigation';
import { SaveControls } from './SaveControls';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { formatAmount } from '@/domain/inputSteps';
import { getBasicLteName } from '@/domain/schedule';
import { TITLES } from '@/domain/titles';
import { useSession, useTracker, type ThemeSetting } from '@/state/store';

const quietButton = 'min-h-control rounded-lg border border-line px-4 text-sm font-medium hover:bg-raised';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

interface SegmentedProps<T extends string> {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange(value: T): void;
}

/** Radio buttons that look like a segmented control, so arrow keys and screen readers work natively. */
function Segmented<T extends string>({ legend, value, options, onChange }: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-lg bg-raised p-1">
        {options.map((option) => (
          <label key={option.value} className="relative">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-control cursor-pointer items-center justify-center rounded-md px-3 text-sm font-medium text-muted peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const THEMES: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'ingame', label: 'In-Game' }
];

type Armed = 'mode' | 'all' | null;

const dangerButton = 'min-h-control flex-1 rounded-lg border border-danger bg-danger-soft px-3 text-sm font-medium text-danger';

function SettingsBody({ onClose }: { onClose: () => void }) {
  const session = useSession();
  const settings = useTracker((state) => state.settings);
  const setTheme = useTracker((state) => state.setTheme);
  const resetMode = useTracker((state) => state.resetMode);
  const resetAll = useTracker((state) => state.resetAll);
  const [armed, setArmed] = useState<Armed>(null);
  const { mode, lteInfo, title } = session;

  const modeName = mode === 'evergreen' ? getBasicLteName('main', title) : `${getBasicLteName(lteInfo?.ThemeId ?? 'main', title)} event`;
  const confirm =
    armed === 'mode' ? { label: `Yes, reset ${modeName} data`, run: resetMode } : { label: 'Yes, reset all tracker data', run: resetAll };

  return (
    <div className="space-y-4">
      <Group title="Help">
        <button
          type="button"
          className={quietButton}
          onClick={() => {
            onClose();
            navigate({ view: 'help', mission: null });
          }}
        >
          Help
        </button>
      </Group>

      <Group title="Theme">
        <Segmented legend="Theme" value={settings.theme} options={THEMES} onChange={setTheme} />
      </Group>

      <Group title="Save Management">
        <SaveControls />
        <div className="flex flex-wrap gap-2" data-testid="reset-row">
          <button type="button" onClick={() => setArmed('mode')} className={dangerButton}>
            Reset {modeName} data
          </button>
          <button type="button" onClick={() => setArmed('all')} className={dangerButton}>
            Reset all tracker data
          </button>
        </div>
        {armed ? (
          <div className="space-y-2 rounded-lg border border-line bg-canvas p-3">
            <p className="text-sm">
              {armed === 'mode' ? (
                <strong>{modeName} data</strong>
              ) : (
                <>
                  <strong>All tracker data</strong> for both games. Other idlegametools.com tools are not affected.
                </>
              )}{' '}
              Once you delete data, it cannot be restored.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  confirm.run();
                  onClose();
                }}
                className="min-h-control rounded-lg bg-danger px-4 text-sm font-medium text-white dark:text-black"
              >
                {confirm.label}
              </button>
              <button type="button" onClick={() => setArmed(null)} className={quietButton}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Please exercise caution here. Once you delete data, it cannot be restored.</p>
        )}
      </Group>

      <About />
      <Debug />
    </div>
  );
}

function About() {
  return (
    <Group title="About">
      <p className="flex flex-wrap gap-x-2 text-sm">
        <a className="underline" href="https://github.com/darrenrs/adcom-mission-tracker">
          GitHub
        </a>
        <span aria-hidden>·</span>
        <a className="underline" href="https://idlegametools.com/privacy#adcom-mission-tracker">
          Privacy
        </a>
        <span aria-hidden>·</span>
        <a className="underline" href="https://idlegametools.com/terms">
          Terms
        </a>
      </p>
      <p className="text-sm text-muted">
        © 2026{' '}
        <a className="underline" href="https://idlegametools.com">
          Idle Game Tools
        </a>
      </p>
    </Group>
  );
}

function entries(count: number): string {
  return `${formatAmount(count, TITLES.adcom.powers)} ${count === 1 ? 'entry' : 'entries'}`;
}

function Debug() {
  const session = useSession();
  const leaderboardStatus = useTracker((state) => state.leaderboardStatus);
  const leaderboardCount = useTracker((state) => state.leaderboardEvents?.length ?? 0);
  const [build, setBuild] = useState('');

  useEffect(() => {
    let active = true;
    fetch('api/build')
      .then((response) => (response.ok ? response.text() : ''))
      .then((text) => active && setBuild(text.trim().slice(0, 7)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const { title, rushAvailable, rushFetchedAt, rushes } = session;
  const powers = title.powers;
  const leaderboard =
    leaderboardStatus === 'connected'
      ? `Connected, ${formatAmount(leaderboardCount, powers)} ${leaderboardCount === 1 ? 'event' : 'events'}`
      : leaderboardStatus === 'unavailable'
        ? 'Not available'
        : leaderboardStatus === 'none'
          ? 'Not used in this game'
          : 'Checking…';
  const rush = title.isAges
    ? 'Not used in this game'
    : rushAvailable
      ? `Available, ${entries(rushes.length)}`
      : rushFetchedAt
        ? 'Not available'
        : 'Checking…';

  return (
    <Group title="Debug">
      <ul className="space-y-0.5 text-xs text-muted">
        <li>
          Title: {title.titleId}@{session.data.dataVersion ?? 'unknown'}
        </li>
        <li>Leaderboard: {leaderboard}</li>
        <li>RevRush: {rush}</li>
        <li>Build: {build || 'unknown'}</li>
      </ul>
    </Group>
  );
}

/** Settings as a side sheet: from the bottom on phones, from the right on larger screens. */
export function SettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-2xl border-t border-line bg-surface shadow-xl transition-transform duration-200 starting:translate-y-full sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-96 sm:rounded-none sm:border-t-0 sm:border-l sm:starting:translate-x-full sm:starting:translate-y-0">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
            <Dialog.Title className="text-base font-semibold">Settings</Dialog.Title>
            <Dialog.Close
              aria-label="Close settings"
              className="flex size-control items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink"
            >
              <X aria-hidden size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Help, theme, save management, links and debug details.</Dialog.Description>
          <div className="overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SettingsBody onClose={() => onOpenChange(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
