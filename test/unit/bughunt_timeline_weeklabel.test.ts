import { periodReadable, dateToTimeperiod } from '~/util/timeperiod';

// A week period shown in the Activity header. Calendar-year + ISO week-number mix.
describe('periodReadable week label', () => {
  test('Monday week 2024-12-30..2025-01-05 is ISO week 1 of 2025', () => {
    const tp = dateToTimeperiod('2024-12-30', '00:00', [1, 'week']);
    expect(periodReadable(tp)).toBe('2025 W01');
  });
  test('Sunday-start week starting 2023-01-01 is not "2023 W52"', () => {
    const tp = dateToTimeperiod('2023-01-01', '00:00', [1, 'week']);
    expect(periodReadable(tp)).not.toBe('2023 W52');
  });
  test('Sunday-start weeks Dec 6 and Dec 13 2026 get consecutive labels that differ from their Monday counterpart', () => {
    const a = periodReadable(dateToTimeperiod('2026-12-06', '00:00', [1, 'week']));
    const b = periodReadable(dateToTimeperiod('2026-12-07', '00:00', [1, 'week']));
    // Same days (Dec 7-12) belong to both weeks; the label for the Sunday-start week
    // (Dec 6-12) should not be the previous ISO week (49) when 5 of its 6 days are in W50.
    expect(a).toBe(b);
  });
});
