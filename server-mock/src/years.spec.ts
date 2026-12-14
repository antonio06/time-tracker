import type * as model from './api-model';
import { getUserYears } from './years';

const createTask = (yearId: number): model.Dashboard => ({
  id: yearId,
  task: 'Task',
  monthId: 1,
  yearId,
  workedHours: [],
});

describe('years specs', () => {
  describe('getUserYears', () => {
    it('Should return the previous and the current year for a user without tasks', () => {
      // Arrange
      const dashboard: model.Dashboard[] = [];

      // Act
      const result = getUserYears(dashboard, 2026);

      // Assert
      expect(result).toEqual([2025, 2026]);
    });

    it('Should include the previous year when every task is of the current one', () => {
      // Arrange
      const dashboard = [createTask(2026), createTask(2026)];

      // Act
      const result = getUserYears(dashboard, 2026);

      // Assert
      expect(result).toEqual([2025, 2026]);
    });

    it('Should return every year from the first with tasks, also the ones without them', () => {
      // Arrange
      const dashboard = [createTask(2025), createTask(2023)];

      // Act
      const result = getUserYears(dashboard, 2026);

      // Assert
      expect(result).toEqual([2023, 2024, 2025, 2026]);
    });
  });
});
