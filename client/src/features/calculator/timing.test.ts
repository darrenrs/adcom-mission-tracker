import { expect, it } from 'vitest';
import { TITLES } from '@/domain/titles';
import { calculatorFingerprint, cycleEndInstant, cycleRemainingText, finishInstant, MAX_DATE } from './timing';
it('anchors finish times to submission and rejects unrepresentable dates', () => {
  expect(finishInstant(1000, 60)).toBe(61000);
  expect(finishInstant(1000, Infinity)).toBeNull();
  expect(finishInstant(1000, -1)).toBeNull();
  expect(finishInstant(MAX_DATE, 1)).toBeNull();
});
it('stores cycle ends and reconstructs or expires time-left fields', () => {
  expect(cycleEndInstant('2m', 1000, 180)).toBe(121000);
  expect(cycleRemainingText(121000, 61000, TITLES.adcom.powers)).toBe('1m 00s');
  expect(cycleRemainingText(121000, 121000, TITLES.adcom.powers)).toBe('');
  expect(cycleEndInstant('bad', 1000, 180)).toBeUndefined();
  expect(cycleEndInstant('4m', 1000, 180)).toBeUndefined();
  expect(cycleEndInstant('', 1000, 180)).toBeNull();
});
it('compares values without depending on property insertion order or count edit timestamps', () => {
  expect(calculatorFingerprint({ a: 1, b: { TimeStamp: 1, n: 2 } })).toBe(calculatorFingerprint({ b: { n: 2, TimeStamp: 100 }, a: 1 }));
  expect(calculatorFingerprint({ a: 2 })).not.toBe(calculatorFingerprint({ a: 1 }));
});
