import type { HolidaysVm } from '@/common/model';

// Created once and reused: toLocaleDateString with options builds a new ICU formatter on every call
const shortWeekdayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const longDayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

export const getDaysInMonth = (month: number, year: number): Date[] => {
  const jsMonth = month - 1;
  const totalDays = new Date(year, jsMonth + 1, 0).getDate();

  return Array.from(
    { length: totalDays },
    (_, index) => new Date(year, jsMonth, index + 1)
  );
}

// e.g. "1 Sun". Used in the header of the table and of the Excel
export const getShortDayLabel = (date: Date): string => `${date.getDate()} ${shortWeekdayFormatter.format(date)}`;

// e.g. "Monday, November 2". Used in the aria-label of the hour inputs
export const getLongDayLabel = (date: Date): string => longDayFormatter.format(date);

// getDay() is 0 for Sunday and 6 for Saturday, whatever the locale
export const isWeekend = (date: Date): boolean => date.getDay() === 0 || date.getDay() === 6;

// "YYYY-MM-DD" of the local date, e.g. "2026-01-01": the key of the holidays. Not toISOString or
// new Date("2026-01-01"), which work in UTC and give the day before in a time zone behind it
export const getDateKey = (date: Date): string => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

export const isHoliday = (date: Date, holidays: HolidaysVm): boolean => holidays.has(getDateKey(date));

// A day that is not worked: a weekend or a national holiday. A holiday on a weekend counts once
export const isNonWorkingDay = (date: Date, holidays: HolidaysVm): boolean => isWeekend(date) || isHoliday(date, holidays);
