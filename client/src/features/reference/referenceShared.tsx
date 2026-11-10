import type { ReactNode } from 'react';
import { resourceName } from '@/domain/gameText';
import type { Session } from '@/state/store';

export const box = 'rounded-xl border border-line bg-surface';
export const sectionHeading = 'text-base font-semibold';
export const tableClass = 'w-full text-sm';
export const headRow = 'h-10 text-left text-xs text-muted uppercase';
export const headCell = 'px-2 font-medium whitespace-nowrap';
export const bodyRow = 'border-t border-line align-top';
export const bodyCell = 'px-2 py-1.5';

/** A duration in its largest units, leaving out empty ones: 4h, 1h 30m, 2d 6h. */
export function shortDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0s';
  }
  const parts: string[] = [];
  let left = Math.round(seconds);
  for (const [unit, size] of [['d', 86_400], ['h', 3600], ['m', 60], ['s', 1]] as const) {
    const amount = Math.floor(left / size);
    left -= amount * size;
    if (amount > 0) {
      parts.push(`${amount}${unit}`);
    }
  }
  return parts.join(' ');
}

/** The science of the mode on display: scientists in Motherland, dark science in events. */
export function scienceOf(session: Session): { name: string; iconUrl: string } {
  const { text: ctx, assets, mode } = session;
  return {
    name: String(resourceName(ctx, mode === 'evergreen' ? 'scientist' : 'darkscience') ?? 'Science'),
    iconUrl: assets.active(mode === 'evergreen' ? 'main/darkscience.png' : 'event/darkscience.png')
  };
}

/** A small icon before a label, as the tables show their sources and rewards. */
export function IconLabel({ src, children, className = '' }: { src: string | null; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {src && <img src={src} alt="" width={20} height={20} loading="lazy" className="size-5 shrink-0 object-contain" />}
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/** A rank chooser for the tables that change by rank. */
export function RankSelect({ id, rank, ranks, onChange }: { id: string; rank: number; ranks: number; onChange(rank: number): void }) {
  return (
    <label htmlFor={id} className="inline-flex items-center gap-2 text-sm">
      <span className="text-muted">Rank</span>
      <select
        id={id}
        value={rank}
        onChange={(event) => onChange(Number(event.target.value))}
        className="field h-control rounded-lg border border-line bg-canvas text-sm tabular-nums"
      >
        {Array.from({ length: ranks }, (_, index) => index + 1).map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  );
}
