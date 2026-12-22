import { daysUntil } from './days-until';

describe('daysUntil', () => {
  const lateEvening = new Date(2026, 11, 31, 23, 30);

  it.each([['2026-12-31', 0], ['2027-01-01', 1], ['2027-01-11', 11], ['2026-12-30', -1]])('%s is %i days away', (date, days) => {
    expect(daysUntil(date, lateEvening)).toBe(days);
  });
});
