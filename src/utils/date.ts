/**
 * Calendar dates with no time and no time zone.
 *
 * A `Date` carries an instant, and reading its day in local time moves it by
 * one near midnight in half the world. Nothing here does that: dates are
 * `{ year, month, day }`, arithmetic is on those numbers, and the only `Date`
 * ever built is a UTC one handed to `Intl` with `timeZone: 'UTC'`, so it is
 * printed as the same day it was built from.
 */

export type PlainDate = { year: number; month: number; day: number };
export type PlainMonth = { year: number; month: number };
export type DatePart = 'day' | 'month' | 'year';

const pad = (value: number, length: number) => String(value).padStart(length, '0');
const utc = (date: PlainDate) => {
  const instant = new Date(Date.UTC(2000, date.month - 1, date.day));
  instant.setUTCFullYear(date.year);
  return instant;
};

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function valid(year: number, month: number, day: number): PlainDate | null {
  if (![year, month, day].every(Number.isInteger)) return null;
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

/** A real date written as `YYYY-MM-DD`, else null. Impossible dates do not roll over. */
export function parseIso(text: string | undefined | null): PlainDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? '');
  return match ? valid(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

export function toIso(date: PlainDate): string {
  return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

export function parseIsoMonth(text: string | undefined | null): PlainMonth | null {
  const match = /^(\d{4})-(\d{2})$/.exec(text ?? '');
  if (!match) return null;
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? { year: Number(match[1]), month } : null;
}

export function toIsoMonth(date: PlainMonth): string {
  return `${pad(date.year, 4)}-${pad(date.month, 2)}`;
}

/** An ISO 8601 interval, `start/end`; either side may be missing or invalid. */
export function parseRange(text: string | undefined | null): { start: PlainDate | null; end: PlainDate | null } {
  const [start, end] = (text ?? '').split('/');
  return { start: parseIso(start), end: parseIso(end) };
}

export function compare(a: PlainDate, b: PlainDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

export function addDays(date: PlainDate, days: number): PlainDate {
  const instant = utc(date);
  instant.setUTCDate(instant.getUTCDate() + days);
  return { year: instant.getUTCFullYear(), month: instant.getUTCMonth() + 1, day: instant.getUTCDate() };
}

/** Moves by whole months, keeping the day unless the target month is shorter. */
export function addMonths(date: PlainDate, months: number): PlainDate {
  const index = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

export function clamp(date: PlainDate, min: PlainDate | null, max: PlainDate | null): PlainDate {
  if (min && compare(date, min) < 0) return min;
  if (max && compare(date, max) > 0) return max;
  return date;
}

/** 0 is Sunday, as in `Date#getDay`. */
export function weekday(date: PlainDate): number {
  return utc(date).getUTCDay();
}

/**
 * Six weeks of seven days starting on `firstDay`, with null for the days
 * outside the month. Always six, so a calendar keeps its height between months.
 */
export function monthGrid(year: number, month: number, firstDay: number): (PlainDate | null)[][] {
  const lead = (weekday({ year, month, day: 1 }) - firstDay + 7) % 7;
  const length = daysInMonth(year, month);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - lead + 1;
      return day >= 1 && day <= length ? { year, month, day } : null;
    }),
  );
}

/** Today on the local clock, read once as a calendar date. */
export function todayLocal(): PlainDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** The locale's first day of the week, 0 = Sunday; Monday when it cannot say. */
export function firstDayOfWeek(locale: string | undefined): number {
  try {
    const info = new Intl.Locale(locale ?? new Intl.DateTimeFormat().resolvedOptions().locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    return typeof first === 'number' ? first % 7 : 1;
  } catch {
    return 1;
  }
}

/** The `locale` prop, else the nearest `[lang]`, else the page's, else the browser's. */
export function resolveLocale(host: Element, explicit?: string): string | undefined {
  return explicit || host.closest('[lang]')?.getAttribute('lang') || document.documentElement.lang || undefined;
}

/**
 * Always the Gregorian calendar in Latin digits: a Thai or Persian default
 * calendar would print a year the parser then reads as Gregorian, and digits a
 * person cannot type back would turn every edit into bad input.
 */
const FIXED: Intl.DateTimeFormatOptions = { timeZone: 'UTC', calendar: 'gregory', numberingSystem: 'latn' };

function formatter(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat(locale, { ...options, ...FIXED });
  } catch {
    return new Intl.DateTimeFormat(undefined, { ...options, ...FIXED });
  }
}

export function formatDate(date: PlainDate, locale: string | undefined, options: Intl.DateTimeFormatOptions): string {
  return formatter(locale, options).format(utc(date));
}

const NUMERIC: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
const SAMPLE: PlainDate = { year: 2026, month: 4, day: 3 };

function numericParts(locale: string | undefined) {
  return formatter(locale, NUMERIC)
    .formatToParts(utc(SAMPLE))
    .filter(part => part.type === 'day' || part.type === 'month' || part.type === 'year' || part.type === 'literal');
}

/** The order a person in this locale writes day, month and year in numbers. */
export function numericOrder(locale: string | undefined): DatePart[] {
  return numericParts(locale)
    .map(part => part.type)
    .filter((type): type is DatePart => type === 'day' || type === 'month' || type === 'year');
}

/** Two-digit day and month in the locale's order and separators: 03/04/2026. */
export function formatNumeric(date: PlainDate, locale: string | undefined): string {
  return formatter(locale, NUMERIC).format(utc(date));
}

/** The numeric form's shape with letters: DD/MM/YYYY. */
export function placeholderFor(locale: string | undefined): string {
  const letters: Record<string, string> = { day: 'DD', month: 'MM', year: 'YYYY' };
  return numericParts(locale)
    .map(part => letters[part.type] ?? part.value)
    .join('');
}

/**
 * What a person typed, read in their locale's numeric order. Any run of
 * non-digits separates the parts; a two-digit year is 2000 + n. A four-digit
 * first part is a year, read year, month, day as ISO writes it, so a pasted
 * `2026-12-24` works in every locale. Anything that is not a real date is null.
 */
export function parseTyped(text: string, locale: string | undefined): PlainDate | null {
  const numbers = text.trim().split(/\D+/).filter(Boolean);
  const order: DatePart[] = numbers[0]?.length === 4 ? ['year', 'month', 'day'] : numericOrder(locale);
  if (numbers.length !== 3 || order.length !== 3) return null;
  const parts: Record<DatePart, number> = { day: 0, month: 0, year: 0 };
  order.forEach((part, index) => (parts[part] = Number(numbers[index])));
  // Two digits or four: a year of one, three or five is a year still being
  // typed or erased (`03/04/202`), not year 202.
  const yearDigits = numbers[order.indexOf('year')].length;
  if (yearDigits !== 2 && yearDigits !== 4) return null;
  if (yearDigits === 2) parts.year += 2000;
  return valid(parts.year, parts.month, parts.day);
}
