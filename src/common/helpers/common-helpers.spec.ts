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

    it('Should round the decimal value, not the binary one (1.005 is stored as 1.00499...)', () => {
      // Arrange
      const value = 1.005;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('1.01');
    });

    it('Should round half up a positive number stored just below the half', () => {
      // Arrange
      const value = 2.675;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('2.68');
    });

    it('Should round half away from zero a negative number', () => {
      // Arrange
      const value = -2.675;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('-2.68');
    });

    it('Should not show a negative zero when a negative number rounds to zero', () => {
      // Arrange
      const value = -0.001;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('0.00');
    });

    it('Should not add a thousands separator', () => {
      // Arrange
      const value = 1234.5;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('1234.50');
    });
  });
});
