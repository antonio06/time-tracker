import { noSimulation, readSimulation } from './simulation';

describe('simulation specs', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('readSimulation', () => {
    it('Should leave everything off when no variable is set', () => {
      // Arrange
      const env = {};

      // Act
      const result = readSimulation(env);

      // Assert
      expect(result).toEqual(noSimulation);
    });

    it('Should read the three variables', () => {
      // Arrange
      const env = { MOCK_MAX_DELAY_MS: '3000', MOCK_FAIL_RATE: '0.5', MOCK_SAVE_DELAY_MS: '8000' };

      // Act
      const result = readSimulation(env);

      // Assert
      expect(result).toEqual({ maxDelayMs: 3000, failRate: 0.5, saveDelayMs: 8000 });
    });

    it('Should leave off a value that is not a number', () => {
      // Arrange
      const env = { MOCK_MAX_DELAY_MS: 'abc', MOCK_FAIL_RATE: '', MOCK_SAVE_DELAY_MS: 'Infinity' };

      // Act
      const result = readSimulation(env);

      // Assert
      expect(result).toEqual(noSimulation);
    });

    it('Should leave off a value that is 0 or less', () => {
      // Arrange
      const env = { MOCK_MAX_DELAY_MS: '0', MOCK_FAIL_RATE: '-0.5', MOCK_SAVE_DELAY_MS: '-5' };

      // Act
      const result = readSimulation(env);

      // Assert
      expect(result).toEqual(noSimulation);
    });

    it('Should count a failure rate above 1 as 1', () => {
      // Arrange
      const env = { MOCK_FAIL_RATE: '5' };

      // Act
      const result = readSimulation(env);

      // Assert
      expect(result.failRate).toEqual(1);
    });

    it('Should not read process.env on its own', () => {
      // Arrange
      vi.stubEnv('MOCK_FAIL_RATE', '1');

      // Act
      const result = readSimulation({});

      // Assert
      expect(result.failRate).toEqual(0);
    });
  });
});
