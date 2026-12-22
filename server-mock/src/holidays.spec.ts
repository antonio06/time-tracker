import { getHolidays } from './holidays';

const YEARS_WITH_A_LIST = [2025, 2026, 2027];

describe('holidays specs', () => {
  describe('getHolidays', () => {
    it('Should return the national holidays of 2026 that issue #8 lists', () => {
      // Arrange
      const year = 2026;

      // Act
      const result = getHolidays(year);

      // Assert
      expect(result).toEqual([
        '2026-01-01', '2026-01-06', '2026-04-03', '2026-05-01', '2026-08-15',
        '2026-10-12', '2026-11-01', '2026-12-08', '2026-12-25',
      ]);
    });

    it('Should return undefined for a year without a list, not an empty list', () => {
      // Arrange
      const years = [2024, 2028];

      // Act
      const result = years.map(getHolidays);

      // Assert
      expect(result).toEqual([undefined, undefined]);
    });

    it('Should only have real dates of its own year, in ascending order and without repeats', () => {
      // Arrange
      // Month and day are read back from a UTC date, so "2026-02-30" would not give "2026-02-30"
      const toIsoDate = (isoDate: string): string => {
        const [year, month, day] = isoDate.split('-').map(Number);
        return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
      };

      YEARS_WITH_A_LIST.forEach((year) => {
        // Act
        const result = getHolidays(year) ?? [];

        // Assert
        expect(result.length).toBeGreaterThan(0);
        expect(result.every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && toIsoDate(date) === date)).toBe(true);
        expect(result.every((date) => date.startsWith(`${year}-`))).toBe(true);
        expect(result).toEqual([...new Set(result)].sort());
      });
    });

    it('Should give a copy, so changing it does not change the list of the year', () => {
      // Arrange
      const holidays = getHolidays(2026) ?? [];

      // Act
      holidays.push('2026-12-31');

      // Assert
      expect(getHolidays(2026)).not.toContain('2026-12-31');
    });
  });
});
