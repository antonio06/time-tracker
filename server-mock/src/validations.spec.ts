import { getPasswordChangeError, isDashboardOfPeriod, isPasswordChange, isPasswordLongEnough } from './validations';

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

  describe('isPasswordLongEnough', () => {
    it('Should accept 8 characters and reject 7', () => {
      // Arrange
      const passwords = ['secret12', 'secret1'];

      // Act
      const results = passwords.map(isPasswordLongEnough);

      // Assert
      expect(results).toEqual([true, false]);
    });

    it('Should reject what is not a string, also if it has a length of 8', () => {
      // Arrange
      const passwords = [undefined, null, 12345678, { length: 8 }, new Array(8)];

      // Act
      const results = passwords.map(isPasswordLongEnough);

      // Assert
      expect(results).toEqual([false, false, false, false, false]);
    });
  });

  describe('isPasswordChange', () => {
    it('Should accept a body with the current and the new password', () => {
      // Arrange
      const body = { currentPassword: 'test', newPassword: 'secret123' };

      // Act
      const result = isPasswordChange(body);

      // Assert
      expect(result).toBe(true);
    });

    it('Should reject a body with a missing, empty or non-string password', () => {
      // Arrange
      const bodies = [
        null,
        'test',
        {},
        { currentPassword: 'test' },
        { newPassword: 'secret123' },
        { currentPassword: '', newPassword: 'secret123' },
        { currentPassword: 'test', newPassword: '' },
        { currentPassword: 'test', newPassword: 12345678 },
      ];

      // Act
      const results = bodies.map(isPasswordChange);

      // Assert
      expect(results).toEqual(bodies.map(() => false));
    });
  });

  describe('getPasswordChangeError', () => {
    it('Should allow a change with the right current password and a new one', () => {
      // Arrange
      const change = { currentPassword: 'test', newPassword: 'secret123' };

      // Act
      const error = getPasswordChangeError(change, 'test');

      // Assert
      expect(error).toBeNull();
    });

    it('Should reject a wrong current password, before looking at the new one', () => {
      // Arrange
      const change = { currentPassword: 'wrong', newPassword: 'short' };

      // Act
      const error = getPasswordChangeError(change, 'test');

      // Assert
      expect(error).toBe('Current password is wrong');
    });

    it('Should reject a new password that is too short', () => {
      // Arrange
      const change = { currentPassword: 'test', newPassword: 'secret1' };

      // Act
      const error = getPasswordChangeError(change, 'test');

      // Assert
      expect(error).toBe('New password must have at least 8 characters');
    });

    it('Should reject a new password equal to the current one', () => {
      // Arrange
      const change = { currentPassword: 'secret123', newPassword: 'secret123' };

      // Act
      const error = getPasswordChangeError(change, 'secret123');

      // Assert
      expect(error).toBe('New password must be different from the current one');
    });
  });
});
