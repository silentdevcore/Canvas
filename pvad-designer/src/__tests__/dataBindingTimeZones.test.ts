import { formatValue, parseDateValue, substitute } from '@/utils/dataBinding';

// Jest runs in one time zone per process: `npm run test:time-zones` repeats this file for UTC, Europe/Berlin,
// America/Los_Angeles and Pacific/Kiritimati (UTC+14).
describe('calendar dates in every time zone', () => {
  it.each([
    ['2026-03-14', 'dd.MM.yyyy', 'de', '14.03.2026'],
    ['2026-03-29', 'dd.MM.yyyy', 'de', '29.03.2026'], // Europe: summer time starts
    ['2026-03-08', 'dd.MM.yyyy', 'en', '08.03.2026'], // US: summer time starts
    ['2026-10-25', 'yyyy-MM-dd', 'de', '2026-10-25'], // Europe: summer time ends
    ['2026-11-01', 'dd.MM.yyyy', 'en', '01.11.2026'], // US: summer time ends
    ['2026-01-01', 'dd.MM.yyyy', 'de', '01.01.2026'],
    ['2026-12-31', 'dd.MM.yyyy', 'de', '31.12.2026'],
  ])('%s with %s stays the same day', (value, pattern, language, expected) => {
    expect(formatValue(value, 'date', pattern, language)).toBe(expected);
  });

  it('keeps the day for the culture format too', () => {
    expect(formatValue('2026-03-14', 'date', undefined, 'de')).toBe('14.03.2026');
    expect(formatValue('2026-03-14', 'date', undefined, 'en')).toBe('03/14/2026');
  });

  it('keeps the local reading of values with a time', () => {
    expect(formatValue('2026-03-14T23:30:00', 'date', 'dd.MM.yyyy HH:mm', 'de')).toBe('14.03.2026 23:30');
    const instant = '2026-03-14T23:30:00Z';
    expect(formatValue(instant, 'date', 'dd.MM.yyyy HH:mm', 'de')).toBe(
      formatValue(new Date(instant), 'date', 'dd.MM.yyyy HH:mm', 'de'));
  });

  it('treats impossible calendar dates as wrong values', () => {
    expect(Number.isNaN(parseDateValue('2026-02-30').getTime())).toBe(true);
    expect(substitute('{{d | date}}', { d: '2026-02-30' }, 'de').wrongType).toEqual(['d']);
    expect(formatValue('2026-02-30', 'date', 'dd.MM.yyyy', 'de')).toBe('2026-02-30');
  });
});
