export const getMonthName = (monthNumber: number) => {
  switch (monthNumber) {
    case 1:
      return 'January';
    case 2:
      return 'February';
    case 3:
      return 'March';
    case 4:
      return 'April';
    case 5:
      return 'May';
    case 6:
      return 'June';
    case 7:
      return 'July';
    case 8:
      return 'August';
    case 9:
      return 'September';
    case 10:
      return 'October';
    case 11:
      return 'November';
    case 12:
      return 'December';
    default:
      return '';
  }
}

// Returns a function that formats hours for display, always with two decimals (7.5 → '7.50' in en-US,
// '7,50' in es-ES). Without a locale it uses the default one of the runtime; the specs pass it, so they
// don't depend on the machine. The Intl formatter is built here and not for every value, because
// building it is expensive (same as in time-helpers).
// Rounds the decimal value half away from zero (1.005 → '1.01', -2.675 → '-2.68'),
// unlike toFixed, which rounds the binary value (1.005 → '1.00').
// signDisplay 'negative' drops the sign of values that round to zero (-0.001 → '0.00'),
// and useGrouping false keeps '1234.50' instead of '1,234.50'. NaN shows zero.
export const createHoursFormatter = (locale?: string) => {
  const formatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    roundingMode: 'halfExpand',
    signDisplay: 'negative',
    useGrouping: false,
  });

  return (value: number): string => formatter.format(value || 0);
};

// The one of the app: no locale, so it follows the browser, like the hour inputs.
// The totals are calculated as numbers in totals-helpers; this only formats them.
export const formatHours = createHoursFormatter();

// Rounds the hours of a cell to two decimals with the same rule as formatHours (the decimal value, half away
// from zero: 1.005 → 1.01), but returns a number. It is applied when the input loses focus, not on every key
// press, so the totals are sums of two decimal values and never land on a half cent (7.5 + 1.01 → 8.51, while
// 7.5 + 1.005 = 8.504999… shows 8.50). The locale is fixed to en-US so the text always has a "." and no
// thousands separator, whatever the machine, and Number can read it back. Negative zero and NaN give 0.
const formatHoursEnUs = createHoursFormatter('en-US');

export const roundHours = (value: number): number => Number(formatHoursEnUs(value));
