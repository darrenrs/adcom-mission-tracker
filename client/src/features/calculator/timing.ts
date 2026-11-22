import { getEta } from '@/domain/format';
import { parseTimeLeft } from './timeLeft';
export const CALCULATION_DEBOUNCE_MS = 600;
export const MAX_DATE = 8.64e15;
export function finishInstant(submittedAt: number, seconds: number): number | null {
  const finish = submittedAt + seconds * 1000;
  return Number.isFinite(seconds) && seconds >= 0 && Number.isFinite(finish) && finish >= 0 && finish <= MAX_DATE ? finish : null;
}
export function cycleEndInstant(text: string, now: number, cycleSeconds: number): number | null | undefined {
  const parsed = parseTimeLeft(text);
  if ('error' in parsed || (parsed.seconds !== null && (!Number.isFinite(parsed.seconds) || parsed.seconds > cycleSeconds)))
    return undefined;
  return parsed.seconds === null ? null : (finishInstant(now, parsed.seconds) ?? undefined);
}
export function cycleRemainingText(end: number | undefined, now: number, powers: readonly string[]): string {
  return end !== undefined && end > now ? getEta(Math.ceil((end - now) / 1000), powers) : '';
}
/** Stable value fingerprint, excluding audit timestamps, so formatting/order does not invalidate a result. */
export function calculatorFingerprint(value: unknown): string {
  const canonical = (x: unknown): unknown =>
    Array.isArray(x)
      ? x.map(canonical)
      : x && typeof x === 'object'
        ? Object.fromEntries(
            Object.entries(x)
              .filter(([key]) => key !== 'TimeStamp')
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([key, v]) => [key, canonical(v)])
          )
        : x;
  return JSON.stringify(canonical(value));
}
