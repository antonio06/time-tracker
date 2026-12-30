import * as vm from '@/common/model';
import { getTaskHoursByDay, getTaskTotal } from '@/common/helpers';
import { getDaysOfMonth, getLeaveWarning, getPeriodChangeWarning, getSaveErrorMessage, getSelectableYears, getSheetStatusMessage, isLeaveBlocked, isSheetEditable, isValidHours, updateTaskHoursByDay } from './time-tracker.business';

const DAYS_IN_MONTH = 30; // November 2026

const createTracker = (id: number, workedHours: Omit<vm.WorkedHoursVm, 'taskId'>[]): vm.DashboardVm => ({
  id,
  task: `Task ${id}`,
  monthId: 11,
  yearId: 2026,
  workedHours: workedHours.map((workedHour) => ({ ...workedHour, taskId: id })),
});

describe('time tracker business spec', () => {
  describe('getSelectableYears', () => {
    it('Should return only the year on screen without the years of the server', () => {
      // Arrange
      const serverYears: number[] = [];

      // Act
      const result = getSelectableYears(serverYears, 2026);

      // Assert
      expect(result).toEqual([2026]);
    });

    it('Should not repeat the year on screen when the server returns it', () => {
      // Arrange
      const serverYears = [2025, 2026];

      // Act
      const result = getSelectableYears(serverYears, 2025);

      // Assert
      expect(result).toEqual([2025, 2026]);
    });

    it('Should add the year on screen in order when the server does not return it', () => {
      // Arrange
      const serverYears = [2026, 2027];

      // Act
      const result = getSelectableYears(serverYears, 2025);

      // Assert
      expect(result).toEqual([2025, 2026, 2027]);
    });
  });

  describe('getSheetStatusMessage', () => {
    it('Should name the month in the message of every status', () => {
      // Arrange
      const statuses = ['loading', 'ready', 'saving', 'error'] as const;

      // Act
      const result = statuses.map((status) => getSheetStatusMessage(status, 'December 2026'));

      // Assert
      expect(result).toEqual([
        'Loading December 2026…',
        'December 2026 loaded.',
        'Saving December 2026…',
        'December 2026 could not be loaded. Editing is disabled.',
      ]);
    });
  });

  describe('logging out', () => {
    it('Should say that it is logging out, whatever the state of the month', () => {
      // Arrange
      const statuses = ['loading', 'ready', 'saving', 'error'] as const;

      // Act
      const result = statuses.map((status) => getSheetStatusMessage(status, 'December 2026', true));

      // Assert
      expect(result).toEqual(['Logging out…', 'Logging out…', 'Logging out…', 'Logging out…']);
    });

    it('Should only allow changes on a loaded month, and not while logging out', () => {
      // Arrange
      const statuses = ['loading', 'ready', 'saving', 'error'] as const;

      // Act
      const result = statuses.map((status) => isSheetEditable(status, false));
      const whileLoggingOut = statuses.map((status) => isSheetEditable(status, true));

      // Assert
      expect(result).toEqual([false, true, false, false]);
      expect(whileLoggingOut).toEqual([false, false, false, false]);
    });
  });

  describe('getPeriodChangeWarning', () => {
    it('Should allow the change without unsaved changes, also while loading or after a failed load', () => {
      // Arrange
      const statuses = ['ready', 'loading', 'error'] as const;

      // Act
      const result = statuses.map((status) => getPeriodChangeWarning(status, false, 'month'));

      // Assert
      expect(result).toEqual([null, null, null]);
    });

    it('Should warn about the unsaved changes, naming what was going to change', () => {
      // Arrange
      const isDirty = true;

      // Act
      const result = getPeriodChangeWarning('ready', isDirty, 'year');

      // Assert
      expect(result).toBe('You have unsaved changes. Please save before changing the year.');
    });

    it('Should block the change while saving, also without unsaved changes', () => {
      // Arrange
      const isDirty = false;

      // Act
      const result = getPeriodChangeWarning('saving', isDirty, 'month');

      // Assert
      expect(result).toBe('Saving in progress. Please wait before changing the month.');
    });

    it('Should say that it is saving rather than that there are unsaved changes', () => {
      // Arrange
      const isDirty = true; // the changes stay unsaved until the server answers

      // Act
      const result = getPeriodChangeWarning('saving', isDirty, 'month');

      // Assert
      expect(result).toBe('Saving in progress. Please wait before changing the month.');
    });
  });

  describe('getLeaveWarning', () => {
    it('Should block leaving the page while saving', () => {
      // Arrange
      const status = 'saving';

      // Act
      const result = getLeaveWarning(status);

      // Assert
      expect(result).toBe('Saving in progress. Please wait before leaving the page.');
    });

    it('Should allow leaving the page in any other status, also after a failed load', () => {
      // Arrange
      const statuses = ['ready', 'loading', 'error'] as const;

      // Act
      const result = statuses.map(getLeaveWarning);

      // Assert
      expect(result).toEqual([null, null, null]);
    });
  });

  describe('isLeaveBlocked', () => {
    it('Should block leaving while saving, also without unsaved changes', () => {
      // Arrange
      const hasUnsavedChanges = false;

      // Act
      const result = isLeaveBlocked('saving', hasUnsavedChanges);

      // Assert
      expect(result).toBe(true);
    });

    it('Should block leaving with unsaved changes, to ask before discarding them', () => {
      // Arrange
      const hasUnsavedChanges = true;

      // Act
      const result = isLeaveBlocked('ready', hasUnsavedChanges);

      // Assert
      expect(result).toBe(true);
    });

    it('Should not block leaving with nothing to lose', () => {
      // Arrange
      const statuses = ['ready', 'loading', 'error'] as const;

      // Act
      const result = statuses.map((status) => isLeaveBlocked(status, false));

      // Assert
      expect(result).toEqual([false, false, false]);
    });
  });

  describe('getSaveErrorMessage', () => {
    it('Should say that the changes may or may not have been saved after a timeout', () => {
      // Arrange
      const timeout = new DOMException('The operation timed out.', 'TimeoutError');

      // Act
      const result = getSaveErrorMessage(timeout);

      // Assert
      expect(result).toBe('The server did not answer in time. Your changes may or may not have been saved: press Save again to make sure.');
    });

    it('Should keep the message of any other error', () => {
      // Arrange
      const error = new Error('Every task must belong to month 12 of 2026');

      // Act
      const result = getSaveErrorMessage(error);

      // Assert
      expect(result).toBe('Error saving dashboard: Error: Every task must belong to month 12 of 2026');
    });
  });

  describe('getDaysOfMonth', () => {
    it('Should return an array of days with weekdays for the given month and year', () => {
      // Arrange
      const year = 2024;
      const month = 6; // June (1-based)

      // Act
      const result = getDaysOfMonth(month, year); // June 2024

      // Assert
      expect(result.length).toBe(30);
    });

    it('Should label each day with its number and short weekday', () => {
      // Arrange
      const year = 2024;
      const month = 6; // June (1-based), June 1, 2024 is a Saturday

      // Act
      const result = getDaysOfMonth(month, year);

      // Assert
      expect(result.slice(0, 7)).toEqual(['1 Sat', '2 Sun', '3 Mon', '4 Tue', '5 Wed', '6 Thu', '7 Fri']);
      expect(result[29]).toBe('30 Sun');
    });

    it('Should return a empty array when given an invalid month', () => {
      // Arrange
      const year = 2024;
      const month = 13; // Invalid month

      // Act
      const result = getDaysOfMonth(month, year);

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('isValidHours', () => {
    it('Should accept zero, whole hours and hours with decimals', () => {
      // Arrange
      const values = [0, 8, 7.5, 0.25, 1.005];

      // Act
      const result = values.map((value) => isValidHours(value));

      // Assert
      expect(result).toEqual([true, true, true, true, true]);
    });

    it('Should reject negative hours', () => {
      // Arrange
      const values = [-1, -0.5, -0.001];

      // Act
      const result = values.map((value) => isValidHours(value));

      // Assert
      expect(result).toEqual([false, false, false]);
    });

    it('Should reject a value that is not a finite number', () => {
      // Arrange
      const values = [NaN, Infinity, -Infinity];

      // Act
      const result = values.map((value) => isValidHours(value));

      // Assert
      expect(result).toEqual([false, false, false]);
    });
  });

  describe('updateTaskHoursByDay', () => {
    it('Should set the hours of the day and keep the other days as they are', () => {
      // Arrange
      const tracker = createTracker(1, [{ dateId: 0, value: 2 }, { dateId: 1, value: 3 }, { dateId: 2, value: 1 }]);

      // Act
      const result = updateTaskHoursByDay(tracker, 1, 7.5);

      // Assert
      expect(result).toEqual(createTracker(1, [{ dateId: 0, value: 2 }, { dateId: 1, value: 7.5 }, { dateId: 2, value: 1 }]));
      expect(getTaskHoursByDay(result, 1)).toBe(7.5);
    });

    it('Should leave a single entry with the typed value when the day has several entries', () => {
      // Arrange
      const tracker = createTracker(1, [{ dateId: 0, value: 1 }, { dateId: 1, value: 2 }, { dateId: 1, value: 3 }]);

      // Act
      const result = updateTaskHoursByDay(tracker, 1, 4);

      // Assert
      expect(result.workedHours).toEqual([
        { dateId: 0, value: 1, taskId: 1 },
        { dateId: 1, value: 4, taskId: 1 },
      ]);
      expect(getTaskHoursByDay(result, 1)).toBe(4); // not 8, which is what setting every entry of the day would give
      expect(getTaskTotal(result, DAYS_IN_MONTH)).toBe(5); // 1 + 4
    });

    it('Should add an entry with the task id when the day has none', () => {
      // Arrange
      const tracker = createTracker(1, [{ dateId: 0, value: 2 }, { dateId: 2, value: 3 }]);

      // Act
      const result = updateTaskHoursByDay(tracker, 1, 5);

      // Assert
      expect(result.workedHours).toEqual([
        { dateId: 0, value: 2, taskId: 1 },
        { dateId: 1, value: 5, taskId: 1 },
        { dateId: 2, value: 3, taskId: 1 },
      ]);
      expect(getTaskHoursByDay(result, 1)).toBe(5);
      expect(getTaskTotal(result, DAYS_IN_MONTH)).toBe(10); // 2 + 5 + 3
    });

    it('Should keep the entries outside the month untouched', () => {
      // Arrange
      const tracker = createTracker(1, [{ dateId: -1, value: 1 }, { dateId: 0, value: 2 }, { dateId: 30, value: 8 }]);

      // Act
      const result = updateTaskHoursByDay(tracker, 0, 6);

      // Assert
      expect(result.workedHours).toEqual([
        { dateId: -1, value: 1, taskId: 1 },
        { dateId: 0, value: 6, taskId: 1 },
        { dateId: 30, value: 8, taskId: 1 },
      ]);
      expect(getTaskTotal(result, DAYS_IN_MONTH)).toBe(6); // the hours outside the month are not counted
    });

    it('Should use the task id even when the old entry had another taskId', () => {
      // Arrange
      const tracker: vm.DashboardVm = {
        ...createTracker(1, []),
        workedHours: [{ dateId: 0, value: 2, taskId: 99 }],
      };

      // Act
      const result = updateTaskHoursByDay(tracker, 0, 3);

      // Assert
      expect(result.workedHours).toEqual([{ dateId: 0, value: 3, taskId: 1 }]);
    });

    it('Should not change the original task', () => {
      // Arrange
      const tracker = createTracker(1, [{ dateId: 1, value: 2 }, { dateId: 0, value: 3 }, { dateId: 1, value: 1 }]);
      const original = structuredClone(tracker);

      // Act
      updateTaskHoursByDay(tracker, 1, 4);

      // Assert
      expect(tracker).toEqual(original);
    });
  });
});
