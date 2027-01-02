import { daysRemainingUntil } from './days-remaining.util';

describe('daysRemainingUntil', () => {
  it('returns calendar days in the configured time zone', () => {
    const dueDate = new Date('2027-01-05T00:00:00.000Z');
    const now = new Date('2027-01-02T18:30:00.000Z');

    expect(daysRemainingUntil(dueDate, now, 'UTC')).toBe(3);
    expect(daysRemainingUntil(dueDate, now, 'Asia/Kolkata')).toBe(2);
  });

  it('returns 0 on the due date and a negative count after it', () => {
    const dueDate = new Date('2027-01-02T00:00:00.000Z');

    expect(
      daysRemainingUntil(dueDate, new Date('2027-01-02T12:00:00.000Z'), 'UTC'),
    ).toBe(0);
    expect(
      daysRemainingUntil(dueDate, new Date('2027-01-03T00:00:00.000Z'), 'UTC'),
    ).toBe(-1);
  });

  it('returns null for a missing due date', () => {
    expect(daysRemainingUntil(null)).toBeNull();
  });
});
