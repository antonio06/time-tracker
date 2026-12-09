import { getMonthName, createHoursFormatter, roundHours } from './common-helpers';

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

  describe('createHoursFormatter with en-US', () => {
    const formatHours = createHoursFormatter('en-US');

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

  describe('createHoursFormatter with es-ES', () => {
    const formatHours = createHoursFormatter('es-ES');

    it('Should use a decimal comma', () => {
      // Arrange
      const value = 2.5;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('2,50');
    });

    it('Should round the decimal value half up', () => {
      // Arrange
      const value = 1.005;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('1,01');
    });

    it('Should round half away from zero a negative number', () => {
      // Arrange
      const value = -2.675;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('-2,68');
    });

    it('Should return 0,00 for zero and NaN', () => {
      // Arrange
      const values = [0, NaN];

      // Act
      const result = values.map((value) => formatHours(value));

      // Assert
      expect(result).toEqual(['0,00', '0,00']);
    });

    it('Should not show a negative zero when a negative number rounds to zero', () => {
      // Arrange
      const value = -0.001;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('0,00');
    });

    it('Should not add a thousands separator to the yearly total', () => {
      // Arrange
      const value = 1859.2;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('1859,20');
    });

    // es-ES only groups from five digits on, so this is the case that fails if grouping is turned on
    it('Should not add a thousands separator to a five digit number', () => {
      // Arrange
      const value = 12345.5;

      // Act
      const result = formatHours(value);

      // Assert
      expect(result).toBe('12345,50');
    });
  });

  // roundHours has its locale fixed, so these specs don't depend on the machine
  describe('roundHours', () => {
    it('Should round the decimal value, not the binary one (1.005 is stored as 1.00499...)', () => {
      // Arrange
      const value = 1.005;

      // Act
      const result = roundHours(value);

      // Assert
      expect(result).toBe(1.01);
    });

    it('Should round half up a positive number stored just below the half', () => {
      // Arrange
      const value = 2.675;

      // Act
      const result = roundHours(value);

      // Assert
      expect(result).toBe(2.68);
    });

    it('Should round half away from zero a negative number', () => {
      // Arrange
      const value = -2.675;

      // Act
      const result = roundHours(value);

      // Assert
      expect(result).toBe(-2.68);
    });

    it('Should carry over to the units when rounding up', () => {
      // Arrange
      const value = 1.999;

      // Act
      const result = roundHours(value);

      // Assert
      expect(result).toBe(2);
    });

    it('Should hide the floating point error of a sum', () => {
      // Arrange
      const value = 0.1 + 0.2;

      // Act
      const result = roundHours(value);

      // Assert
      expect(result).toBe(0.3);
    });

    it('Should not change a number that has two decimals or less', () => {
      // Arrange
      const values = [0, 7.5, 8, 0.25, 12.34];

      // Act
      const result = values.map((value) => roundHours(value));

      // Assert
      expect(result).toEqual(values);
    });

    it('Should return a positive zero when a negative number rounds to zero', () => {
      // Arrange
      const value = -0.001;

      // Act
      const result = roundHours(value);

      // Assert
      expect(Object.is(result, 0)).toBe(true);
    });

    it('Should return 0 for NaN', () => {
      // Arrange
      const value = NaN;

      // Act
      const result = roundHours(value);

      // Assert
      expect(result).toBe(0);
    });

    // With a thousands separator the text would be '1,234.50' and Number would give NaN
    it('Should not break a number of four digits or more', () => {
      // Arrange
      const values = [1234.5, 12345.678];

      // Act
      const result = values.map((value) => roundHours(value));

      // Assert
      expect(result).toEqual([1234.5, 12345.68]);
    });

    it('Should make a total of rounded hours show the right figure', () => {
      // Arrange
      const formatHours = createHoursFormatter('en-US');
      const roundedHours = roundHours(1.005);

      // Act
      const result = formatHours(7.5 + roundedHours);

      // Assert
      expect(result).toBe('8.51');
    });
  });

  describe('formatHours', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    // Checks the arguments of the formatter, not its output, which depends on the locale of the machine.
    // Importing the module builds its formatters (this one and the en-US one of roundHours), and
    // formatting must not build any more
    it('Should create its formatter only once, with the default locale of the runtime', async () => {
      // Arrange
      const numberFormat = vi.spyOn(Intl, 'NumberFormat');
      vi.resetModules();
      const { formatHours } = await import('./common-helpers');
      const callsAfterImport = numberFormat.mock.calls.length;

      // Act
      formatHours(1.5);
      formatHours(2.5);

      // Assert
      expect(numberFormat).toHaveBeenCalledTimes(callsAfterImport);
      expect(numberFormat.mock.calls.filter(([locale]) => locale === undefined)).toHaveLength(1);
    });
  });
});
