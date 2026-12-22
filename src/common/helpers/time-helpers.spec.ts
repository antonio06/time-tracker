import { getDaysInMonth, getShortDayLabel, getLongDayLabel, isWeekend, getDateKey, isHoliday, isNonWorkingDay } from './time-helpers';

describe('time helpers specs', () => {
  it('Should return a array with the correct number of days in the month', () => {
    // Arrange
    const month = 6; // June (1-based index)
    const year = 2024;

    // Act
    const result = getDaysInMonth(month, year);

    // Assert
    expect(result.length).toBe(30);
  });
  it('Should return a array with 28 days for February in a non-leap year', () => {
    // Arrange
    const month = 2; // February (1-based index)
    const year = 2023;

    // Act
    const result = getDaysInMonth(month, year);

    // Assert
    expect(result.length).toBe(28);
  });

  it('Should return a array with 29 days for February in a leap year', () => {
    // Arrange
    const month = 2; // February (1-based index)
    const year = 2024;

    // Act
    const result = getDaysInMonth(month, year);

    // Assert
    expect(result.length).toBe(29);
  });

  it('Should return correct number of days for problematic months in 2026', () => {
    // February (non-leap year)
    expect(getDaysInMonth(2, 2026).length).toBe(28);
    // June
    expect(getDaysInMonth(6, 2026).length).toBe(30);
    // September
    expect(getDaysInMonth(9, 2026).length).toBe(30);
    // November
    expect(getDaysInMonth(11, 2026).length).toBe(30);
  });

  describe('getShortDayLabel', () => {
    it('Should return the day number and the short weekday', () => {
      // Arrange
      const dates = [new Date(2024, 5, 1), new Date(2024, 5, 30)]; // June 1, 2024 is a Saturday

      // Act
      const result = dates.map(getShortDayLabel);

      // Assert
      expect(result).toEqual(['1 Sat', '30 Sun']);
    });
  });

  describe('getLongDayLabel', () => {
    it('Should return the long weekday, the month and the day', () => {
      // Arrange
      const date = new Date(2026, 10, 2); // November 2, 2026

      // Act
      const result = getLongDayLabel(date);

      // Assert
      expect(result).toBe('Monday, November 2');
    });
  });

  describe('isWeekend', () => {
    it('Should return true for Saturday and Sunday', () => {
      // Arrange
      const dates = [new Date(2024, 5, 1), new Date(2024, 5, 2)]; // June 1 and 2, 2024

      // Act
      const result = dates.map(isWeekend);

      // Assert
      expect(result).toEqual([true, true]);
    });

    it('Should return false from Monday to Friday', () => {
      // Arrange
      const dates = Array.from({ length: 5 }, (_, index) => new Date(2024, 5, 3 + index)); // June 3 to 7, 2024

      // Act
      const result = dates.map(isWeekend);

      // Assert
      expect(result).toEqual([false, false, false, false, false]);
    });
  });

  describe('getDateKey', () => {
    it('Should return the local date as YYYY-MM-DD, with the month and the day padded to two digits', () => {
      // Arrange
      const dates = [new Date(2026, 0, 5), new Date(2026, 11, 31), new Date(2024, 1, 29)];

      // Act
      const result = dates.map(getDateKey);

      // Assert
      expect(result).toEqual(['2026-01-05', '2026-12-31', '2024-02-29']);
    });

    it('Should not depend on the time of the day', () => {
      // Arrange
      const firstMinute = new Date(2026, 0, 1, 0, 0, 0);
      const lastMinute = new Date(2026, 0, 1, 23, 59, 59);

      // Act
      const result = [firstMinute, lastMinute].map(getDateKey);

      // Assert
      expect(result).toEqual(['2026-01-01', '2026-01-01']);
    });
  });

  describe('isHoliday', () => {
    const holidays = new Set(['2026-01-01', '2026-12-25']);

    it('Should return true for a day in the list', () => {
      // Arrange
      const dates = [new Date(2026, 0, 1), new Date(2026, 11, 25)];

      // Act
      const result = dates.map((date) => isHoliday(date, holidays));

      // Assert
      expect(result).toEqual([true, true]);
    });

    it('Should return false for a day that is not in the list, also the same day of another year', () => {
      // Arrange
      const dates = [new Date(2026, 0, 2), new Date(2025, 0, 1), new Date(2027, 11, 25)];

      // Act
      const result = dates.map((date) => isHoliday(date, holidays));

      // Assert
      expect(result).toEqual([false, false, false]);
    });

    it('Should return false for every day when there are no holidays', () => {
      // Arrange
      const date = new Date(2026, 0, 1);

      // Act
      const result = isHoliday(date, new Set());

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('isNonWorkingDay', () => {
    // January 1, 2026 is a Thursday and November 1, 2026 a Sunday
    const holidays = new Set(['2026-01-01', '2026-11-01']);

    it('Should return true for a weekend that is not a holiday', () => {
      // Arrange
      const dates = [new Date(2026, 10, 7), new Date(2026, 10, 8)]; // Saturday and Sunday, November 7 and 8

      // Act
      const result = dates.map((date) => isNonWorkingDay(date, holidays));

      // Assert
      expect(result).toEqual([true, true]);
    });

    it('Should return true for a holiday from Monday to Friday', () => {
      // Arrange
      const date = new Date(2026, 0, 1);

      // Act
      const result = isNonWorkingDay(date, holidays);

      // Assert
      expect(result).toBe(true);
    });

    it('Should return true for a holiday that falls on a weekend', () => {
      // Arrange
      const date = new Date(2026, 10, 1);

      // Act
      const result = isNonWorkingDay(date, holidays);

      // Assert
      expect(result).toBe(true);
    });

    it('Should return false for a day from Monday to Friday that is not a holiday', () => {
      // Arrange
      const dates = Array.from({ length: 5 }, (_, index) => new Date(2026, 10, 2 + index)); // November 2 to 6, 2026

      // Act
      const result = dates.map((date) => isNonWorkingDay(date, holidays));

      // Assert
      expect(result).toEqual([false, false, false, false, false]);
    });

    it('Should only block the weekends when there are no holidays', () => {
      // Arrange
      const dates = [new Date(2026, 0, 1), new Date(2026, 0, 3)]; // Thursday and Saturday

      // Act
      const result = dates.map((date) => isNonWorkingDay(date, new Set()));

      // Assert
      expect(result).toEqual([false, true]);
    });
  });
})
