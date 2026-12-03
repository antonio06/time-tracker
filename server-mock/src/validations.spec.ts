import { isDashboardOfPeriod } from './validations';

const createTask = (monthId: number, yearId: number) => ({ id: 1, task: 'Task 1', monthId, yearId, workedHours: [] });

describe('server mock validations specs', () => {
  describe('isDashboardOfPeriod', () => {
    it('Should accept tasks that belong to the month and the year of the query', () => {
      // Arrange
      const dashboard = [createTask(12, 2026), createTask(12, 2026)];

      // Act
      const result = isDashboardOfPeriod(dashboard, 12, 2026);

      // Assert
      expect(result).toBe(true);
    });

    it('Should reject a task of another month', () => {
      // Arrange
      const dashboard = [createTask(11, 2026)];

      // Act
      const result = isDashboardOfPeriod(dashboard, 12, 2026);

      // Assert
      expect(result).toBe(false);
    });

    it('Should reject a task of the same month of another year', () => {
      // Arrange
      const dashboard = [createTask(12, 2025)];

      // Act
      const result = isDashboardOfPeriod(dashboard, 12, 2026);

      // Assert
      expect(result).toBe(false);
    });

    it('Should reject the whole body when only one task belongs to another month', () => {
      // Arrange
      const dashboard = [createTask(12, 2026), createTask(11, 2026)];

      // Act
      const result = isDashboardOfPeriod(dashboard, 12, 2026);

      // Assert
      expect(result).toBe(false);
    });

    it('Should accept an empty list, which deletes every task of the month', () => {
      // Arrange
      const dashboard: unknown[] = [];

      // Act
      const result = isDashboardOfPeriod(dashboard, 12, 2026);

      // Assert
      expect(result).toBe(true);
    });

    it('Should reject a body that is not a list of tasks', () => {
      // Arrange
      const bodies = [null, {}, 'tasks', [null]];

      // Act
      const results = bodies.map((body) => isDashboardOfPeriod(body, 12, 2026));

      // Assert
      expect(results).toEqual([false, false, false, false]);
    });
  });
});
