import { useId } from 'react';
import { durationWords, parseTimeLeft } from '@/features/calculator/timeLeft';
import { DURATION_FORMATS } from './config';

interface Props {
  /** The accessible name; also shown above the box unless `hideLabel`. */
  label: string;
  hideLabel?: boolean;
  value: string;
  onChange(text: string): void;
  className: string;
}

/** A length of time, with a line under it that always says how the text was read, or which formats work. */
export function DurationField({ label, hideLabel = false, value, onChange, className }: Props) {
  const id = useId();
  const parsed = parseTimeLeft(value, 'hours');
  const invalid = 'error' in parsed;
  const seconds = 'seconds' in parsed ? parsed.seconds : null;
  return (
    <div className="grid min-w-0 content-start gap-1 text-xs">
      {!hideLabel && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={`${id}-read`}
        placeholder="8h 30m"
        className={className}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-read`} data-testid="duration-read" className={invalid ? 'text-danger' : 'text-muted'}>
        {seconds !== null && Number.isFinite(seconds) ? `= ${durationWords(seconds)}` : `Use ${DURATION_FORMATS}`}
      </p>
    </div>
  );
}
