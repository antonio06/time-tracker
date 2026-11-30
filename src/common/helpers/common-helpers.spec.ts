import { getMonthName, formatHours } from './common-helpers';

describe('common helpers specs', () => {
  describe('getMonthName', () => {
    it('Should return the correct month name for a given month number (1-12)', () => {
      // Arrange
      const monthNumber = 1;

      // Act
      const result = getMonthName(monthNumber);

      // Assert
      expect(result).toBe('January');
    });

    it('Should return an empty string for an invalid month number', () => {
      // Arrange
      const monthNumber = 13;

      // Act
      const result = getMonthName(monthNumber);

      // Assert
      expect(result).toBe('');
    });

    it('Should return December for month number 12', () => {
      // Arrange
      const monthNumber = 12;

      // Act
      const result = getMonthName(monthNumber);

      // Assert
      expect(result).toBe('December');
    });
  });

  describe('formatHours', () => {
    it('Should round a number to two decimal places', () => {
      // Arrange
      const value = 3.14159;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('3.14');
    });

    it('Should handle numbers with less than two decimal places', () => {
      // Arrange
      const value = 2.5;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('2.50');
    });

    it('Should add two decimal places to a whole number', () => {
      // Arrange
      const value = 8;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('8.00');
    });

    it('Should carry over to the units when rounding up', () => {
      // Arrange
      const value = 1.999;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('2.00');
    });

    it('Should hide the floating point error of a sum', () => {
      // Arrange
      const value = 0.1 + 0.2;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('0.30');
    });

    it('Should return 0.00 for zero', () => {
      // Arrange
      const value = 0;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('0.00');
    });

    it('Should return 0.00 for NaN', () => {
      // Arrange
      const value = NaN;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('0.00');
    });

    it('Should keep the sign of a negative number', () => {
      // Arrange
      const value = -2.5;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('-2.50');
    });
  });
});
