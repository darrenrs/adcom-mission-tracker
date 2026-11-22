import { describe, expect, it } from 'vitest';
import {
  bigNum,
  fromBigNum,
  getEta,
  getMissionEtaString,
  ordinalConversion,
  parseLocaleNumber,
  percentageConversion,
  shortBigNum
} from '@/domain/format';
import { stepDirection } from '@/domain/inputSteps';
import { TITLES } from '@/domain/titles';

for (const title of Object.values(TITLES)) {
  describe(title.key, () => {
    it.each([
      [0, '0'],
      [999999, '999,999'],
      [1e6, '1 M'],
      [1.25e12, '1.25 T'],
      [1e21, '1 CC']
    ] as const)('formats %s', (value, expected) => {
      expect(bigNum(value, title.powers, 1e6, 100, 'en-US')).toBe(expected);
    });
    it.each([
      ['1.1 AA', 1.1e15],
      ['16.1 K', 16100],
      ['2.35 AA', 2.35e15],
      ['-5 K', -5000]
    ] as const)('reads %s exactly', (text, expected) => {
      expect(fromBigNum(text, title.powers, 'en-US')).toBe(expected);
    });
    it.each([
      [0, 'Instant'],
      [0.25, '1/4s'],
      [0.75, '1s'],
      [60, '1m 00s'],
      [3661, '1h 01m 01s'],
      [86400, '1d 00h 00m 00s']
    ] as const)('formats %s seconds', (seconds, expected) => {
      expect(getEta(seconds, title.powers)).toBe(expected);
    });
    it('keeps invalid parsing and elapsed ETA semantics', () => {
      expect(fromBigNum('', title.powers)).toBe('');
      expect(fromBigNum('nonsense', title.powers)).toBeNaN();
      expect(fromBigNum(null, title.powers)).toBeNaN();
      expect(getMissionEtaString(1000, title.powers, 1000)).toBe('Complete?');
      expect(shortBigNum(1234567, title.powers)).toBe('1.23 M');
    });
  });
}
it.each([
  ['de-DE', '1.234,5'],
  ['en-US', '1,234.5'],
  ['fr-FR', '1\u202f234,5']
] as const)('reads locale %s', (locale, text) => expect(parseLocaleNumber(text, locale)).toBe(1234.5));
it.each([
  [1, '1st'],
  [2, '2nd'],
  [3, '3rd'],
  [11, '11th'],
  [12, '12th'],
  [13, '13th'],
  [21, '21st'],
  [111, '111st']
] as const)('retains ordinal %s', (n, text) => expect(ordinalConversion(n)).toBe(text));
it('converts percentages', () => expect(percentageConversion(0.256)).toBe('26%'));
it('only responds to unmodified vertical arrows', () => {
  expect(stepDirection({ key: 'ArrowUp', ctrlKey: false, shiftKey: false, altKey: false })).toBe(1);
  expect(stepDirection({ key: 'ArrowDown', ctrlKey: false, shiftKey: false, altKey: false })).toBe(-1);
  for (const key of ['Enter', 'Tab', 'a']) expect(stepDirection({ key, ctrlKey: false, shiftKey: false, altKey: false })).toBe(0);
  for (const mod of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey'])
    expect(stepDirection({ key: 'ArrowUp', ctrlKey: false, shiftKey: false, altKey: false, [mod]: true })).toBe(0);
});
