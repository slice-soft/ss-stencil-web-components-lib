import {
  addDays,
  addMonths,
  clamp,
  compare,
  daysInMonth,
  firstDayOfWeek,
  formatDate,
  formatNumeric,
  monthGrid,
  numericOrder,
  parseIso,
  parseIsoMonth,
  parseRange,
  parseTyped,
  placeholderFor,
  toIso,
  toIsoMonth,
  weekday,
} from './date';

const d = (year: number, month: number, day: number) => ({ year, month, day });
const iso = (date: ReturnType<typeof parseIso>) => (date ? toIso(date) : null);

describe('parseIso and toIso', () => {
  it('reads a real date and prints it back', () => {
    expect(parseIso('2024-02-29')).toEqual(d(2024, 2, 29));
    expect(toIso(d(2026, 4, 3))).toBe('2026-04-03');
    expect(toIso(d(987, 1, 9))).toBe('0987-01-09');
  });

  it.each(['2026-02-29', '2026-13-01', '2026-00-10', '2026-1-01', '2026-01-32', '', 'today', '2026-01-01T00:00'])('rejects %s', text => {
    expect(parseIso(text)).toBeNull();
  });

  it('rejects nothing at all', () => {
    expect(parseIso(undefined)).toBeNull();
    expect(parseIso(null)).toBeNull();
  });

  it('reads and prints a month', () => {
    expect(parseIsoMonth('2026-12')).toEqual({ year: 2026, month: 12 });
    expect(parseIsoMonth('2026-13')).toBeNull();
    expect(toIsoMonth({ year: 2027, month: 1 })).toBe('2027-01');
  });
});

describe('arithmetic', () => {
  it('compares by year, then month, then day', () => {
    expect(compare(d(2026, 1, 31), d(2026, 2, 1))).toBeLessThan(0);
    expect(compare(d(2027, 1, 1), d(2026, 12, 31))).toBeGreaterThan(0);
    expect(compare(d(2026, 5, 5), d(2026, 5, 5))).toBe(0);
  });

  it('adds days across months and years', () => {
    expect(addDays(d(2026, 12, 31), 1)).toEqual(d(2027, 1, 1));
    expect(addDays(d(2026, 3, 1), -1)).toEqual(d(2026, 2, 28));
    expect(addDays(d(2024, 2, 28), 1)).toEqual(d(2024, 2, 29));
    expect(addDays(d(2026, 12, 1), -7)).toEqual(d(2026, 11, 24));
  });

  it('adds months and clamps the day to the month', () => {
    expect(addMonths(d(2026, 1, 31), 1)).toEqual(d(2026, 2, 28));
    expect(addMonths(d(2024, 1, 31), 1)).toEqual(d(2024, 2, 29));
    expect(addMonths(d(2026, 3, 31), -1)).toEqual(d(2026, 2, 28));
    expect(addMonths(d(2026, 12, 15), 1)).toEqual(d(2027, 1, 15));
    expect(addMonths(d(2024, 2, 29), 12)).toEqual(d(2025, 2, 28));
    expect(addMonths(d(2026, 1, 15), -13)).toEqual(d(2024, 12, 15));
  });

  it('knows the length of every month, leap years included', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('names the weekday with 0 for Sunday', () => {
    expect(weekday(d(2026, 12, 1))).toBe(2);
    expect(weekday(d(2026, 12, 6))).toBe(0);
  });

  it('clamps into a range that may be open on either side', () => {
    expect(clamp(d(2026, 1, 1), d(2026, 2, 1), null)).toEqual(d(2026, 2, 1));
    expect(clamp(d(2026, 3, 1), null, d(2026, 2, 1))).toEqual(d(2026, 2, 1));
    expect(clamp(d(2026, 2, 10), d(2026, 2, 1), d(2026, 2, 28))).toEqual(d(2026, 2, 10));
  });
});

describe('monthGrid', () => {
  it('is always six weeks of seven days, empty outside the month', () => {
    const grid = monthGrid(2026, 12, 1);
    expect(grid).toHaveLength(6);
    grid.forEach(week => expect(week).toHaveLength(7));
    expect(grid[0].map(day => day?.day ?? null)).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
  });

  it('starts the week on the day it is given', () => {
    expect(monthGrid(2026, 12, 0)[0].map(day => day?.day ?? null)).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(monthGrid(2026, 2, 0)[0].map(day => day?.day ?? null)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(monthGrid(2026, 2, 0)[4].every(day => day === null)).toBe(true);
  });
});

describe('locale', () => {
  it('takes the first day of the week from the locale', () => {
    expect(firstDayOfWeek('en-US')).toBe(0);
    expect(firstDayOfWeek('de-DE')).toBe(1);
  });

  it('falls back to Monday when the locale cannot say', () => {
    expect(firstDayOfWeek('not a locale')).toBe(1);
  });

  it('reads the order of the numeric parts', () => {
    expect(numericOrder('en-US')).toEqual(['month', 'day', 'year']);
    expect(numericOrder('es-CO')).toEqual(['day', 'month', 'year']);
    expect(numericOrder('ja-JP')).toEqual(['year', 'month', 'day']);
  });

  it('formats through UTC, so the day never moves', () => {
    expect(formatDate(d(2026, 12, 1), 'es-CO', { dateStyle: 'full' })).toContain('1 de diciembre de 2026');
    expect(formatDate(d(2026, 12, 31), 'en-US', { month: 'long', year: 'numeric' })).toBe('December 2026');
  });

  it('prints the numeric form with two-digit day and month', () => {
    expect(formatNumeric(d(2026, 4, 3), 'es-CO')).toBe('03/04/2026');
    expect(formatNumeric(d(2026, 4, 3), 'en-US')).toBe('04/03/2026');
    expect(formatNumeric(d(2026, 4, 3), 'de-DE')).toBe('03.04.2026');
  });

  it('builds a placeholder in the locale order', () => {
    expect(placeholderFor('en-US')).toBe('MM/DD/YYYY');
    expect(placeholderFor('es-CO')).toBe('DD/MM/YYYY');
    expect(placeholderFor('de-DE')).toBe('DD.MM.YYYY');
  });
});

describe('parseTyped', () => {
  it('reads the same digits in each locale order', () => {
    expect(iso(parseTyped('03/04/2026', 'en-US'))).toBe('2026-03-04');
    expect(iso(parseTyped('03/04/2026', 'es-CO'))).toBe('2026-04-03');
    expect(iso(parseTyped('2026/04/03', 'ja-JP'))).toBe('2026-04-03');
  });

  it('accepts any separator, single digits and two-digit years', () => {
    expect(iso(parseTyped('3.4.26', 'de-DE'))).toBe('2026-04-03');
    expect(iso(parseTyped(' 3 - 4 - 2026 ', 'es-CO'))).toBe('2026-04-03');
  });

  it('reads a date written year first, as ISO, in any locale', () => {
    expect(iso(parseTyped('2026-12-24', 'en-US'))).toBe('2026-12-24');
    expect(iso(parseTyped('2026/4/3', 'es-CO'))).toBe('2026-04-03');
    expect(parseTyped('2026-24-12', 'en-US')).toBeNull();
  });

  // '03/04/202' is what erasing '03/04/2026' leaves on the way: not year 202.
  it.each(['31/02/2026', 'hello', '', '1/2', '1/2/3/4', '00/01/2026', '03/04/202', '03/04/2', '03/04/20266'])('rejects %s', text => {
    expect(parseTyped(text, 'es-CO')).toBeNull();
  });
});

describe('parseRange', () => {
  it('reads both ends of an interval', () => {
    expect(parseRange('2026-12-01/2026-12-05')).toEqual({ start: d(2026, 12, 1), end: d(2026, 12, 5) });
  });

  it('reads a range that has only its start', () => {
    expect(parseRange('2026-12-01/')).toEqual({ start: d(2026, 12, 1), end: null });
    expect(parseRange(undefined)).toEqual({ start: null, end: null });
  });
});

describe('the Gregorian calendar and Latin digits, whatever the locale', () => {
  it('shows and reads a Thai date in the Gregorian year', () => {
    expect(formatNumeric(d(2026, 4, 3), 'th-TH')).toBe('03/04/2026');
    expect(iso(parseTyped('05/04/2026', 'th-TH'))).toBe('2026-04-05');
  });

  it('writes digits a person can type back', () => {
    expect(formatNumeric(d(2026, 4, 3), 'ar-EG')).toMatch(/^[\d/.\-\s‏؜]+$/);
    expect(iso(parseTyped(formatNumeric(d(2026, 4, 3), 'ar-EG'), 'ar-EG'))).toBe('2026-04-03');
    expect(iso(parseTyped(formatNumeric(d(2026, 4, 3), 'fa-IR'), 'fa-IR'))).toBe('2026-04-03');
  });

  it('names Gregorian months in a locale whose default calendar is another', () => {
    expect(formatDate(d(2026, 12, 1), 'fa-IR', { month: 'numeric', year: 'numeric' })).toContain('2026');
  });
});
