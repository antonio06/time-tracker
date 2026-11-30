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

// Formats hours for display, always with two decimals (7.5 → '7.50').
// The totals are calculated as numbers in totals-helpers; this only formats them.
// 0 and NaN show '0.00'.
export const formatHours = (value: number): string => value ? value.toFixed(2) : '0.00';
